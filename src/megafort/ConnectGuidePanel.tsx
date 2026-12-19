import { useState } from 'react';

import { useTheme } from '@/hooks/useTheme';
import { getGlassColors } from '@/utils/glassTheme';

import { PLATFORMS, type PlatformId } from './platforms';

export interface ConnectGuidePanelProps {
  compact?: boolean;
}

export function ConnectGuidePanel({ compact = false }: ConnectGuidePanelProps) {
  const { isDark } = useTheme();
  const g = getGlassColors(isDark);
  const [platformId, setPlatformId] = useState<PlatformId>('ios');

  const active = PLATFORMS.find((item) => item.id === platformId) ?? PLATFORMS[0];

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

  return (
    <div data-testid="connect-guide-panel" className={compact ? 'space-y-3' : 'space-y-4'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold lowercase" style={{ color: g.text }}>
            как подключить
          </h3>
          <p className="text-xs lowercase" style={{ color: g.textMuted }}>
            3 шага для запуска в Happ, INCY или v2RayTun
          </p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5" role="tablist" aria-label="платформа">
        {PLATFORMS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === active.id}
            onClick={() => setPlatformId(item.id)}
            className="rounded-xl border px-2 py-2 text-xs font-medium transition-colors"
            style={pillStyle(item.id === active.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <ol
        className="space-y-2.5 rounded-2xl border p-3.5 text-xs leading-relaxed"
        style={{
          backgroundColor: g.innerBg,
          borderColor: g.innerBorder,
          color: g.textSecondary,
        }}
      >
        <li className="space-y-1.5">
          <div>
            <span className="font-semibold" style={{ color: g.text }}>
              1.
            </span>{' '}
            выбери приложение для своего устройства
          </div>
          <ul className="space-y-1 pl-3">
            {active.apps.map((app) => (
              <li key={app.name}>
                <span className="font-medium" style={{ color: g.text }}>
                  {app.name}
                </span>{' '}
                ({app.note}):{' '}
                <a
                  href={app.storeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2"
                  style={{ color: g.text }}
                >
                  {app.storeLabel}
                </a>
                {app.downloads?.map(({ label, url }) => (
                  <span key={url}>
                    {' '}
                    ·{' '}
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-2"
                    >
                      {label}
                    </a>
                  </span>
                ))}
                {app.altUrl && app.altLabel ? (
                  <>
                    {' '}
                    ·{' '}
                    <a
                      href={app.altUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2"
                      style={{ color: g.text }}
                    >
                      {app.altLabel}
                    </a>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
          {active.ruStoreWarning ? (
            <p className="text-[11px]" style={{ color: g.textMuted }}>
              {active.ruStoreWarning}
            </p>
          ) : null}
        </li>
        <li>
          <span className="font-semibold" style={{ color: g.text }}>
            2.
          </span>{' '}
          нажми «подключиться» в карточке или скопируй ссылку подписки и добавь её в приложение
          через «+».
        </li>
        <li>
          <span className="font-semibold" style={{ color: g.text }}>
            3.
          </span>{' '}
          выбери профиль: <code style={{ color: g.text }}>🇪🇺 ⚡ Авто</code> для обычного интернета
          или <code style={{ color: g.text }}>VSWL · Авто</code> для мобильной сети (если есть в
          тарифе).
        </li>
      </ol>
    </div>
  );
}
