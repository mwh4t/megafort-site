import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useTheme } from '@/hooks/useTheme';
import { getApiErrorMessage } from '@/utils/api-error';
import { getGlassColors } from '@/utils/glassTheme';

import { mobileTrafficApi, type MobileTrafficPackage } from './mobileTrafficApi';

export interface MobileTrafficPanelProps {
  subscriptionId: number | undefined;
  compact?: boolean;
}

export function MobileTrafficPanel({ subscriptionId, compact = false }: MobileTrafficPanelProps) {
  const { isDark } = useTheme();
  const g = getGlassColors(isDark);
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['mobile-traffic', subscriptionId],
    queryFn: () => mobileTrafficApi.getStatus(subscriptionId),
    retry: false,
  });

  const [selectedPkg, setSelectedPkg] = useState<MobileTrafficPackage | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const buyMutation = useMutation({
    mutationFn: (gb: number) => mobileTrafficApi.buy(gb, subscriptionId),
    onSuccess: (res) => {
      setSelectedPkg(null);
      setErrorMessage(null);
      setStatusMessage(res.detail);
      queryClient.setQueryData(['mobile-traffic', subscriptionId], res.status);
      queryClient.invalidateQueries({ queryKey: ['mobile-traffic', subscriptionId] });
      queryClient.invalidateQueries({ queryKey: ['subscription'] });
      queryClient.invalidateQueries({ queryKey: ['balance'] });
    },
    onError: (err) => {
      setStatusMessage(null);
      setErrorMessage(getApiErrorMessage(err, 'не удалось докупить мобильный трафик'));
    },
  });

  if (isLoading || isError || !data?.available) {
    return null;
  }

  const percent =
    data.limit_gb > 0 ? Math.min(100, Math.max(0, (data.used_gb / data.limit_gb) * 100)) : 0;

  return (
    <div
      data-testid="mobile-traffic-panel"
      className={
        compact ? 'space-y-3 rounded-2xl border p-3.5' : 'space-y-4 rounded-2xl border p-4'
      }
      style={{ backgroundColor: g.innerBg, borderColor: g.innerBorder }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-sm font-semibold lowercase" style={{ color: g.text }}>
            мобильный трафик
          </div>
          <div className="text-xs lowercase" style={{ color: g.textMuted }}>
            {data.trimmed
              ? 'лимит на этот месяц исчерпан, после докупки доступ сразу вернётся'
              : data.purchased_gb > 0
                ? `включено ${data.base_gb} гб + докуплено ${data.purchased_gb} гб в этом месяце`
                : 'дополнительный пакет добавляется к лимиту этого месяца'}
          </div>
        </div>
        <div className="text-sm font-semibold tabular-nums lowercase" style={{ color: g.text }}>
          {`${data.used_gb.toFixed(1)} / ${data.limit_gb} гб`}
        </div>
      </div>

      <div
        className="h-2 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' }}
      >
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${percent}%`,
            backgroundColor: data.trimmed ? '#ef4444' : 'rgb(var(--color-accent-500))',
          }}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {data.packages.map((pkg) => {
          const priceRub = Math.round(pkg.price_kopeks / 100);
          const isSelected = selectedPkg?.gb === pkg.gb;
          return (
            <button
              key={pkg.gb}
              type="button"
              disabled={buyMutation.isPending}
              onClick={() => {
                setErrorMessage(null);
                setStatusMessage(null);
                setSelectedPkg(isSelected ? null : pkg);
              }}
              className="rounded-xl border px-3 py-2 text-xs font-medium lowercase transition-colors disabled:opacity-40"
              style={
                isSelected
                  ? {
                      backgroundColor: 'rgb(var(--color-accent-500))',
                      color: 'rgb(var(--color-on-accent))',
                      borderColor: 'rgb(var(--color-accent-500))',
                    }
                  : {
                      backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                      color: g.text,
                      borderColor: g.innerBorder,
                    }
              }
            >
              {`+${pkg.gb} гб · ${priceRub}₽`}
            </button>
          );
        })}
      </div>

      {selectedPkg && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5"
          style={{
            backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
            borderColor: g.innerBorder,
          }}
        >
          <span className="text-xs lowercase" style={{ color: g.textSecondary }}>
            {`пакет +${selectedPkg.gb} гб за ${Math.round(selectedPkg.price_kopeks / 100)}₽ (баланс ${Math.floor(data.balance_kopeks / 100)}₽)`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={buyMutation.isPending}
              onClick={() => setSelectedPkg(null)}
              className="rounded-lg border px-2.5 py-1.5 text-xs lowercase"
              style={{ borderColor: g.innerBorder, color: g.textMuted }}
            >
              отмена
            </button>
            <button
              type="button"
              disabled={buyMutation.isPending}
              onClick={() => buyMutation.mutate(selectedPkg.gb)}
              className="rounded-lg border px-3 py-1.5 text-xs font-semibold lowercase disabled:opacity-40"
              style={{
                backgroundColor: 'rgb(var(--color-accent-500))',
                color: 'rgb(var(--color-on-accent))',
                borderColor: 'rgb(var(--color-accent-500))',
              }}
            >
              {buyMutation.isPending
                ? 'покупка...'
                : `оплатить ${Math.round(selectedPkg.price_kopeks / 100)}₽ с баланса`}
            </button>
          </div>
        </div>
      )}

      {(errorMessage || statusMessage) && (
        <div
          className="text-xs lowercase"
          style={{ color: errorMessage ? '#ef4444' : g.textSecondary }}
        >
          {errorMessage ?? statusMessage}
        </div>
      )}
    </div>
  );
}
