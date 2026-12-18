export type PlatformId = 'ios' | 'android' | 'windows' | 'macos';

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
      {
        name: 'v2RayTun',
        note: 'альтернатива',
        storeLabel: 'v2raytun.com',
        storeUrl: 'https://v2raytun.com/',
      },
    ],
    ruStoreWarning: 'Happ и INCY скрыты в российском App Store · используй прямые ссылки выше',
  },
];
