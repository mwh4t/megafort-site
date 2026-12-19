// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/useTheme', () => ({ useTheme: () => ({ isDark: true }) }));

const getRouting = vi.fn();
const updateRouting = vi.fn();
const search = vi.fn();

vi.mock('./routingApi', () => ({
  routingApi: {
    getRouting: (...args: unknown[]) => getRouting(...args),
    updateRouting: (...args: unknown[]) => updateRouting(...args),
    search: (...args: unknown[]) => search(...args),
  },
}));

import { ConnectGuidePanel } from './ConnectGuidePanel';
import { RoutingPanel } from './RoutingPanel';

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const basePolicy = {
  mode: 'base' as const,
  presets: [],
  categories: [],
  domains: [],
  auto_routes: {},
  warp_enabled: true,
  is_base: true,
};

describe('Megafort cabinet RoutingPanel & ConnectGuidePanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders nothing on full page when routing is disabled or 404', async () => {
    getRouting.mockRejectedValue(new Error('404'));
    const { container } = renderWithQuery(<RoutingPanel subscriptionId={7} />);
    await waitFor(() => expect(getRouting).toHaveBeenCalledWith(7));
    expect(container.querySelector('[data-testid="routing-panel"]')).toBeNull();
  });

  it('allows searching v2fly, toggling WARP, locking Auto country, and saving PUT /routing', async () => {
    getRouting.mockResolvedValue({
      enabled: true,
      warp_toggle_enabled: true,
      subscription_id: 7,
      eligible: true,
      all: basePolicy,
      devices: [{ key: 'a'.repeat(32), label: 'iPhone 16', policy: basePolicy }],
      auto_presets: [
        { id: 'chatgpt', label: 'ChatGPT / OpenAI', category: 'openai' },
        { id: 'claude', label: 'Claude / Anthropic', category: 'anthropic' },
      ],
      auto_countries: [
        { code: 'fi', label: 'Финляндия', flag: '🇫🇮' },
        { code: 'kz', label: 'Казахстан', flag: '🇰🇿' },
      ],
    });
    search.mockResolvedValue({
      query: 'roblox',
      categories: [{ name: 'roblox', size: 18 }],
      direct_domain: null,
      blocked_telegram: false,
    });
    updateRouting.mockImplementation(async (payload) => ({
      subscription_id: 7,
      target: payload.target,
      policy: { ...payload, is_base: false },
    }));

    renderWithQuery(<RoutingPanel subscriptionId={7} />);

    expect(await screen.findByText('маршрутизация и WARP')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'выбранное через VPN' }));

    const input = screen.getByLabelText('добавить сервис (v2fly) или домен');
    fireEvent.change(input, { target: { value: 'roblox' } });

    await waitFor(() => expect(search).toHaveBeenCalledWith('roblox'));
    fireEvent.click(await screen.findByRole('button', { name: '+ v2fly:roblox (18)' }));
    expect(screen.getByRole('button', { name: 'cat:roblox ×' })).toBeTruthy();

    const kzButtons = screen.getAllByRole('button', { name: /KZ$/ });
    fireEvent.click(kzButtons[0]);

    const warpSwitch = screen.getByRole('switch', { name: 'WARP на нодах' });
    fireEvent.click(warpSwitch);
    expect(warpSwitch.getAttribute('aria-checked')).toBe('false');

    fireEvent.click(screen.getByRole('button', { name: 'сохранить' }));

    await waitFor(() =>
      expect(updateRouting).toHaveBeenCalledWith(
        {
          target: 'all',
          mode: 'proxy',
          presets: [],
          categories: ['roblox'],
          domains: [],
          auto_routes: { chatgpt: 'kz' },
          warp_enabled: false,
        },
        7,
      ),
    );
    expect(await screen.findByText(/сохранено/)).toBeTruthy();
  });

  it('switches platforms cleanly in ConnectGuidePanel without em-dashes', () => {
    const { container } = render(<ConnectGuidePanel />);
    expect(container.textContent).not.toContain('—');
    expect(container.textContent).toContain('App Store');

    fireEvent.click(screen.getByRole('tab', { name: 'Android' }));
    expect(container.textContent).toContain('Google Play');
    expect(screen.getByRole('link', { name: 'скачать APK' }).getAttribute('href')).toMatch(
      /Happ\.apk$/,
    );
    fireEvent.click(screen.getByRole('tab', { name: 'macOS' }));
    expect(screen.getByRole('link', { name: 'DMG · Apple Silicon' }).getAttribute('href')).toMatch(
      /arm64\.dmg$/,
    );
    expect(screen.getByRole('link', { name: 'DMG · Intel' }).getAttribute('href')).toMatch(
      /intel\.dmg$/,
    );
    expect(container.textContent).toContain('если v2RayTun уже установлен');

    fireEvent.click(screen.getByRole('tab', { name: 'Windows' }));
    expect(container.querySelector('a[href$="/incy-windows-setup.exe"]')).toBeTruthy();
    expect(container.querySelector('a[href$="/incy-windows-arm64-setup.exe"]')).toBeTruthy();
    expect(container.textContent).toContain('включи VPN');
    expect(container.textContent).not.toContain('—');
  });
});
