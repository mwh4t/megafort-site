import { useEffect, useEffectEvent, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import {
  FiArrowRight,
  FiCheck,
  FiChevronDown,
  FiCopy,
  FiEdit2,
  FiEye,
  FiEyeOff,
  FiHelpCircle,
  FiLogOut,
  FiPlus,
  FiPower,
  FiRefreshCw,
  FiSmartphone,
  FiTrash2,
  FiWifi,
} from 'react-icons/fi';
import { copyToClipboard } from '../utils/clipboard';
import './home.css';

type CheckItem = { name: string; state: string; hint?: string };
type RouterEntry = {
  id: number;
  name: string;
  firmware: string;
  vpn: boolean | null;
  online: boolean;
  self_enrolled: boolean;
};
type EnrollSession = {
  token: string;
  expires_at: string;
  cmd_win: string;
  cmd_unix: string;
  cmd_router: string;
};
type State = {
  name?: string;
  vpn?: boolean | null;
  total?: number;
  passed?: number;
  checks?: CheckItem[];
  routers?: RouterEntry[];
  limit?: number;
  can_add?: boolean;
  active_router_id?: number | null;
  status?: string;
  router_name?: string;
  token?: string;
  expires_at?: string;
  cmd_win?: string;
  cmd_unix?: string;
  cmd_router?: string;
  uninstalled?: boolean;
  warning?: string;
  manual_cmd?: string;
};
type Mode = 'login' | 'activate' | 'loading' | 'home';
type Action =
  | 'status'
  | 'vpn'
  | 'check'
  | 'login'
  | 'activate'
  | 'logout'
  | 'rename'
  | 'enroll_start'
  | 'enroll_status'
  | 'revoke';
type CmdTab = 'win' | 'unix' | 'router';

const errorText: Record<string, string> = {
  login: 'проверь почту и пароль',
  invite: 'код не подходит или истёк. проверь адрес и код или попроси новый у специалиста',
  panel: 'приглашение нужно проверить у специалиста по установке',
  claimed: 'аккаунт уже связан с подпиской. попробуй войти или обратись к специалисту',
  email: 'проверь адрес почты',
  request: 'проверь введённые данные (пароль от 12 символов, имя до 40 символов)',
  consent: 'для регистрации подтверди согласие с условиями',
  owner: 'роутер не привязан к этой учётной записи или подписка недоступна. обратись к специалисту',
  limit: 'в подписке уже заняты все места для роутеров',
  busy: 'для этой подписки уже идёт настройка или проверка роутера. подожди немного',
  token: 'код подключения истёк или неверный. получи новый код',
  revoke: 'этот роутер подключён вручную. для отключения обратись к специалисту',
  rate: 'слишком много попыток. подожди немного и попробуй снова',
  session: 'время входа истекло. войди ещё раз',
  unconfirmed: 'роутер пока не подтвердил изменение. обнови состояние',
  offline: 'связаться с роутером не удалось. проверь интернет и обнови состояние',
  network: 'сервис не ответил. проверь подключение и повтори попытку',
};

async function api(action: Action, data: Record<string, unknown> = {}): Promise<State> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 100000);
  try {
    const result = await fetch(`/home/api/${action}`, {
      method: 'POST',
      cache: 'no-store',
      credentials: 'same-origin',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', 'X-Megafort-Home': '1' },
      body: JSON.stringify(data),
      signal: controller.signal,
    });
    const body = await result.json();
    if (!result.ok) throw new Error(body.error || 'network');
    return body;
  } finally {
    window.clearTimeout(timer);
  }
}

const errorCode = (error: unknown) =>
  error instanceof Error && Object.keys(errorText).includes(error.message)
    ? error.message
    : 'network';

