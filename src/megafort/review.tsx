import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Link, Navigate, Route, Routes, useSearchParams } from 'react-router';
import { AppWithNavigator } from '../AppWithNavigator';
import { apiClient } from '../api/client';
import type { LandingConfig, LandingTariffPeriod } from '../api/landings';
import Layout from '../components/layout/Layout';
import i18n, { i18nReady } from '../i18n';
import Balance from '../pages/Balance';
import DashboardLite from '../pages/DashboardLite';
import QuickPurchase from '../pages/QuickPurchase';
import RenewSubscription from '../pages/RenewSubscription';
import SubscriptionScreen from '../pages/SubscriptionScreen';
import TopUpAmount from '../pages/TopUpAmount';
import TopUpMethodSelect from '../pages/TopUpMethodSelect';
import { useAuthStore } from '../store/auth';
import type {
  PaymentMethod,
  RenewalOption,
  Subscription,
  TariffsPurchaseOptions,
  Transaction,
  User,
} from '../types';
import '../styles/globals.css';

const at = new Date();
const until = new Date(at.getTime() + 26 * 86400_000);
const balance = { balance_kopeks: 20000, balance_rubles: 200 };
const standard = { id: 1, name: 'стандарт', trafficGb: 400, deviceLimit: 5 };
const user: User = {
  id: 1,
  telegram_id: null,
  username: null,
  first_name: 'тестовый аккаунт',
  last_name: null,
  email: null,
  email_verified: false,
  ...balance,
  referral_code: null,
  language: 'ru',
  created_at: at.toISOString(),
  auth_type: 'telegram',
};
const subscription: Subscription = {
  id: 1,
  status: 'active',
  is_trial: false,
  start_date: at.toISOString(),
  end_date: until.toISOString(),
  days_left: 26,
  hours_left: 0,
  minutes_left: 0,
  time_left_display: '26 дней',
  traffic_limit_gb: standard.trafficGb,
  traffic_used_gb: 6.1,
  traffic_used_percent: 3.05,
  device_limit: standard.deviceLimit,
  connected_squads: [],
  servers: [],
  autopay_enabled: false,
  autopay_days_before: 3,
  subscription_url: null,
  hide_subscription_link: true,
  is_active: true,
  is_expired: false,
  is_limited: false,
  tariff_id: standard.id,
  tariff_name: standard.name,
};
const transaction: Transaction = {
  id: 1,
  type: 'deposit',
  amount_kopeks: balance.balance_kopeks,
  amount_rubles: balance.balance_rubles,
  description: 'пример пополнения через СБП',
  payment_method: 'platega',
  is_completed: true,
  created_at: at.toISOString(),
  completed_at: at.toISOString(),
};
const transactions = [transaction];
const renewalOptions: RenewalOption[] = [
  [30, 120],
  [90, 330],
  [180, 620],
  [365, 1200],
].map(([days, price]) => ({
  period_days: days,
  price_kopeks: price * 100,
  price_rubles: price,
  discount_percent: 0,
  original_price_kopeks: null,
}));
const guestPeriods = (prices: number[]): LandingTariffPeriod[] =>
  renewalOptions.map(({ period_days: days }, index) => ({
    days,
    label: `${days} дней`,
    price_kopeks: prices[index] * 100,
    price_label: `${prices[index]}₽`,
    original_price_kopeks: null,
    original_price_label: null,
    discount_percent: null,
  }));
