export type PlatformId = 'ios' | 'android' | 'windows' | 'macos';

interface AppLink {
  name: string;
  note: string;
  storeLabel: string;
  storeUrl: string;
  altLabel?: string;
  altUrl?: string;
  downloads?: { label: string; url: string }[];
}

interface PlatformGuide {
  id: PlatformId;
  label: string;
  apps: AppLink[];
  ruStoreWarning?: string;
}

export const PLATFORMS: PlatformGuide[] = [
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
      'если v2RayTun уже установлен, добавь подписку в нём · для новой установки выбери Happ или INCY',
  },
  {
    id: 'android',
    label: 'Android',
    apps: [
      {
        name: 'Happ',
        note: 'основной вариант',
        storeLabel: 'скачать APK',
        storeUrl: 'https://github.com/Happ-proxy/happ-android/releases/latest/download/Happ.apk',
        altLabel: 'сайт Happ',
        altUrl: 'https://happ.info/',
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
    ruStoreWarning: 'скачивай приложения по ссылкам выше · в поиске бывают копии',
  },
  {
    id: 'windows',
    label: 'Windows',
    apps: [
      {
        name: 'Happ',
        note: 'основной вариант',
        storeLabel: 'happ.su',
        storeUrl: 'https://happ.su/',
      },
      { name: 'INCY', note: 'альтернатива', storeLabel: 'incy.cc', storeUrl: 'https://incy.cc/' },
      {
        name: 'v2RayTun',
        note: 'альтернатива',
        storeLabel: 'v2raytun.com',
        storeUrl: 'https://v2raytun.com/',
      },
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
        downloads: [
          {
            label: 'DMG',
            url: 'https://github.com/Happ-proxy/happ-desktop/releases/latest/download/Happ.macOS.universal.dmg',
          },
        ],
      },
      {
        name: 'INCY',
        note: 'альтернатива',
        storeLabel: 'App Store',
        storeUrl: 'https://apps.apple.com/us/app/incy/id6756943388',
        downloads: [
          {
            label: 'DMG · Apple Silicon',
            url: 'https://github.com/INCY-DEV/incy-platforms/releases/download/latest/incy-macos-arm64.dmg',
          },
          {
            label: 'DMG · Intel',
            url: 'https://github.com/INCY-DEV/incy-platforms/releases/download/latest/incy-macos-intel.dmg',
          },
        ],
      },
      {
        name: 'v2RayTun',
        note: 'альтернатива',
        storeLabel: 'v2raytun.com',
        storeUrl: 'https://v2raytun.com/',
      },
    ],
    ruStoreWarning:
      'для новой установки выбери Happ или INCY · если v2RayTun уже установлен, добавь подписку в нём',
  },
];
