import axios, { AxiosError } from 'axios';
import { mountCabinet } from './cabinet/Cabinet';
import {
  balance,
  guestCheckout,
  mobileTrafficState,
  renewalOptions,
  responses,
  subscription,
  transaction,
  transactions,
} from './reviewData';

// A private adapter only. No cookies or requests to the live cabinet.
const apiClient = axios.create();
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
      transactions.unshift({
        ...transaction,
        id: transactions.length + 1,
        type: 'traffic',
        payment_method: null,
        description: 'мобильный трафик',
        amount_kopeks: -pkg.price_kopeks,
        amount_rubles: -pkg.price_kopeks / 100,
      });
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

mountCabinet(apiClient, 'review');
