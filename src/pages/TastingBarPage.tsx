import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ShoppingBag } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useCart } from '../context/CartContext';
import { COFFEE_BOOKS } from '../data/coffeeBooks';
import { apiRequest } from '../services/api';
import {
  createCoffeeLibraryEngine,
  getViewStepLabels,
  VIEW_STEP_COUNT,
  type CoffeeLibraryController,
  type LibrarySnapshot,
} from '../three/coffeeLibraryEngine';
import { pad } from '../three/coffeeTextures';
import type { Category, Product } from '../types/store';
import { formatCurrency } from '../utils/pricing';

const INITIAL_SNAPSHOT: LibrarySnapshot = {
  mode: 'hero',
  selectedIndex: 0,
  anatomyOpen: false,
  currentViewStep: 0,
  cursorState: 'default',
  hoveredIndex: -1,
};

const FALLBACK_CATEGORY_MAP: Record<string, string> = {
  espresso: 'espresso-blends',
  'pour-over': 'single-origin-beans',
  'french-press': 'single-origin-beans',
  'cold-brew': 'cold-brew-concentrates',
  cappuccino: 'espresso-blends',
  'turkish-coffee': 'single-origin-beans',
  'flat-white': 'espresso-blends',
};

export function TastingBarPage() {
  const experienceRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const detailPanelRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const toggleAnatomyButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousViewButtonRef = useRef<HTMLButtonElement | null>(null);
  const nextViewButtonRef = useRef<HTMLButtonElement | null>(null);
  const resetButtonRef = useRef<HTMLButtonElement | null>(null);
  const inspectButtonRef = useRef<HTMLButtonElement | null>(null);
  const controllerRef = useRef<CoffeeLibraryController | null>(null);
  const focusReturnRef = useRef<HTMLElement | null>(null);

  const [snapshot, setSnapshot] = useState<LibrarySnapshot>(INITIAL_SNAPSHOT);
  const [webglReady, setWebglReady] = useState(false);
  const [fallbackMessage, setFallbackMessage] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [liveProducts, setLiveProducts] = useState<Product[]>([]);
  const [addingProductId, setAddingProductId] = useState<string | null>(null);

  const { addItem } = useCart();

  const modeRef = useRef(snapshot.mode);
  modeRef.current = snapshot.mode;

  useEffect(() => {
    let active = true;
    apiRequest<{ success: boolean; products: Product[] }>('/products', {
      params: { limit: 30 },
    })
      .then((res) => {
        if (active) setLiveProducts(res.products || []);
      })
      .catch(() => {
        // Fallback links still remain functional even if catalog request is delayed
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const experience = experienceRef.current;
    if (!canvas || !experience) return;

    const controller = createCoffeeLibraryEngine(canvas, experience, {
      onStateChange: (next) => {
        setSnapshot((prev) => {
          if (prev.mode === 'opening' && next.mode === 'detail') {
            requestAnimationFrame(() => {
              closeButtonRef.current?.focus({ preventScroll: true });
            });
          } else if (prev.mode === 'closing' && next.mode === 'hero') {
            requestAnimationFrame(() => {
              (focusReturnRef.current ?? inspectButtonRef.current)?.focus({
                preventScroll: true,
              });
            });
          }
          return next;
        });
      },
      onReady: () => {
        setWebglReady(true);
        setFallbackMessage(null);
      },
      onFallback: (message) => {
        setWebglReady(false);
        setFallbackMessage(message);
      },
      onAnnounce: (message) => {
        setAnnouncement(message);
      },
      getDetailPanelLeft: () => {
        const rect = detailPanelRef.current?.getBoundingClientRect();
        return rect ? rect.left : 0;
      },
    });

    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const controller = controllerRef.current;
      if (!controller) return;
      const currentMode = modeRef.current;

      if (event.key === 'Escape' && currentMode === 'detail') {
        event.preventDefault();
        controller.closeDetail();
        return;
      }

      if (
        currentMode === 'detail' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
      ) {
        event.preventDefault();
        controller.stepView(event.key === 'ArrowLeft' ? -1 : 1);
        return;
      }

      if (currentMode === 'detail' && event.key === 'Tab') {
        const focusables = [
          closeButtonRef.current,
          toggleAnatomyButtonRef.current,
          previousViewButtonRef.current,
          nextViewButtonRef.current,
          resetButtonRef.current,
        ].filter((el): el is HTMLButtonElement => Boolean(el && !el.disabled));

        if (focusables.length === 0) return;
        const current = focusables.indexOf(document.activeElement as HTMLButtonElement);
        const nextIndex = event.shiftKey
          ? current <= 0
            ? focusables.length - 1
            : current - 1
          : current >= focusables.length - 1
            ? 0
            : current + 1;
        event.preventDefault();
        focusables[nextIndex].focus();
        return;
      }

      if (currentMode !== 'hero' || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        focusReturnRef.current = document.activeElement as HTMLElement | null;
        controller.navigate(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        focusReturnRef.current = document.activeElement as HTMLElement | null;
        controller.navigate(1);
      } else if (
        (event.key === 'Enter' || event.key === ' ') &&
        document.activeElement === inspectButtonRef.current
      ) {
        event.preventDefault();
        focusReturnRef.current = inspectButtonRef.current;
        controller.openDetail();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentCup = COFFEE_BOOKS[snapshot.selectedIndex] ?? COFFEE_BOOKS[0];
  const viewLabels = getViewStepLabels(currentCup);
  const isDetailVisible = snapshot.mode === 'opening' || snapshot.mode === 'detail';
  const isOpening = snapshot.mode === 'opening';
  const viewLocked = snapshot.mode !== 'detail';
  const previousViewDisabled = viewLocked || snapshot.currentViewStep === 0;
  const nextViewDisabled = viewLocked || snapshot.currentViewStep === VIEW_STEP_COUNT - 1;

  // Match live MongoDB coffee product & category for the active Tasting Bar cup
  const matchedProduct = useMemo(() => {
    return (
      liveProducts.find((p) => p.brewStyle === currentCup.id) ||
      liveProducts.find((p) =>
        p.name.toLowerCase().includes(currentCup.title.toLowerCase())
      ) ||
      null
    );
  }, [liveProducts, currentCup]);

  const categorySlug = useMemo(() => {
    if (
      matchedProduct &&
      typeof matchedProduct.categoryId === 'object' &&
      matchedProduct.categoryId !== null
    ) {
      return (matchedProduct.categoryId as Category).slug;
    }
    return FALLBACK_CATEGORY_MAP[currentCup.id] || 'single-origin-beans';
  }, [matchedProduct, currentCup]);

  const productLink = matchedProduct
    ? `/product/${matchedProduct.slug}`
    : `/shop?category=${categorySlug}`;

  const categoryLink = `/shop?category=${categorySlug}`;

  const handleQuickAddMatched = async () => {
    if (!matchedProduct || matchedProduct.stock < 1) return;
    setAddingProductId(matchedProduct._id);
    try {
      await addItem(matchedProduct);
    } finally {
      setAddingProductId(null);
    }
  };

  const experienceClasses = [
    'experience',
    webglReady ? 'webgl-ready' : '',
    isDetailVisible ? 'mode-detail' : '',
    isOpening ? 'is-opening' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const canvasClasses = [
    'scene-canvas',
    snapshot.cursorState !== 'default' ? `cursor-${snapshot.cursorState}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <main className={experienceClasses} ref={experienceRef}>
      <div className="scene-shell">
        <canvas ref={canvasRef} className={canvasClasses} aria-hidden="true" />
      </div>

      <Navbar
        variant="tasting-bar"
        subtitleRight={
          <div className="pointer-events-none flex items-center gap-3 text-[0.6rem] font-medium uppercase tracking-[0.14em]" style={{ color: 'var(--ink-soft)' }}>
            <span>Roastery Study · 2026</span>
            <span>·</span>
            <span>{currentCup.paletteLabel}</span>
          </div>
        }
      />

      <section
        className="browse-ui"
        aria-label="Coffee bar navigation"
        aria-hidden={isDetailVisible}
        inert={isDetailVisible}
      >
        <div className="selection">
          <span className="counter">
            {pad(snapshot.selectedIndex + 1)} / {pad(COFFEE_BOOKS.length)}
          </span>
          <div className="selection__copy">
            <h1 className="selection__title">{currentCup.title}</h1>
            <p className="selection__note">{currentCup.note}</p>
          </div>
        </div>

        <div className="browse-actions">
          <button
            className="round-button"
            type="button"
            aria-label="Previous coffee cup"
            onClick={(event) => {
              focusReturnRef.current = event.currentTarget;
              controllerRef.current?.navigate(-1);
            }}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m10.5 3.5-4.5 4.5 4.5 4.5" />
            </svg>
          </button>

          <button
            ref={inspectButtonRef}
            className="text-button"
            type="button"
            aria-label={`Inspect ${currentCup.title}`}
            onClick={(event) => {
              focusReturnRef.current = event.currentTarget;
              controllerRef.current?.openDetail();
            }}
          >
            Inspect
          </button>

          <Link
            to={productLink}
            className="text-button inline-flex items-center gap-1.5 no-underline"
            style={{
              background: 'color-mix(in srgb, var(--accent) 20%, transparent)',
              borderColor: 'color-mix(in srgb, var(--accent) 70%, transparent)',
            }}
          >
            <span>{matchedProduct ? `Shop · ${formatCurrency(matchedProduct.price)}` : 'Shop Pour'}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>

          <button
            className="round-button"
            type="button"
            aria-label="Next coffee cup"
            onClick={(event) => {
              focusReturnRef.current = event.currentTarget;
              controllerRef.current?.navigate(1);
            }}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m5.5 3.5 4.5 4.5-4.5 4.5" />
            </svg>
          </button>
        </div>

        <nav className="index-nav" aria-label="Coffee index">
          <div className="markers" role="tablist" aria-label="Choose a coffee cup">
            {COFFEE_BOOKS.map((cup, index) => {
              const isCurrent = index === snapshot.selectedIndex;
              return (
                <button
                  key={cup.id}
                  className="marker"
                  type="button"
                  role="tab"
                  tabIndex={isCurrent ? 0 : -1}
                  aria-label={`Select pour ${index + 1}: ${cup.title}`}
                  aria-current={isCurrent ? 'true' : 'false'}
                  aria-selected={isCurrent}
                  onClick={(event) => {
                    focusReturnRef.current = event.currentTarget;
                    controllerRef.current?.selectCup(index);
                  }}
                />
              );
            })}
          </div>
          <p className="microcopy">Wheel · arrows · select</p>
        </nav>
      </section>

      <aside
        ref={detailPanelRef}
        className="detail-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        aria-hidden={!isDetailVisible}
        inert={!isDetailVisible}
      >
        <button
          ref={closeButtonRef}
          className="close-button"
          type="button"
          aria-label="Return cup to bar"
          onClick={() => controllerRef.current?.closeDetail()}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 4 8 8M12 4l-8 8" />
          </svg>
        </button>

        <p className="eyebrow">
          Pour {currentCup.roman} · {currentCup.discipline}
        </p>
        <h2 className="detail-title" id="detail-title">
          {currentCup.title}
        </h2>
        <p className="detail-deck">{currentCup.deck}</p>

        {snapshot.currentViewStep === 4 ? (
          <div className="sensory-grid" aria-label="Sensory balance">
            {[
              { label: 'Body', value: currentCup.brewSpec.body },
              { label: 'Clarity', value: currentCup.brewSpec.clarity },
              { label: 'Sweetness', value: currentCup.brewSpec.sweetness },
              { label: 'Acidity', value: currentCup.brewSpec.acidity },
            ].map((metric) => (
              <div className="sensory-row" key={metric.label}>
                <div className="sensory-header">
                  <span>{metric.label}</span>
                  <span>{metric.value} / 5</span>
                </div>
                <div className="sensory-track" aria-hidden="true">
                  <div
                    className="sensory-fill"
                    style={{ width: `${(metric.value / 5) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <dl className="meta-list">
            <div>
              <dt>Vessel</dt>
              <dd>{currentCup.vessel}</dd>
            </div>
            <div>
              <dt>Recipe</dt>
              <dd>
                {currentCup.brewSpec.dose} · {currentCup.brewSpec.yield} ({currentCup.brewSpec.ratio})
              </dd>
            </div>
            <div>
              <dt>Tasting Notes</dt>
              <dd>{currentCup.brewSpec.notes.join(' · ')}</dd>
            </div>
            <div>
              <dt>Origin &amp; Temp</dt>
              <dd>
                {currentCup.brewSpec.origin} · {currentCup.brewSpec.temp}
              </dd>
            </div>
          </dl>
        )}

        <div className="page-navigation" role="group" aria-label="Browse camera angles">
          <button
            ref={previousViewButtonRef}
            className="page-button"
            type="button"
            disabled={previousViewDisabled}
            aria-label={
              previousViewDisabled
                ? 'Previous tasting view'
                : `Previous tasting view: ${viewLabels[snapshot.currentViewStep - 1]}`
            }
            onClick={() => controllerRef.current?.stepView(-1)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m10.5 3.5-4.5 4.5 4.5 4.5" />
            </svg>
          </button>

          <p className="page-status" aria-live="off">
            <strong>{viewLabels[snapshot.currentViewStep]}</strong>
            <span>
              {pad(snapshot.currentViewStep + 1)} / {pad(VIEW_STEP_COUNT)}
            </span>
          </p>

          <button
            ref={nextViewButtonRef}
            className="page-button"
            type="button"
            disabled={nextViewDisabled}
            aria-label={
              nextViewDisabled
                ? 'Next tasting view'
                : `Next tasting view: ${viewLabels[snapshot.currentViewStep + 1]}`
            }
            onClick={() => controllerRef.current?.stepView(1)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m5.5 3.5 4.5 4.5-4.5 4.5" />
            </svg>
          </button>
        </div>

        <div className="detail-controls">
          <p className="microcopy">
            Click cup for brew layers · Drag to orbit 360°
          </p>
          <div className="detail-buttons">
            <button
              ref={toggleAnatomyButtonRef}
              className="text-button reset-button"
              type="button"
              aria-pressed={snapshot.anatomyOpen}
              onClick={() => controllerRef.current?.setAnatomyOpen(!snapshot.anatomyOpen)}
            >
              {snapshot.anatomyOpen ? 'Assemble cup' : 'Explore layers'}
            </button>
            <button
              ref={resetButtonRef}
              className="text-button reset-button"
              type="button"
              onClick={() => controllerRef.current?.resetView()}
            >
              Reset view
            </button>
          </div>
        </div>

        {/* Live Store Product Connection */}
        <div
          className="mt-5 rounded-xl border p-4 backdrop-blur-sm"
          style={{
            borderColor: 'color-mix(in srgb, var(--ink) 22%, transparent)',
            background: 'color-mix(in srgb, var(--paper-deep) 78%, transparent)',
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span
                className="text-[0.58rem] font-semibold uppercase tracking-[0.14em]"
                style={{ color: 'var(--accent)' }}
              >
                Roastery Selection
              </span>
              <p
                className="mt-0.5 text-lg font-medium leading-snug"
                style={{ fontFamily: 'var(--serif)' }}
              >
                {matchedProduct ? matchedProduct.name : `${currentCup.title} Collection`}
              </p>
              {matchedProduct && (
                <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-soft)' }}>
                  {formatCurrency(matchedProduct.price)} ·{' '}
                  {matchedProduct.stock > 0
                    ? `${matchedProduct.stock} in stock`
                    : 'Out of stock'}
                </p>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Link
              to={productLink}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] no-underline transition"
              style={{
                background: 'var(--accent)',
                color: '#120d0c',
              }}
            >
              View Product Details
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>

            {matchedProduct && matchedProduct.stock > 0 && (
              <button
                type="button"
                disabled={addingProductId === matchedProduct._id}
                onClick={() => void handleQuickAddMatched()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.12em] transition"
                style={{
                  borderColor: 'color-mix(in srgb, var(--ink) 38%, transparent)',
                  color: 'var(--ink)',
                }}
              >
                <ShoppingBag className="h-3 w-3" />
                {addingProductId === matchedProduct._id ? 'Adding…' : 'Quick Add'}
              </button>
            )}

            <Link
              to={categoryLink}
              className="ml-auto text-[10px] uppercase tracking-[0.12em] underline underline-offset-4"
              style={{ color: 'var(--ink-soft)' }}
            >
              Browse Category
            </Link>
          </div>
        </div>
      </aside>

      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>

      {fallbackMessage && (
        <section className="static-fallback" aria-labelledby="fallback-title">
          <div className="fallback__header">
            <div>
              <p className="fallback__kicker">Tasting Bar · Static menu</p>
              <h2 id="fallback-title">Seven signature coffee pours.</h2>
            </div>
            <p className="fallback__status">{fallbackMessage}</p>
          </div>
          <div className="fallback__grid" aria-label="Seven coffee pours">
            {COFFEE_BOOKS.map((cup) => (
              <Link
                to={`/shop?category=${FALLBACK_CATEGORY_MAP[cup.id] || 'single-origin-beans'}`}
                key={cup.id}
                className="fallback-book no-underline"
                style={
                  {
                    '--book-color': cup.color,
                    '--book-foil': cup.foil,
                    '--book-height': `${Math.round(cup.height * 270)}px`,
                  } as React.CSSProperties
                }
              >
                <span>Pour {cup.roman}</span>
                <strong>{cup.title}</strong>
              </Link>
            ))}
          </div>
          <div className="fallback__footer">
            <span>
              Seven sculpted vessels, brew recipes, and sensory tasting notes crafted for the bar.
            </span>
            <Link to="/shop" className="underline">
              Explore full coffee store →
            </Link>
          </div>
        </section>
      )}

      {!webglReady && !fallbackMessage && (
        <div className="loading" aria-live="polite">
          <div className="loading__inner">
            <div className="loading__cup" aria-hidden="true" />
            <p>Preparing the coffee bar</p>
          </div>
        </div>
      )}
    </main>
  );
}
