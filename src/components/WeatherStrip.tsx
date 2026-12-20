import { useEffect, useState } from 'react';
import { CloudSnow, ExternalLink, ThermometerSnowflake, Wind } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import type { CityWeatherRecord, WeatherResponse } from '../types.ts';

interface WeatherStripProps {
  onSelectCity?: (state: string, city: string) => void;
  selectedCity?: string;
  compact?: boolean;
}

function riskSurface(level: CityWeatherRecord['riskLevel']): string {
  if (level === 'cold_wave') return 'border-[#416F9D] bg-[#DCEEFF]/90 text-[#183451]';
  if (level === 'chilly') return 'border-[#A9CBE8] bg-[#EEF6FC] text-[#183451]';
  if (level === 'cool') return 'border-[#DCDCF5] bg-[#F7FAFD] text-[#183451]';
  return 'border-[#DCE3EA] bg-white text-[#183451]';
}

export function WeatherStrip({ onSelectCity, selectedCity, compact = false }: WeatherStripProps) {
  const [data, setData] = useState<WeatherResponse | null>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    let active = true;
    apiRequest<WeatherResponse>('/api/weather')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Weather unavailable');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (error && !data) {
    return (
      <div className="rounded-xl border border-[#DCE3EA] bg-white px-4 py-3 text-xs text-[#34495E]">
        Live Open-Meteo temperature forecast is temporarily unreachable. Shelter directory remains available.
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-[#DCE3EA] bg-white/80 px-4 py-3 text-xs text-[#416F9D]">
        Loading live night temperatures across India…
      </div>
    );
  }

  const coldWaveCities = data.cities.filter(
    (c) => c.riskLevel === 'cold_wave' || c.riskLevel === 'chilly'
  );

  return (
    <section className={compact ? '' : 'mx-auto max-w-6xl px-4 pt-12 sm:px-6 lg:px-8'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ThermometerSnowflake className="h-4 w-4 text-[#416F9D]" />
          <h2 className="font-display text-2xl font-semibold text-[#183451]">
            Live Night Temperatures & Cold-Wave Check
          </h2>
        </div>
        <a
          href={data.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#416F9D] hover:text-[#183451]"
        >
          <span>Live data: {data.sourceName}</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {coldWaveCities.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#A9CBE8] bg-[#DCEEFF]/70 px-4 py-2.5 text-xs text-[#183451]">
          <CloudSnow className="h-4 w-4 shrink-0 text-[#416F9D]" />
          <span>
            <strong>Cold-night watch tonight:</strong>{' '}
            {coldWaveCities
              .map(
                (c) =>
                  `${c.city} (${
                    c.tonightMinTempC !== null ? `${Math.round(c.tonightMinTempC)}°C` : '—'
                  } low · ${c.riskLabel})`
              )
              .join(' · ')}
          </span>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {data.cities.map((c) => {
          const active = selectedCity === c.city;
          return (
            <button
              key={c.city}
              type="button"
              onClick={() => onSelectCity?.(c.state, c.city)}
              className={`cursor-pointer rounded-xl border p-3 text-left transition-all hover:border-[#416F9D] hover:shadow-sm ${riskSurface(
                c.riskLevel
              )} ${active ? 'ring-2 ring-[#416F9D]' : ''}`}
            >
              <p className="truncate text-xs font-semibold text-[#183451]">{c.city}</p>
              <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#183451]">
                {c.tonightMinTempC !== null ? `${Math.round(c.tonightMinTempC)}°C` : '—'}
              </p>
              <p className="text-[11px] text-[#34495E]">
                {c.riskLevel === 'unavailable'
                  ? c.riskLabel
                    : `Low · ${c.riskLabel}`}
              </p>
              {c.windKmh !== null && (
                <p className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] tabular-nums text-[#416F9D]">
                  <Wind className="h-2.5 w-2.5" />
                  {Math.round(c.windKmh)} km/h
                </p>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
