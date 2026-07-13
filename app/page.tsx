'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ShopperSession,
  ShopperEvent,
  EventType,
  ClassificationResult,
  STATE_LABELS,
  STATE_COLORS,
} from '@/lib/types';
import { SAMPLE_SESSIONS, emptySession, freshEventId } from '@/lib/mockSessions';
import { EventPalette } from '@/components/EventPalette';
import { EventTimeline } from '@/components/EventTimeline';
import { SignalMeters } from '@/components/SignalMeters';
import { ProfileControls } from '@/components/ProfileControls';

export default function Home() {
  const [session, setSession] = useState<ShopperSession>(SAMPLE_SESSIONS[1]);
  const [result, setResult] = useState<ClassificationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const classify = useCallback(async (s: ShopperSession, enrich: boolean) => {
    setLoading(true);
    try {
      const res = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session: s, enrich }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Classification failed');
      setResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setEnriching(false);
    }
  }, []);

  // Debounced live re-classification whenever the session changes.
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => classify(session, false), 250);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  function addEvent(type: EventType, meta?: Record<string, any>) {
    const lastOffset = session.events.length
      ? Math.max(...session.events.map((e) => e.timestampOffsetSec))
      : 0;
    const newEvent: ShopperEvent = {
      id: freshEventId(),
      type,
      timestampOffsetSec: lastOffset + 15 + Math.floor(Math.random() * 20),
      meta,
    };
    setSession((s) => ({ ...s, events: [...s.events, newEvent] }));
  }

  function removeEvent(id: string) {
    setSession((s) => ({ ...s, events: s.events.filter((e) => e.id !== id) }));
  }

  function loadSample(s: ShopperSession) {
    setSession({ ...s, events: [...s.events] });
  }

  function startFresh() {
    setSession(emptySession('Custom session'));
  }

  return (
    <main className="min-h-screen">
      <header className="border-b border-ink-border">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-state-loyal mb-1">
              Personalization Rules Engine
            </div>
            <h1 className="font-display text-2xl font-medium tracking-tight">Signal</h1>
          </div>
          <div className="text-right">
            <div className="font-mono text-xs text-text-faint">session</div>
            <div className="font-mono text-sm text-text-muted">{session.id}</div>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Left: session builder */}
        <section className="lg:col-span-3 space-y-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-sm font-medium text-text-muted uppercase tracking-wide">
                Sample sessions
              </h2>
              <button
                onClick={startFresh}
                className="focus-ring text-xs font-mono text-text-faint hover:text-text-primary transition-colors"
              >
                + start blank session
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_SESSIONS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => loadSample(s)}
                  className={`focus-ring px-3 py-1.5 text-xs rounded-full border transition-colors ${
                    session.id === s.id
                      ? 'border-state-browser bg-state-browser/10 text-text-primary'
                      : 'border-ink-border text-text-muted hover:border-text-faint'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-ink-panel border border-ink-border rounded-xl p-5">
            <h2 className="font-display text-sm font-medium text-text-muted uppercase tracking-wide mb-3">
              Shopper profile
            </h2>
            <ProfileControls profile={session.profile} onChange={(p) => setSession((s) => ({ ...s, profile: p }))} />
          </div>

          <div className="bg-ink-panel border border-ink-border rounded-xl p-5">
            <h2 className="font-display text-sm font-medium text-text-muted uppercase tracking-wide mb-3">
              Add events
            </h2>
            <EventPalette onAdd={addEvent} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-sm font-medium text-text-muted uppercase tracking-wide">
                Event timeline
              </h2>
              <span className="font-mono text-xs text-text-faint">{session.events.length} events</span>
            </div>
            <EventTimeline events={session.events} onRemove={removeEvent} />
          </div>
        </section>

        {/* Right: live classification result */}
        <section className="lg:col-span-2">
          <div className="lg:sticky lg:top-8 space-y-5">
            <div className="bg-ink-panel border border-ink-border rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-sm font-medium text-text-muted uppercase tracking-wide">
                  Classification
                </h2>
                <span
                  className={`font-mono text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full border transition-opacity ${
                    loading ? 'opacity-100' : 'opacity-0'
                  } border-ink-border text-text-faint`}
                >
                  recomputing…
                </span>
              </div>

              {result && (
                <>
                  <div className="mb-5">
                    <div
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border"
                      style={{
                        borderColor: STATE_COLORS[result.state],
                        backgroundColor: `${STATE_COLORS[result.state]}1A`,
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: STATE_COLORS[result.state] }}
                      />
                      <span className="font-display font-medium text-sm">{STATE_LABELS[result.state]}</span>
                      <span className="font-mono text-xs text-text-muted">
                        {Math.round(result.confidence * 100)}% confidence
                      </span>
                    </div>
                  </div>

                  <SignalMeters scores={result.scores} winner={result.state} />

                  <div className="mt-5 pt-5 border-t border-ink-border">
                    <h3 className="font-mono text-[11px] uppercase tracking-wider text-text-faint mb-2">
                      Evidence
                    </h3>
                    <ul className="space-y-1.5">
                      {result.evidence.map((e, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-text-muted">
                          <span className="text-text-faint mt-0.5 font-mono text-xs shrink-0">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          {e.label}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {result.narrative && (
                    <div className="mt-5 pt-5 border-t border-ink-border">
                      <h3 className="font-mono text-[11px] uppercase tracking-wider text-text-faint mb-2">
                        Narrative
                      </h3>
                      <p className="text-sm text-text-primary leading-relaxed">{result.narrative}</p>
                    </div>
                  )}

                  <div className="mt-5 pt-5 border-t border-ink-border">
                    <h3 className="font-mono text-[11px] uppercase tracking-wider text-text-faint mb-2">
                      Recommended action
                    </h3>
                    <p className="text-sm text-text-primary leading-relaxed mb-2">
                      {result.recommendedAction.nudge}
                    </p>
                    <p className="text-xs text-text-faint leading-relaxed">
                      {result.recommendedAction.rationale}
                    </p>
                  </div>

                  <div className="mt-5 pt-5 border-t border-ink-border flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-wide text-text-faint">
                      {result.generatedBy === 'rules+llm' ? 'Enriched by Claude' : 'Rules engine only'}
                    </span>
                    <button
                      onClick={() => {
                        setEnriching(true);
                        classify(session, true);
                      }}
                      disabled={enriching}
                      className="focus-ring text-xs font-mono px-3 py-1.5 rounded-md border border-ink-border hover:border-state-loyal/60 text-text-muted hover:text-text-primary transition-colors disabled:opacity-50"
                    >
                      {enriching ? 'Asking Claude…' : 'Refine with Claude →'}
                    </button>
                  </div>
                </>
              )}
            </div>

            <p className="text-xs text-text-faint leading-relaxed px-1">
              Classification runs on deterministic rules against the event stream — instant, reproducible,
              cheap to run on every session. Claude is used only to turn the evidence into ready-to-ship
              narrative and nudge copy, on demand.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
