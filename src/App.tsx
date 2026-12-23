import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { Layout } from '@/components/Layout';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Home } from '@/pages/Home';

const Check = lazy(() => import('@/pages/Check'));
const Recover = lazy(() => import('@/pages/Recover'));
const Staff = lazy(() => import('@/pages/Staff'));
const Communities = lazy(() => import('@/pages/Communities'));
const NotFound = lazy(() => import('@/pages/NotFound'));

export function App() {
  return (
    <ErrorBoundary>
      <Layout>
        <Suspense fallback={<p>Loading…</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/check" element={<Check />} />
            <Route path="/recover" element={<Recover />} />
            <Route path="/staff/*" element={<Staff />} />
            <Route path="/communities" element={<Communities />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Layout>
    </ErrorBoundary>
  );
}
