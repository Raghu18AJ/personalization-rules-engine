'use client';

import { EventType } from '@/lib/types';

interface EventDef {
  type: EventType;
  label: string;
  meta?: Record<string, any>;
}

const GROUPS: { title: string; events: EventDef[] }[] = [
  {
    title: 'Browsing',
    events: [
      { type: 'page_view', label: '+ Page view' },
      { type: 'collection_view', label: '+ Collection view' },
      { type: 'search', label: '+ Search', meta: { query: 'wool coat' } },
      { type: 'product_view', label: '+ Product view', meta: { productId: 'p_new', productName: 'New Product' } },
    ],
  },
  {
    title: 'Evaluating',
    events: [
      { type: 'compare_products', label: '+ Compare products' },
      { type: 'read_reviews', label: '+ Read reviews' },
    ],
  },
  {
    title: 'Cart & checkout',
    events: [
      { type: 'add_to_cart', label: '+ Add to cart', meta: { productId: 'p_new', price: 60 } },
      { type: 'remove_from_cart', label: '+ Remove from cart' },
      { type: 'begin_checkout', label: '+ Begin checkout' },
      { type: 'abandon_checkout', label: '+ Abandon checkout' },
      { type: 'purchase', label: '+ Purchase' },
    ],
  },
  {
    title: 'Discount signals',
    events: [
      { type: 'view_discount_page', label: '+ View discount page' },
      { type: 'apply_discount_code', label: '+ Apply code (success)', meta: { discountCode: 'SAVE10' } },
      { type: 'discount_code_failed', label: '+ Apply code (failed)', meta: { discountCode: 'EXPIRED5' } },
    ],
  },
];

export function EventPalette({ onAdd }: { onAdd: (type: EventType, meta?: Record<string, any>) => void }) {
  return (
    <div className="space-y-4">
      {GROUPS.map((group) => (
        <div key={group.title}>
          <div className="font-mono text-[11px] uppercase tracking-wider text-text-faint mb-2">
            {group.title}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {group.events.map((ev) => (
              <button
                key={ev.type}
                onClick={() => onAdd(ev.type, ev.meta)}
                className="focus-ring px-2.5 py-1.5 text-xs rounded-md border border-ink-border bg-ink-panel hover:bg-ink-raised hover:border-state-browser/50 transition-colors text-text-primary"
              >
                {ev.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
