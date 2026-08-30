'use client';

import React, { useState } from 'react';

interface SimulatorConfig {
  enabled: boolean;
  requestsPerSecond: number;
  errorRatePercentage: number;
  spikeProbability: number;
  baseLatencyMs: number;
}

interface ChaosControlCardProps {
  initialConfig?: SimulatorConfig;
  onConfigChange?: () => void;
}

export function ChaosControlCard({ initialConfig, onConfigChange }: ChaosControlCardProps) {
  const [config, setConfig] = useState<SimulatorConfig>(
    initialConfig || {
      enabled: true,
      requestsPerSecond: 8,
      errorRatePercentage: 2,
      spikeProbability: 0.08,
      baseLatencyMs: 25,
    }
  );

  const [, setIsUpdating] = useState(false);

  const updateConfig = async (newConfig: Partial<SimulatorConfig>) => {
    const updated = { ...config, ...newConfig };
    setConfig(updated);
    setIsUpdating(true);

    try {
      await fetch('/api/simulator/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      if (onConfigChange) onConfigChange();
    } catch (err) {
      console.error('Failed to update chaos config', err);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-6 shadow-sm">
      <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
        <div>
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <span>⚡</span> Chaos & Traffic Controller
          </h2>
          <p className="text-xs text-neutral-400">
            Dynamically inject latency spikes and errors to test system resilience
          </p>
        </div>

        <button
          onClick={() => updateConfig({ enabled: !config.enabled })}
          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition flex items-center gap-2 ${
            config.enabled
              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30'
              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${config.enabled ? 'bg-rose-400 animate-pulse' : 'bg-emerald-400'}`}
          />
          {config.enabled ? 'Pause Traffic' : 'Resume Traffic'}
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* 1. Requests Per Second */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <label htmlFor="rps-range" className="text-neutral-400 font-medium">
              Traffic (RPS)
            </label>
            <span className="font-mono text-neutral-200">{config.requestsPerSecond} req/s</span>
          </div>
          <input
            id="rps-range"
            type="range"
            min="1"
            max="40"
            value={config.requestsPerSecond}
            onChange={(e) => updateConfig({ requestsPerSecond: Number(e.target.value) })}
            className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
          />
        </div>

        {/* 2. Injected Error Rate */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <label htmlFor="error-range" className="text-neutral-400 font-medium">
              Injected Error 5xx
            </label>
            <span
              className={`font-mono ${config.errorRatePercentage > 10 ? 'text-rose-400' : 'text-neutral-200'}`}
            >
              {config.errorRatePercentage}%
            </span>
          </div>
          <input
            id="error-range"
            type="range"
            min="0"
            max="50"
            step="1"
            value={config.errorRatePercentage}
            onChange={(e) => updateConfig({ errorRatePercentage: Number(e.target.value) })}
            className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
          />
        </div>

        {/* 3. Base Latency */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <label htmlFor="base-latency-range" className="text-neutral-400 font-medium">
              Base Latency
            </label>
            <span className="font-mono text-neutral-200">{config.baseLatencyMs} ms</span>
          </div>
          <input
            id="base-latency-range"
            type="range"
            min="10"
            max="300"
            step="5"
            value={config.baseLatencyMs}
            onChange={(e) => updateConfig({ baseLatencyMs: Number(e.target.value) })}
            className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          />
        </div>

        {/* 4. Spike Probability */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <label htmlFor="spike-probability-range" className="text-neutral-400 font-medium">
              Spike Probability
            </label>
            <span className="font-mono text-neutral-200">
              {Math.round(config.spikeProbability * 100)}%
            </span>
          </div>
          <input
            id="spike-probability-range"
            type="range"
            min="0"
            max="0.5"
            step="0.02"
            value={config.spikeProbability}
            onChange={(e) => updateConfig({ spikeProbability: Number(e.target.value) })}
            className="w-full h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
          />
        </div>
      </div>

      {/* Preset Quick Actions */}
      <div className="mt-5 flex flex-wrap items-center gap-2 pt-4 border-t border-neutral-800/80">
        <span className="text-[11px] text-neutral-500 uppercase tracking-wider font-semibold mr-1">
          Preset Scenarios:
        </span>
        <button
          onClick={() =>
            updateConfig({
              requestsPerSecond: 5,
              errorRatePercentage: 0,
              spikeProbability: 0.02,
              baseLatencyMs: 15,
            })
          }
          className="rounded bg-neutral-800 px-2.5 py-1 text-xs text-neutral-300 hover:bg-neutral-700 transition"
        >
          🌿 Healthy Baseline
        </button>
        <button
          onClick={() =>
            updateConfig({
              requestsPerSecond: 25,
              errorRatePercentage: 1,
              spikeProbability: 0.15,
              baseLatencyMs: 80,
            })
          }
          className="rounded bg-neutral-800 px-2.5 py-1 text-xs text-amber-300 hover:bg-neutral-700 transition"
        >
          ⚡ High Load Spike
        </button>
        <button
          onClick={() =>
            updateConfig({
              requestsPerSecond: 15,
              errorRatePercentage: 30,
              spikeProbability: 0.35,
              baseLatencyMs: 200,
            })
          }
          className="rounded bg-rose-950/40 border border-rose-900/60 px-2.5 py-1 text-xs text-rose-300 hover:bg-rose-900/50 transition"
        >
          🔥 Outage Simulation
        </button>
      </div>
    </div>
  );
}
