// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/useTheme', () => ({ useTheme: () => ({ isDark: true }) }));

const getStatus = vi.fn();
const buy = vi.fn();

vi.mock('./mobileTrafficApi', () => ({
  mobileTrafficApi: {
    getStatus: (...args: unknown[]) => getStatus(...args),
    buy: (...args: unknown[]) => buy(...args),
  },
}));

import { MobileTrafficPanel } from './MobileTrafficPanel';

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const packages = [
  { gb: 20, price_kopeks: 7000 },
  { gb: 40, price_kopeks: 12000 },
  { gb: 80, price_kopeks: 22000 },
];

describe('MobileTrafficPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders nothing when unavailable or on error', async () => {
    getStatus.mockResolvedValue({
      available: false,
      kind: 'none',
      used_gb: 0,
      base_gb: 0,
      purchased_gb: 0,
      limit_gb: 0,
      trimmed: false,
      balance_kopeks: 0,
      packages: [],
    });
    const { container } = renderWithQuery(<MobileTrafficPanel subscriptionId={7} />);
    await waitFor(() => expect(getStatus).toHaveBeenCalledWith(7));
    expect(container.querySelector('[data-testid="mobile-traffic-panel"]')).toBeNull();
  });

  it('shows counter, confirms +20 gb purchase, and avoids em-dashes', async () => {
    const updatedStatus = {
      available: true,
      kind: 'combo' as const,
      used_gb: 2.1,
      base_gb: 40,
      purchased_gb: 20,
      limit_gb: 60,
      trimmed: false,
      balance_kopeks: 3000,
      packages,
    };
    getStatus
      .mockResolvedValueOnce({
        available: true,
        kind: 'combo',
        used_gb: 2.1,
        base_gb: 40,
        purchased_gb: 0,
        limit_gb: 40,
        trimmed: false,
        balance_kopeks: 10000,
        packages,
      })
      .mockResolvedValue(updatedStatus);
    buy.mockResolvedValue({
      ok: true,
      detail: 'добавлено +20 гб мобильного трафика',
      gb: 20,
      price_kopeks: 7000,
      new_balance_kopeks: 3000,
      status: updatedStatus,
    });

    const { container } = renderWithQuery(<MobileTrafficPanel subscriptionId={7} />);
    expect(await screen.findByText('2.1 / 40 гб')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '+20 гб · 70₽' }));
    fireEvent.click(screen.getByRole('button', { name: 'оплатить 70₽ с баланса' }));

    await waitFor(() => expect(buy).toHaveBeenCalledWith(20, 7));
    expect(await screen.findByText('2.1 / 60 гб')).toBeTruthy();
    expect(screen.getByText('добавлено +20 гб мобильного трафика')).toBeTruthy();
    expect(container.textContent).not.toContain('—');
  });

  it('displays api error when balance is insufficient', async () => {
    getStatus.mockResolvedValue({
      available: true,
      kind: 'combo',
      used_gb: 40.0,
      base_gb: 40,
      purchased_gb: 0,
      limit_gb: 40,
      trimmed: true,
      balance_kopeks: 1000,
      packages,
    });
    buy.mockRejectedValue({
      isAxiosError: true,
      response: { data: { detail: 'недостаточно средств на балансе' } },
    });

    renderWithQuery(<MobileTrafficPanel subscriptionId={7} />);
    expect(await screen.findByText('40.0 / 40 гб')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '+20 гб · 70₽' }));
    fireEvent.click(screen.getByRole('button', { name: 'оплатить 70₽ с баланса' }));

    expect(await screen.findByText('недостаточно средств на балансе')).toBeTruthy();
  });
});