const guestCheckout: LandingConfig = {
  slug: 'megafort',
  title: 'оформление подписки',
  subtitle: 'выбери тариф, срок и укажи почту для доступа',
  features: [],
  footer_text: null,
  tariffs: [
    {
      id: standard.id,
      name: standard.name,
      description: 'телефон, компьютер и домашний роутер · зарубежный трафик и роутинг',
      traffic_limit_gb: standard.trafficGb,
      device_limit: standard.deviceLimit,
      tier_level: 1,
      periods: guestPeriods([120, 330, 620, 1200]),
    },
    {
      id: 8,
      name: 'мобильный',
      description: 'для мобильной сети (VSWL) · 80 гб в месяц · телефон и компьютер',
      traffic_limit_gb: 80,
      device_limit: standard.deviceLimit,
      tier_level: 2,
      periods: guestPeriods([160, 440, 840, 1600]),
    },
    {
      id: 5,
      name: 'стандарт + мобильный',
      description: 'телефон, компьютер, домашний роутер и мобильная сеть (VSWL)',
      traffic_limit_gb: standard.trafficGb,
      device_limit: standard.deviceLimit,
      tier_level: 2,
      periods: guestPeriods([220, 600, 1140, 2200]),
    },
  ],
  payment_methods: [
    {
      method_id: 'platega',
      display_name: 'СБП',
      description: 'пример оплаты через Платегу',
      icon_url: null,
      sort_order: 1,
      min_amount_kopeks: null,
      max_amount_kopeks: null,
      currency: 'RUB',
      sub_options: [{ id: '2', name: 'СБП' }],
    },
  ],
  gift_enabled: false,
  custom_css: null,
  meta_title: 'демо покупки · Megafort VPN',
  meta_description: null,
  discount: null,
  background_config: null,
  analytics_view_enabled: false,
  analytics_view_goal: '',
  analytics_click_enabled: false,
  analytics_click_goal: '',
  sticky_pay_button: false,
};
const methods: PaymentMethod[] = [
  {
    id: 'platega',
    name: 'СБП',
    description: 'пример оплаты через Платегу',
    min_amount_kopeks: 20000,
    max_amount_kopeks: 200000,
    is_available: true,
    quick_amounts: [20000, 50000, 100000, 200000],
    options: [{ id: '2', name: 'СБП' }],
    open_url_direct: true,
  },
];
const mobileTrafficState = {
  available: true,
  kind: 'combo' as const,
  used_gb: 2.1,
  base_gb: 40,
  purchased_gb: 0,
  limit_gb: 40,
  trimmed: false,
  packages: [
    { gb: 20, price_kopeks: 7000 },
    { gb: 40, price_kopeks: 12000 },
    { gb: 80, price_kopeks: 22000 },
  ],
};

const responses: Readonly<Record<string, unknown>> = {
  '/cabinet/auth/me': user,
  '/cabinet/auth/me/avatar': { photo_url: null },
  '/cabinet/auth/me/is-admin': { is_admin: false },
  '/cabinet/branding': {
    name: 'Megafort VPN',
    logo_letter: 'M',
    logo_url: null,
    has_custom_logo: false,
  },
  '/cabinet/branding/lite-mode': { enabled: true },
  '/cabinet/branding/animation': { enabled: false },
  '/cabinet/branding/gift-enabled': { enabled: false },
  '/cabinet/branding/themes': { dark: true, light: true },
  '/cabinet/branding/colors': {
    accent: '#ffffff',
    darkBackground: '#080808',
    darkSurface: '#0f0f0f',
    darkText: '#fafafa',
    darkTextSecondary: '#a3a3a3',
    lightBackground: '#ffffff',
    lightSurface: '#f5f5f5',
    lightText: '#0a0a0a',
    lightTextSecondary: '#525252',
    success: '#22c55e',
    warning: '#f59e0b',
    error: '#ef4444',
  },
  '/cabinet/balance/payment-methods': methods,
  '/cabinet/subscription/renewal-options': renewalOptions,
  '/cabinet/subscription/platega-recurrent': { status: 'none' },
  '/cabinet/subscription/lava-recurrent': { status: 'none' },
  '/cabinet/subscription/cashera-recurrent': { status: 'none' },
  '/cabinet/subscription/cispay-recurrent': { status: 'none' },
  '/cabinet/subscription/payhot-recurrent': { status: 'none', enabled: false },
  '/cabinet/subscription/devices': {
    total: 2,
    device_limit: standard.deviceLimit,
    devices: [
      { hwid: 'sample-ios', platform: 'iOS', device_model: 'iPhone', created_at: at.toISOString() },
      {
        hwid: 'sample-desktop',
        platform: 'macOS',
        device_model: 'Mac',
        created_at: at.toISOString(),
      },
    ],
  },
};

