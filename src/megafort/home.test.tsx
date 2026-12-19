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
  expect(screen.getByText(/INCY или v2RayTun/)).toBeTruthy();
  fireEvent.click(screen.getByText('частые вопросы'));
  expect(screen.getByText(/UDP 27000-27100/)).toBeTruthy();
  expect(document.body.textContent).not.toContain('—');
  expect(screen.queryByRole('button', { name: /оплатить|купить/ })).toBeNull();
  fireEvent.click(screen.getByText('выйти'));
  await screen.findByText('первое подключение');
  expect(request.mock.lastCall?.[0]).toBe('/home/api/logout');
});

it('confirms a change and uses the response from the router', async () => {
  reply(active);
  reply({ ...active, vpn: false });
  reply({
    ...active,
    vpn: false,
    total: 2,
    passed: 2,
    checks: [
      { name: 'Роутер на связи', state: 'ok', hint: '' },
      { name: 'Интернет', state: 'ok', hint: '' },
    ],
  });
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
  expect(screen.getByText('Роутер на связи')).toBeTruthy();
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

it('supports empty cabinet enrollment, multi-router rename, and revoke', async () => {
  reply({ routers: [], limit: 2, can_add: true, active_router_id: null });
  reply({
    token: 'ABCDE-23456',
    expires_at: '2026-12-16T00:00:00Z',
    cmd_win: '& ([scriptblock]::Create((irm https://megafort.org/r.ps1))) ABCDE-23456',
    cmd_unix: 'curl -fsSL https://megafort.org/r -o /tmp/mf.sh && sh /tmp/mf.sh ABCDE-23456',
    cmd_router: 'wget -qO /tmp/mf.sh https://megafort.org/r && sh /tmp/mf.sh ABCDE-23456',
  });
  reply({
    status: 'completed',
    router_name: 'Xiaomi Mi Router 3G',
    routers: [
      {
        id: 15,
        name: 'Xiaomi Mi Router 3G',
        firmware: 'openwrt',
        vpn: true,
        online: true,
        self_enrolled: true,
      },
    ],
    limit: 2,
    can_add: true,
    active_router_id: 15,
  });
  reply({
    routers: [
      {
        id: 15,
        name: 'Квартира 1',
        firmware: 'openwrt',
        vpn: true,
        online: true,
        self_enrolled: false,
      },
    ],
    limit: 2,
    can_add: true,
    active_router_id: 15,
  });
  reply({
    routers: [],
    limit: 2,
    can_add: true,
    active_router_id: null,
    uninstalled: false,
    warning: 'роутер не ответил, отвязан только из панели',
    manual_cmd: 'wget -qO /tmp/mf.sh https://megafort.org/r && sh /tmp/mf.sh uninstall --restore',
  });

  render(<Page />);
  fireEvent.click(await screen.findByText('подключить роутер'));
  await screen.findByText(/действует 25 мин/);
  fireEvent.click(screen.getByText('Mac / Linux'));
  expect(screen.getByText(/curl -fsSL/)).toBeTruthy();

  fireEvent.click(screen.getByText('проверить подключение'));
  await screen.findByText('Xiaomi Mi Router 3G');

  fireEvent.click(screen.getByLabelText('переименовать роутер'));
  const renameInput = screen.getByPlaceholderText('до 40 символов');
  fireEvent.change(renameInput, { target: { value: 'Квартира 1' } });
  fireEvent.submit(renameInput.closest('form')!);
  await screen.findByText('Квартира 1');
  expect(JSON.parse(request.mock.calls[3][1].body)).toEqual({
    router_id: 15,
    display_name: 'Квартира 1',
  });

  const revokeBtn = screen.getAllByRole('button', { name: 'удалить роутер' })[0];
  fireEvent.click(revokeBtn);
  fireEvent.click(screen.getByText('удалить vpn с роутера и отвязать'));
  fireEvent.click(screen.getByText('подтвердить удаление'));
  await screen.findByText('подключить роутер');
  expect(JSON.parse(request.mock.calls[4][1].body)).toEqual({ router_id: 15, uninstall: true });
  expect(screen.getByText(/wget -qO \/tmp\/mf\.sh/)).toBeTruthy();
});
