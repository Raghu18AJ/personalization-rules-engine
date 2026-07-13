import {
  ShopperSession,
  ShopperState,
  ClassificationResult,
  StateScore,
  RuleEvidence,
  ShopperEvent,
} from './types';

// ---------------------------------------------------------------------------
// Design note: classification is deterministic, not LLM-generated.
//
// A shopper's segment drives real site behavior (which banner shows, whether
// a discount is offered, what a nudge says). That needs to be reproducible,
// testable, and cheap to run on every session — an LLM call per session
// would add latency and non-determinism to a decision that doesn't need
// judgment, it needs consistent rules. The LLM's job (see llmNarrative.ts)
// is downstream: turning the *evidence* into a well-written explanation and
// nudge copy, which is a genuine language task an LLM is good at.
// ---------------------------------------------------------------------------

interface Features {
  productViews: number;
  uniqueProductsViewed: number;
  collectionViews: number;
  searches: number;
  compareEvents: number;
  reviewReads: number;
  addToCartCount: number;
  removeFromCartCount: number;
  cartItemsRemaining: number;
  discountPageViews: number;
  discountCodeAttempts: number;
  discountCodeFailures: number;
  discountCodeSuccess: number;
  beganCheckout: boolean;
  abandonedCheckout: boolean;
  purchased: boolean;
  sessionDurationSec: number;
  isReturning: boolean;
  pastPurchaseCount: number;
  daysSinceLastPurchase?: number;
}

function extractFeatures(session: ShopperSession): Features {
  const e = session.events;
  const count = (t: ShopperEvent['type']) => e.filter((x) => x.type === t).length;
  const uniqueProducts = new Set(
    e.filter((x) => x.type === 'product_view' && x.meta?.productId).map((x) => x.meta!.productId)
  );

  const addToCart = count('add_to_cart');
  const removeFromCart = count('remove_from_cart');

  return {
    productViews: count('product_view'),
    uniqueProductsViewed: uniqueProducts.size,
    collectionViews: count('collection_view'),
    searches: count('search'),
    compareEvents: count('compare_products'),
    reviewReads: count('read_reviews'),
    addToCartCount: addToCart,
    removeFromCartCount: removeFromCart,
    cartItemsRemaining: Math.max(0, addToCart - removeFromCart),
    discountPageViews: count('view_discount_page'),
    discountCodeAttempts: count('apply_discount_code') + count('discount_code_failed'),
    discountCodeFailures: count('discount_code_failed'),
    discountCodeSuccess: count('apply_discount_code'),
    beganCheckout: count('begin_checkout') > 0,
    abandonedCheckout: count('abandon_checkout') > 0,
    purchased: count('purchase') > 0,
    sessionDurationSec: e.length ? Math.max(...e.map((x) => x.timestampOffsetSec)) : 0,
    isReturning: session.profile.isReturning,
    pastPurchaseCount: session.profile.pastPurchaseCount,
    daysSinceLastPurchase: session.profile.daysSinceLastPurchase,
  };
}

interface StateResult {
  score: number;
  evidence: RuleEvidence[];
}

function scoreLoyalCustomer(f: Features): StateResult {
  const evidence: RuleEvidence[] = [];
  let score = 0;

  if (f.pastPurchaseCount >= 3) {
    score += 0.4;
    evidence.push({ label: `${f.pastPurchaseCount} past purchases on record`, weight: 0.4 });
  } else if (f.pastPurchaseCount >= 1) {
    score += 0.15;
    evidence.push({ label: `${f.pastPurchaseCount} past purchase(s) on record`, weight: 0.15 });
  }

  if (f.isReturning && f.daysSinceLastPurchase !== undefined && f.daysSinceLastPurchase <= 45) {
    score += 0.2;
    evidence.push({ label: `Returned within ${f.daysSinceLastPurchase} days of last purchase`, weight: 0.2 });
  }

  if (f.purchased) {
    score += 0.25;
    evidence.push({ label: 'Completed a purchase this session', weight: 0.25 });
  }

  if (f.discountCodeAttempts === 0 && f.pastPurchaseCount >= 2) {
    score += 0.1;
    evidence.push({ label: 'Repeat buyer who did not need a discount to convert', weight: 0.1 });
  }

  return { score: Math.min(score, 1), evidence };
}

function scoreCartAbandoner(f: Features): StateResult {
  const evidence: RuleEvidence[] = [];
  let score = 0;

  if (f.purchased) return { score: 0, evidence: [] }; // can't abandon what you bought

  if (f.cartItemsRemaining > 0) {
    score += 0.35;
    evidence.push({ label: `${f.cartItemsRemaining} item(s) left in cart`, weight: 0.35 });
  }

  if (f.beganCheckout && !f.purchased) {
    score += 0.35;
    evidence.push({ label: 'Started checkout but did not complete it', weight: 0.35 });
  }

  if (f.abandonedCheckout) {
    score += 0.2;
    evidence.push({ label: 'Explicit checkout-abandon event recorded', weight: 0.2 });
  }

  if (f.cartItemsRemaining > 0 && f.sessionDurationSec > 0 && !f.beganCheckout) {
    score += 0.1;
    evidence.push({ label: 'Left cart untouched for rest of session', weight: 0.1 });
  }

  return { score: Math.min(score, 1), evidence };
}

