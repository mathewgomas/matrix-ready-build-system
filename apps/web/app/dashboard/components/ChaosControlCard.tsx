'use client';

import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

export interface ChaosSettings {
  trafficRps: number;
  errorRatePercent: number;
  baseLatencyMs: number;
  spikeProbabilityPercent: number;
  isPaused: boolean;
}

export interface ChaosControlCardProps {
  onConfigChange?: () => void | Promise<void>;
  onSettingsChange?: (settings: ChaosSettings) => void;
}

export function ChaosControlCard({ onConfigChange, onSettingsChange }: ChaosControlCardProps) {
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const { token } = useAuth();

  const isPro = Boolean(token);
  // Symmetrically false on SSR and initial client hydration frame
  const canControl = mounted && isPro;

  const [settings, setSettings] = useState<ChaosSettings>({
    trafficRps: 8,
    errorRatePercent: 2,
    baseLatencyMs: 25,
    spikeProbabilityPercent: 8,
    isPaused: false,
  });

  const updateSetting = <K extends keyof ChaosSettings>(key: K, value: ChaosSettings[K]) => {
    if (!canControl) return;
    const next = { ...settings, [key]: value };
    setSettings(next);
    onSettingsChange?.(next);
    void onConfigChange?.();
  };

  const setPreset = (preset: 'HEALTHY' | 'SPIKE' | 'OUTAGE') => {
    if (!canControl) return;
    let next: ChaosSettings;
    if (preset === 'HEALTHY') {
      next = {
        trafficRps: 10,
        errorRatePercent: 0,
        baseLatencyMs: 20,
        spikeProbabilityPercent: 0,
        isPaused: false,
      };
    } else if (preset === 'SPIKE') {
      next = {
        trafficRps: 60,
        errorRatePercent: 8,
        baseLatencyMs: 80,
        spikeProbabilityPercent: 35,
        isPaused: false,
      };
    } else {
      next = {
        trafficRps: 2,
        errorRatePercent: 65,
        baseLatencyMs: 450,
        spikeProbabilityPercent: 80,
        isPaused: false,
      };
    }
    setSettings(next);
    onSettingsChange?.(next);
    void onConfigChange?.();
  };

  return (
    <div
      data-testid="chaos-control-card"
      className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur-sm relative overflow-hidden"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold text-sm">
            ⚡
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-slate-100 text-sm">Chaos & Traffic Controller</h3>
              {mounted && !isPro && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  PRO ONLY
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Dynamically inject latency spikes and errors to test system resilience
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={!canControl}
          onClick={() => updateSetting('isPaused', !settings.isPaused)}
          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition flex items-center gap-2 ${
            !canControl
              ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
              : settings.isPaused
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30'
          }`}
        >
          {settings.isPaused ? 'Resume Traffic' : 'Pause Traffic'}
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80">
          <span className="text-[11px] text-slate-400 block mb-1">Traffic (RPS)</span>
          <span className="text-sm font-bold text-slate-200">{settings.trafficRps} req/s</span>
        </div>
        <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80">
          <span className="text-[11px] text-slate-400 block mb-1">Injected Error 5xx</span>
          <span className="text-sm font-bold text-slate-200">{settings.errorRatePercent}%</span>
        </div>
        <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80">
          <span className="text-[11px] text-slate-400 block mb-1">Base Latency</span>
          <span className="text-sm font-bold text-slate-200">{settings.baseLatencyMs} ms</span>
        </div>
        <div className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/80">
          <span className="text-[11px] text-slate-400 block mb-1">Spike Probability</span>
          <span className="text-sm font-bold text-slate-200">
            {settings.spikeProbabilityPercent}%
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2 border-t border-slate-800/60">
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Preset Scenarios:
        </span>
        <button
          type="button"
          disabled={!canControl}
          onClick={() => setPreset('HEALTHY')}
          className={`px-2.5 py-1 rounded text-xs transition border ${
            !canControl
              ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
          }`}
        >
          🌿 Healthy Baseline
        </button>
        <button
          type="button"
          disabled={!canControl}
          onClick={() => setPreset('SPIKE')}
          className={`px-2.5 py-1 rounded text-xs transition border ${
            !canControl
              ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
          }`}
        >
          ⚡ High Load Spike
        </button>
        <button
          type="button"
          disabled={!canControl}
          onClick={() => setPreset('OUTAGE')}
          className={`px-2.5 py-1 rounded text-xs transition border ${
            !canControl
              ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
          }`}
        >
          🔥 Outage Simulation
        </button>
      </div>
    </div>
  );
}
