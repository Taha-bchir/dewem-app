'use client';

import { useState } from 'react';
import {
  DitherText,
  TickDial,
  type TickDialOption,
} from '@/components/precision-motion';

export type FeaturePreset = TickDialOption & {
  eyebrow: string;
  headline: string;
  summary: string;
  metrics: readonly { label: string; value: string }[];
};

export function FeaturePresetDial({
  presets,
  ariaLabel,
}: {
  presets: readonly FeaturePreset[];
  ariaLabel: string;
}) {
  const [selectedId, setSelectedId] = useState<string>(presets[0]?.id ?? '');
  const active =
    presets.find((preset) => preset.id === selectedId) ?? presets[0];

  if (!active) {
    return null;
  }

  return (
    <section className="space-y-0">
      <TickDial
        options={presets}
        value={active.id}
        onChange={setSelectedId}
        ariaLabel={ariaLabel}
      />

      <div
        key={active.id}
        className="animate-precision-enter border-border bg-card relative grid overflow-hidden border-x border-b p-6 sm:p-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-8"
      >
        <div
          aria-hidden="true"
          className="bg-primary/20 animate-scan-sweep pointer-events-none absolute inset-x-0 top-0 h-14 blur-md"
        />
        <div className="space-y-2.5">
          <p className="text-primary font-mono text-[11px] font-semibold uppercase tracking-[0.16em]">
            <DitherText
              text={active.eyebrow}
              scrambleKey={active.id}
              durationMs={420}
            />
          </p>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            <DitherText
              text={active.headline}
              scrambleKey={active.id}
              durationMs={480}
            />
          </h2>
          <p className="text-muted-foreground max-w-xl text-sm leading-6">
            {active.summary}
          </p>
        </div>

        <div className="border-border bg-border mt-6 grid grid-cols-2 gap-px border lg:mt-0">
          {active.metrics.map((metric) => (
            <div key={metric.label} className="bg-card p-3.5">
              <p className="text-muted-foreground font-mono text-[10px] uppercase tracking-[0.12em]">
                {metric.label}
              </p>
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums">
                <DitherText
                  text={metric.value}
                  scrambleKey={`${active.id}-${metric.label}`}
                  durationMs={420}
                />
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