// All review requests end here, including writes and unknown routes.
apiClient.interceptors.request.clear();
apiClient.interceptors.response.clear();
apiClient.defaults.adapter = async (config) => {
  const url = config.url ?? '';
  const method = config.method?.toLowerCase();
  const body =
    config.data && typeof config.data === 'string'
      ? (JSON.parse(config.data) as Record<string, unknown>)
      : ((config.data as Record<string, unknown> | undefined) ?? {});
  let data: unknown;
  if (method === 'get') {
    data = responses[url];
    if (url.split('?')[0] === '/cabinet/landing/megafort') {
      data = guestCheckout;
    } else if (url === '/cabinet/balance') {
      data = { ...balance };
    } else if (url === '/cabinet/subscription') {
      data = { has_subscription: true, subscription: { ...subscription } };
    } else if (url.split('?')[0] === '/cabinet/subscription/mobile-traffic') {
      data = { ...mobileTrafficState, balance_kopeks: balance.balance_kopeks };
    } else if (url === '/cabinet/subscriptions') {
      data = {
        multi_tariff_enabled: false,
        subscriptions: [{ ...subscription, subscription_crypto_link: null }],
      };
    } else if (url === '/cabinet/balance/transactions') {
      data = {
        items: [...transactions],
        total: transactions.length,
        page: 1,
        per_page: 20,
        pages: 1,
      };
    } else if (url === '/cabinet/subscription/purchase-options') {
      data = {
        sales_mode: 'tariffs',
        tariffs: [
          {
            id: standard.id,
            name: standard.name,
            description: null,
            tier_level: 1,
            traffic_limit_gb: standard.trafficGb,
            traffic_limit_label: `${standard.trafficGb} гб`,
            is_unlimited_traffic: false,
            device_limit: standard.deviceLimit,
            extra_devices_count: 0,
            servers_count: 0,
            servers: [],
            periods: [],
            is_current: true,
            is_available: true,
          },
        ],
        current_tariff_id: standard.id,
        has_subscription: true,
        subscription_status: subscription.status,
        balance_kopeks: balance.balance_kopeks,
        balance_label: `${balance.balance_rubles}₽`,
        platega_recurrent_enabled: false,
        lava_recurrent_enabled: false,
        cashera_recurrent_enabled: false,
        cispay_recurrent_enabled: false,
        payhot_recurrent_enabled: false,
      } satisfies TariffsPurchaseOptions;
    }
  }
  if (method === 'post' && url === '/cabinet/balance/topup') {
    const amount = Number(body.amount_kopeks);
    if (
      body.payment_method === 'platega' &&
      Number.isInteger(amount) &&
      amount >= 20000 &&
      amount <= 200000
    ) {
      data = {
        payment_id: 'review-example',
        payment_url: new URL(`/review/payment-example?amount=${amount / 100}`, location.origin)
          .href,
        status: 'pending',
        amount_kopeks: amount,
        amount_rubles: amount / 100,
        expires_at: null,
      };
    }
  }
  if (method === 'patch' && url.split('?')[0] === '/cabinet/subscription/autopay') {
    subscription.autopay_enabled = Boolean(body.enabled);
    if (typeof body.days_before === 'number') {
      subscription.autopay_days_before = body.days_before;
    }
    data = {
      message: 'настройка обновлена в демо',
      autopay_enabled: subscription.autopay_enabled,
      autopay_days_before: subscription.autopay_days_before,
    };
  }
  if (method === 'post' && url === '/cabinet/landing/megafort/purchase') {
    const tariff = guestCheckout.tariffs.find((item) => item.id === body.tariff_id);
    const period = tariff?.periods.find((item) => item.days === body.period_days);
    const mode = body.payment_mode === 'balance_autopay' ? 'balance_autopay' : 'one_time';
    if (period && body.payment_method === 'platega_2' && !body.is_gift) {
      data = {
        purchase_token: 'review-guest-example',
        payment_url: new URL(
          `/review/payment-example?amount=${period.price_kopeks / 100}&source=checkout&mode=${mode}`,
          location.origin,
        ).href,
      };
    }
  }
  if (method === 'post' && url.split('?')[0] === '/cabinet/subscription/mobile-traffic/buy') {
    const gb = Number(body.gb);
    const pkg = mobileTrafficState.packages.find((item) => item.gb === gb);
    if (pkg && pkg.price_kopeks <= balance.balance_kopeks) {
      balance.balance_kopeks -= pkg.price_kopeks;
      balance.balance_rubles = balance.balance_kopeks / 100;
      mobileTrafficState.purchased_gb += pkg.gb;
      mobileTrafficState.limit_gb += pkg.gb;
      data = {
        ok: true,
        detail: `добавлено +${pkg.gb} гб мобильного трафика`,
        gb: pkg.gb,
        price_kopeks: pkg.price_kopeks,
        new_balance_kopeks: balance.balance_kopeks,
        status: { ...mobileTrafficState, balance_kopeks: balance.balance_kopeks },
      };
    }
  }
  if (method === 'post' && url === '/cabinet/subscription/renew') {
    const option = renewalOptions.find((item) => item.period_days === body.period_days);
    if (
      option &&
      subscription.end_date === body.expected_end_date &&
      option.price_kopeks <= balance.balance_kopeks
    ) {
      balance.balance_kopeks -= option.price_kopeks;
      balance.balance_rubles = balance.balance_kopeks / 100;
      subscription.days_left += option.period_days;
      subscription.end_date = new Date(
        Date.parse(subscription.end_date) + option.period_days * 86400_000,
      ).toISOString();
      subscription.time_left_display = `${subscription.days_left} дней`;
      transactions.unshift({
        ...transaction,
        id: transactions.length + 1,
        type: 'subscription_payment',
        description: 'пример продления подписки',
        payment_method: null,
        amount_kopeks: -option.price_kopeks,
        amount_rubles: -option.price_rubles,
      });
      data = {
        message: 'подписка продлена в демо',
        new_end_date: subscription.end_date,
        amount_paid_kopeks: option.price_kopeks,
      };
    }
  }
  if (data === undefined) {
    const response = {
      data: { detail: 'действие недоступно в демо' },
      status: 404,
      statusText: 'Not Found',
      headers: {},
      config,
    };
    throw new AxiosError(
      'Review fixture is unavailable',
      'ERR_BAD_REQUEST',
      config,
      undefined,
      response,
    );
  }
  return { data, status: 200, statusText: 'OK', headers: {}, config };
};

