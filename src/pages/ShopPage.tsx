import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Coffee, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { ProductCard } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/Skeletons';
import { StoreLayout } from '../components/StoreLayout';
import { apiRequest } from '../services/api';
import type { Category, PaginationInfo, Product } from '../types/store';

const ROAST_LEVELS = ['all', 'Light', 'Medium', 'Dark', 'Equipment'] as const;

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    total: 0,
    page: 1,
    limit: 9,
    pages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const category = searchParams.get('category') || 'all';
  const roastLevel = searchParams.get('roastLevel') || 'all';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page') || '1') || 1;
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const urlSearch = searchParams.get('search') || '';

  const [searchInput, setSearchInput] = useState(urlSearch);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  // Debounced live search sync to URL params
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput.trim() !== urlSearch) {
        const next = new URLSearchParams(searchParams);
        if (searchInput.trim()) {
          next.set('search', searchInput.trim());
        } else {
          next.delete('search');
        }
        next.set('page', '1');
        setSearchParams(next, { replace: true });
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, urlSearch, searchParams, setSearchParams]);

  useEffect(() => {
    apiRequest<{ success: boolean; categories: Category[] }>('/categories')
      .then((res) => setCategories(res.categories || []))
      .catch(() => {
        // Categories filter falls back cleanly
      });
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    apiRequest<{
      success: boolean;
      products: Product[];
      pagination: PaginationInfo;
    }>('/products', {
      params: {
        search: urlSearch,
        category: category !== 'all' ? category : undefined,
        roastLevel: roastLevel !== 'all' ? roastLevel : undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
        inStock: inStock ? 'true' : undefined,
        sort,
        page,
        limit: 9,
      },
    })
      .then((res) => {
        if (!active) return;
        setProducts(res.products || []);
        setPagination(
          res.pagination || { total: 0, page: 1, limit: 9, pages: 0 }
        );
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load catalog.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [urlSearch, category, roastLevel, minPrice, maxPrice, inStock, sort, page]);

  const updateFilter = (key: string, value: string | boolean | null) => {
    const next = new URLSearchParams(searchParams);
    if (value === null || value === '' || value === 'all' || value === false) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    if (key !== 'page') {
      next.set('page', '1');
    }
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(
    urlSearch ||
      category !== 'all' ||
      roastLevel !== 'all' ||
      minPrice ||
      maxPrice ||
      inStock ||
      sort !== 'newest'
  );

  return (
    <StoreLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Hero Banner */}
        <header className="border-b border-[rgba(246,238,230,0.14)] pb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d4844a]">
            Small-Lot Roastery Catalogue
          </p>
          <div className="mt-2 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <h1
              className="text-4xl font-medium tracking-[-0.025em] text-[#f6eee6] sm:text-5xl"
              style={{ fontFamily: 'var(--serif)' }}
            >
              Roasted Beans &amp; Vessels
            </h1>
            <p className="max-w-md text-sm text-[#c2b3a6]">
              Single-origin micro-lots, bar-calibrated espresso blends, nocturnal cold brews, and studio ceramic vessels roasted to order.
            </p>
          </div>
        </header>

        {/* Category Pills */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => updateFilter('category', 'all')}
            className={`cursor-pointer rounded-full px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] transition ${
              category === 'all'
                ? 'bg-[#d4844a] text-[#120d0c] font-semibold'
                : 'border border-[rgba(246,238,230,0.18)] bg-[#231916] text-[#c2b3a6] hover:border-[#d4844a] hover:text-[#f6eee6]'
            }`}
          >
            All Selections
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => updateFilter('category', cat.slug)}
              className={`cursor-pointer rounded-full px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] transition ${
                category === cat.slug
                  ? 'bg-[#d4844a] text-[#120d0c] font-semibold'
                  : 'border border-[rgba(246,238,230,0.18)] bg-[#231916] text-[#c2b3a6] hover:border-[#d4844a] hover:text-[#f6eee6]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Search & Filter Bar */}
        <section
          aria-label="Filter and sort products"
          className="mt-6 rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-4 sm:p-5"
        >
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12">
            {/* Search */}
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#c2b3a6]" />
              <input
                type="search"
                aria-label="Search coffee beans or gear"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search origin, tasting note, or roast…"
                className="w-full rounded-xl border border-[rgba(246,238,230,0.16)] bg-[#1b1412] py-2.5 pr-4 pl-10 text-sm text-[#f6eee6] placeholder:text-[#c2b3a6]/50 focus:border-[#d4844a] focus:outline-none"
              />
            </div>

            {/* Roast Level */}
            <div className="lg:col-span-2">
              <select
                aria-label="Filter by roast level"
                value={roastLevel}
                onChange={(e) => updateFilter('roastLevel', e.target.value)}
                className="w-full rounded-xl border border-[rgba(246,238,230,0.16)] bg-[#1b1412] px-3 py-2.5 text-sm text-[#f6eee6] focus:border-[#d4844a] focus:outline-none"
              >
                {ROAST_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level === 'all' ? 'All Roasts & Gear' : level}
                  </option>
                ))}
              </select>
            </div>

            {/* Price Range */}
            <div className="flex items-center gap-2 lg:col-span-3">
              <input
                type="number"
                min="0"
                step="1"
                aria-label="Minimum price"
                value={minPrice}
                onChange={(e) => updateFilter('minPrice', e.target.value)}
                placeholder="Min $"
                className="w-full rounded-xl border border-[rgba(246,238,230,0.16)] bg-[#1b1412] px-3 py-2.5 text-sm text-[#f6eee6] placeholder:text-[#c2b3a6]/50 focus:border-[#d4844a] focus:outline-none"
              />
              <span className="text-xs text-[#c2b3a6]">–</span>
              <input
                type="number"
                min="0"
                step="1"
                aria-label="Maximum price"
                value={maxPrice}
                onChange={(e) => updateFilter('maxPrice', e.target.value)}
                placeholder="Max $"
                className="w-full rounded-xl border border-[rgba(246,238,230,0.16)] bg-[#1b1412] px-3 py-2.5 text-sm text-[#f6eee6] placeholder:text-[#c2b3a6]/50 focus:border-[#d4844a] focus:outline-none"
              />
            </div>

            {/* Sort */}
            <div className="lg:col-span-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#c2b3a6]" />
                <select
                  aria-label="Sort products"
                  value={sort}
                  onChange={(e) => updateFilter('sort', e.target.value)}
                  className="w-full rounded-xl border border-[rgba(246,238,230,0.16)] bg-[#1b1412] px-3 py-2.5 text-sm text-[#f6eee6] focus:border-[#d4844a] focus:outline-none"
                >
                  <option value="newest">Newest Arrivals</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(246,238,230,0.08)] pt-3 text-xs text-[#c2b3a6]">
            <div className="flex items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={inStock}
                  onChange={(e) => updateFilter('inStock', e.target.checked)}
                  className="h-4 w-4 accent-[#d4844a]"
                />
                <span>In stock only</span>
              </label>
              <span>
                Showing <strong className="text-[#f6eee6]">{products.length}</strong> of{' '}
                <strong className="text-[#f6eee6]">{pagination.total}</strong> item(s)
              </span>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#d4844a] hover:underline"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear all filters
              </button>
            )}
          </div>
        </section>

        {/* Results */}
        <div className="mt-8">
          {error ? (
            <EmptyState
              icon={<Coffee className="h-6 w-6" />}
              title="Unable to load coffee catalog"
              description={error}
              actionLabel="Retry"
              onAction={() => updateFilter('page', '1')}
            />
          ) : loading ? (
            <ProductGridSkeleton count={6} />
          ) : products.length === 0 ? (
            <EmptyState
              icon={<Coffee className="h-6 w-6" />}
              title="No pours match those filters"
              description="Try adjusting your roast level, clearing the price ceiling, or browsing all categories."
              actionLabel="Reset Filters"
              onAction={resetAllFilters}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <nav
                  aria-label="Catalog pagination"
                  className="mt-10 flex items-center justify-center gap-2"
                >
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => updateFilter('page', String(pagination.page - 1))}
                    className="cursor-pointer rounded-full border border-[rgba(246,238,230,0.2)] px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#f6eee6] transition hover:border-[#d4844a] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  {Array.from({ length: pagination.pages }).map((_, idx) => {
                    const p = idx + 1;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => updateFilter('page', String(p))}
                        className={`h-9 w-9 cursor-pointer rounded-full text-xs font-medium transition ${
                          p === pagination.page
                            ? 'bg-[#d4844a] text-[#120d0c] font-semibold'
                            : 'border border-[rgba(246,238,230,0.18)] text-[#c2b3a6] hover:border-[#d4844a] hover:text-[#f6eee6]'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => updateFilter('page', String(pagination.page + 1))}
                    className="cursor-pointer rounded-full border border-[rgba(246,238,230,0.2)] px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#f6eee6] transition hover:border-[#d4844a] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </StoreLayout>
  );
}