function scoreDiscountSeeker(f: Features): StateResult {
  const evidence: RuleEvidence[] = [];
  let score = 0;

  if (f.discountPageViews > 0) {
    score += 0.25;
    evidence.push({ label: `Visited discount/promo page ${f.discountPageViews}x`, weight: 0.25 });
  }

  if (f.discountCodeAttempts > 0) {
    score += 0.3;
    evidence.push({ label: `Attempted ${f.discountCodeAttempts} discount code(s)`, weight: 0.3 });
  }

  if (f.discountCodeFailures > 0) {
    score += 0.25;
    evidence.push({ label: `${f.discountCodeFailures} discount code attempt(s) failed`, weight: 0.25 });
  }

  if (f.discountCodeFailures > 0 && !f.purchased) {
    score += 0.2;
    evidence.push({ label: 'Did not convert after a failed discount attempt', weight: 0.2 });
  }

  return { score: Math.min(score, 1), evidence };
}

function scoreComparer(f: Features): StateResult {
  const evidence: RuleEvidence[] = [];
  let score = 0;

  if (f.uniqueProductsViewed >= 3) {
    score += 0.3;
    evidence.push({ label: `${f.uniqueProductsViewed} distinct products viewed`, weight: 0.3 });
  } else if (f.uniqueProductsViewed === 2) {
    score += 0.15;
    evidence.push({ label: '2 distinct products viewed', weight: 0.15 });
  }

  if (f.compareEvents > 0) {
    score += 0.3;
    evidence.push({ label: `${f.compareEvents} explicit compare action(s)`, weight: 0.3 });
  }

  if (f.reviewReads > 0) {
    score += 0.15;
    evidence.push({ label: `Read reviews on ${f.reviewReads} product(s)`, weight: 0.15 });
  }

  if (f.searches >= 2) {
    score += 0.15;
    evidence.push({ label: `${f.searches} searches this session`, weight: 0.15 });
  }

  if (!f.purchased && f.cartItemsRemaining === 0) {
    score += 0.1;
    evidence.push({ label: 'Evaluating without adding to cart yet', weight: 0.1 });
  }

  return { score: Math.min(score, 1), evidence };
}

function scoreBrowser(f: Features): StateResult {
  const evidence: RuleEvidence[] = [];
  let score = 0.2; // baseline: everyone is at least a browser
  evidence.push({ label: 'Baseline session activity', weight: 0.2 });

  if (f.productViews + f.collectionViews > 0 && f.uniqueProductsViewed < 3 && f.compareEvents === 0) {
    score += 0.25;
    evidence.push({ label: 'Light, undirected browsing pattern', weight: 0.25 });
  }

  if (f.addToCartCount === 0 && f.discountCodeAttempts === 0 && !f.beganCheckout) {
    score += 0.2;
    evidence.push({ label: 'No cart, checkout, or discount activity', weight: 0.2 });
  }

  if (f.sessionDurationSec < 90 && f.productViews <= 2) {
    score += 0.15;
    evidence.push({ label: 'Short, low-depth session', weight: 0.15 });
  }

  return { score: Math.min(score, 1), evidence };
}

const SCORERS: Record<ShopperState, (f: Features) => StateResult> = {
  loyal_customer: scoreLoyalCustomer,
  cart_abandoner: scoreCartAbandoner,
  discount_seeker: scoreDiscountSeeker,
  comparer: scoreComparer,
  browser: scoreBrowser,
};

const ACTIONS: Record<ShopperState, (f: Features) => { nudge: string; rationale: string }> = {
  loyal_customer: () => ({
    nudge: 'Surface early access or a loyalty-tier perk instead of a discount.',
    rationale: 'They already buy without price incentives — a discount here just erodes margin on a sale you would have gotten anyway.',
  }),
  cart_abandoner: (f) => ({
    nudge: f.beganCheckout
      ? 'Trigger a checkout-recovery email/SMS within the hour, and show a cart-saved banner on return.'
      : 'Show a persistent cart reminder and a low-friction "resume checkout" CTA.',
    rationale: 'Intent is already high (items in cart or checkout started) — the barrier is friction or hesitation, not interest.',
  }),
  discount_seeker: (f) => ({
    nudge: f.discountCodeFailures > 0
      ? 'Proactively surface a valid, time-boxed discount code before they bounce.'
      : 'Highlight current promotions prominently; consider a first-purchase code.',
    rationale: 'They are actively price-anchoring — a failed or missing code is the likely reason they have not converted.',
  }),
  comparer: () => ({
    nudge: 'Show a comparison table or "why customers choose this" module with reviews/social proof.',
    rationale: 'They are evaluating between options — proof and differentiation move them faster than a discount would.',
  }),
  browser: () => ({
    nudge: 'Keep it light: no popups. Offer newsletter signup or a curated "start here" collection.',
    rationale: 'Low intent signal so far — an aggressive nudge risks annoying someone still forming interest.',
  }),
};

export function classifySession(session: ShopperSession): ClassificationResult {
  const f = extractFeatures(session);

  const results: { state: ShopperState; result: StateResult }[] = (
    Object.keys(SCORERS) as ShopperState[]
  ).map((state) => ({ state, result: SCORERS[state](f) }));

  results.sort((a, b) => b.result.score - a.result.score);

  const winner = results[0];
  const runnerUp = results[1];

  // Confidence reflects both the winning score and the margin over the
  // next-best candidate — a 0.4 score that barely beats a 0.38 runner-up
  // is a much weaker call than a 0.4 that beats a 0.1.
  const margin = winner.result.score - (runnerUp?.result.score ?? 0);
  const confidence = Math.max(0, Math.min(1, winner.result.score * 0.6 + margin * 0.4));

  const scores: StateScore[] = results.map((r) => ({ state: r.state, score: r.result.score }));

  return {
    sessionId: session.id,
    state: winner.state,
    confidence,
    scores,
    evidence: winner.result.evidence.sort((a, b) => b.weight - a.weight),
    recommendedAction: ACTIONS[winner.state](f),
    generatedBy: 'rules',
  };
}
