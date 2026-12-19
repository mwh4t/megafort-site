import { useState, type ReactNode } from 'react';
import {
  FiArrowRight,
  FiArrowUpRight,
  FiChevronRight,
  FiCreditCard,
  FiGrid,
  FiMonitor,
  FiSmartphone,
  FiWifi,
} from 'react-icons/fi';
import { Link } from 'react-router';
import type { User } from '../../types';
import { PLATFORMS } from '../platforms';
import { bot, date, labels, money, type CabinetData, type ScreenProps } from './data';
import { ReviewOptions } from './Renewal';

function Row({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link className="row" to={to}>
      {children}
      <FiChevronRight />
    </Link>
  );
}
function Usage({ sub }: { sub: CabinetData['sub'] }) {
  return (
    <div className="usage">
      <div className="spread">
        <span>трафик</span>
        <span>
          {sub.traffic_used_gb} / {sub.traffic_limit_gb} гб
        </span>
      </div>
      <progress aria-label="трафик" max={sub.traffic_limit_gb} value={sub.traffic_used_gb} />
    </div>
  );
}
function Plan({ sub, children }: { sub: CabinetData['sub']; children: ReactNode }) {
  return (
    <section className="card stack plan">
      <div>
        <div className="spread">
          <span className="fine">тариф</span>
          <span className="tag">до {date(sub.end_date)}</span>
        </div>
        <h2 className="big">{sub.tariff_name}</h2>
      </div>
      <Usage sub={sub} />
      {children}
    </section>
  );
}
export function Dashboard({ data }: { data: CabinetData }) {
  return (
    <>
      <h1>личный кабинет</h1>
      <div className="columns overview">
        <Plan sub={data.sub}>
          <div className="buttons">
            <Link className="primary" to="/subscriptions/1">
              подписка
              <FiArrowRight />
            </Link>
            <Link className="button" to="/buy/megafort">
              тарифы и оплата
            </Link>
          </div>
        </Plan>
        <div className="stack small-gap">
          <Link className="card metric" to="/balance">
            <FiCreditCard />
            <span>баланс</span>
            <strong>{money(data.balance)}</strong>
            <FiChevronRight />
          </Link>
          <Link className="card metric" to="/subscriptions/1#devices">
            <FiMonitor />
            <span>устройства</span>
            <strong>
              {data.devices.length} из {data.sub.device_limit}
            </strong>
            <FiChevronRight />
          </Link>
          <Link className="card metric" to="/connection">
            <FiWifi />
            <span>как подключиться</span>
            <FiChevronRight />
          </Link>
        </div>
      </div>
    </>
  );
}

export function SubscriptionPage(props: ScreenProps) {
  const { data, area } = props;
  const { sub, devices } = data;
  return (
    <>
      <h1>подписка</h1>
      <div className="columns">
        <div className="stack">
          <Plan sub={sub}>
            <div className="buttons">
              <Link className="primary" to="/subscriptions/1/renew">
                продлить
                <FiArrowRight />
              </Link>
              <Link className="button" to="/buy/megafort">
                сменить тариф
              </Link>
            </div>
          </Plan>
          {area === 'review' ? (
            <ReviewOptions {...props} />
          ) : (
            <section className="card">
              <div className="spread">
                <h2>автопродление</h2>
                <span className="tag">выкл</span>
              </div>
              <p>в тестовом кабинете деньги не списываются</p>
            </section>
          )}
        </div>
        <div className="stack">
          <section className="card" id="devices">
            <div className="spread">
              <h2>устройства</h2>
              <span className="fine">
                {devices.length} из {sub.device_limit}
              </span>
            </div>
            {devices.map((d) => (
              <div className="row" key={d.hwid}>
                {d.platform === 'iOS' ? <FiSmartphone /> : <FiMonitor />}
                {d.local_name || d.device_model}
                <small>{d.platform}</small>
              </div>
            ))}
            <Row to="/connection">как подключиться</Row>
          </section>
          <section className="card">
            <h2>роутеры</h2>
            <p>управление по приглашению</p>
            <a className="row" href="/home/">
              мои роутеры
              <FiArrowUpRight />
            </a>
          </section>
        </div>
      </div>
    </>
  );
}

