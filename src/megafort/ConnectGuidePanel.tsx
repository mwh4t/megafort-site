import { useState } from 'react';

import { useTheme } from '@/hooks/useTheme';
import { getGlassColors } from '@/utils/glassTheme';

type PlatformId = 'ios' | 'android' | 'windows' | 'macos';

interface AppLink {
  name: string;
  note: string;
  storeLabel: string;
  storeUrl: string;
  altLabel?: string;
  altUrl?: string;
}

interface PlatformGuide {
  id: PlatformId;
  label: string;
  apps: AppLink[];
  ruStoreWarning?: string;
}

const PLATFORMS: PlatformGuide[] = [
  {
    id: 'ios',
    label: 'iOS',
    apps: [
      {
        name: 'Happ',
        note: 'основной вариант',
        storeLabel: 'App Store',
        storeUrl: 'https://apps.apple.com/us/app/happ-proxy-utility/id6504287215',
        altLabel: 'если недоступен',
        altUrl: 'https://happ.info/ru/apple-region/',
      },
      {
        name: 'INCY',
        note: 'альтернатива',
        storeLabel: 'App Store',
        storeUrl: 'https://apps.apple.com/us/app/incy/id6756943388',
        altLabel: 'incy.cc',
        altUrl: 'https://incy.cc/',
      },
      {
        name: 'v2RayTun',
        note: 'альтернатива',
        storeLabel: 'v2raytun.com',
        storeUrl: 'https://v2raytun.com/',
      },
    ],
    ruStoreWarning:
      'Happ и INCY скрыты в российском App Store, а в поиске бывают фейковые клоны · ставь только по прямым ссылкам выше',
  },
  {
    id: 'android',
    label: 'Android',
    apps: [
      {
        name: 'Happ',
        note: 'основной вариант',
        storeLabel: 'Google Play',
        storeUrl: 'https://play.google.com/store/apps/details?id=com.happproxy',
        altLabel: 'happ.su',
        altUrl: 'https://happ.su/',
      },
      {
        name: 'INCY',
        note: 'альтернатива',
        storeLabel: 'Google Play',
        storeUrl: 'https://play.google.com/store/apps/details?id=llc.itdev.incy',
        altLabel: 'incy.cc',
        altUrl: 'https://incy.cc/',
      },
      {
        name: 'v2RayTun',
        note: 'альтернатива',
        storeLabel: 'Google Play',
        storeUrl: 'https://play.google.com/store/apps/details?id=com.v2raytun.android',
        altLabel: 'v2raytun.com',
        altUrl: 'https://v2raytun.com/',
      },
    ],
    ruStoreWarning: 'в поиске попадаются клоны · ставь только по прямым ссылкам выше',
  },
  {
    id: 'windows',
    label: 'Windows',
    apps: [
      { name: 'Happ', note: 'основной вариант', storeLabel: 'happ.su', storeUrl: 'https://happ.su/' },
      { name: 'INCY', note: 'альтернатива', storeLabel: 'incy.cc', storeUrl: 'https://incy.cc/' },
      { name: 'v2RayTun', note: 'альтернатива', storeLabel: 'v2raytun.com', storeUrl: 'https://v2raytun.com/' },
    ],
  },
  {
    id: 'macos',
    label: 'macOS',
    apps: [
      {
        name: 'Happ',
        note: 'основной вариант',
        storeLabel: 'App Store',
        storeUrl: 'https://apps.apple.com/us/app/happ-proxy-utility/id6504287215',
        altLabel: 'happ.su',
        altUrl: 'https://happ.su/',
      },
      {
        name: 'INCY',
        note: 'альтернатива',
        storeLabel: 'App Store',
        storeUrl: 'https://apps.apple.com/us/app/incy/id6756943388',
        altLabel: 'incy.cc',
        altUrl: 'https://incy.cc/',
      },
      { name: 'v2RayTun', note: 'альтернатива', storeLabel: 'v2raytun.com', storeUrl: 'https://v2raytun.com/' },
    ],
    ruStoreWarning: 'Happ и INCY скрыты в российском App Store · используй прямые ссылки выше',
  },
];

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
        <a
          href="https://happ.su/"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg border px-2.5 py-1 text-xs transition-opacity hover:opacity-80"
          style={{
            borderColor: g.cardBorder,
            color: g.textSecondary,
            backgroundColor: g.innerBg,
          }}
        >
          happ.su
        </a>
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
            установи одно из приложений по официальной ссылке:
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
          нажми «подключиться» в карточке или скопируй ссылку подписки и добавь её в приложение через «+».
        </li>
        <li>
          <span className="font-semibold" style={{ color: g.text }}>
            3.
          </span>{' '}
          выбери профиль: <code style={{ color: g.text }}>🇪🇺 ⚡ Авто</code> для обычного интернета или{' '}
          <code style={{ color: g.text }}>VSWL · Авто</code> для мобильной сети (если есть в тарифе).
        </li>
      </ol>
    </div>
  );
}
