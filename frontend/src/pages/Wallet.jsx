import { paymentOrderNumber, inputIST } from '../../../shared/ist.mjs';
import Logo from '../components/Logo';
import useAuthStore from '../store/authStore';
import useWallet from '../store/walletStore';
import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { MemberPage, when, useRemote } from '../components/Member';
import './Wallet.css';
import {demoDeposits} from './demoHistory';
import OrderNumber from '../components/OrderNumber';
import client from '../api/client';

const AMOUNTS = [100,500,1000,2000,3000,5000,10000,20000,50000];
const PAYMENT_METHODS = [
  {id:'upi-qr',label:'UPI-QR',mode:'qr'},
  {id:'upi-x',label:'UPI x QR',mode:'qr'},
  {id:'ewallet',label:'E-Wallet',mode:'app'},
  {id:'paytm-qr',label:'Paytm x QR',mode:'qr'},
  {id:'usdt',label:'USDT-TRC20'},
  {id:'bep20',label:'USDT-BEP20'}
];

function WalletSymbol({name}) {
  const paths = {
    channel: 'M2 15 14 3q2-2 4 0l3 3q2 2 0 4L9 22H5l-3-3zM4 12l8 8 2-2-8-8zM13 22h10v-2h-8z',
    amount: 'M2 15V7q0-2 2-3l10-3q2 0 2 2v3h4q2 0 2 2v3h-6a4 4 0 0 0 0 8h6q0 3-3 3H9a6 6 0 0 0-7-7M4 6h10V3zM16 13h7v4h-7a2 2 0 0 1 0-4M5 16a4 4 0 1 0 .01 0',
    book: 'M5 1h14v15H5a3 3 0 0 0 0 6h16V2h1v22H5q-4 0-4-4V5q0-4 4-4M5 18h13v2H5z',
    history: 'M1 1h18v3h3v19H5V5h12V3H3v16h1v2H1zM9 10v1h9v-1zM9 14v1h7v-1z'
  };
  return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="#639eff" fillRule="evenodd" d={paths[name]}/></svg>;
}

const inr = v => (Math.round(Math.round(Number(v)*100)*9210/100)/100).toFixed(2);
const validUsdt = v => /^\d{1,6}(\.\d{1,2})?$/.test(v) && Number(v)>=10 && Number(v)<=100000;

function UsdtForm({value, change, network}) {
  return <>
    <section className="wallet-block">
      <h2><span className="usdt-icon">₮</span> Select amount of USDT</h2>
      <div className="wallet-presets usdt-grid">
        {[100,500,1000,5000,10000,20000,30000,50000,80000,100000].map(n =>
          <button key={n} type="button" aria-pressed={Number(value) === n} onClick={() => change(String(n))}>
            <span className="usdt-icon">₮</span> {n >= 1000 ? n/1000 + 'K' : n}
          </button>)}
      </div>
      <div className="wallet-amount">
        <span className="usdt-icon">₮</span>
        <input aria-label="USDT amount" inputMode="decimal" placeholder="Please enter USDT amount"
          value={value} onChange={e => change(e.target.value)} />
        <button type="button" aria-label="Clear USDT amount" onClick={() => change('')}>×</button>
      </div>
      <div className="wallet-amount">₹
        <input readOnly aria-label="Estimated INR" placeholder="1 USDT = ₹92.10"
          value={validUsdt(value) ? inr(value) : ''}/>
      </div>
      {value && !validUsdt(value) && <p role="alert">Enter 10 to 100,000 USDT with up to two decimals.</p>}
    </section>
    <section className="wallet-block">
      <h2><WalletSymbol name="book"/> Recharge instructions</h2>
      <ul>
        <li>Minimum deposit is 10 USDT.</li>
        <li>Selected network is {network==='bep20'?'BNB Smart Chain (BEP20)':'TRON (TRC20)'}.</li>
        <li>1 USDT = ₹92.10. Submit your transaction ID and screenshot for admin review.</li>
      </ul>
    </section>
  </>;
}

