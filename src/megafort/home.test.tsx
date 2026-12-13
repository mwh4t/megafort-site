// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Page } from './home';

const request = vi.fn();
const reply = (data: object, ok = true) =>
  request.mockResolvedValueOnce({ ok, json: async () => data });
const active = { name: 'квартира', vpn: true };
const expired = { error: 'session' };

beforeEach(() => {
  vi.stubGlobal('fetch', request);
});
afterEach(() => {
  cleanup();
  request.mockReset();
  vi.unstubAllGlobals();
});

it('registers through a one-use invitation, keeps phone sales closed and logs out', async () => {
  reply(expired, false);
  reply({ ok: true });
  reply(active);
  reply({ ok: true });
  render(<Page />);
  fireEvent.click(await screen.findByText('первое подключение'));
  expect(screen.getByText(/24 часа с момента выдачи/)).toBeTruthy();
  const form = screen.getByText('создать кабинет').closest('form');
  if (!form) throw new Error('Missing activation form');
  const password = crypto.randomUUID();
  for (const [name, value] of Object.entries({
    email: 'test@example.org',
    code: 'example',
    password,
    repeat: password,
  })) {
    const input = form.elements.namedItem(name);
    if (!(input instanceof HTMLInputElement)) throw new Error(name);
    fireEvent.change(input, { target: { value } });
  }
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.submit(form);
  await screen.findByText('квартира');
  expect(request.mock.calls[1][0]).toBe('/home/api/activate');
  expect(JSON.parse(request.mock.calls[1][1].body)).toEqual({
    email: 'test@example.org',
    code: 'example',
    password,
    consent: true,
  });
  fireEvent.click(screen.getByText('VPN на телефоне'));
  expect(screen.getByText(/оплата на сайте/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: /оплатить|купить/ })).toBeNull();
  fireEvent.click(screen.getByText('выйти'));
  await screen.findByText('первое подключение');
  expect(request.mock.lastCall?.[0]).toBe('/home/api/logout');
});

it('confirms a change and uses the response from the router', async () => {
  reply(active);
  reply({ ...active, vpn: false });
  reply({ ...active, vpn: false, total: 2, passed: 2 });
  render(<Page />);
  fireEvent.click(await screen.findByText('выключить VPN'));
  fireEvent.click(screen.getByText('отмена'));
  expect(request).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText('выключить VPN'));
  fireEvent.click(screen.getByText('выключить'));
  await screen.findByText('VPN выкл');
  expect(request.mock.calls[1][0]).toBe('/home/api/vpn');
  expect(JSON.parse(request.mock.calls[1][1].body)).toEqual({ enabled: false });
  fireEvent.click(screen.getByText('диагностика'));
  await screen.findByText(/2 из 2/);
});

it('withdraws the toggle when the router stops confirming state', async () => {
  reply(active);
  reply({ error: 'unconfirmed' }, false);
  reply(expired, false);
  render(<Page />);
  fireEvent.click(await screen.findByText('выключить VPN'));
  fireEvent.click(screen.getByText('выключить'));
  await screen.findByText('статус неизвестен');
  expect(screen.queryByText('включить VPN')).toBeNull();
  fireEvent.click(screen.getByText('обновить'));
  await waitFor(() => expect(screen.getByText('первое подключение')).toBeTruthy());
});
