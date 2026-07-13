'use client';

import { StateScore, STATE_LABELS, STATE_COLORS, ShopperState } from '@/lib/types';

export function SignalMeters({ scores, winner }: { scores: StateScore[]; winner: ShopperState }) {
  return (
    <div className="space-y-3">
      {scores.map(({ state, score }) => {
        const isWinner = state === winner;
        return (
          <div key={state} className="group">
            <div className="flex items-baseline justify-between mb-1.5">
              <span
                className={`font-mono text-xs tracking-wide uppercase ${
                  isWinner ? 'text-text-primary font-medium' : 'text-text-muted'
                }`}
              >
                {STATE_LABELS[state]}
              </span>
              <span
                className="font-mono text-xs tabular-nums"
                style={{ color: isWinner ? STATE_COLORS[state] : '#565D70' }}
              >
                {Math.round(score * 100)}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-ink-raised border border-ink-border overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${Math.max(2, score * 100)}%`,
                  backgroundColor: STATE_COLORS[state],
                  opacity: isWinner ? 1 : 0.35,
                  boxShadow: isWinner ? `0 0 12px ${STATE_COLORS[state]}66` : 'none',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
