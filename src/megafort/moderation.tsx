import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Link, Navigate, useLocation } from 'react-router';
import App from '../App';
import { AppWithNavigator } from '../AppWithNavigator';
import { apiClient } from '../api/client';
import i18n, { i18nReady } from '../i18n';
import { useAuthStore } from '../store/auth';
import type { User } from '../types';
import '../styles/globals.css';

// This build has its own HttpOnly session. Never reuse production auth or refresh tokens.
apiClient.interceptors.request.clear();
apiClient.interceptors.response.clear();
apiClient.defaults.baseURL = '/api';
useAuthStore.persist.setOptions({ name: 'mf-moderation', partialize: () => ({}) });
const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
async function logout() {
  await apiClient.post('/cabinet/auth/logout').finally(() => location.replace('/cabinet/login'));
}
apiClient.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && useAuthStore.getState().isAuthenticated)
    location.replace('/cabinet/login');
  return Promise.reject(error);
});

function Login() {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setPending(true);
    try {
      await apiClient.post('/cabinet/auth/email/login', Object.fromEntries(fields));
      const { data } = await apiClient.get<User>('/cabinet/auth/me');
      useAuthStore.setState({ user: data, isAuthenticated: true });
    } catch {
      setError('не удалось войти. проверь почту и пароль или попробуй позже');
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-6 py-10">
      <a href="/" className="text-lg font-semibold">
        Megafort VPN
      </a>
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold">личный кабинет</h1>
        <p className="text-sm text-dark-300">вход по приглашению · тестовый аккаунт</p>
      </div>
      <form onSubmit={submit} className="space-y-5" method="post">
        <label className="block text-sm">
          почта
          <input
            className="mt-2 block w-full rounded-xl border border-dark-600 bg-dark-800 p-3 text-base"
            name="email"
            type="email"
            autoComplete="username"
            required
          />
        </label>
        <label className="block text-sm">
          пароль
          <input
            className="mt-2 block w-full rounded-xl border border-dark-600 bg-dark-800 p-3 text-base"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl bg-[#13735d] p-3 font-semibold text-white"
        >
          {pending ? 'входим…' : 'войти'}
        </button>
      </form>
      <p className="text-sm text-dark-300">регистрация закрыта. платежи и автосписания отключены</p>
      <a href="/privacy" className="text-sm underline">
        политика конфиденциальности
      </a>
    </main>
  );
}

function Cabinet() {
  const { pathname } = useLocation();
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  if (!authenticated) return <Login />;
  if (pathname === '/login' || pathname.startsWith('/auth/')) return <Navigate replace to="/" />;
  const checkout = pathname === '/buy/megafort';
  return (
    <>
      <nav
        style={{ marginTop: checkout || pathname === '/payment-example' ? 0 : 64 }}
        className="relative z-30 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 bg-[#14372f] px-4 py-3 text-sm text-white"
      >
        <span>тестовый кабинет · без списаний</span>
        <Link className="underline" to="/">
          главная
        </Link>
        <Link className="underline" to="/profile">
          профиль
        </Link>
        <Link className="underline" to="/subscriptions/1">
          подписка
        </Link>
        <Link className="underline" to="/balance">
          баланс
        </Link>
        <Link className="underline" to="/buy/megafort">
          тарифы и оплата
        </Link>
        <button type="button" className="underline" onClick={logout}>
          выйти
        </button>
        {checkout && <p className="w-full text-center">для проверки используй почту для входа</p>}
      </nav>
      {pathname === '/payment-example' ? (
        <section className="mx-auto max-w-md space-y-5 px-4 py-12">
          <h1 className="text-2xl font-semibold">пример оплаты через СБП</h1>
          <p>деньги не списаны, автопродление не подключено</p>
          <Link className="underline" to="/buy/megafort">
            к выбору тарифа
          </Link>
        </section>
      ) : (
        <App />
      )}
    </>
  );
}

async function start() {
  await i18nReady;
  await i18n.changeLanguage('ru');
  const user = await apiClient
    .get<User>('/cabinet/auth/me')
    .then((r) => r.data)
    .catch(() => null);
  useAuthStore.setState({
    user,
    isAuthenticated: !!user,
    isLoading: false,
    isAdmin: false,
    accessToken: null,
    refreshToken: null,
    logout,
  });
  i18n.addResourceBundle(
    'ru',
    'translation',
    {
      common: { units: { gb: 'гб', mb: 'мб', tb: 'тб' } },
      dashboard: {
        welcome: 'личный кабинет',
        yourSubscription: 'подписка',
        viewSubscription: 'управление подпиской',
      },
    },
    true,
    true,
  );
  const root = document.getElementById('root');
  if (!root) return;
  createRoot(root).render(
    <QueryClientProvider client={client}>
      <AppWithNavigator basename="/cabinet">
        <Cabinet />
      </AppWithNavigator>
    </QueryClientProvider>,
  );
}
void start();
