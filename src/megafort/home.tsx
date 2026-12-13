import { useEffect, useEffectEvent, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import {
  FiArrowRight,
  FiCheck,
  FiChevronDown,
  FiEye,
  FiEyeOff,
  FiLogOut,
  FiPower,
  FiRefreshCw,
  FiSmartphone,
  FiWifi,
} from 'react-icons/fi';
import './home.css';

type State = { name: string; vpn: boolean; total?: number; passed?: number };
type Mode = 'login' | 'activate' | 'loading' | 'home';
type Action = 'status' | 'vpn' | 'check' | 'login' | 'activate' | 'logout';
const errorText: Record<string, string> = {
  login: 'проверь почту и пароль',
  invite: 'код не подходит или истёк. проверь адрес и код или попроси новый у специалиста',
  panel: 'приглашение нужно проверить у специалиста по установке',
  claimed: 'аккаунт уже связан с подпиской. попробуй войти или обратись к специалисту',
  email: 'проверь адрес почты',
  request: 'пароль должен содержать от 12 символов и занимать не больше 72 байт',
  consent: 'для регистрации подтверди согласие с условиями',
  owner: 'роутер не привязан к этой учётной записи или подписка недоступна. обратись к специалисту',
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

export function Page() {
  const [mode, setMode] = useState<Mode>('loading');
  const [router, setRouter] = useState<State | null>(null);
  const [busy, setBusy] = useState<Action | null>(null);
  const [ask, setAsk] = useState(false);
  const [notice, setNotice] = useState('');
  const [visible, setVisible] = useState(false);

  async function run(action: Action, data: Record<string, unknown> = {}) {
    if (busy) return;
    setNotice('');
    setAsk(false);
    setBusy(action);
    let stage = action;
    try {
      if (action === 'logout') {
        await api('logout');
        setMode('login');
        setRouter(null);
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
      if (typeof next.vpn !== 'boolean') throw new Error('network');
      setRouter(next);
      setMode('home');
    } catch (error) {
      const code = errorCode(error);
      if (code === 'session') {
        setMode('login');
        setRouter(null);
        if (mode === 'loading') return;
      } else if (stage === 'status' || stage === 'vpn' || stage === 'check') {
        setMode('home');
        setRouter(null);
      }
      setNotice(errorText[code]);
    } finally {
      setBusy(null);
    }
  }
  // Load the session only on mount. Subsequent refreshes are explicit.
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
    } else void run('login', data);
  }
  const first = mode === 'activate';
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
          <section>
            <div className="eyebrow">
              <FiWifi /> личный кабинет
            </div>
            <h1>{router?.name || 'домашний роутер'}</h1>
            <div className="state" role="status">
              <i className={router?.vpn ? 'on' : ''} />
              {busy === 'vpn'
                ? 'проверяем переключение…'
                : router
                  ? `VPN ${router.vpn ? 'вкл' : 'выкл'}`
                  : 'статус неизвестен'}
            </div>
            {router && (
              <p>
                {router.vpn
                  ? 'выбранные сервисы открываются через VPN. остальные сайты работают напрямую'
                  : 'сайты открываются напрямую. после перезагрузки проверь состояние VPN'}
              </p>
            )}
            {notice && <p role="alert">{notice}</p>}
            {router &&
              (ask ? (
                <div className="confirm">
                  <p>
                    {router.vpn
                      ? 'выключить VPN для всех устройств в этой сети? часть сайтов может перестать открываться'
                      : 'включить VPN для всех устройств в этой сети?'}
                  </p>
                  <div className="actions">
                    <button onClick={() => setAsk(false)}>отмена</button>
                    <button className="main" onClick={() => run('vpn', { enabled: !router.vpn })}>
                      {router.vpn ? 'выключить' : 'включить'}
                    </button>
                  </div>
                </div>
              ) : (
                <button className="main" disabled={!!busy} onClick={() => setAsk(true)}>
                  <FiPower />
                  {router.vpn ? 'выключить VPN' : 'включить VPN'}
                </button>
              ))}
            {!ask && (
              <div className="actions">
                <button disabled={!!busy} onClick={() => run('status')}>
                  <FiRefreshCw />
                  {busy === 'status' ? 'обновляем…' : 'обновить'}
                </button>
                {router && (
                  <button disabled={!!busy} onClick={() => run('check')}>
                    <FiCheck />
                    {busy === 'check' ? 'проверяем…' : 'диагностика'}
                  </button>
                )}
              </div>
            )}
            {router?.total !== undefined && (
              <p role="status">
                {router.total > 0
                  ? `пройдено проверок · ${router.passed} из ${router.total}`
                  : 'нет результатов'}
                {router.passed !== router.total && ' · проверь состояние VPN и повтори позже'}
              </p>
            )}
            <p className="note">
              переключение действует на домашнюю сеть. для проверки заново открой сайт через
              несколько секунд
            </p>
          </section>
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
              после покупки открой подписку на телефоне, установи Happ и импортируй подписку. доступ
              к настройкам роутера остаётся в этом кабинете
            </p>
          </details>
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
