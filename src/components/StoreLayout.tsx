import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from './Navbar';

export function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#1b1412] text-[#f6eee6]">
      <Navbar variant="editorial" />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-[rgba(246,238,230,0.12)] bg-[#120d0c] px-4 py-10 text-xs text-[#c2b3a6] sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p
              className="text-lg font-medium text-[#f6eee6]"
              style={{ fontFamily: 'var(--serif)' }}
            >
              Tasting Bar Roastery
            </p>
            <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-[#c2b3a6]/80">
              Small-lot coffee beans &amp; studio brewing vessels
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-[11px] uppercase tracking-[0.14em]">
            <Link to="/" className="hover:text-[#d4844a]">
              Tasting Bar 3D
            </Link>
            <Link to="/shop" className="hover:text-[#d4844a]">
              Catalog
            </Link>
            <Link to="/orders" className="hover:text-[#d4844a]">
              Track Order
            </Link>
            <Link to="/profile" className="hover:text-[#d4844a]">
              Account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
