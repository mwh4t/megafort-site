import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getApiErrorMessage } from '@/utils/api-error';

import { useTheme } from '@/hooks/useTheme';
import { getGlassColors } from '@/utils/glassTheme';

import {
  routingApi,
  type RoutingAutoCountry,
  type RoutingAutoPreset,
  type RoutingMode,
  type RoutingPolicyDto,
} from './routingApi';

const DEFAULT_PRESETS: RoutingAutoPreset[] = [
  { id: 'chatgpt', label: 'ChatGPT / OpenAI', category: 'openai' },
  { id: 'claude', label: 'Claude / Anthropic', category: 'anthropic' },
  { id: 'gemini', label: 'Gemini / Google', category: 'google-gemini' },
];

const DEFAULT_COUNTRIES: RoutingAutoCountry[] = [
  { code: 'fi', label: 'Финляндия', flag: '🇫🇮' },
  { code: 'se', label: 'Швеция', flag: '🇸🇪' },
  { code: 'kz', label: 'Казахстан', flag: '🇰🇿' },
];

const MODES: Array<{ id: RoutingMode; label: string; hint: string }> = [
  { id: 'base', label: 'всё через VPN', hint: 'весь зарубежный трафик идёт через VPN' },
  {
    id: 'proxy',
    label: 'выбранное через VPN',
    hint: 'через VPN идут только указанные сервисы и домены',
  },
  {
    id: 'direct',
    label: 'выбранное напрямую',
    hint: 'указанные сервисы и домены открываются в обход VPN',
  },
];

export interface RoutingPanelProps {
  subscriptionId: number | undefined;
  showUnavailableNote?: boolean;
}

function normalizeDraft(policy: RoutingPolicyDto): RoutingPolicyDto {
  return {
    mode: policy.mode,
    presets: [...policy.presets],
    categories: [...policy.categories],
    domains: [...policy.domains],
    auto_routes: { ...policy.auto_routes },
    warp_enabled: policy.warp_enabled,
    is_base: policy.is_base,
  };
}

function samePolicy(a: RoutingPolicyDto, b: RoutingPolicyDto): boolean {
  return (
    a.mode === b.mode &&
    a.warp_enabled === b.warp_enabled &&
    JSON.stringify(a.presets) === JSON.stringify(b.presets) &&
    JSON.stringify(a.categories) === JSON.stringify(b.categories) &&
    JSON.stringify(a.domains) === JSON.stringify(b.domains) &&
    JSON.stringify(a.auto_routes) === JSON.stringify(b.auto_routes)
  );
}

