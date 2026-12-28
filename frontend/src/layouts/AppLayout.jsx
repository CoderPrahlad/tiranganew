import {HomeNav} from '../components/TirangaHome';
﻿
import { useWalletSync } from '../store/walletStore';
import { Outlet, useLocation } from 'react-router-dom';
import BottomNav from '../components/BottomNav.jsx';
import { useLayoutEffect } from 'react';

export default function AppLayout({ hideNav = false }) {
  useWalletSync();

  const { pathname, search } = useLocation();

  const accountView = new URLSearchParams(search).get('view');
  const giftPage = pathname === '/activity' && accountView === 'gift';
  const standalonePage = giftPage || pathname === '/wallet' || (pathname === '/account' && ['Withdraw','VIP','Safe'].includes(accountView));
  const fullScreenGame = /^\/game\/(wingo|k3|trx|moto|5d)\/?$/.test(pathname);
  const home = pathname === '/' || pathname === '/activity' || pathname === '/promotion' || pathname === '/account';

  useLayoutEffect(() => {
    window.scrollTo({top:0,left:0,behavior:'instant'});
  }, [pathname, giftPage, ['/customer-service','/account'].includes(pathname)?search:'']);

  return (
    <div className={home ? "club-shell mx-auto min-h-screen min-h-dvh w-full max-w-[400px] bg-bg" : "mx-auto min-h-screen min-h-dvh w-full max-w-[400px] bg-bg shadow-2xl"}>
      <main className={hideNav || standalonePage || fullScreenGame ? '' : 'pb-[calc(90px+env(safe-area-inset-bottom))]'}>
        <Outlet />
      </main>

      {!hideNav && !standalonePage && !fullScreenGame && (home ? <HomeNav/> : <BottomNav />)}
    </div>
  );
}
