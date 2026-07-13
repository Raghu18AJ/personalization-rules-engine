'use client';

import { ShopperProfile } from '@/lib/types';

export function ProfileControls({
  profile,
  onChange,
}: {
  profile: ShopperProfile;
  onChange: (p: ShopperProfile) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs">
      <label className="flex items-center gap-2 text-text-muted">
        <input
          type="checkbox"
          checked={profile.isReturning}
          onChange={(e) => onChange({ ...profile, isReturning: e.target.checked })}
          className="accent-state-loyal"
        />
        Returning visitor
      </label>
      <label className="flex items-center gap-2 text-text-muted">
        Past purchases
        <input
          type="number"
          min={0}
          max={50}
          value={profile.pastPurchaseCount}
          onChange={(e) => onChange({ ...profile, pastPurchaseCount: Number(e.target.value) })}
          className="focus-ring w-14 bg-ink-raised border border-ink-border rounded px-2 py-1 text-text-primary font-mono"
        />
      </label>
      <label className="flex items-center gap-2 text-text-muted">
        Days since last purchase
        <input
          type="number"
          min={0}
          value={profile.daysSinceLastPurchase ?? ''}
          placeholder="—"
          onChange={(e) =>
            onChange({
              ...profile,
              daysSinceLastPurchase: e.target.value === '' ? undefined : Number(e.target.value),
            })
          }
          className="focus-ring w-16 bg-ink-raised border border-ink-border rounded px-2 py-1 text-text-primary font-mono"
        />
      </label>
    </div>
  );
}