function normalizeRouters(body: State): {
  routers: RouterEntry[];
  activeId: number | null;
  limit: number;
  canAdd: boolean;
} {
  if (Array.isArray(body.routers)) {
    const first = body.routers[0];
    return {
      routers: body.routers,
      activeId: body.active_router_id ?? (first ? first.id : null),
      limit: body.limit ?? Math.max(1, body.routers.length),
      canAdd: Boolean(body.can_add),
    };
  }
  if (typeof body.vpn === 'boolean') {
    return {
      routers: [
        {
          id: 0,
          name: body.name || 'домашний роутер',
          firmware: 'openwrt',
          vpn: body.vpn,
          online: true,
          self_enrolled: false,
        },
      ],
      activeId: 0,
      limit: 1,
      canAdd: false,
    };
  }
  return { routers: [], activeId: null, limit: 1, canAdd: false };
}

export function Page() {
  const [mode, setMode] = useState<Mode>('loading');
  const [routers, setRouters] = useState<RouterEntry[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [limit, setLimit] = useState(1);
  const [canAdd, setCanAdd] = useState(false);
  const [diag, setDiag] = useState<{ total: number; passed: number; checks?: CheckItem[] } | null>(
    null,
  );
  const [busy, setBusy] = useState<Action | null>(null);
  const [ask, setAsk] = useState<'vpn' | 'revoke_mode' | 'revoke_u' | 'revoke_k' | null>(null);
  const [revokeResult, setRevokeResult] = useState<{
    uninstalled?: boolean;
    warning?: string;
    manualCmd?: string;
  } | null>(null);
  const [revokeCopied, setRevokeCopied] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [enroll, setEnroll] = useState<EnrollSession | null>(null);
  const [enrollNote, setEnrollNote] = useState('');
  const [cmdTab, setCmdTab] = useState<CmdTab>('win');
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState('');
  const [visible, setVisible] = useState(false);

  const activeRouter = routers.find((r) => r.id === activeId) ?? routers[0] ?? null;

  function applySnapshot(body: State, preferredId?: number | null) {
    const next = normalizeRouters(body);
    setRouters(next.routers);
    setLimit(next.limit);
    setCanAdd(next.canAdd);
    if (preferredId && next.routers.some((r) => r.id === preferredId)) {
      setActiveId(preferredId);
    } else {
      setActiveId(next.activeId);
    }
    if (body.total !== undefined && body.passed !== undefined) {
      setDiag({ total: body.total, passed: body.passed, checks: body.checks });
    }
  }

  async function run(action: Action, data: Record<string, unknown> = {}) {
    if (busy) return;
    setNotice('');
    if (action !== 'enroll_status') {
      setAsk(null);
    }
    setBusy(action);
    let stage = action;
    try {
      if (action === 'logout') {
        await api('logout');
        setMode('login');
        setRouters([]);
        setActiveId(null);
        setEnroll(null);
        setDiag(null);
        setRevokeResult(null);
        return;
      }
      if (action === 'login' || action === 'activate') {
        await api(action, data);
        stage = 'status';
        data = {};
        setVisible(false);
        setMode('loading');
      }
      const next = await api(stage, data);
      if (stage === 'enroll_start') {
        if (!next.token) throw new Error('network');
        setEnroll({
          token: next.token,
          expires_at: next.expires_at || '',
          cmd_win: next.cmd_win || '',
          cmd_unix: next.cmd_unix || '',
          cmd_router: next.cmd_router || '',
        });
        setEnrollNote('выполни команду на компьютере в сети нового роутера и нажми проверку');
        setCopied(false);
        return;
      }
      if (stage === 'enroll_status') {
        if (next.status === 'completed') {
          setEnroll(null);
          setEnrollNote('');
          applySnapshot(next);
          setMode('home');
          return;
        }
        if (next.status === 'claimed') {
          setEnrollNote('роутер на связи, завершаю настройку...');
        } else if (next.status === 'pending') {
          setEnrollNote('пока не вижу роутер. выполни команду и проверь ещё раз');
        } else {
          setEnroll(null);
          setEnrollNote('');
          setNotice(errorText.token);
        }
        return;
      }
      if (!Array.isArray(next.routers) && typeof next.vpn !== 'boolean') {
        throw new Error('network');
      }
      const keepId =
        typeof data.router_id === 'number' && stage !== 'revoke' ? data.router_id : undefined;
      if (stage !== 'check') setDiag(null);
      if (stage === 'rename') setRenaming(false);
      if (stage === 'revoke') {
        setRevokeResult({
          uninstalled: next.uninstalled,
          warning: next.warning,
          manualCmd: next.manual_cmd,
        });
        setRevokeCopied(false);
      } else if (stage !== 'status') {
        setRevokeResult(null);
      }
      applySnapshot(next, keepId);
      setMode('home');
    } catch (error) {
      const code = errorCode(error);
      if (code === 'session') {
        setMode('login');
        setRouters([]);
        setActiveId(null);
        setEnroll(null);
        if (mode === 'loading') return;
      } else if (stage === 'status' || stage === 'vpn' || stage === 'check') {
        setMode('home');
        if (routers.length === 0) {
          setRouters([]);
        } else if (activeRouter) {
          setRouters((prev) =>
            prev.map((r) => (r.id === activeRouter.id ? { ...r, vpn: null, online: false } : r)),
          );
        }
      }
      setNotice(errorText[code]);
    } finally {
      setBusy(null);
    }
  }

  const readSession = useEffectEvent(() => {
    void run('status');
  });
  useEffect(() => {
    readSession();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password'));
    if (new TextEncoder().encode(password).length > 72 || Array.from(password).length < 12) {
      setNotice(errorText.request);
      return;
    }
    const data = { email: form.get('email'), password };
    if (mode === 'activate') {
      if (password !== form.get('repeat')) {
        setNotice('пароли не совпадают');
        return;
      }
      void run('activate', { ...data, code: form.get('code'), consent: form.has('consent') });
    } else {
      void run('login', data);
    }
  }

  function submitRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeRouter) return;
    const trimmed = renameValue.trim();
    if (!trimmed || Array.from(trimmed).length > 40) {
      setNotice(errorText.request);
      return;
    }
    void run('rename', { router_id: activeRouter.id, display_name: trimmed });
  }

  function routerPayload(extra: Record<string, unknown> = {}) {
    return activeRouter && activeRouter.id > 0 ? { router_id: activeRouter.id, ...extra } : extra;
  }

  async function copyCommand(text: string, manual = false) {
    try {
      await copyToClipboard(text);
      const markCopied = manual ? setRevokeCopied : setCopied;
      markCopied(true);
      window.setTimeout(() => markCopied(false), 2000);
    } catch {
      setNotice('не удалось скопировать. выдели команду вручную');
    }
  }

  const first = mode === 'activate';
  const currentCmd = enroll
    ? cmdTab === 'win'
      ? enroll.cmd_win
      : cmdTab === 'unix'
        ? enroll.cmd_unix
        : enroll.cmd_router
    : '';

  return (
    <main>
      <header>
        <a href="/" aria-label="Megafort">
          <span className="logo">M</span>Megafort
        </a>
        {mode === 'home' && (
          <button className="quiet" disabled={!!busy} onClick={() => run('logout')}>
            <FiLogOut />
            выйти
          </button>
        )}
      </header>

      {mode === 'loading' ? (
        <section role="status">проверяем подключение…</section>
      ) : mode !== 'home' ? (
        <section>
          <div className="eyebrow">
            <FiWifi /> домашний роутер
          </div>
          <h1>личный кабинет</h1>
          <div className="tabs">
            {(['login', 'activate'] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={mode === k}
                disabled={!!busy}
                onClick={() => {
                  setNotice('');
                  setVisible(false);
                  setMode(k);
                }}
              >
                {k === 'login' ? 'вход' : 'первое подключение'}
              </button>
            ))}
          </div>
          <form onSubmit={submit} key={mode}>
            {first && (
              <>
                <p>
                  введи код, который тебе покажет специалист при настройке. он действует 24 часа с
                  момента выдачи
                </p>
                <label>
                  код приглашения
                  <input
                    name="code"
                    required
                    autoComplete="one-time-code"
                    autoCapitalize="characters"
                    maxLength={20}
                    placeholder="XXXX XXXX XXXX"
                  />
                </label>
              </>
            )}
            <label>
              электронная почта
              <input
                name="email"
                type="email"
                autoComplete="username"
                required
                maxLength={254}
                autoCapitalize="none"
                placeholder="name@example.com"
              />
            </label>
            <label>
              {first ? 'придумай пароль' : 'пароль'}
              <span className="secret">
                <input
                  type={visible ? 'text' : 'password'}
                  name="password"
                  minLength={12}
                  autoComplete={first ? 'new-password' : 'current-password'}
                  required
                  placeholder={first ? 'от 12 символов' : ''}
                />
                <button
                  type="button"
                  aria-label={visible ? 'скрыть пароль' : 'показать пароль'}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <FiEyeOff /> : <FiEye />}
                </button>
              </span>
            </label>
            {first && (
              <>
                <label>
                  повтори пароль
                  <input
                    type={visible ? 'text' : 'password'}
                    name="repeat"
                    autoComplete="new-password"
                    required
                    minLength={12}
                  />
                </label>
                <label className="consent">
                  <input type="checkbox" name="consent" required />
                  <span>
                    принимаю{' '}
                    <a target="_blank" rel="noreferrer" href="/offer">
                      оферту
                    </a>{' '}
                    и{' '}
                    <a target="_blank" rel="noreferrer" href="/privacy">
                      политику конфиденциальности
                    </a>
                  </span>
                </label>
              </>
            )}
            {notice && <p role="alert">{notice}</p>}
            <button className="main" disabled={!!busy}>
              {busy ? 'проверяем…' : first ? 'создать кабинет' : 'войти'}
              <FiArrowRight />
            </button>
          </form>
          <p className="note">
            {first
              ? 'письмо не придёт. сохрани пароль, восстановление по почте пока недоступно'
              : 'если забыл пароль, свяжись со специалистом, который настроил роутер'}
          </p>
        </section>
      ) : (
        <>
          {routers.length > 1 && (
            <div className="router-switcher" role="navigation" aria-label="роутеры">
              {routers.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className="router-pill"
                  aria-current={activeRouter?.id === r.id ? 'true' : undefined}
                  disabled={!!busy}
                  onClick={() => {
                    setActiveId(r.id);
                    setDiag(null);
                    setAsk(null);
                    setRenaming(false);
                    setNotice('');
                  }}
                >
                  <i className={`dot ${r.vpn ? 'on' : r.online ? '' : 'off'}`} />
                  {r.name}
                </button>
              ))}
            </div>
          )}

          {activeRouter ? (
            <section>
              <div className="eyebrow">
                <FiWifi /> личный кабинет
              </div>
              <div className="title-row">
                <h1>{activeRouter.name}</h1>
                {activeRouter.id > 0 && (
                  <button
                    type="button"
                    className="quiet icon-btn"
                    aria-label="переименовать роутер"
                    disabled={!!busy}
                    onClick={() => {
                      setRenameValue(activeRouter.name);
                      setRenaming(!renaming);
                      setNotice('');
                    }}
                  >
                    <FiEdit2 />
                  </button>
                )}
              </div>

              {renaming && (
                <form className="rename-form" onSubmit={submitRename}>
                  <label>
                    новое название роутера
                    <input
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      maxLength={40}
                      required
                      placeholder="до 40 символов"
                    />
                  </label>
                  <div className="actions">
                    <button type="button" onClick={() => setRenaming(false)}>
                      отмена
                    </button>
                    <button type="submit" className="main" disabled={!!busy}>
                      сохранить
                    </button>
                  </div>
                </form>
              )}

              <div className="topo" aria-hidden="true">
                <div className="topo-node">
                  <span>устройства</span>
                  <strong>Wi-Fi дома</strong>
                </div>
                <div className={`topo-line ${activeRouter.vpn ? 'on' : ''}`} />
                <div className="topo-node">
                  <span>роутер</span>
                  <strong>{activeRouter.firmware === 'keenetic' ? 'Keenetic' : 'OpenWrt'}</strong>
                </div>
                <div className={`topo-line ${activeRouter.vpn ? 'on' : ''}`} />
                <div className="topo-node">
                  <span>выход</span>
                  <strong>{activeRouter.vpn ? 'Megafort' : 'напрямую'}</strong>
                </div>
              </div>

              <div className="state" role="status">
                <i
                  className={`dot ${activeRouter.vpn ? 'on' : activeRouter.vpn === false ? '' : 'off'}`}
                />
                {busy === 'vpn'
                  ? 'проверяем переключение…'
                  : activeRouter.vpn === true
                    ? 'VPN вкл'
                    : activeRouter.vpn === false
                      ? 'VPN выкл'
                      : 'статус неизвестен'}
              </div>

              {activeRouter.vpn !== null && (
                <p>
                  {activeRouter.vpn
                    ? 'выбранные сервисы открываются через VPN. остальные сайты работают напрямую'
                    : 'сайты открываются напрямую. после перезагрузки проверь состояние VPN'}
                </p>
              )}

              {notice && <p role="alert">{notice}</p>}

              {activeRouter.vpn !== null &&
                (ask === 'vpn' ? (
                  <div className="confirm">
                    <p>
                      {activeRouter.vpn
                        ? 'выключить VPN для всех устройств в этой сети? часть сайтов может перестать открываться'
                        : 'включить VPN для всех устройств в этой сети?'}
                    </p>
                    <div className="actions">
                      <button onClick={() => setAsk(null)}>отмена</button>
                      <button
                        className="main"
                        onClick={() => run('vpn', routerPayload({ enabled: !activeRouter.vpn }))}
                      >
                        {activeRouter.vpn ? 'выключить' : 'включить'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button className="main" disabled={!!busy} onClick={() => setAsk('vpn')}>
                    <FiPower />
                    {activeRouter.vpn ? 'выключить VPN' : 'включить VPN'}
                  </button>
                ))}

              {ask !== 'vpn' && (
                <div className="actions">
                  <button disabled={!!busy} onClick={() => run('status', routerPayload())}>
                    <FiRefreshCw />
                    {busy === 'status' ? 'обновляем…' : 'обновить'}
                  </button>
                  {activeRouter.online && (
                    <button disabled={!!busy} onClick={() => run('check', routerPayload())}>
                      <FiCheck />
                      {busy === 'check' ? 'проверяем…' : 'диагностика'}
                    </button>
                  )}
                </div>
              )}

              {diag && (
                <>
                  <p role="status">
                    {diag.total > 0
                      ? `пройдено проверок · ${diag.passed} из ${diag.total}`
                      : 'нет результатов'}
                    {diag.passed !== diag.total && ' · проверь состояние VPN и повтори позже'}
                  </p>
                  {diag.checks && diag.checks.length > 0 && (
                    <div className="checks-list">
                      {diag.checks.map((c, idx) => (
                        <div className="check-row" key={`${c.name}-${idx}`}>
                          <span>{c.name}</span>
                          <span className={`check-state ${c.state}`}>
                            {c.state === 'ok'
                              ? 'ok'
                              : c.state === 'off'
                                ? 'выкл'
                                : c.hint || 'ошибка'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              <p className="note">
                переключение действует на домашнюю сеть. для проверки заново открой сайт через
                несколько секунд
              </p>
            </section>
          ) : (
            <section>
              <div className="eyebrow">
                <FiWifi /> личный кабинет
              </div>
              <div className="title-row">
                <h1>подключение роутера</h1>
              </div>
              <p>
                к этой учётной записи ещё не привязан роутер. подключи устройство, чтобы управлять
                VPN из браузера
              </p>
              {notice && <p role="alert">{notice}</p>}
              {!enroll && canAdd && (
                <button className="main" disabled={!!busy} onClick={() => run('enroll_start')}>
                  <FiPlus />
                  {busy === 'enroll_start' ? 'создаём код…' : 'подключить роутер'}
                </button>
              )}
              <div className="actions">
                <button disabled={!!busy} onClick={() => run('status')}>
                  <FiRefreshCw />
                  обновить
                </button>
              </div>
            </section>
          )}

          {canAdd && !enroll && activeRouter && (
            <section className="stack-card">
              <div className="meta-badge">
                <FiWifi /> роутеров подключено · {routers.length} из {limit}
              </div>
              <div className="actions">
                <button disabled={!!busy} onClick={() => run('enroll_start')}>
                  <FiPlus />
                  {busy === 'enroll_start' ? 'создаём код…' : 'добавить роутер'}
                </button>
              </div>
            </section>
          )}

          {enroll && (
            <section className="stack-card">
              <div className="eyebrow">
                <FiPlus /> код {enroll.token} · действует 25 мин
              </div>
              <h2 className="mt-8">установка на роутер</h2>
              <p>
                подключи компьютер к новому роутеру по кабелю или Wi-Fi и выполни команду ниже.
                скрипт сам найдёт роутер и при желании поможет переименовать Wi-Fi
              </p>
              <div className="tabs">
                {(
                  [
                    ['win', 'Windows'],
                    ['unix', 'Mac / Linux'],
                    ['router', 'по SSH'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={cmdTab === key}
                    onClick={() => {
                      setCmdTab(key);
                      setCopied(false);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="cmd-box">
                <div className="cmd-head">
                  <span className="note m-0">
                    {cmdTab === 'win'
                      ? 'PowerShell на компьютере'
                      : cmdTab === 'unix'
                        ? 'Терминал на компьютере'
                        : 'внутри SSH роутера'}
                  </span>
                  <button type="button" className="quiet" onClick={() => copyCommand(currentCmd)}>
                    <FiCopy />
                    {copied ? 'скопировано' : 'копировать'}
                  </button>
                </div>
                <pre>{currentCmd}</pre>
              </div>
              {enrollNote && (
                <p role="status" className="note">
                  {enrollNote}
                </p>
              )}
              <div className="actions">
                <button type="button" onClick={() => setEnroll(null)}>
                  отмена
                </button>
                <button
                  type="button"
                  className="main"
                  disabled={!!busy}
                  onClick={() => run('enroll_status', { token: enroll.token })}
                >
                  <FiCheck />
                  {busy === 'enroll_status' ? 'проверяем…' : 'проверить подключение'}
                </button>
              </div>
            </section>
          )}

          <details>
            <summary>
              <FiSmartphone />
              VPN на телефоне
              <FiChevronDown />
            </summary>
            <p>дома подключись к Wi-Fi роутера. дополнительное приложение не нужно</p>
            <p>
              для мобильного интернета и других сетей понадобится отдельный доступ. оплата на сайте
              пока на согласовании. свяжись со специалистом по установке, чтобы узнать об открытии
              продаж
            </p>
            <p>
              после покупки открой подписку на телефоне, установи Happ, INCY или v2RayTun и
              импортируй подписку. доступ к настройкам роутера остаётся в этом кабинете
            </p>
          </details>

          <details>
            <summary>
              <FiHelpCircle />
              частые вопросы
              <FiChevronDown />
            </summary>
            <p>
              <strong>как работает VPN на роутере:</strong> роутер сам направляет зарубежные сайты
              через VPN, а российские и домашнюю сеть напрямую. устройствам по Wi-Fi или кабелю
              приложения не нужны
            </p>
            <p>
              <strong>игровые порты:</strong> одновременно включают или выключают UDP 27000-27100 и
              домены Faceit. для обычной CS2 держи их выключенными, чтобы не рос пинг, и включай
              только для Faceit
            </p>
            <p>
              <strong>голос Discord:</strong> голосовые каналы (UDP 50000-50030) всегда идут через
              VPN и не зависят от тумблера «игровые порты»
            </p>
            <p>
              <strong>ИИ и YouTube:</strong> сервисы ИИ (Gemini, ChatGPT, Claude) по умолчанию идут
              через Казахстан, а YouTube и основной трафик остаются на европейском сервере
              (Финляндия или Швеция)
            </p>
            <p>
              <strong>выбор страны и сайтов:</strong> в Telegram-боте («мои роутеры») можно сменить
              основную страну, добавить сайт в VPN или закрепить отдельный сервис за страной
            </p>
            <p>
              <strong>если пропал интернет:</strong> нажми «проверить» выше или временно выключи VPN
              для проверки линии провайдера
            </p>
            <p>
              <strong>доступ близким:</strong> в карточке роутера в Telegram можно открыть «доступ»
              и выдать его по одноразовой ссылке или @username без прав на удаление
            </p>
            <p>
              <strong>удалить VPN:</strong> в блоке «удалить роутер» ниже можно очистить настройки
              на устройстве и отвязать его либо просто убрать из списка
            </p>
          </details>

          {revokeResult && (
            <section className="enroll">
              <p role="status">
                {revokeResult.uninstalled
                  ? 'роутер удалён, настройки vpn на устройстве очищены'
                  : revokeResult.warning || 'роутер отвязан из списка'}
              </p>
              {!revokeResult.uninstalled && revokeResult.manualCmd && (
                <div className="cmd-box">
                  <div className="cmd-head">
                    <span className="note m-0">команда для ручной очистки по ssh</span>
                    <button
                      type="button"
                      className="quiet"
                      onClick={() => {
                        void copyCommand(revokeResult.manualCmd || '', true);
                      }}
                    >
                      <FiCopy />
                      {revokeCopied ? 'скопировано' : 'копировать'}
                    </button>
                  </div>
                  <pre>{revokeResult.manualCmd}</pre>
                </div>
              )}
            </section>
          )}

          {activeRouter && activeRouter.id > 0 && (
            <details>
              <summary>
                <FiTrash2 />
                удалить роутер
                <FiChevronDown />
              </summary>
              <p>
                можно очистить настройки vpn на роутере и отвязать его, либо только убрать из списка
              </p>
              {ask === 'revoke_mode' ? (
                <div className="confirm">
                  <p>выбери способ удаления «{activeRouter.name}»:</p>
                  {activeRouter.online === false && (
                    <p className="note">
                      роутер сейчас не на связи: при недоступности он просто отвяжется из списка
                    </p>
                  )}
                  <div className="actions">
                    <button type="button" className="danger" onClick={() => setAsk('revoke_u')}>
                      удалить vpn с роутера и отвязать
                    </button>
                    <button type="button" onClick={() => setAsk('revoke_k')}>
                      только отвязать из списка
                    </button>
                    <button type="button" onClick={() => setAsk(null)}>
                      отмена
                    </button>
                  </div>
                </div>
              ) : ask === 'revoke_u' || ask === 'revoke_k' ? (
                <div className="confirm">
                  <p>
                    {ask === 'revoke_u'
                      ? `удалить vpn с роутера «${activeRouter.name}» и отвязать от кабинета?`
                      : `отвязать «${activeRouter.name}» от кабинета без очистки устройства?`}
                  </p>
                  <div className="actions">
                    <button type="button" onClick={() => setAsk(null)}>
                      отмена
                    </button>
                    <button
                      type="button"
                      className="danger"
                      disabled={!!busy}
                      onClick={() =>
                        run('revoke', { router_id: activeRouter.id, uninstall: ask === 'revoke_u' })
                      }
                    >
                      подтвердить удаление
                    </button>
                  </div>
                </div>
              ) : (
                <div className="actions">
                  <button type="button" className="danger" onClick={() => setAsk('revoke_mode')}>
                    <FiTrash2 />
                    удалить роутер
                  </button>
                </div>
              )}
            </details>
          )}
        </>
      )}
      <footer>
        <a href="/rules">правила</a>
        <a href="/privacy">конфиденциальность</a>
      </footer>
    </main>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<Page />);