async function compressReceipt(file) {
  if (!file || !['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 10*1024*1024)
    throw Error('Choose a JPG, PNG or WebP screenshot up to 10 MB.');
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const scale = Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
  canvas.width = Math.round(bitmap.width*scale);
  canvas.height = Math.round(bitmap.height*scale);
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close();
  for (const quality of [.88,.72,.55]) {
    const data = canvas.toDataURL('image/jpeg',quality);
    if (data.length <= 900000) return data;
  }
  throw Error('Choose a smaller screenshot.');
}

function UsdtPage({value, back, done, network}) {
  const endpoint='/payments/'+network;
  const label=network.toUpperCase();
  const bep=network==='bep20';
  const {data,error,reload} = useRemote(endpoint);
  const [busy,setBusy] = useState(false);
  const [notice,say] = useState('');
  const [copied,setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(data.address);
      setCopied(true);
    } catch {
      document.getElementById('tron-address').select();
      say('Address selected. Use your device’s Copy action.');
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    setBusy(true);
    say('');
    try {
      const image = await compressReceipt(form.get('receipt'));
      await client.post(endpoint,{quantity:value,address:data.address,reference:form.get('reference').trim(),image});
      done();
    } catch (err) {
      say(err.response?.data?.error || err.message || 'Could not submit. Please retry.');
      setBusy(false);
    }
  }
  return <MemberPage title={'USDT '+label} backTo={back}>
    <div className="tron-pay">
      {!validUsdt(value) ? <p>Go back and select a valid USDT amount.</p> :
       error ? <button onClick={reload}>{error} · Retry</button> :
       !data ? <p>Loading receiving address…</p> : <>
        <section>
          <strong><span className="usdt-icon">₮</span> {value} USDT</strong>
          <p>₹{inr(value)} · 1 USDT = ₹92.10</p>
          <img src={data.qr} alt={label+' receiving address QR code'}/>
          <b>{bep?'BNB Smart Chain (BEP20)':'TRON (TRC20)'} only</b>
          <input id="tron-address" aria-label="Receiving address" readOnly value={data.address} onFocus={e=>e.target.select()}/>
          <button type="button" onClick={copy}>{copied ? '✓ Copied' : 'Copy address'}</button>
        </section>
        <form onSubmit={submit}>
          <h2>Payment confirmation</h2>
          <label>Reference number (TxID)
            <input required name="reference" maxLength={bep?66:64} placeholder="Enter payment reference"/>
          </label>
          <label>Payment screenshot
            <input required type="file" name="receipt" accept="image/jpeg,image/png,image/webp"/>
          </label>
          <p>JPG, PNG or WebP · up to 10 MB</p>
          <p>Wallet credit follows admin approval.</p>
          {notice && <p role="alert">{notice}</p>}
          <button disabled={busy}>{busy ? 'Submitting…' : 'Submit payment'}</button>
        </form>
      </>}
    </div>
  </MemberPage>;
}

const money = value => value == null ? '—' :
  '₹' + Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const getError = error =>
  error?.response?.data?.error ||
  'Something went wrong. Please try again.';

const isValidAmount = value => {
  const text = String(value).trim();
  const number = Number(text);

  return /^\d+(\.\d{1,2})?$/.test(text) &&
    Number.isFinite(number) &&
    number >= 100 &&
    number <= 50000;
};

const styles = {
  page: {
    background: '#10102d',
    color: '#fff',
    minHeight: '100%',
    padding: '10px 9px 115px',
    boxSizing: 'border-box',
    fontFamily: 'Arial, sans-serif'
  },
  card: {
    background: '#20245d',
    borderRadius: 9,
    padding: 11,
    marginBottom: 12
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    background: '#141735',
    color: '#fff',
    WebkitTextFillColor: '#fff',
    border: '1px solid #39457f',
    borderRadius: 8,
    padding: '13px 12px',
    fontSize: 15,
    outline: 'none'
  },
  primary: {
    border: 0,
    background: 'linear-gradient(105deg,#e53b42,#2478ef)',
    color: '#fff',
    padding: '13px 18px',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer'
  },
  muted: {
    color: '#b9c2e5',
    fontSize: 12
  }
};

function Status({ status }) {
  const colors = {
    pending: '#facc15',
    approved: '#4ade80',
    rejected: '#fb7185'
  };

  return (
    <span style={{
      color: colors[status] || '#fff',
      fontSize: 12,
      fontWeight: 700,
      textTransform: 'capitalize'
    }}>
      {status}
    </span>
  );
}

export default function Wallet() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const view = params.get('view') || '';
  const origin = params.get('from');
  const from = ['account', 'withdraw', 'overview'].includes(origin) ? origin : '';
  const returnTo = from === 'overview' ? '/account?view=Wallet' : from === 'withdraw' ? '/account?view=Withdraw' : from ? '/account' : '/';
  const depositPath = from ? '/wallet?from=' + from : '/wallet';
  const historyPath = '/wallet?view=history&via=deposit' + (from ? '&from=' + from : '');
  const historyBack = params.get('via') === 'deposit' ? depositPath : returnTo;
  const checkout = view === 'checkout';
  const historyOnly = ['history', 'requests', 'transactions'].includes(view);

  const [amount, setAmount] = useState(
    checkout ? params.get('amount') || '100' : ['1000','10000','50000'].includes(params.get('amount')) ? params.get('amount') : ''
  );

  
  const [selectedMethod, setSelectedMethod] = useState(() =>
    view==='bep20' ? 'bep20' : view==='trc20' ? 'usdt' :
    ['usdt','bep20'].includes(params.get('method')) ? params.get('method') :
    PAYMENT_METHODS.find(m=>m.mode && m.id===params.get('tile'))?.id || 'paytm-qr');
  const network = selectedMethod === 'bep20' ? 'bep20' : 'trc20';
  const usdt = selectedMethod === 'usdt' || selectedMethod === 'bep20';
  const [quantity, setQuantity] = useState(params.get('usdtAmount') || '');
  const usdtPath = depositPath + (from ? '&' : '?') + 'method='+selectedMethod+'&usdtAmount=' + encodeURIComponent(quantity);

  const [method, setMethod] = useState(params.get('method') === 'app' ? 'app' : 'qr');
  const wallet = useWallet();
  const demo = useAuthStore(s=>s.user?.demo) || wallet.data?.demo;
  const balance = wallet.data?.balance;
  const setup = useRemote('/payments/settings');
  const depositHistory = useRemote('/payments/requests', 6500);
  const settings = setup.data;
  const requests = depositHistory.data?.requests || [];
  const loading = (!setup.data && !setup.error) || (!depositHistory.data && !depositHistory.error);
  const [utr, setUtr] = useState('');
  const [qr, setQr] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function load() {
    wallet.reload();
    setup.reload();
    depositHistory.reload();
  }

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  const isDemo = Boolean(demo || settings?.demo);
  const available = !isDemo && Boolean(settings?.enabled);
  const upi = available && Boolean(settings.upi_url);
  const showChannels = isDemo || upi;

  const activeMethodObj = PAYMENT_METHODS.find(m => m.id === selectedMethod) || PAYMENT_METHODS[0];
  const methodName = activeMethodObj.label;

  const upiUrl = (() => {
    if (
      !available ||
      !settings.upi_url ||
      !isValidAmount(amount)
    ) {
      return '';
    }

    return settings.upi_url +
      '&am=' +
      encodeURIComponent(Number(amount).toFixed(2));
  })();

  useEffect(() => {
    let active = true;

    if (!checkout || !upiUrl) {
      setQr('');
      return;
    }

    import('qrcode')
      .then(module =>
        module.default.toDataURL(upiUrl, {
          width: 320,
          margin: 2,
          errorCorrectionLevel: 'M'
        })
      )
      .then(image => {
        if (active) setQr(image);
      })
      .catch(() => {
        if (active) setQr('');
      });

    return () => {
      active = false;
    };
  }, [checkout, upiUrl]);

  function openCheckout() {
    setError('');

    if (!isValidAmount(amount)) {
      setError('Enter an amount between ₹100 and ₹50,000.');
      return;
    }

    if (!available) {
      setError('Payments are currently unavailable.');
      return;
    }

    const url = new URL('/wallet', window.location.origin);
    url.searchParams.set('view', 'checkout');
    if (from) url.searchParams.set('from', from);
    url.searchParams.set('method', method);
    url.searchParams.set('tile', selectedMethod);

    url.searchParams.set('amount', Number(amount).toFixed(2));

    navigate(url.pathname + url.search);
  }

  async function submitPayment(event) {
    event.preventDefault();
    if (saving || loading || !available) return;
    setError('');
    setSuccess('');

    const reference = utr.trim().toUpperCase();

    if (!isValidAmount(amount)) {
      setError('Invalid payment amount.');
      return;
    }

    if (!/^[A-Z0-9]{6,35}$/.test(reference)) {
      setError('Enter a valid UTR / transaction reference.');
      return;
    }

    setSaving(true);

    try {
      const { data: resp } = await client.post('/payments/requests', {
        amount: Number(amount),
        paymentMethod: selectedMethod,
        utr: reference
      }, {timeout: 15000});
      wallet.reload();
      setUtr('');
      setSuccess(resp?.message || 'Payment submitted. Opening history…');

      depositHistory.reload();
      navigate(historyPath, { replace: true });
      setSaving(false);
    } catch (err) {
      setError(getError(err));
      setSaving(false);
    }
  }

  const messages = (
    <>
      {(wallet.error || setup.error || depositHistory.error) && <button type="button" role="alert" onClick={load}>
        {wallet.error || setup.error || depositHistory.error} · Retry
      </button>}
      {error && (
        <div role="alert" style={{
          ...styles.card,
          background: '#532739',
          color: '#ffb0b0'
        }}>
          {error}
        </div>
      )}

      {success && (
        <div role="status" style={{
          ...styles.card,
          background: '#164735',
          color: '#86efac'
        }}>
          {success}
        </div>
      )}
    </>
  );



  if (!isDemo && ['trc20','bep20'].includes(view)) return <UsdtPage key={view} network={view} value={quantity} back={usdtPath} done={()=>{depositHistory.reload();navigate(historyPath,{replace:true});}}/>;

  if (!isDemo && checkout) {
    const closeCheckout = () => {
      if (window.opener) {
        window.close();
      } else {
        navigate(depositPath);
      }
    };

    return (
      <div style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: '#121126',
        color: '#fff',
        fontFamily: 'Arial, sans-serif',
        overflowY: 'auto'
      }}>
        <div style={{
          maxWidth: 400,
          minHeight: '100dvh',
          margin: '0 auto',
          background: '#121126',
          paddingBottom: 105,
          boxSizing: 'border-box'
        }}>
          <header style={{
            height: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 15px',
            borderBottom: '1px solid #252443'
          }}>
            <button
              type="button"
              onClick={closeCheckout}
              style={{
                border: 0,
                background: 'transparent',
                color: '#b8c1e4',
                cursor: 'pointer'
              }}
            >
              ‹ Back
            </button>

            <strong style={{ fontSize: 17 }}>
              <Logo/>
            </strong>

            <button
              type="button"
              onClick={() => navigate(historyPath)}
              style={{
                border: 0,
                background: 'transparent',
                color: '#b8c1e4',
                cursor: 'pointer'
              }}
            >
              History
            </button>
          </header>

          <main style={{ padding: '20px 14px' }}>
            <section style={{
              background: 'linear-gradient(115deg,#35438e,#4854b3)',
              borderRadius: 13,
              padding: '22px 20px',
              marginBottom: 22
            }}>
              <div style={{
                fontSize: 10,
                letterSpacing: 1.6,
                fontWeight: 700,
                color: '#c6cfff'
              }}>
                AMOUNT TO PAY
              </div>

              <strong style={{
                display: 'block',
                fontSize: 32,
                marginTop: 12
              }}>
                {money(amount)}
              </strong>

              <div style={{
                fontSize: 11,
                color: '#d6ddff',
                marginTop: 13
              }}>
                ◈ Smart pick · Wallet Balance: {money(balance)}
              </div>
            </section>

            {messages}

            {loading ? (
              <p>Loading payment information...</p>
            ) : !available || !isValidAmount(amount) ? (
              <p>Payments are currently unavailable.</p>
            ) : (
              <>
                {upi && (
                  <>
                    <h3 style={{ fontSize: 13, marginBottom: 12 }}>
                      ① {methodName} · Verify the recipient and amount
                    </h3>

                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 9,
                      marginBottom: 24
                    }}>
                      <a
                        href={upiUrl}
                        aria-current={method === 'app' ? 'true' : undefined}
                        style={{
                          background: method === 'app' ? '#3a4aab' : '#202044',
                          border: '1px solid #33345f',
                          borderRadius: 9,
                          padding: 12,
                          color: '#fff',
                          textDecoration: 'none',
                          fontSize: 12
                        }}
                      >
                        <div>Any UPI app</div>
                        <small style={{ color: '#9fa9d3' }}>
                          Open UPI payment
                        </small>
                      </a>

                      <div style={{
                        background: '#202044',
                        border: '1px solid #33345f',
                        borderRadius: 9,
                        padding: 12,
                        fontSize: 12
                      }}>
                        <button type="button" onClick={() => setMethod(method === 'app' ? 'qr' : 'app')}>
                          {method === 'app' ? 'Show QR code' : 'Use app instead'}
                        </button>
                        <small style={{ color: '#9fa9d3' }}>
                          Use the exact amount
                        </small>
                      </div>
                    </div>

                    {method === 'qr' && (
                      <>
                        <h3 style={{ fontSize: 13, marginBottom: 11 }}>
                          Payment QR
                        </h3>

                        <section style={{
                          background: '#1d1c3e',
                          border: '1px solid #303057',
                          borderRadius: 12,
                          padding: '25px 15px',
                          textAlign: 'center',
                          marginBottom: 23,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center'
                        }}>
                          {qr ? (
                            <>
                              <img
                                src={qr}
                                alt="UPI payment QR"
                                style={{
                                  display: 'block',
                                  width: 220,
                                  maxWidth: '100%',
                                  background: '#fff',
                                  padding: 8,
                                  borderRadius: 10,
                                  boxSizing: 'border-box',
                                  margin: '0 auto'
                                }}
                              />

                              <p style={{
                                fontSize: 11,
                                color: '#b7bfe2',
                                lineHeight: 1.7,
                                marginTop: 15
                              }}>
                                Open your UPI app and scan this code.
                                <br />
                                Check the recipient before confirming payment.
                              </p>

                              <a
                                href={qr}
                                download="club-qr.png"
                                style={{
                                  color: '#b6c5ff',
                                  fontSize: 12,
                                  textDecoration: 'none'
                                }}
                              >
                                ↓ Save QR code
                              </a>
                            </>
                          ) : (
                            <p>QR unavailable.</p>
                          )}
                        </section>
                      </>
                    )}
                  </>
                )}

                <h3 style={{ fontSize: 13, marginBottom: 13 }}>
                  {upi ? '② ' : ''}Confirm your payment
                </h3>

                <form id="club-form" onSubmit={submitPayment}>
                  <label
                    htmlFor="payment-utr"
                    style={{
                      fontSize: 12,
                      display: 'block',
                      marginBottom: 8
                    }}
                  >
                    UTR / transaction reference
                  </label>

                  <input
                    id="payment-utr"
                    type="text"
                    value={utr}
                    maxLength={35}
                    placeholder="Enter transaction UTR"
                    onChange={e =>
                      setUtr(e.target.value.toUpperCase())
                    }
                    style={{
                      ...styles.input,
                      background: '#17162f',
                      border: '1px solid #414169'
                    }}
                    required
                  />

                  <p style={{
                    fontSize: 11,
                    color: '#aab4dc',
                    lineHeight: 1.6
                  }}>
                    Submit only after paying. Verification is required.
                  </p>
                </form>
              </>
            )}
          </main>
        </div>

        <footer style={{
          position: 'fixed',
          bottom: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          maxWidth: 400,
          boxSizing: 'border-box',
          background: '#1b1a37',
          borderTop: '1px solid #323154',
          padding: '11px 14px',
          display: 'flex',
          gap: 10,
          zIndex: 100000
        }}>
          <button
            type="button"
            onClick={closeCheckout}
            style={{
              background: '#24233f',
              color: '#fff',
              border: '1px solid #414063',
              borderRadius: 8,
              padding: '13px 17px',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>

          <button
            type="submit"
            form="club-form"
            disabled={saving || loading || !available || !isValidAmount(amount)}
            style={{
              flex: 1,
              background: '#657be5',
              color: '#fff',
              border: 0,
              borderRadius: 8,
              fontWeight: 700,
              cursor: 'pointer',
              opacity: saving || loading || !available || !isValidAmount(amount)
                ? 0.5
                : 1
            }}
          >
            {saving ? 'Submitting...' : 'Submit payment →'}
          </button>
        </footer>
      </div>
    );
  }

  if (historyOnly) {
    return <MemberPage title="Deposit history" backTo={historyBack}>
      <DepositHistory requests={requests} demo={isDemo} state={depositHistory} messages={messages}/>
    </MemberPage>;
  }

  const canContinue = upi && !loading && isValidAmount(amount);

  return (
    <MemberPage>
      <div className="wallet-deposit">
        <header>
          <button type="button" onClick={() => navigate(returnTo, { replace: true })} aria-label={from === 'overview' ? 'Back to Wallet' : from === 'withdraw' ? 'Back to Withdraw' : from ? 'Back to Account' : 'Back to Home'}>‹</button>
          <h1>Deposit</h1>
          <button type="button" onClick={() => navigate(historyPath)}>Deposit history</button>
        </header>

        <section className="wallet-hero-card">
          <div className="wallet-hero-top">
            <span className="wallet-hero-label"><img src="/images/payments/balance.png" alt=""/> Balance{isDemo && " (Demo)"}</span>
          </div>
          <div className="wallet-hero-amount">
            <strong>{money(balance)}</strong>
            <button
              type="button"
              onClick={load}
              disabled={loading}
              aria-label="Refresh wallet balance"
              className="wallet-hero-refresh"
            ><img src="/images/payments/refresh.png" alt=""/></button>
          </div>
          </section>

        
        <div className="wallet-method-grid" role="group" aria-label="Payment method">
          {PAYMENT_METHODS.map(item => {
            const active = selectedMethod === item.id;
            return (
              <button
                type="button"
                key={item.id}
                aria-pressed={active}
                aria-label={item.label}
                className={'wallet-method-tile'+(active?' is-active':'')}
                onClick={()=>{
                  setSelectedMethod(item.id);
                  if(item.mode) setMethod(item.mode);
                  setError('');
                }}
              >
                <img className="wallet-method-icon" alt="" src={'/images/payments/'+item.id+(item.id==='bep20'?'.webp':'.png')}/>
                <small>{item.label}</small>
              </button>
            );
          })}
        </div>

        {usdt ? <UsdtForm network={network} value={quantity} change={setQuantity}/> : <>
        <section className="pay-channel">
          <i aria-hidden="true">&#10022;</i>
          <div>Deposit channel<strong>Smart pick</strong></div>
          <b>&#10003; Auto-assigned</b>
        </section>
        {selectedMethod==='ewallet' && <p>Use a UPI-enabled wallet app.</p>}
        {!showChannels && (
            <div role="status">
              <p>{loading ? 'Checking availability…' : setup.error ? 'Could not load payment settings.' :
                methodName+' · '+(settings?.message || 'UPI is currently unavailable.')}</p>
              {!loading && <button type="button" onClick={load}>Check again</button>}
            </div>
          )}

        <section className="wallet-block">
          <h2 className="amount-title"><WalletSymbol name="amount"/> Deposit amount</h2>
          <div className="wallet-presets">
            {AMOUNTS.map(v => (
              <button
                type="button"
                key={v}
                aria-pressed={Number(amount) === v}
                onClick={() => { setAmount(String(v)); setError(''); }}
              >
                <span>₹</span>{v >= 1000 ? v / 1000 + 'K' : v}
              </button>
            ))}
          </div>
          <div className="wallet-amount">
            ₹
            <input
              aria-label="Deposit amount"
              inputMode="decimal"
              placeholder="₹100.00 – ₹50,000.00"
              value={amount}
              onChange={e => { setAmount(e.target.value); setError(''); }}
            />
            <button type="button" disabled={!amount} aria-label="Clear amount" onClick={() => setAmount('')}>×</button>
          </div>
          {amount && !isValidAmount(amount) && (
            <p role="alert">Enter ₹100 to ₹50,000 with up to two decimals.</p>
          )}
        </section>

        <section className="wallet-block">
          <h2><WalletSymbol name="book"/> Recharge instructions</h2>
          <ul>
            <li>If the transfer time is up, please fill out the deposit form again.</li>
            <li>The transfer amount must match the order you created, otherwise the money cannot be credited successfully.</li>
            <li>If you transfer the wrong amount, our company will not be responsible for the lost amount!</li>
            <li>Note: do not cancel the deposit order after the money has been transferred.</li>
          </ul>
        </section>

        </>}
        {messages}
        <section className="wallet-recent">
          <h2><WalletSymbol name="history"/> Deposit history</h2>
          {requests.length === 0 && <p>{loading ? 'Retrieving records...' : 'No deposit records yet.'}</p>}
          {requests.map(item => (
            <button key={item.id} type="button" onClick={() => navigate(historyPath)}>
              <span><b>Deposit</b>{item.status === 'approved' ? <span style={{color:'#10d574'}}>Complete</span> : <Status status={item.status}/>} &rsaquo;</span>
              <span>Order amount <em>{money(item.amount)}</em></span>
              <span>Order number <small style={{overflowWrap:'anywhere',textAlign:'right'}}>{paymentOrderNumber('RC', item)}</small></span>
              <span>Submitted <small>{when(item.created_at)}</small></span>
            </button>
          ))}
          {isDemo && <>
            <p>Demo coins have no cash value. Deposits and withdrawals are disabled.</p>
            <button type="button" onClick={()=>navigate('/account?view=Transaction history')}>Transaction history</button>
            <button type="button" onClick={()=>navigate('/account?view=Game history')}>Game history</button>
          </>}
        </section>

        <footer>
          <div>
            Recharge Method &middot; {methodName}
            <b>Channel &middot; {usdt?network.toUpperCase():'Smart pick'}</b>
          </div>
          <button type="button" onClick={usdt ? () => navigate(usdtPath + '&view='+network) : openCheckout}
            disabled={isDemo || (usdt ? !validUsdt(quantity) : !canContinue)}>Deposit</button>
        </footer>
      </div>
    </MemberPage>
  );
}

