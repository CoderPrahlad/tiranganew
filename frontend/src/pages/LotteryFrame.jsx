
﻿import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './LotteryFrame.css';

export const duration = seconds =>
  seconds < 60 ? seconds + 'sec' : seconds / 60 + ' Min';

const pad = value => String(value).padStart(2, '0');

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

export function Countdown({ left }) {
  const countdown =
    pad(Math.floor(left / 60)) + ':' + pad(left % 60);

  return (
    <div
      className="wg-count"
      role="timer"
      aria-label={countdown}
    >
      {[...countdown].map((digit, i) => (
        <span key={i}>{digit}</span>
      ))}
    </div>
  );
}

export function NumberBall({
  number,
  color,
  accent = color
}) {
  return (
    <span
      className="wg-ball"
      style={{
        '--top': color,
        '--base': accent
      }}
    >
      <b>{number}</b>
    </span>
  );
}

const formatBalance = value => {
  if (
    value === null ||
    value === undefined ||
    value === ''
  ) {
    return '₹—';
  }

  const amount = Number(value);

  if (
    !Number.isFinite(amount) ||
    amount < 0
  ) {
    return '₹—';
  }

  return inr.format(amount);
};

export default function LotteryFrame({
  data,
  left,
  sound,
  busy,
  rules,
  refresh,
  changeTimer,
  walletBalance,
  practicePoints,
  currency,
  onDeposit,
  onWithdraw,
  children
}) {
  const navigate = useNavigate();
  const [panel, setPanel] = useState('');
  const dialog = useRef(null);

  const { name, seconds, timers } = data;
  const inrWallet=currency==='INR' && Number.isFinite(walletBalance);
  const needsLogin=currency==='DEMO' || data.practice;
  function openWallet(action) {
    if (!inrWallet) {
      if (needsLogin) navigate('/login', {state:{walletAction:action}});
      return;
    }
    if (action === 'withdraw') {
      if (onWithdraw) onWithdraw();
      else navigate('/account?view=Withdraw');
    } else if (onDeposit) onDeposit();
    else navigate('/wallet');
  }
  const isK3 = name === 'K3';


  const durations = isK3
    ? [
        ...timers.filter(s => s >= 60),
        ...timers.filter(s => s < 60)
      ]
    : timers;

  function open(panelName) {
    setPanel(panelName);

    if (dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }
  }

  return (
    <div className={isK3 ? 'wg lottery-ui k3' : 'wg lottery-ui'}>
      <header>
        <Link to="/" aria-label="Back to Home">
          ‹
        </Link>

        <h1 className="sr-only">{name}</h1>
        <Link to="/" className="round-brand" aria-label="Tiranga home">
          <img src="/images/tiranga/logo.png" alt="Tiranga"/>
        </Link>

        <Link to="/customer-service" aria-label="Customer service">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M2 14v-3a10 10 0 0120 0v7a3 3 0 01-3 3h-6M6 10a6 6 0 0112 0v4a6 6 0 01-12 0zM2 10h4v7H2zM18 10h4v7h-4zM9 14q3 3 6 0"/>
          </svg>
        </Link>

        {sound}


      </header>

      <section className="wg-wallet">
        <strong>
          {inrWallet ? formatBalance(walletBalance) : needsLogin ? 'INR wallet' : '—'}

          <button
            type="button"
            onClick={refresh}
            disabled={busy}
            aria-label="Refresh round and balance"
            title="Refresh balance"
          >
            ⟳
          </button>
        </strong>

        <p>
          {inrWallet ? 'Wallet balance' : needsLogin ? 'Sign in with your phone to deposit or withdraw' : 'Wallet balance unavailable'}
        </p>

        {(inrWallet || needsLogin) && <div>
          <button
            type="button"
            className="wg-withdraw-btn"
            onClick={() => openWallet('withdraw')}
          >
            Withdraw
          </button>

          <button
            type="button"
            className="wg-deposit-btn"
            onClick={() => openWallet('deposit')}
          >
            Deposit
          </button>
        </div>}
      </section>

      {currency==='DEMO' && Number.isFinite(walletBalance) && <p className="wg-free">Viewer coins · {walletBalance.toLocaleString('en-IN')} · No cash value</p>}
      {data.practice&&<p className="wg-free">Practice points · {practicePoints.toLocaleString("en-IN")} · Wallet unchanged</p>}
      <aside>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M2 9H6L12 4V20L6 15H2Z"
            fill="#679aff"
          />

          <path
            d="M15 8Q19 12 15 16M18 5Q25 12 18 19"
            fill="none"
            stroke="#679aff"
            strokeWidth="2"
          />
        </svg>

        <p>{data.message}</p>

        <button
          type="button"
          onClick={() => open('Announcement')}
        >
          Detail
        </button>
      </aside>

      <nav aria-label={name + ' round duration'}>
        {durations.map(s => (
          <button
            key={s}
            type="button"
            disabled={busy}
            aria-pressed={s === seconds}
            onClick={() => {
              if (s !== seconds) {
                changeTimer(s);
              }
            }}
          >
            <img alt="" src={s===seconds?'/images/tiranga/clock-active.png':'/images/tiranga/clock.png'}/>

            {name==='Moto Racing'?'MotoRace':name}
            <br/>
            <span className="wg-duration-label">{duration(s).replace(' ','')}</span>
          </button>
        ))}
      </nav>

      {children(() => open('How to play'))}

      <dialog
        ref={dialog}
        onClose={() => setPanel('')}
      >
        <button
          type="button"
          className="float-right px-3 text-xl"
          onClick={() => dialog.current?.close()}
          aria-label="Close"
        >
          ×
        </button>

        <h2 className="mb-3 text-lg font-bold">
          {panel}
        </h2>

        {panel === 'Announcement' && data.message}

        {panel === 'How to play' && (
          <p>{rules}</p>
        )}
      </dialog>
    </div>
  );
}
