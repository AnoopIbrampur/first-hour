import { useEffect, useRef, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { config } from '@/config';
import { pageTitle } from '@/lib/pageTitle';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-12 items-center px-2 text-lg text-action underline-offset-4 ${
    isActive ? 'font-bold underline' : 'hover:underline'
  }`;

export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const firstLoad = useRef(true);

  useEffect(() => {
    if (firstLoad.current) {
      firstLoad.current = false;
      return;
    }
    let frame = 0;
    let tries = 0;
    // Lazy pages may take a moment to appear, so wait for the h1.
    const focusHeading = () => {
      const h1 = mainRef.current?.querySelector('h1');
      if (h1) {
        document.title = pageTitle(h1.textContent ?? '');
        h1.focus();
        window.scrollTo(0, 0);
      } else if (tries++ < 120) {
        frame = requestAnimationFrame(focusHeading);
      }
    };
    focusHeading();
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <button
        type="button"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-10 focus:rounded-sheet focus:bg-sheet focus:px-4 focus:py-3 focus:text-action"
        onClick={() => mainRef.current?.focus()}
      >
        Skip to content
      </button>
      <header className="border-b border-rule bg-sheet">
        <div className="mx-auto flex max-w-[65rem] flex-wrap items-center justify-between gap-x-4 px-3 sm:px-6">
          <Link to="/" className="inline-flex min-h-12 items-center text-xl font-bold text-ink no-underline">
            {config.appName}
          </Link>
          <Link
            to="/recover"
            state={{ fromEntry: true }}
            className="inline-flex min-h-12 items-center py-1 text-right text-base font-bold leading-tight text-action underline underline-offset-4 sm:text-lg"
          >
            Something already happened
          </Link>
        </div>
        <nav aria-label="Main" className="mx-auto max-w-[65rem] px-1 sm:px-5">
          <ul className="m-0 flex list-none flex-wrap p-0">
            <li>
              <NavLink to="/check" className={navClass}>
                Check
              </NavLink>
            </li>
            <li>
              <NavLink to="/staff" className={navClass}>
                Staff
              </NavLink>
            </li>
            <li>
              <NavLink to="/communities" className={navClass}>
                Communities
              </NavLink>
            </li>
            <li>
              <NavLink to="/demo" className={navClass}>
                Demo
              </NavLink>
            </li>
          </ul>
        </nav>
      </header>
      <main ref={mainRef} tabIndex={-1} className="flex-1 px-3 py-6 sm:px-6 sm:py-10">
        {children}
      </main>
      <footer className="border-t border-rule bg-sheet px-3 py-6 sm:px-6">
        <div className="mx-auto max-w-[65rem] text-lg text-ink-soft">
          <p>{config.demoNotice}</p>
          <p>{config.privacyNotice}</p>
          <p>
            <a
              href={`${import.meta.env.BASE_URL}licenses.txt`}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex min-h-12 items-center text-action underline underline-offset-4"
            >
              Open source notices<span className="sr-only"> (opens a new tab)</span>
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
