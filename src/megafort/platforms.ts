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
      'в российском App Store Happ и INCY недоступны · не удаляй установленное приложение · если v2RayTun уже установлен, добавь подписку в нём',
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
        note: 'выбери версию',
        storeLabel: 'скачать x64',
        storeUrl:
          'https://github.com/Happ-proxy/happ-desktop/releases/latest/download/setup-Happ.x64.exe',
        downloads: [
          {
            label: 'скачать ARM64',
            url: 'https://github.com/Happ-proxy/happ-desktop/releases/latest/download/setup-Happ.arm64.exe',
          },
        ],
      },
      {
        name: 'INCY',
        note: 'ранний доступ',
        storeLabel: 'скачать x64',
        storeUrl:
          'https://github.com/INCY-DEV/incy-platforms/releases/download/latest/incy-windows-setup.exe',
        downloads: [
          {
            label: 'скачать ARM64',
            url: 'https://github.com/INCY-DEV/incy-platforms/releases/download/latest/incy-windows-arm64-setup.exe',
          },
        ],
      },
      {
        name: 'v2RayTun',
        note: 'Windows',
        storeLabel: 'скачать EXE',
        storeUrl: 'https://storage.v2raytun.com/v2RayTun_Setup.exe',
      },
    ],
    ruStoreWarning:
      'для Intel и AMD выбери x64, для ARM выбери ARM64 · INCY для Windows в раннем доступе',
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
      'в российском App Store Happ и INCY недоступны · скачай DMG для своего Mac · если v2RayTun уже установлен, добавь подписку в нём',
  },
];
