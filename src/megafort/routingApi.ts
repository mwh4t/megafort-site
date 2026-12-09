import { apiClient } from '@/api/client';

export type RoutingMode = 'base' | 'proxy' | 'direct';

export interface RoutingPolicyDto {
  mode: RoutingMode;
  presets: string[];
  categories: string[];
  domains: string[];
  auto_routes: Record<string, string>;
  warp_enabled: boolean;
  is_base: boolean;
}

export interface RoutingDeviceDto {
  key: string;
  label: string;
  policy: RoutingPolicyDto;
}

export interface RoutingAutoPreset {
  id: string;
  label: string;
  category: string;
}

export interface RoutingAutoCountry {
  code: string;
  label: string;
  flag: string;
}

export interface RoutingStateResponse {
  enabled: boolean;
  warp_toggle_enabled: boolean;
  subscription_id: number | null;
  eligible: boolean;
  all: RoutingPolicyDto;
  devices: RoutingDeviceDto[];
  auto_presets?: RoutingAutoPreset[];
  auto_countries?: RoutingAutoCountry[];
}

export interface RoutingSearchCategory {
  name: string;
  size: number;
}

export interface RoutingSearchResponse {
  query: string;
  categories: RoutingSearchCategory[];
  direct_domain: string | null;
  blocked_telegram: boolean;
}

export interface RoutingUpdatePayload {
  target: string;
  mode: RoutingMode;
  presets: string[];
  categories: string[];
  domains: string[];
  auto_routes: Record<string, string>;
  warp_enabled: boolean;
}

export interface RoutingUpdateResponse {
  subscription_id: number;
  target: string;
  policy: RoutingPolicyDto;
}

const subParams = (subscriptionId?: number) =>
  subscriptionId != null ? { params: { subscription_id: subscriptionId } } : undefined;

export const routingApi = {
  getRouting: async (subscriptionId?: number): Promise<RoutingStateResponse> => {
    const { data } = await apiClient.get<RoutingStateResponse>(
      '/cabinet/subscription/routing',
      subParams(subscriptionId),
    );
    return data;
  },

  updateRouting: async (
    payload: RoutingUpdatePayload,
    subscriptionId?: number,
  ): Promise<RoutingUpdateResponse> => {
    const { data } = await apiClient.put<RoutingUpdateResponse>(
      '/cabinet/subscription/routing',
      payload,
      subParams(subscriptionId),
    );
    return data;
  },

  search: async (query: string): Promise<RoutingSearchResponse> => {
    const { data } = await apiClient.get<RoutingSearchResponse>(
      '/cabinet/subscription/routing/search',
      { params: { q: query } },
    );
    return data;
  },
};
