// ---- Event stream primitives -------------------------------------------

export type EventType =
  | 'page_view'
  | 'product_view'
  | 'collection_view'
  | 'search'
  | 'add_to_cart'
  | 'remove_from_cart'
  | 'view_discount_page'
  | 'apply_discount_code'
  | 'discount_code_failed'
  | 'begin_checkout'
  | 'abandon_checkout'
  | 'purchase'
  | 'compare_products'
  | 'read_reviews'
  | 'return_visit';

export interface ShopperEvent {
  id: string;
  type: EventType;
  timestampOffsetSec: number; // seconds since session start, for ordering/timeline
  meta?: {
    productId?: string;
    productName?: string;
    price?: number;
    discountCode?: string;
    query?: string;
  };
}

export interface ShopperProfile {
  isReturning: boolean;
  pastPurchaseCount: number;
  daysSinceLastPurchase?: number;
}

export interface ShopperSession {
  id: string;
  label: string;
  profile: ShopperProfile;
  events: ShopperEvent[];
}

// ---- Classification output ----------------------------------------------

export type ShopperState =
  | 'browser'
  | 'comparer'
  | 'discount_seeker'
  | 'cart_abandoner'
  | 'loyal_customer';

export interface StateScore {
  state: ShopperState;
  score: number; // 0-1, relative signal strength
}

export interface RuleEvidence {
  label: string; // short, human-facing evidence line, e.g. "3 products viewed in 2 categories"
  weight: number; // contribution to the winning state's score
}

export interface ClassificationResult {
  sessionId: string;
  state: ShopperState;
  confidence: number; // 0-1
  scores: StateScore[]; // all candidate states, sorted desc
  evidence: RuleEvidence[]; // deterministic evidence that drove the decision
  recommendedAction: {
    nudge: string; // short, ready-to-ship copy
    rationale: string; // why this action, in plain terms
  };
  narrative?: string; // optional LLM-generated human-readable explanation
  generatedBy: 'rules' | 'rules+llm';
}

export const STATE_LABELS: Record<ShopperState, string> = {
  browser: 'Browser',
  comparer: 'Comparer',
  discount_seeker: 'Discount Seeker',
  cart_abandoner: 'Cart Abandoner',
  loyal_customer: 'Loyal Customer',
};

export const STATE_COLORS: Record<ShopperState, string> = {
  browser: '#6C8EF5',
  comparer: '#F5B942',
  discount_seeker: '#F56C6C',
  cart_abandoner: '#9B6CF5',
  loyal_customer: '#4CD9A0',
};
