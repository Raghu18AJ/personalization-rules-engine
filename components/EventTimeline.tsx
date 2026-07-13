'use client';

import { ShopperEvent } from '@/lib/types';

const EVENT_ICONS: Record<string, string> = {
  page_view: '·',
  collection_view: '·',
  search: '?',
  product_view: '○',
  compare_products: '⇄',
  read_reviews: '★',
  add_to_cart: '+',
  remove_from_cart: '−',
  begin_checkout: '→',
  abandon_checkout: '×',
  purchase: '✓',
  view_discount_page: '%',
  apply_discount_code: '%',
  discount_code_failed: '!',
  return_visit: '↺',
};

function formatEventLabel(e: ShopperEvent): string {
  switch (e.type) {
    case 'product_view':
      return `Viewed ${e.meta?.productName || 'product'}`;
    case 'add_to_cart':
      return `Added to cart${e.meta?.price ? ` ($${e.meta.price})` : ''}`;
    case 'remove_from_cart':
      return 'Removed from cart';
    case 'search':
      return `Searched "${e.meta?.query || ''}"`;
    case 'apply_discount_code':
      return `Applied code ${e.meta?.discountCode || ''}`;
    case 'discount_code_failed':
      return `Code failed: ${e.meta?.discountCode || ''}`;
    default:
      return e.type.replace(/_/g, ' ');
  }
}

export function EventTimeline({
  events,
  onRemove,
}: {
  events: ShopperEvent[];
  onRemove: (id: string) => void;
}) {
  if (events.length === 0) {
    return (
      <div className="border border-dashed border-ink-border rounded-lg py-8 text-center">
        <p className="text-sm text-text-faint">No events yet — add some from the palette above.</p>
      </div>
    );
  }

  return (
    <ol className="space-y-1">
      {events.map((e, i) => (
        <li
          key={e.id}
          className="group flex items-center gap-3 px-3 py-2 rounded-md hover:bg-ink-raised transition-colors"
        >
          <span className="font-mono text-xs text-text-faint w-10 shrink-0 tabular-nums">
            {String(e.timestampOffsetSec).padStart(3, '0')}s
          </span>
          <span className="font-mono text-sm text-state-browser w-4 text-center shrink-0">
            {EVENT_ICONS[e.type] || '·'}
          </span>
          <span className="text-sm text-text-primary flex-1">{formatEventLabel(e)}</span>
          <button
            onClick={() => onRemove(e.id)}
            className="focus-ring opacity-0 group-hover:opacity-100 text-text-faint hover:text-state-discount text-xs px-2 transition-opacity"
            aria-label="Remove event"
          >
            remove
          </button>
        </li>
      ))}
    </ol>
  );
}