function ReviewNotice() {
  return (
    <aside className="mb-5 rounded-xl border border-primary-500/30 bg-primary-500/10 px-4 py-3 text-sm">
      демо Megafort · тестовые данные и пример оплаты
      <a href="/" className="ml-3 underline">
        на сайт
      </a>
    </aside>
  );
}

function ReviewPage({ children }: { children: ReactNode }) {
  return (
    <Layout>
      <ReviewNotice />
      {children}
    </Layout>
  );
}

function PaymentExample() {
  const [query] = useSearchParams();
  const amount = Number(query.get('amount'));
  const isCheckout = query.get('source') === 'checkout';
  const mode = query.get('mode') === 'balance_autopay' ? 'balance_autopay' : 'one_time';
  const valid = isCheckout
    ? guestCheckout.tariffs.some((tariff) =>
        tariff.periods.some((period) => period.price_kopeks === amount * 100),
      )
    : Number.isFinite(amount) && amount >= 200 && amount <= 2000;
  return (
    <section className="mx-auto max-w-lg space-y-5 rounded-2xl border border-dark-700 p-6">
      <h1 className="text-2xl font-semibold">пример оплаты через СБП</h1>
      {valid && (
        <p className="text-lg">{`сумма · ${new Intl.NumberFormat('ru').format(amount)}₽`}</p>
      )}
      {isCheckout && (
        <p>
          {mode === 'balance_autopay'
            ? 'режим · разовый платёж + автопродление только с внутреннего баланса'
            : 'режим · разовый платёж без автосписаний с карты и СБП'}
        </p>
      )}
      <p>деньги в демо не списываются</p>
      {isCheckout && <p>в рабочей версии после оплаты доступ придёт на почту</p>}
      <Link to={isCheckout ? '/buy/megafort' : '/balance'} className="text-primary-400 underline">
        {isCheckout ? 'к выбору тарифа' : 'к балансу'}
      </Link>
    </section>
  );
}

