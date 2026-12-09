import { useState } from 'react';

import { useTheme } from '@/hooks/useTheme';
import { getGlassColors } from '@/utils/glassTheme';

type PlatformId = 'ios' | 'android' | 'windows' | 'macos';

interface PlatformGuide {
  id: PlatformId;
  label: string;
  storeLabel: string;
  storeUrl: string;
  installHint: string;
}

const PLATFORMS: PlatformGuide[] = [
  {
    id: 'ios',
    label: 'iOS',
    storeLabel: 'App Store',
    storeUrl: 'https://apps.apple.com/app/happ-proxy-utility/id6504287215',
    installHint: 'открой App Store и установи Happ (или скачай с happ.su)',
  },
  {
    id: 'android',
    label: 'Android',
    storeLabel: 'Google Play',
    storeUrl: 'https://play.google.com/store/apps/details?id=com.happproxy',
    installHint: 'установи Happ из Google Play или скачай APK с happ.su',
  },
  {
    id: 'windows',
    label: 'Windows',
    storeLabel: 'happ.su',
    storeUrl: 'https://happ.su/',
    installHint: 'скачай установщик Happ для Windows с сайта happ.su',
  },
  {
    id: 'macos',
    label: 'macOS',
    storeLabel: 'App Store',
    storeUrl: 'https://apps.apple.com/app/happ-proxy-utility/id6504287215',
    installHint: 'установи Happ для macOS из App Store или скачай dmg с happ.su',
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
            3 шага для запуска в Happ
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
        className="space-y-2 rounded-2xl border p-3.5 text-xs leading-relaxed"
        style={{
          backgroundColor: g.innerBg,
          borderColor: g.innerBorder,
          color: g.textSecondary,
        }}
      >
        <li>
          <span className="font-semibold" style={{ color: g.text }}>
            1.
          </span>{' '}
          {active.installHint} ({' '}
          <a
            href={active.storeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
            style={{ color: g.text }}
          >
            {active.storeLabel}
          </a>
          ).
        </li>
        <li>
          <span className="font-semibold" style={{ color: g.text }}>
            2.
          </span>{' '}
          нажми «подключиться» в карточке или скопируй ссылку подписки и добавь её в Happ через «+».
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