export function BalancePage({ data, area }: ScreenProps) {
  return (
    <>
      <h1>баланс</h1>
      <div className="columns">
        <section className="card stack">
          <div>
            <span className="fine">доступно</span>
            <h2 className="big">{money(data.balance)}</h2>
          </div>
          <Link className="primary" to="/balance/top-up">
            {area === 'review' ? 'пополнить' : 'пример пополнения'}
            <FiArrowRight />
          </Link>
          <p className="fine">карта не привязана · без автосписаний</p>
        </section>
        <section className="card">
          <h2>история операций</h2>
          {data.history.length === 0 && <p>операций пока нет</p>}
          {data.history.map((tx) => (
            <div className="row" key={tx.id}>
              <div>
                {tx.description}
                <p className="fine">{date(tx.created_at)}</p>
              </div>
              <strong>
                {tx.amount_kopeks > 0 ? '+' : ''}
                {money(tx.amount_kopeks)}
              </strong>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}

export function Profile({ user }: { user: User }) {
  return (
    <>
      <h1>профиль</h1>
      <div className="columns">
        <section className="card">
          <h2>аккаунт</h2>
          <dl>
            <div>
              <dt>имя</dt>
              <dd>{user.first_name}</dd>
            </div>
            {user.email && (
              <div>
                <dt>почта</dt>
                <dd>{user.email}</dd>
              </div>
            )}
            <div>
              <dt>дата регистрации</dt>
              <dd>{date(user.created_at)}</dd>
            </div>
          </dl>
          <p className="fine">
            {user.email
              ? 'вход по почте и паролю · почта подтверждена'
              : 'в демо данные не сохраняются'}
          </p>
        </section>
        <section className="card">
          <h2>сервис</h2>
          <Row to="/support">помощь</Row>
          <Row to="/info">о сервисе</Row>
          <a className="row" href="/home/">
            мои роутеры
            <FiArrowUpRight />
          </a>
        </section>
      </div>
    </>
  );
}

export function Documents() {
  return (
    <section className="card narrow">
      <h1>{labels.info.title}</h1>
      <p>Megafort VPN для телефона, компьютера и домашнего роутера</p>
      <a className="row" href="/offer">
        {labels.footer.offer}
        <FiArrowUpRight />
      </a>
      <a className="row" href="/privacy">
        {labels.footer.privacy}
        <FiArrowUpRight />
      </a>
      <a className="row" href="/rules">
        {labels.footer.rules}
        <FiArrowUpRight />
      </a>
      <a className="row" href="/">
        на сайт
        <FiArrowUpRight />
      </a>
    </section>
  );
}
export function Help() {
  return (
    <section className="card narrow">
      <h1>помощь</h1>
      <p>по вопросам подключения и оплаты напиши в раздел «помощь» в боте</p>
      <a className="row" href={bot}>
        открыть бота в Telegram
        <FiArrowUpRight />
      </a>
      <Row to="/connection">как подключиться</Row>
      <Row to="/info">о сервисе</Row>
    </section>
  );
}
export function Connection() {
  const [platform, setPlatform] = useState(PLATFORMS[0]);
  return (
    <>
      <h1>как подключиться</h1>
      <div className="columns">
        <section className="card stack">
          <h2>выбери приложение</h2>
          <div className="choices">
            {PLATFORMS.map((p) => (
              <button
                type="button"
                aria-pressed={p.id === platform.id}
                onClick={() => setPlatform(p)}
                key={p.id}
              >
                {p.label}
              </button>
            ))}
          </div>
          {platform.ruStoreWarning && <p className="fine">{platform.ruStoreWarning}</p>}
          <div>
            {platform.apps.map((app) => (
              <div key={app.name}>
                <a className="row" href={app.storeUrl} target="_blank" rel="noreferrer">
                  <FiGrid />
                  {app.name}
                  <small>{app.storeLabel}</small>
                  <FiArrowUpRight />
                </a>
                {(app.downloads || app.altUrl) && (
                  <div className="client-links">
                    {app.altUrl && (
                      <a href={app.altUrl} rel="noreferrer" target="_blank">
                        {app.altLabel}
                      </a>
                    )}
                    {app.downloads?.map(({ label, url }) => (
                      <a key={url} href={url} rel="noreferrer" target="_blank">
                        {label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
        <section className="card">
          <h2>подключение</h2>
          <p>открой подписку в боте и нажми «подключиться»</p>
          <p>выбери устройство и приложение, затем подтверди добавление подписки</p>
          <p>выбери «Авто» для своей сети и включи VPN</p>
          <p className="fine">тестовая подписка не выдаёт доступ к VPN</p>
          <a href={bot} className="row">
            открыть бота
            <FiArrowUpRight />
          </a>
          <Row to="/support">помощь</Row>
        </section>
      </div>
    </>
  );
}
