import { ShopperSession, ShopperState } from '../lib/types';
import { SAMPLE_SESSIONS } from '../lib/mockSessions';

export interface EvalCase {
  session: ShopperSession;
  expectedState: ShopperState;
  note: string;
}

// Expected labels for the shipped sample sessions, hand-labeled against the
// scenario each one is meant to represent. This is a small, readable set —
// the point is to catch regressions when scoring weights change, not to be
// an exhaustive benchmark.
export const EVAL_CASES: EvalCase[] = [
  { session: SAMPLE_SESSIONS[0], expectedState: 'browser', note: 'quick, undirected look' },
  { session: SAMPLE_SESSIONS[1], expectedState: 'comparer', note: 'multiple products + compare + reviews' },
  { session: SAMPLE_SESSIONS[2], expectedState: 'discount_seeker', note: 'promo page + failed code' },
  { session: SAMPLE_SESSIONS[3], expectedState: 'cart_abandoner', note: 'checkout started, not finished' },
  { session: SAMPLE_SESSIONS[4], expectedState: 'loyal_customer', note: 'repeat buyer, fast purchase' },
  { session: SAMPLE_SESSIONS[5], expectedState: 'browser', note: 'near-empty session' },
];
