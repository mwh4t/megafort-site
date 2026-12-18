import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query';
import { type AxiosInstance, isAxiosError } from 'axios';
import { type FormEvent, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  FiArrowRight,
  FiCreditCard,
  FiEye,
  FiEyeOff,
  FiHelpCircle,
  FiHome,
  FiLogOut,
  FiMoon,
  FiSun,
  FiUser,
  FiLayers,
  FiShield,
} from 'react-icons/fi';
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router';
import type { User } from '../../types';
import { Checkout, Receipt } from './Checkout';
import {
  BalancePage,
  Connection,
  Dashboard,
  Documents,
  Help,
  Profile,
  SubscriptionPage,
} from './Pages';
import { Renewal, TopUp } from './Renewal';
import { type Area, labels, readCabinet } from './data';
import './cabinet.css';

const themeKey = 'megafort-site-theme';
const prefersLight = window.matchMedia('(prefers-color-scheme: light)');
function readTheme() {
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    /* private mode */
  }
  return prefersLight.matches ? 'light' : 'dark';
}
function Theme() {
  const [theme, setTheme] = useState(readTheme);
  useEffect(() => {
    function sync() {
      setTheme(readTheme());
    }
    prefersLight.addEventListener('change', sync);
    window.addEventListener('storage', sync);
    return () => {
      prefersLight.removeEventListener('change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const light = theme === 'light';
  function toggle() {
    const next = light ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      localStorage.setItem(themeKey, next);
    } catch {
      /* this tab only */
    }
  }
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  const label = light ? 'тёмная тема' : 'светлая тема';
  return (
    <button className="icon" type="button" aria-label={label} title={label} onClick={toggle}>
      {light ? <FiMoon /> : <FiSun />}
    </button>
  );
}

function Login({ api, onLogin }: { api: AxiosInstance; onLogin: (user: User) => void }) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post<{ user: User }>(
        '/cabinet/auth/email/login',
        Object.fromEntries(fields),
      );
      onLogin(data.user);
    } catch (err) {
      const status = isAxiosError(err) && err.response?.status;
      setError(
        status === 429
          ? 'слишком много попыток. подожди минуту'
          : status === 401
            ? 'проверь почту и пароль'
            : 'не удалось войти. попробуй ещё раз',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="entrance">
      <form className="card login stack" method="post" onSubmit={submit}>
        <div>
          <h1>личный кабинет</h1>
          <p>вход по приглашению</p>
        </div>
        <label>
          {labels.profile.email}
          <input
            required
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            type="email"
            name="email"
          />
        </label>
        <div>
          <label htmlFor="password">{labels.auth.password}</label>
          <div className="password">
            <input
              required
              id="password"
              autoComplete="current-password"
              type={visible ? 'text' : 'password'}
              name="password"
            />
            <button
              className="icon"
              type="button"
              aria-label={visible ? 'скрыть пароль' : 'показать пароль'}
              onClick={() => setVisible(!visible)}
            >
              {visible ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={busy}>
          {busy ? 'входим…' : 'войти'}
          <FiArrowRight />
        </button>
        <p className="fine center">тестовый доступ · без списаний</p>
      </form>
    </div>
  );
}

const items = [
  ['/', labels.nav.dashboard, FiHome],
  ['/subscriptions/1', labels.subscription.title, FiShield],
  ['/buy/megafort', 'тарифы', FiLayers],
  ['/balance', labels.nav.balance, FiCreditCard],
  ['/profile', 'профиль', FiUser],
] as const;

function Navigation() {
  return (
    <nav aria-label="разделы кабинета">
      {items.map(([to, label, Icon]) => (
        <NavLink key={to} to={to}>
          <Icon />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function Failure({ retry }: { retry: () => void }) {
  return (
    <section className="card narrow stack">
      <h1>{labels.lite.error.load}</h1>
      <p>{labels.lite.error.hint}</p>
      <button type="button" onClick={retry}>
        {labels.lite.error.retry}
      </button>
    </section>
  );
}

function Screens({ api, area, user }: { api: AxiosInstance; area: Area; user: User }) {
  const current = useQuery({ queryKey: ['cabinet', user.id], queryFn: () => readCabinet(api) });
  if (current.isError) return <Failure retry={() => void current.refetch()} />;
  if (!current.data) return <p role="status">загружаем…</p>;
  const props = {
    api,
    area,
    data: current.data,
    refresh: async () => {
      await current.refetch();
    },
  };
  return (
    <Routes>
      <Route path="/" element={<Dashboard {...props} />} />
      <Route path="/subscriptions/1" element={<SubscriptionPage {...props} />} />
      <Route path="/subscriptions/1/renew" element={<Renewal {...props} />} />
      <Route path="/balance" element={<BalancePage {...props} />} />
      <Route path="/balance/top-up" element={<TopUp {...props} />} />
      <Route path="/balance/top-up/platega" element={<TopUp {...props} />} />
      <Route path="/buy/megafort" element={<Checkout {...props} user={user} />} />
      <Route path="/payment-example" element={<Receipt {...props} />} />
      <Route path="/connection" element={<Connection />} />
      <Route path="/profile" element={<Profile user={user} />} />
      <Route path="/support" element={<Help />} />
      <Route path="/info" element={<Documents />} />
      <Route path="/login" element={<Navigate replace to="/" />} />
      {['/subscriptions', '/subscription', '/subscription/1'].map((path) => (
        <Route key={path} path={path} element={<Navigate replace to="/subscriptions/1" />} />
      ))}
      <Route path="/subscription/purchase" element={<Navigate replace to="/buy/megafort" />} />
      <Route path="/connection/qr" element={<Navigate replace to="/connection" />} />
      <Route path="/profile/accounts" element={<Navigate replace to="/profile" />} />
      <Route path="/balance/saved-cards" element={<Navigate replace to="/balance" />} />
      {['offer', 'privacy', 'rules'].map((doc) => (
        <Route key={doc} path={doc} element={<Documents />} />
      ))}
      <Route
        path="*"
        element={
          <section className="card narrow stack">
            <h1>раздел недоступен</h1>
            <Link to="/">на главную</Link>
          </section>
        }
      />
    </Routes>
  );
}

function Cabinet({ api, area }: { api: AxiosInstance; area: Area }) {
  const client = useQueryClient();
  const { pathname, hash } = useLocation();
  const review = area === 'review';
  const me = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      try {
        return (await api.get<User>('/cabinet/auth/me')).data;
      } catch (e) {
        if (isAxiosError(e) && e.response?.status === 401) return null;
        throw e;
      }
    },
    staleTime: 60000,
  });
  const [failed, setFailed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  async function logout() {
    setLeaving(true);
    try {
      await api.post('/cabinet/auth/logout', {});
      client.clear();
      location.replace('/cabinet/login');
    } catch {
      setFailed(true);
      setLeaving(false);
    }
  }
  useEffect(() => {
    if (pathname === '/subscriptions/1' && hash === '#devices')
      document.getElementById('devices')?.scrollIntoView();
    else window.scrollTo(0, 0);
    document.querySelector('main')?.focus({ preventScroll: true });
  }, [pathname, hash]);
  useEffect(() => {
    if (review || !me.data) return;
    const recheck = () => {
      void client.invalidateQueries({ queryKey: ['profile'] });
    };
    const timer = window.setInterval(recheck, 60000);
    window.addEventListener('pageshow', recheck);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pageshow', recheck);
    };
  }, [client, review, me.data]);
  useEffect(() => {
    if (me.data === null) client.removeQueries({ queryKey: ['cabinet'] });
  }, [me.data, client]);
  const signed = !!me.data && !me.isError;
  return (
    <div className={signed ? 'shell signed' : 'shell'}>
      <header>
        <a className="brand" href="/">
          <span aria-hidden="true">M</span>Megafort VPN
        </a>
        {signed && <Navigation />}
        <div className="actions">
          {signed && (
            <Link to="/support" className="icon" aria-label="помощь" title="помощь">
              <FiHelpCircle />
            </Link>
          )}
          <Theme />
          {signed && !review && (
            <button
              type="button"
              disabled={leaving}
              className="icon"
              title="выйти"
              aria-label="выйти"
              onClick={logout}
            >
              <FiLogOut />
            </button>
          )}
        </div>
      </header>
      <main tabIndex={-1}>
        {failed && <p role="alert">не удалось выйти. попробуй ещё раз</p>}
        {me.isError ? (
          <Failure retry={() => void me.refetch()} />
        ) : me.isPending ? (
          <p role="status">загружаем…</p>
        ) : me.data ? (
          <Screens api={api} area={area} user={me.data} />
        ) : (
          <Login api={api} onLogin={(user) => client.setQueryData(['profile'], user)} />
        )}
      </main>
      <footer>
        {signed ? (
          <span>{review ? 'демо' : 'тестовый кабинет'} · без списаний</span>
        ) : (
          <a href="/">на сайт</a>
        )}
        <div>
          <a href="/offer">{labels.footer.offer}</a>
          <a href="/privacy">{labels.footer.privacy}</a>
          <a href="/rules">{labels.footer.rules}</a>
        </div>
      </footer>
    </div>
  );
}

export function mountCabinet(api: AxiosInstance, area: Area) {
  const root = document.getElementById('root');
  if (!root) return;
  document.documentElement.dataset.theme = readTheme();
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
  });
  if (area === 'cabinet') {
    api.interceptors.response.use(undefined, (err) => {
      if (err.response?.status === 401 && !err.config?.url?.startsWith('/cabinet/auth/')) {
        client.setQueryData(['profile'], null);
      }
      return Promise.reject(err);
    });
  }
  createRoot(root).render(
    <QueryClientProvider client={client}>
      <BrowserRouter basename={`/${area}`}>
        <Cabinet api={api} area={area} />
      </BrowserRouter>
    </QueryClientProvider>,
  );
}
