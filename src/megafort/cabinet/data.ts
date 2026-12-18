import type { AxiosInstance } from 'axios';
import type { LandingConfig } from '../../api/landings';
import type {
  Balance,
  Device,
  PaymentMethod,
  RenewalOption,
  SubscriptionStatusResponse,
  Transaction,
} from '../../types';
import type { MobileTrafficStatusResponse } from '../mobileTrafficApi';
import ru from '../../locales/megafort.ru.json';

export const labels = ru;
export const money = (kopeks: number) =>
  `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(kopeks / 100)}₽`;
export const date = (iso: string) =>
  new Date(iso).toLocaleDateString('ru-RU', { timeZone: 'Europe/Moscow' });
export const period = (days: number) => `${days} дней`;
export const bot = 'https://t.me/megafort_vpn_bot';
export type Area = 'cabinet' | 'review';

export async function readCabinet(api: AxiosInstance) {
  const get = <T>(path: string) => api.get<T>(`/cabinet/${path}`).then((r) => r.data);
  const [status, devices, balance, history, landing, renewal, mobile, methods] = await Promise.all([
    get<SubscriptionStatusResponse>('subscription'),
    get<{ devices: Device[] }>('subscription/devices'),
    get<Balance>('balance'),
    get<{ items: Transaction[] }>('balance/transactions'),
    get<LandingConfig>('landing/megafort'),
    get<RenewalOption[]>('subscription/renewal-options'),
    get<MobileTrafficStatusResponse>('subscription/mobile-traffic'),
    get<PaymentMethod[]>('balance/payment-methods'),
  ]);
  if (!status.subscription || !landing.tariffs.length) throw new Error('missing cabinet data');
  return {
    sub: status.subscription,
    devices: devices.devices,
    balance: balance.balance_kopeks,
    history: history.items,
    landing,
    renewal,
    mobile,
    methods,
  };
}
export type CabinetData = Awaited<ReturnType<typeof readCabinet>>;
export interface ScreenProps {
  api: AxiosInstance;
  area: Area;
  data: CabinetData;
  refresh: () => Promise<void>;
}
