import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { Layout } from '@/components/Layout';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Home } from '@/pages/Home';

const Check = lazy(() => import('@/pages/Check'));
const Recover = lazy(() => import('@/pages/Recover'));
const Staff = lazy(() => import('@/pages/Staff'));
const FrontDesk = lazy(() => import('@/pages/FrontDesk'));
const Communities = lazy(() => import('@/pages/Communities'));
const Demo = lazy(() => import('@/pages/Demo'));
const NotFound = lazy(() => import('@/pages/NotFound'));

export function App() {
  // One start per page (the first part of the address), so moving inside /staff keeps its state.
  // Each stop of the tour is its own page, so one that fails does not spoil the others.
  const parts = useLocation().pathname.split('/');
  const page = parts[1] === 'demo' ? `demo/${parts[2] ?? ''}` : (parts[1] ?? '');
  return (
    <ErrorBoundary>
      <Layout>
        {/* Inside the layout, so the header stays when one page fails. A new page gets a fresh start. */}
        <ErrorBoundary key={page}>
          <Suspense fallback={<p>Loading…</p>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/check" element={<Check />} />
              <Route path="/recover" element={<Recover />} />
              <Route path="/staff/*" element={<Staff />} />
              <Route path="/front-desk" element={<FrontDesk />} />
              <Route path="/communities" element={<Communities />} />
              <Route path="/demo/*" element={<Demo />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </Layout>
    </ErrorBoundary>
  );
}
