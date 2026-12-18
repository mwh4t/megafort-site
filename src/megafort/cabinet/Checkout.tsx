import { useState, type FormEvent } from 'react';
import { FiCheck, FiArrowRight } from 'react-icons/fi';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import type { User } from '../../types';
import { labels, money, period, type ScreenProps } from './data';

export function Checkout({ data, api, user, area }: ScreenProps & { user: User }) {
  const { tariffs } = data.landing;
  const navigate = useNavigate();
  const [tariff, setTariff] = useState(tariffs[0]);
  const { state } = useLocation();
  const [days, setDays] = useState(
    tariff.periods.find((p) => p.days === state?.days)?.days ?? tariff.periods[0].days,
  );
  const [auto, setAuto] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const price = tariff.periods.find((p) => p.days === days)?.price_kopeks;
  const copy = labels.landing;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!consent || !price || busy) return;
    setBusy(true);
    setError(false);
    try {
      const { data: result } = await api.post<{ payment_url: string }>(
        '/cabinet/landing/megafort/purchase',
        {
          tariff_id: tariff.id,
          period_days: days,
          payment_mode: auto ? 'balance_autopay' : 'one_time',
          payment_method: 'platega_2',
          is_gift: false,
          contact_type: 'email',
          contact_value: user.email || 'demo@example.org',
        },
      );
      const url = new URL(result.payment_url, location.origin);
      // Never follow an external checkout URL in either public preview.
      if (url.origin !== location.origin || url.pathname !== `/${area}/payment-example`)
        throw new Error('invalid preview');
      navigate('/payment-example', { state: { amount: price, auto, name: tariff.name, days } });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h1>тарифы и оплата</h1>
      <form onSubmit={submit}>
        <fieldset disabled={busy} className="columns checkout">
          <div className="stack">
            <section>
              <h2>срок</h2>
              <div className="choices">
                {tariff.periods.map((p) => (
                  <button
                    key={p.days}
                    type="button"
                    aria-pressed={p.days === days}
                    onClick={() => {
                      setError(false);
                      setDays(p.days);
                      setConsent(false);
                    }}
                  >
                    {period(p.days)}
                  </button>
                ))}
              </div>
            </section>
            <section>
              <h2>тариф</h2>
              <div className="plans">
                {tariffs.map((t) => {
                  const option = t.periods.find((p) => p.days === days);
                  return (
                    <label key={t.id} className="option">
                      <input
                        type="radio"
                        name="tariff"
                        checked={t.id === tariff.id}
                        disabled={!option}
                        onChange={() => {
                          setError(false);
                          setTariff(t);
                          setConsent(false);
                        }}
                      />
                      <span>
                        <span className="spread">
                          <strong>{t.name}</strong>
                          <strong>{option ? money(option.price_kopeks) : 'нет'}</strong>
                        </span>
                        <small>{t.description?.replace(/ · \d+ гб в месяц/gu, '')}</small>
                        <small>
                          {t.traffic_limit_gb} гб в месяц · {t.device_limit} устройств
                        </small>
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          </div>
          <section className="card stack">
            <div>
              <h2>оплата через СБП</h2>
              <p className="fine">пример оплаты · деньги не спишутся</p>
            </div>
            <div className="modes">
              {[false, true].map((value) => (
                <label key={String(value)} className="option">
                  <input
                    name="mode"
                    type="radio"
                    checked={auto === value}
                    onChange={() => {
                      setError(false);
                      setAuto(value);
                      setConsent(false);
                    }}
                  />
                  <span>
                    <strong>{value ? copy.balanceAutopayLabel : copy.oneTimeLabel}</strong>
                    <small>{value ? copy.balanceAutopayDesc : copy.oneTimeDesc}</small>
                  </span>
                </label>
              ))}
            </div>
            <div className="spread total">
              <span>{copy.total}</span>
              <strong>{price ? money(price) : 'нет'}</strong>
            </div>
            <label className="consent">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>
                {auto ? copy.consentBalanceAutopay : copy.consentOneTime}{' '}
                <a href="/offer" target="_blank" rel="noreferrer">
                  {copy.offerLink}
                </a>
              </span>
            </label>
            {error && <p role="alert">не удалось открыть пример оплаты. попробуй ещё раз</p>}
            <button className="primary" disabled={!consent || !price} type="submit">
              {busy ? 'открываем…' : 'пример оплаты'}
              <FiArrowRight />
            </button>
          </section>
        </fieldset>
      </form>
    </>
  );
}

export function Receipt({ data }: ScreenProps) {
  const { state } = useLocation();
  const [query] = useSearchParams();
  const topup = state?.topup || (query.has('amount') && query.get('source') !== 'checkout');
  const amount = state?.amount ?? Number(query.get('amount')) * 100;
  const valid = topup
    ? amount >= 20000 && amount <= 200000
    : data.landing.tariffs.some((t) => t.periods.some((p) => p.price_kopeks === amount));
  return (
    <section className="card narrow stack">
      <FiCheck className="result" />
      <h1>пример оплаты через СБП</h1>
      {valid && (
        <div>
          <h2 className="big">{money(amount)}</h2>
          {state?.name && (
            <p>
              {state.name} · {period(state.days)}
            </p>
          )}
          <p>
            {topup
              ? 'пополнение баланса'
              : (state?.auto ?? query.get('mode') === 'balance_autopay')
                ? labels.landing.balanceAutopayLabel
                : labels.landing.oneTimeLabel}
          </p>
        </div>
      )}
      <p>деньги не списаны, автопродление не подключено</p>
      <Link className="primary" to={topup ? '/balance' : '/buy/megafort'}>
        {topup ? 'к балансу' : 'к выбору тарифа'}
      </Link>
    </section>
  );
}
