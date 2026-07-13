import { ShopperSession } from './types';

let idCounter = 0;
const eid = () => `evt_${(idCounter++).toString(36)}`;

export const SAMPLE_SESSIONS: ShopperSession[] = [
  {
    id: 'sess_001',
    label: 'New visitor, quick look',
    profile: { isReturning: false, pastPurchaseCount: 0 },
    events: [
      { id: eid(), type: 'page_view', timestampOffsetSec: 0 },
      { id: eid(), type: 'collection_view', timestampOffsetSec: 12 },
      { id: eid(), type: 'product_view', timestampOffsetSec: 30, meta: { productId: 'p1', productName: 'Linen Shirt' } },
    ],
  },
  {
    id: 'sess_002',
    label: 'Comparing running shoes',
    profile: { isReturning: false, pastPurchaseCount: 0 },
    events: [
      { id: eid(), type: 'search', timestampOffsetSec: 0, meta: { query: 'running shoes' } },
      { id: eid(), type: 'product_view', timestampOffsetSec: 20, meta: { productId: 'p10', productName: 'Trail Runner X' } },
      { id: eid(), type: 'read_reviews', timestampOffsetSec: 45, meta: { productId: 'p10' } },
      { id: eid(), type: 'product_view', timestampOffsetSec: 90, meta: { productId: 'p11', productName: 'Road Runner Z' } },
      { id: eid(), type: 'compare_products', timestampOffsetSec: 130, meta: { productId: 'p10' } },
      { id: eid(), type: 'read_reviews', timestampOffsetSec: 150, meta: { productId: 'p11' } },
      { id: eid(), type: 'product_view', timestampOffsetSec: 200, meta: { productId: 'p12', productName: 'Trail Runner Y' } },
    ],
  },
  {
    id: 'sess_003',
    label: 'Hunting for a promo code',
    profile: { isReturning: false, pastPurchaseCount: 0 },
    events: [
      { id: eid(), type: 'product_view', timestampOffsetSec: 0, meta: { productId: 'p20', productName: 'Wool Coat' } },
      { id: eid(), type: 'add_to_cart', timestampOffsetSec: 40, meta: { productId: 'p20', price: 220 } },
      { id: eid(), type: 'view_discount_page', timestampOffsetSec: 70 },
      { id: eid(), type: 'apply_discount_code', timestampOffsetSec: 100, meta: { discountCode: 'SAVE10' } },
      { id: eid(), type: 'discount_code_failed', timestampOffsetSec: 130, meta: { discountCode: 'WELCOME20' } },
      { id: eid(), type: 'view_discount_page', timestampOffsetSec: 160 },
    ],
  },
  {
    id: 'sess_004',
    label: 'Cart left at checkout',
    profile: { isReturning: false, pastPurchaseCount: 0 },
    events: [
      { id: eid(), type: 'product_view', timestampOffsetSec: 0, meta: { productId: 'p30', productName: 'Ceramic Mug Set' } },
      { id: eid(), type: 'add_to_cart', timestampOffsetSec: 30, meta: { productId: 'p30', price: 48 } },
      { id: eid(), type: 'product_view', timestampOffsetSec: 60, meta: { productId: 'p31', productName: 'Wood Tray' } },
      { id: eid(), type: 'add_to_cart', timestampOffsetSec: 90, meta: { productId: 'p31', price: 34 } },
      { id: eid(), type: 'begin_checkout', timestampOffsetSec: 140 },
      { id: eid(), type: 'abandon_checkout', timestampOffsetSec: 210 },
    ],
  },
  {
    id: 'sess_005',
    label: 'Repeat customer, fast checkout',
    profile: { isReturning: true, pastPurchaseCount: 5, daysSinceLastPurchase: 21 },
    events: [
      { id: eid(), type: 'return_visit', timestampOffsetSec: 0 },
      { id: eid(), type: 'product_view', timestampOffsetSec: 15, meta: { productId: 'p40', productName: 'Refill Pods (3-pack)' } },
      { id: eid(), type: 'add_to_cart', timestampOffsetSec: 35, meta: { productId: 'p40', price: 18 } },
      { id: eid(), type: 'begin_checkout', timestampOffsetSec: 60 },
      { id: eid(), type: 'purchase', timestampOffsetSec: 95 },
    ],
  },
  {
    id: 'sess_006',
    label: 'Idle browse, no direction',
    profile: { isReturning: false, pastPurchaseCount: 0 },
    events: [
      { id: eid(), type: 'page_view', timestampOffsetSec: 0 },
      { id: eid(), type: 'page_view', timestampOffsetSec: 25 },
    ],
  },
];

export function freshEventId() {
  return eid();
}

export function emptySession(label = 'New session'): ShopperSession {
  return {
    id: `sess_custom_${Date.now().toString(36)}`,
    label,
    profile: { isReturning: false, pastPurchaseCount: 0 },
    events: [],
  };
}
