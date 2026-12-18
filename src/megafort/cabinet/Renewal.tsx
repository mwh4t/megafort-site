import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { FiArrowRight } from 'react-icons/fi';
import { date, labels, money, period, type ScreenProps } from './data';

// Writes exist only in the browser-only review adapter.
function useReviewAction({ area, refresh }: ScreenProps) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  async function run(action: () => Promise<unknown>, success: string) {
    if (area !== 'review' || pending) return;
    setPending(true);
    setMessage('');
    try {
      await action();
      await refresh();
      setMessage(success);
    } catch {
      setMessage('не удалось применить. попробуй ещё раз');
    } finally {
      setPending(false);
    }
  }
  return { pending, run, message };
}
export function Renewal(props: ScreenProps) {
  const {
    data: { sub, balance, renewal },
    area,
    api,
  } = props;
  const { run, pending, message } = useReviewAction(props);
  const [selected, setSelected] = useState(renewal[0]);
  const shortage = selected?.price_kopeks - balance;
  return (
    <section className="card narrow stack">
      <div>
        <h1>продлить подписку</h1>
        <p>
          {sub.tariff_name} · до {date(sub.end_date)}
        </p>
      </div>
      <div className="plans">
        {renewal.map((item) => (
          <label key={item.period_days} className="option">
            <input
              type="radio"
              name="renew"
              disabled={pending}
              checked={selected.period_days === item.period_days}
              onChange={() => setSelected(item)}
            />
            <span className="spread">
              <span>{period(item.period_days)}</span>
              <strong>{money(item.price_kopeks)}</strong>
            </span>
          </label>
        ))}
      </div>
      {message && <p role="status">{message}</p>}
      {area === 'review' && selected ? (
        <>
          <span>на балансе {money(balance)}</span>
          {shortage > 0 ? (
            <Link to="/balance/top-up" className="button">
              не хватает {money(shortage)} · пополнить
            </Link>
          ) : (
            <button
              className="primary"
              type="button"
              disabled={pending}
              onClick={() =>
                run(
                  () =>
                    api.post('/cabinet/subscription/renew', {
                      period_days: selected.period_days,
                      expected_end_date: sub.end_date,
                    }),
                  'подписка продлена в демо',
                )
              }
            >
              продлить в демо за {money(selected.price_kopeks)}
            </button>
          )}
        </>
      ) : (
        <>
          <p>в тестовом кабинете можно проверить оплату без списаний</p>
          <Link to="/buy/megafort" state={{ days: selected?.period_days }} className="primary">
            к оплате
            <FiArrowRight />
          </Link>
        </>
      )}
      <Link to="/subscriptions/1">к подписке</Link>
    </section>
  );
}
export function TopUp({ data, area, api }: ScreenProps) {
  const method = data.methods.find((m) => m.id === 'platega' && m.is_available);
  const [value, setValue] = useState('200');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const navigate = useNavigate();
  if (!method) return <Link to="/balance">к балансу</Link>;
  const amount = Number(value) * 100;
  const valid =
    Number.isInteger(Number(value)) &&
    amount >= method.min_amount_kopeks &&
    amount <= method.max_amount_kopeks;
  async function show() {
    if (pending || !valid) return;
    setPending(true);
    setError(false);
    try {
      if (area === 'review')
        await api.post('/cabinet/balance/topup', {
          payment_method: 'platega',
          amount_kopeks: amount,
        });
      navigate('/payment-example', { state: { amount, topup: true } });
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="card narrow stack">
      <div>
        <h1>пополнить баланс</h1>
        <p>пример оплаты через СБП · без списаний</p>
      </div>
      <label>
        сумма в рублях
        <input
          type="number"
          inputMode="numeric"
          value={value}
          min={method.min_amount_kopeks / 100}
          max={method.max_amount_kopeks / 100}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <div className="choices">
        {method.quick_amounts?.map((k) => (
          <button
            type="button"
            key={k}
            aria-pressed={amount === k}
            onClick={() => setValue(String(k / 100))}
          >
            {money(k)}
          </button>
        ))}
      </div>
      {!valid && (
        <p role="alert">
          введи сумму от {money(method.min_amount_kopeks)} до {money(method.max_amount_kopeks)}
        </p>
      )}
      {error && <p role="alert">не удалось открыть пример оплаты</p>}
      <button type="button" className="primary" disabled={!valid || pending} onClick={show}>
        пример оплаты
        <FiArrowRight />
      </button>
      <Link to="/balance">к балансу</Link>
    </section>
  );
}

export function ReviewOptions(props: ScreenProps) {
  const {
    data: { sub, mobile, balance },
    api,
  } = props;
  const { pending, run, message } = useReviewAction(props);
  const [gb, setGb] = useState(mobile.packages[0]?.gb);
  const pkg = mobile.packages.find((p) => p.gb === gb);
  return (
    <>
      <section className="card stack">
        <h2>{labels.subscription.autopay}</h2>
        <p className="fine">
          за {sub.autopay_days_before} дн. до конца подписки · без списаний с карты и СБП
        </p>
        <div className="choices">
          {[1, 3, 5, 7].map((days) => (
            <button
              type="button"
              key={days}
              disabled={pending}
              aria-pressed={sub.autopay_days_before === days}
              onClick={() =>
                run(
                  () =>
                    api.patch('/cabinet/subscription/autopay', {
                      enabled: sub.autopay_enabled,
                      days_before: days,
                    }),
                  'срок обновлён в демо',
                )
              }
            >
              {days} дн.
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={pending}
          aria-pressed={sub.autopay_enabled}
          onClick={() =>
            run(
              () => api.patch('/cabinet/subscription/autopay', { enabled: !sub.autopay_enabled }),
              'настройка обновлена в демо',
            )
          }
        >
          {sub.autopay_enabled ? 'выключить в демо' : 'включить в демо'}
        </button>
      </section>
      {message && <p role="status">{message}</p>}
      {mobile.available && pkg && (
        <section className="card stack">
          <h2>мобильный трафик</h2>
          <p>
            {mobile.used_gb} / {mobile.limit_gb} гб · на балансе {money(balance)}
          </p>
          <div className="choices">
            {mobile.packages.map((p) => (
              <button
                key={p.gb}
                type="button"
                aria-pressed={gb === p.gb}
                disabled={pending}
                onClick={() => setGb(p.gb)}
              >
                +{p.gb} гб
              </button>
            ))}
          </div>
          {balance >= pkg.price_kopeks ? (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                run(
                  () => api.post('/cabinet/subscription/mobile-traffic/buy', { gb }),
                  `добавлено ${gb} гб в демо`,
                )
              }
            >
              добавить в демо за {money(pkg.price_kopeks)}
            </button>
          ) : (
            <Link to="/balance/top-up">
              не хватает {money(pkg.price_kopeks - balance)} · пополнить
            </Link>
          )}
        </section>
      )}
    </>
  );
}