function DepositHistory({requests, state, messages, demo}) {
  const [method, setMethod] = useState('all');
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const preview = demo && !state.error && state.data?.requests?.length===0;
  const filtered = (preview ? demoDeposits : requests).filter(item => {
    const channel = item.usdt ? (item.network === 'BEP20' ? 'bep20' : 'usdt') : item.paymentMethod;
    return (method === 'all' || channel === method)
      && (!status || status === item.status)
      && (!date || inputIST(item.created_at).startsWith(date));
  });

  return <section className="deposit-history">
    <div className="dh-tabs" role="group" aria-label="Deposit method">
      {[{id:'all',label:'All'}, ...PAYMENT_METHODS].map(({id,label}) => (
        <button type="button" key={id} aria-pressed={method === id} onClick={event => {
          setMethod(id);
          event.currentTarget.scrollIntoView({block:'nearest',inline:'nearest'});
        }}>
          {id === 'all' ? <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect width="10" height="10" rx="2"/><rect x="14" width="10" height="10" rx="2"/>
            <rect y="14" width="10" height="10" rx="2"/><path d="M14 16h10v2H14zm0 5h10v2H14z"/>
          </svg> : <img alt="" src={'/images/payments/'+id+(id==='bep20'?'.webp':'.png')}/>}
          {id === 'upi-qr' ? 'ArUpi Pay' : label}
        </button>
      ))}
    </div>
    <div className="dh-filters">
      <label>
        <select aria-label="Deposit status" value={status} onChange={e=>setStatus(e.target.value)}>
          <option value="">All</option>
          <option value="pending">Pending</option>
          <option value="approved">Complete</option>
          <option value="rejected">Failed</option>
        </select>
      </label>
      <label>
        {date || 'Choose a date'}
        <input type="date" aria-label="Choose a date" value={date} onChange={e=>setDate(e.target.value)}/>
        {date && <button type="button" aria-label="Clear date" onClick={()=>setDate('')}>&times;</button>}
      </label>
    </div>
    {messages}
    {preview && <p className="cash-demo">Demo history · Sample deposits only</p>}
    {!state.data && !state.error ? <p role="status">Retrieving records…</p>
      : !filtered.length ? !state.error && <div className="dh-empty" role="status">
          <img src="/images/tiranga/history-empty.svg" alt=""/>No data
        </div> : (
        filtered.map(item => {
          const paid=item.status==='approved';
          const type=item.usdt ? 'USDT · '+(item.network || 'TRC20') :
            PAYMENT_METHODS.find(m=>m.id===item.paymentMethod)?.label || item.paymentMethod || 'INR';
          const details=<details className={paid?'cash-credit':'cash-type'}>
            <summary><span>{paid?'You get':'Type'}</span><b>{paid?money(item.amount):type}</b></summary>
            <div>
              {item.usdt && <p>{item.usdt} USDT</p>}
              <p>Order amount · {money(item.amount)}</p>
              {item.reviewed_at && <p>Reviewed · {when(item.reviewed_at)}</p>}
            </div>
          </details>;
          return <article className="cash-ticket cash-deposit" key={item.id}>
            <header><strong>Deposit</strong><b className={item.status}>{paid?'Complete':item.status==='rejected'?'Failed':item.status}</b></header>
            <dl><div><dt>Order amount</dt><dd className="cash-amount">{money(item.amount)}</dd></div></dl>
            {details}
            <dl>
              {paid&&<div><dt>Type</dt><dd>{type}</dd></div>}
              <div><dt>Time</dt><dd>{inputIST(item.created_at).replace('T',' ')}</dd></div>
              <OrderNumber value={paymentOrderNumber('RC', item)}/>
              <div><dt>{item.usdt?'TxID':'UTR'}</dt><dd>{item.utr || '—'}</dd></div>
            </dl>
          </article>;
        })
      )}
  </section>;
}