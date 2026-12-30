'use client';

import { useTransition, useState } from 'react';
import { useToast } from './Toast';
import { setVo2Protocol } from '@/lib/actions';
import type { ProtocolOption } from '@/lib/engine-bridge';

/**
 * Which shape of hard cardio today's VO2 session takes.
 *
 * The engine has always held three interval protocols and picked between them
 * on time budget alone -- `protocolId` was a parameter nothing ever passed. So
 * the Norwegian 4x4, the single highest-leverage session in the whole app, was
 * reachable only by happening to have 35 free minutes.
 *
 * The 4x4 leads because RESEARCH 6.1 makes it the default dose. Seth's own
 * 10/20 bike protocol is on the list because he does it, and is labelled as
 * his rather than quietly ranked beside the research-backed three.
 */
export default function ProtocolOptions({
  options,
  forced,
}: {
  options: ProtocolOption[];
  /** True when Seth overrode the engine, so the "use the default" way back is shown. */
  forced: boolean;
}) {
  const toast = useToast();
  const [, start] = useTransition();
  const [pending, setPending] = useState<string | null>(null);

  if (options.length === 0) return null;

  const choose = (id: string | null) => {
    setPending(id ?? 'auto');
    start(async () => {
      await setVo2Protocol(id ?? undefined);
      setPending(null);
      toast(id ? 'Protocol set for today.' : 'Back to the recommendation.', 'good');
    });
  };

  return (
    <section className="card p-4">
      <div className="flex items-baseline justify-between">
        <span className="label">Interval protocol</span>
        {forced && (
          <button type="button" className="text-xs font-semibold underline" onClick={() => choose(null)}>
            Use the default
          </button>
        )}
      </div>

      <ul className="mt-3 space-y-2">
        {options.map((o) => {
          const active = o.selected;
          const busy = pending === o.id;
          return (
            <li key={o.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => choose(o.id)}
                aria-pressed={active}
                className="tap w-full rounded-xl px-3 py-2.5 text-left"
                style={{
                  background: active ? 'var(--accent-soft, var(--surface-2))' : 'var(--surface-2)',
                  boxShadow: active ? 'inset 0 0 0 2px var(--accent)' : 'none',
                }}
              >
                <span className="flex items-baseline gap-2">
                  <span className="text-sm font-semibold">{o.label}</span>
                  <span className="text-[0.6875rem]" style={{ color: 'var(--ink-3)' }}>
                    ~{o.minutes} min
                  </span>
                  {!o.evidence_backed && (
                    <span
                      className="ml-auto text-[0.625rem] font-semibold uppercase tracking-wide"
                      style={{ color: 'var(--ink-3)' }}
                    >
                      Yours
                    </span>
                  )}
                </span>
                <span className="mt-1 block text-xs" style={{ color: 'var(--ink-2)' }}>
                  {busy ? 'Re-planning…' : o.detail}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
