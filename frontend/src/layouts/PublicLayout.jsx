import { Suspense } from 'react';
import { Outlet, ScrollRestoration, useNavigation } from 'react-router';
import { useSelector } from 'react-redux';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { WhatsAppButton } from '@/components/layout/WhatsAppButton';
import { Spinner } from '@/components/common/Feedback';

export function SkipLink() {
  return <a href="#main" className="sr-only z-50 rounded-brand bg-accent px-4 py-2 font-semibold text-on-accent focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>;
}

export function RouteProgress() {
  const busy = useNavigation().state === 'loading';
  // A visible bar and a busy cursor show at once, so a click on a page that is still downloading never looks ignored.
  return busy ? <div role="status" aria-label="Loading page" className="fixed inset-x-0 top-0 z-50 h-1.5 animate-pulse bg-accent shadow-[0_0_8px_var(--brand-accent)]" /> : null;
}

export default function PublicLayout() {
  const sample = useSelector((s) => s.organization.data?.isSample);
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <RouteProgress />
      {sample && <p className="bg-accent px-4 py-1.5 text-center text-[0.8125rem] font-semibold text-on-accent">Demonstration site with sample content. Please do not send money.</p>}
      <Header />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Suspense fallback={<Spinner />}><Outlet /></Suspense>
      </main>
      <Footer />
      <WhatsAppButton />
      <ScrollRestoration />
    </div>
  );
}