export function RoutingPanel({ subscriptionId, showUnavailableNote = false }: RoutingPanelProps) {
  const { isDark } = useTheme();
  const g = getGlassColors(isDark);
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['routing', subscriptionId],
    queryFn: () => routingApi.getRouting(subscriptionId),
    retry: false,
  });

  const [target, setTarget] = useState<string>('all');
  const [draft, setDraft] = useState<RoutingPolicyDto | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const activeServerPolicy = useMemo(() => {
    if (!data) return null;
    if (target === 'all') return data.all;
    const found = data.devices.find((item) => item.key === target);
    return found ? found.policy : data.all;
  }, [data, target]);

  useEffect(() => {
    if (!data) return;
    if (target !== 'all' && !data.devices.some((item) => item.key === target)) {
      setTarget('all');
      setDraft(normalizeDraft(data.all));
      return;
    }
    if (activeServerPolicy) {
      setDraft(normalizeDraft(activeServerPolicy));
    }
  }, [data, target, activeServerPolicy]);

  const searchQuery = useQuery({
    queryKey: ['routing-search', debouncedQuery],
    queryFn: () => routingApi.search(debouncedQuery),
    enabled: Boolean(
      data?.enabled &&
        data?.eligible &&
        draft &&
        draft.mode !== 'base' &&
        debouncedQuery.length >= 2,
    ),
    retry: false,
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!draft) {
        throw new Error('policy draft is empty');
      }
      return routingApi.updateRouting(
        {
          target,
          mode: draft.mode,
          presets: draft.presets,
          categories: draft.categories,
          domains: draft.domains,
          auto_routes: draft.auto_routes,
          warp_enabled: draft.warp_enabled,
        },
        subscriptionId,
      );
    },
    onSuccess: (response) => {
      setDraft(normalizeDraft(response.policy));
      setErrorMessage(null);
      setStatusMessage('сохранено, обнови подписку в приложении');
      queryClient.invalidateQueries({ queryKey: ['routing', subscriptionId] });
      queryClient.invalidateQueries({ queryKey: ['subscription'] });
    },
    onError: (err) => {
      setStatusMessage(null);
      setErrorMessage(getApiErrorMessage(err, 'не удалось сохранить настройки'));
    },
  });

  if (isLoading) {
    if (!showUnavailableNote) return null;
    return (
      <div className="py-2 text-xs lowercase" style={{ color: g.textMuted }}>
        загрузка настроек маршрутизации...
      </div>
    );
  }

  if (isError || !data || !data.enabled || !data.eligible || !draft || !activeServerPolicy) {
    if (!showUnavailableNote) return null;
    return (
      <div className="py-2 text-xs lowercase" style={{ color: g.textMuted }}>
        настройка маршрутизации недоступна для этой подписки
      </div>
    );
  }

  const autoPresets =
    data.auto_presets && data.auto_presets.length > 0 ? data.auto_presets : DEFAULT_PRESETS;
  const autoCountries =
    data.auto_countries && data.auto_countries.length > 0 ? data.auto_countries : DEFAULT_COUNTRIES;
  const isDirty = !samePolicy(draft, activeServerPolicy);

  const pillStyle = (selected: boolean) =>
    selected
      ? {
          backgroundColor: 'rgb(var(--color-accent-500))',
          color: 'rgb(var(--color-on-accent))',
          borderColor: 'rgb(var(--color-accent-500))',
        }
      : {
          backgroundColor: g.innerBg,
          color: g.textSecondary,
          borderColor: g.innerBorder,
        };

  const addCategory = (name: string) => {
    setStatusMessage(null);
    setErrorMessage(null);
    setDraft((prev) =>
      prev && !prev.categories.includes(name)
        ? { ...prev, categories: [...prev.categories, name] }
        : prev,
    );
    setSearchInput('');
  };

  const removeCategory = (name: string) => {
    setStatusMessage(null);
    setDraft((prev) =>
      prev ? { ...prev, categories: prev.categories.filter((item) => item !== name) } : prev,
    );
  };

  const addDomain = (domain: string) => {
    setStatusMessage(null);
    setErrorMessage(null);
    setDraft((prev) =>
      prev && !prev.domains.includes(domain)
        ? { ...prev, domains: [...prev.domains, domain] }
        : prev,
    );
    setSearchInput('');
  };

  const removeDomain = (domain: string) => {
    setStatusMessage(null);
    setDraft((prev) =>
      prev ? { ...prev, domains: prev.domains.filter((item) => item !== domain) } : prev,
    );
  };

  const setAutoCountry = (presetId: string, countryCode: string | null) => {
    setStatusMessage(null);
    setDraft((prev) => {
      if (!prev) return prev;
      const next = { ...prev.auto_routes };
      if (!countryCode || next[presetId] === countryCode) {
        delete next[presetId];
      } else {
        next[presetId] = countryCode;
      }
      return { ...prev, auto_routes: next };
    });
  };

  const modeHint = MODES.find((item) => item.id === draft.mode)?.hint ?? '';

  return (
    <div data-testid="routing-panel" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold lowercase" style={{ color: g.text }}>
            маршрутизация и WARP
          </h3>
          <p className="text-xs lowercase" style={{ color: g.textMuted }}>
            правила применяются при обновлении ссылки в Happ, INCY и v2RayTun
          </p>
        </div>
      </div>

      {/* Target selector */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="цель настроек">
        <button
          type="button"
          onClick={() => {
            setStatusMessage(null);
            setErrorMessage(null);
            setTarget('all');
          }}
          className="rounded-xl border px-3 py-1.5 text-xs font-medium lowercase transition-colors"
          style={pillStyle(target === 'all')}
        >
          все устройства
        </button>
        {data.devices.map((device) => (
          <button
            key={device.key}
            type="button"
            onClick={() => {
              setStatusMessage(null);
              setErrorMessage(null);
              setTarget(device.key);
            }}
            className="rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors"
            style={pillStyle(target === device.key)}
          >
            {device.label}
          </button>
        ))}
      </div>

      {/* Routing mode */}
      <div className="space-y-2">
        <div className="text-xs font-medium lowercase" style={{ color: g.textSecondary }}>
          режим трафика
        </div>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
          {MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setStatusMessage(null);
                setDraft((prev) => (prev ? { ...prev, mode: item.id } : prev));
              }}
              className="rounded-xl border px-3 py-2 text-left text-xs font-medium lowercase transition-colors"
              style={pillStyle(draft.mode === item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] lowercase" style={{ color: g.textMuted }}>
          {modeHint}
        </p>
      </div>

      {/* v2fly search + rules */}
      {draft.mode !== 'base' && (
        <div
          className="space-y-3 rounded-2xl border p-3.5"
          style={{ backgroundColor: g.innerBg, borderColor: g.innerBorder }}
        >
          <div className="space-y-1.5">
            <label
              htmlFor="mf-routing-search"
              className="block text-xs font-medium lowercase"
              style={{ color: g.text }}
            >
              добавить сервис (v2fly) или домен
            </label>
            <input
              id="mf-routing-search"
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="например: roblox, discord или example.com"
              className="w-full rounded-xl border px-3 py-2 text-xs outline-none transition-colors"
              style={{
                backgroundColor: g.codeBg,
                borderColor: g.cardBorder,
                color: g.text,
              }}
            />
          </div>

          {debouncedQuery.length >= 2 && searchQuery.data && (
            <div className="flex flex-wrap gap-1.5">
              {searchQuery.data.categories.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => addCategory(cat.name)}
                  className="rounded-lg border px-2.5 py-1 text-[11px] transition-opacity hover:opacity-80"
                  style={{
                    borderColor: g.cardBorder,
                    backgroundColor: g.codeBg,
                    color: g.text,
                  }}
                >
                  + v2fly:{cat.name} ({cat.size})
                </button>
              ))}
              {searchQuery.data.direct_domain && (
                <button
                  type="button"
                  onClick={() => addDomain(searchQuery.data.direct_domain!)}
                  className="rounded-lg border px-2.5 py-1 text-[11px] transition-opacity hover:opacity-80"
                  style={{
                    borderColor: g.cardBorder,
                    backgroundColor: g.codeBg,
                    color: g.textSecondary,
                  }}
                >
                  + домен {searchQuery.data.direct_domain}
                </button>
              )}
              {searchQuery.data.blocked_telegram && (
                <span className="text-[11px]" style={{ color: g.textMuted }}>
                  домены Telegram нельзя добавлять в это правило
                </span>
              )}
            </div>
          )}

          {draft.categories.length > 0 || draft.domains.length > 0 || draft.presets.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {draft.categories.map((cat) => (
                <button
                  key={`cat-${cat}`}
                  type="button"
                  onClick={() => removeCategory(cat)}
                  className="rounded-lg border px-2.5 py-1 text-[11px] transition-opacity hover:opacity-75"
                  style={{
                    borderColor: g.cardBorder,
                    backgroundColor: g.codeBg,
                    color: g.text,
                  }}
                >
                  cat:{cat} ×
                </button>
              ))}
              {draft.domains.map((domain) => (
                <button
                  key={`dom-${domain}`}
                  type="button"
                  onClick={() => removeDomain(domain)}
                  className="rounded-lg border px-2.5 py-1 text-[11px] transition-opacity hover:opacity-75"
                  style={{
                    borderColor: g.cardBorder,
                    backgroundColor: g.codeBg,
                    color: g.textSecondary,
                  }}
                >
                  {domain} ×
                </button>
              ))}
              {draft.presets.map((preset) => (
                <span
                  key={`pre-${preset}`}
                  className="rounded-lg border px-2.5 py-1 text-[11px]"
                  style={{ borderColor: g.cardBorder, color: g.textMuted }}
                >
                  {preset}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] lowercase" style={{ color: g.textMuted }}>
              список пока пуст
            </p>
          )}
        </div>
      )}

      {/* Auto-route country lock */}
      <div
        className="space-y-2.5 rounded-2xl border p-3.5"
        style={{ backgroundColor: g.innerBg, borderColor: g.innerBorder }}
      >
        <div>
          <div className="text-xs font-medium lowercase" style={{ color: g.text }}>
            сервер для ресурса в «🇪🇺 ⚡ Авто»
          </div>
          <p className="text-[11px] lowercase" style={{ color: g.textMuted }}>
            фиксирует страну для выбранного сервиса при включённом режиме Авто
          </p>
        </div>

        <div className="space-y-2">
          {autoPresets.map((preset) => {
            const selectedCode = draft.auto_routes[preset.id] || '';
            return (
              <div
                key={preset.id}
                className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 first:border-t-0 first:pt-0"
                style={{ borderColor: g.innerBorder }}
              >
                <span className="text-xs" style={{ color: g.text }}>
                  {preset.label}
                </span>
                <div className="flex flex-wrap gap-1">
                  {autoCountries.map((country) => (
                    <button
                      key={`${preset.id}-${country.code}`}
                      type="button"
                      onClick={() => setAutoCountry(preset.id, country.code)}
                      className="rounded-lg border px-2 py-1 text-[11px] transition-colors"
                      style={pillStyle(selectedCode === country.code)}
                    >
                      {country.flag ? `${country.flag} ` : ''}
                      {country.code.toUpperCase()}
                    </button>
                  ))}
                  {selectedCode && (
                    <button
                      type="button"
                      onClick={() => setAutoCountry(preset.id, null)}
                      className="rounded-lg border px-2 py-1 text-[11px] lowercase"
                      style={{ borderColor: g.innerBorder, color: g.textMuted }}
                    >
                      сброс
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-subscription WARP toggle */}
      {data.warp_toggle_enabled && (
        <div
          className="flex items-center justify-between gap-3 rounded-2xl border p-3.5"
          style={{ backgroundColor: g.innerBg, borderColor: g.innerBorder }}
        >
          <div>
            <div className="text-xs font-medium" style={{ color: g.text }}>
              WARP на нодах
            </div>
            <div className="text-[11px] lowercase" style={{ color: g.textMuted }}>
              чистый выход в сеть и доступ к AI через серверы Megafort
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={draft.warp_enabled}
            aria-label="WARP на нодах"
            onClick={() => {
              setStatusMessage(null);
              setDraft((prev) => (prev ? { ...prev, warp_enabled: !prev.warp_enabled } : prev));
            }}
            className="rounded-xl border px-3 py-1.5 text-xs font-semibold lowercase transition-colors"
            style={pillStyle(draft.warp_enabled)}
          >
            {draft.warp_enabled ? 'вкл' : 'выкл'}
          </button>
        </div>
      )}

      {/* Save bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs lowercase">
          {errorMessage && (
            <span style={{ color: 'rgb(var(--color-dark-200))' }}>{errorMessage}</span>
          )}
          {!errorMessage && statusMessage && (
            <span style={{ color: g.textSecondary }}>{statusMessage}</span>
          )}
        </div>
        <button
          type="button"
          disabled={!isDirty || saveMutation.isPending}
          onClick={() => saveMutation.mutate()}
          className="rounded-xl border px-4 py-2 text-xs font-semibold lowercase transition-opacity disabled:opacity-40"
          style={{
            backgroundColor: 'rgb(var(--color-accent-500))',
            color: 'rgb(var(--color-on-accent))',
            borderColor: 'rgb(var(--color-accent-500))',
          }}
        >
          {saveMutation.isPending ? 'сохранение...' : 'сохранить'}
        </button>
      </div>
    </div>
  );
}
