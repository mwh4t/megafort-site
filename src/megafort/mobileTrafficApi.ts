import { apiClient } from '@/api/client';

export interface MobileTrafficPackage {
  gb: number;
  price_kopeks: number;
}

export interface MobileTrafficStatusResponse {
  available: boolean;
  kind: 'combo' | 'mobile_only' | 'none';
  used_gb: number;
  base_gb: number;
  purchased_gb: number;
  limit_gb: number;
  trimmed: boolean;
  balance_kopeks: number;
  packages: MobileTrafficPackage[];
}

export interface MobileTrafficBuyResponse {
  ok: boolean;
  detail: string;
  gb: number;
  price_kopeks: number;
  new_balance_kopeks: number;
  status: MobileTrafficStatusResponse;
}

const subParams = (subscriptionId?: number) =>
  subscriptionId != null ? { params: { subscription_id: subscriptionId } } : undefined;

export const mobileTrafficApi = {
  getStatus: async (subscriptionId?: number): Promise<MobileTrafficStatusResponse> => {
    const { data } = await apiClient.get<MobileTrafficStatusResponse>(
      '/cabinet/subscription/mobile-traffic',
      subParams(subscriptionId),
    );
    return data;
  },

  buy: async (gb: number, subscriptionId?: number): Promise<MobileTrafficBuyResponse> => {
    const { data } = await apiClient.post<MobileTrafficBuyResponse>(
      '/cabinet/subscription/mobile-traffic/buy',
      { gb, ...(subscriptionId != null ? { subscription_id: subscriptionId } : {}) },
      subParams(subscriptionId),
    );
    return data;
  },
};