function ReviewDetails({ section }: { section: 'support' | 'connection' | 'other' }) {
  const content = {
    support: ['помощь', 'по подключению и оплате можно написать через раздел «помощь» в боте'],
    connection: [
      'подключение',
      'в рабочей подписке здесь выбирают приложение и получают ссылку для подключения',
    ],
    other: [
      'раздел недоступен в демо',
      'можно посмотреть подписку, продление, баланс и пример оплаты',
    ],
  }[section];
  return (
    <section className="mx-auto max-w-lg space-y-5 rounded-2xl border border-dark-700 p-6">
      <h1 className="text-2xl font-semibold">{content[0]}</h1>
      <p>{content[1]}</p>
      {section === 'support' && (
        <a href="https://t.me/megafort_vpn_bot" className="block text-primary-400 underline">
          открыть бота
        </a>
      )}
      <Link to="/" className="text-primary-400 underline">
        к главной
      </Link>
    </section>
  );
}

function ReviewRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <ReviewPage>
            <DashboardLite />
          </ReviewPage>
        }
      />
      <Route path="/subscriptions" element={<Navigate to="/subscriptions/1" replace />} />
      <Route
        path="/subscriptions/:subscriptionId"
        element={
          <ReviewPage>
            <SubscriptionScreen />
          </ReviewPage>
        }
      />
      <Route
        path="/subscriptions/:subscriptionId/renew"
        element={
          <ReviewPage>
            <RenewSubscription />
          </ReviewPage>
        }
      />
      <Route
        path="/balance"
        element={
          <ReviewPage>
            <Balance />
          </ReviewPage>
        }
      />
      <Route
        path="/buy/:slug"
        element={
          <>
            <div className="mx-auto max-w-5xl px-4 pt-4">
              <ReviewNotice />
              <p className="text-sm text-dark-300">для проверки используй почту demo@example.org</p>
            </div>
            <QuickPurchase />
          </>
        }
      />
      <Route
        path="/balance/top-up"
        element={
          <ReviewPage>
            <TopUpMethodSelect />
          </ReviewPage>
        }
      />
      <Route
        path="/balance/top-up/:methodId"
        element={
          <ReviewPage>
            <TopUpAmount />
          </ReviewPage>
        }
      />
      <Route
        path="/payment-example"
        element={
          <ReviewPage>
            <PaymentExample />
          </ReviewPage>
        }
      />
      <Route
        path="/connection"
        element={
          <ReviewPage>
            <ReviewDetails section="connection" />
          </ReviewPage>
        }
      />
      <Route
        path="/support"
        element={
          <ReviewPage>
            <ReviewDetails section="support" />
          </ReviewPage>
        }
      />
      <Route
        path="*"
        element={
          <ReviewPage>
            <ReviewDetails section="other" />
          </ReviewPage>
        }
      />
    </Routes>
  );
}

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});
useAuthStore.persist.setOptions({ name: 'megafort-review-auth' });
useAuthStore.setState({
  user,
  isAuthenticated: true,
  isLoading: false,
  isAdmin: false,
  accessToken: null,
  refreshToken: null,
});
void i18nReady
  .then(() => i18n.changeLanguage('ru'))
  .then(() => {
    createRoot(document.getElementById('root')!).render(
      <QueryClientProvider client={client}>
        <AppWithNavigator basename="/review">
          <ReviewRoutes />
        </AppWithNavigator>
      </QueryClientProvider>,
    );
  });
