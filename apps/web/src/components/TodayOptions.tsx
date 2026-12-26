'use client';

import { useState, useTransition } from 'react';
import { useToast } from './Toast';
import { setSessionType } from '@/lib/actions';
import type { SessionAlternative, SessionType } from '@/lib/engine-bridge';

/**
 * What else Seth could do today.
 *
 * The engine has always ranked every bucket -- lift, the three cardio
 * flavours, knee work, yoga -- and scored each one against the ledger, the
 * week's deficits, readiness and his injuries. Until now the app showed only
 * the winner, so the reasoning was invisible and the answer was take-it-or-
 * leave-it.
 *
 * This is that ranking, made tappable. One decision is still the default: open
 * the app, hit Start. But if he knows something the engine does not -- his
 * shoulder is cranky, he only has the bike, he wants to run -- the next-best
 * option is one tap away WITH the reason it was not chosen, so he is overriding
 * a stated argument rather than guessing.
 *
 * Ruled-out buckets stay on the list, greyed, with what would unblock them.
 * An option that silently never appears teaches him nothing; "no sprinting
 * until you clear the sesamoid" tells him exactly where to go.
 */

const BUCKET: Record<SessionType, { label: string; blurb: string; tone: string }> = {
  strength: { label: 'Lift', blurb: 'Weights', tone: 'var(--accent)' },
  kot: { label: 'Knees Over Toes', blurb: 'Knee ability', tone: '#2F6F5B' },
  power: { label: 'Power', blurb: 'Jumps & throws', tone: '#B4322A' },
  sprint: { label: 'Sprints', blurb: 'Top-end speed', tone: '#B4322A' },
  vo2: { label: 'Intervals', blurb: 'Hard cardio', tone: '#3E6E8E' },
  zone2: { label: 'Zone 2', blurb: 'Easy distance', tone: '#3E6E8E' },
  mobility: { label: 'Restoration', blurb: 'Yoga & mobility', tone: '#2F6F5B' },
  recovery: { label: 'Recovery', blurb: 'Walk & breathe', tone: '#8A8F84' },
  external: { label: 'Something else', blurb: 'Logged by hand', tone: '#8A8F84' },
};

export default function TodayOptions({
  alternatives,
  current,
  forced,
}: {
  alternatives: SessionAlternative[];
  current: SessionType;
  forced: boolean;
}) {
  const toast = useToast();
  const [, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<SessionType | null>(null);

  // Ruled-out options go last whatever they scored, so the tappable ones are
  // all reachable without scrolling past a wall of greyed rows.
  const rows = [...alternatives].sort((a, b) =>
    a.available === b.available ? b.score - a.score : a.available ? -1 : 1,
  );
  if (rows.length === 0) return null;

  const choose = (type: SessionType | null) => {
    setPending(type ?? current);
    start(async () => {
      await setSessionType(type ?? undefined);
      setPending(null);
      setOpen(false);
      toast(type ? `Switched to ${BUCKET[type]?.label ?? type}.` : 'Back to the recommendation.', 'good');
    });
  };

  return (
    <section className="card p-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="tap flex w-full items-center justify-between"
        aria-expanded={open}
      >
        <span className="label">{forced ? 'You picked this' : 'Or do something else'}</span>
        <span className="text-xs font-semibold" style={{ color: 'var(--ink-2)' }}>
          {open ? 'Hide' : `${rows.filter((r) => r.available).length} options`}
        </span>
      </button>

      {forced && !open && (
        <p className="mt-2 text-xs" style={{ color: 'var(--ink-3)' }}>
          The engine would have picked something else today.{' '}
          <button type="button" className="underline" onClick={() => choose(null)}>
            Use its pick
          </button>
        </p>
      )}

      {open && (
        <ul className="mt-3 space-y-2">
          {forced && (
            <li>
              <button
                type="button"
                onClick={() => choose(null)}
                className="tap w-full rounded-xl px-3 py-2.5 text-left"
                style={{ background: 'var(--surface-2)' }}
              >
                <span className="text-sm font-semibold">Back to the recommendation</span>
                <span className="mt-0.5 block text-xs" style={{ color: 'var(--ink-3)' }}>
                  Let the engine choose again.
                </span>
              </button>
            </li>
          )}

          {rows.map((alt) => {
            const meta = BUCKET[alt.type] ?? { label: alt.type, blurb: '', tone: 'var(--ink-3)' };
            const busy = pending === alt.type;
            return (
              <li key={alt.type}>
                <button
                  type="button"
                  disabled={!alt.available || busy}
                  onClick={() => choose(alt.type)}
                  className="tap w-full rounded-xl px-3 py-2.5 text-left disabled:cursor-not-allowed"
                  style={{
                    background: 'var(--surface-2)',
                    opacity: alt.available ? 1 : 0.55,
                  }}
                >
                  <span className="flex items-baseline gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-block h-2 w-2 shrink-0 rounded-full"
                      style={{ background: alt.available ? meta.tone : 'var(--ink-3)' }}
                    />
                    <span className="text-sm font-semibold">{meta.label}</span>
                    {meta.blurb && (
                      <span className="text-[0.6875rem]" style={{ color: 'var(--ink-3)' }}>
                        {meta.blurb}
                      </span>
                    )}
                    {!alt.available && (
                      <span className="ml-auto text-[0.625rem] font-semibold uppercase tracking-wide" style={{ color: 'var(--ink-3)' }}>
                        Not today
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block text-xs" style={{ color: 'var(--ink-2)' }}>
                    {busy ? 'Re-planning…' : alt.note}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
