import { Link } from 'react-router-dom';
import { Coffee } from 'lucide-react';
import { StoreLayout } from '../components/StoreLayout';

export function NotFoundPage() {
  return (
    <StoreLayout>
      <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#d4844a]/40 bg-[#231916] text-[#d4844a]">
          <Coffee className="h-6 w-6" />
        </div>
        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d4844a]">
          404 · Page Not Found
        </p>
        <h1
          className="mt-2 text-5xl font-medium text-[#f6eee6]"
          style={{ fontFamily: 'var(--serif)' }}
        >
          This pour doesn&apos;t exist.
        </h1>
        <p className="mt-3 text-sm text-[#c2b3a6]">
          The tasting route you requested could not be found. Return to the 3D bar or browse our active roastery catalog.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="rounded-full border border-[rgba(246,238,230,0.3)] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#f6eee6] transition hover:border-[#d4844a] hover:text-[#d4844a]"
          >
            Return to Tasting Bar
          </Link>
          <Link
            to="/shop"
            className="rounded-full bg-[#d4844a] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#120d0c] transition hover:bg-[#e1965d]"
          >
            Browse Coffee Shop
          </Link>
        </div>
      </div>
    </StoreLayout>
  );
}
