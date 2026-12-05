import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { ProductGridSkeleton } from '../components/Skeletons';
import { StoreLayout } from '../components/StoreLayout';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { formatCurrency } from '../utils/pricing';

export function WishlistPage() {
  const { items, loading, removeFromWishlist } = useWishlist();
  const { addItem } = useCart();

  return (
    <StoreLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="border-b border-[rgba(246,238,230,0.14)] pb-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d4844a]">
            Saved Selections
          </p>
          <h1
            className="mt-1 text-4xl font-medium text-[#f6eee6]"
            style={{ fontFamily: 'var(--serif)' }}
          >
            Your Wishlist
          </h1>
        </header>

        <div className="mt-8">
          {loading ? (
            <ProductGridSkeleton count={3} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Heart className="h-6 w-6" />}
              title="No saved roasts yet"
              description="Tap the heart icon on any coffee bean or brewing vessel in the catalog to keep it here."
              actionLabel="Discover Coffee"
              actionTo="/shop"
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((product) => {
                const outOfStock = product.stock <= 0;
                return (
                  <article
                    key={product._id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916]"
                  >
                    <Link
                      to={`/product/${product.slug}`}
                      className="aspect-square overflow-hidden bg-[#120d0c]"
                    >
                      <img
                        src={product.images?.[0] || '/images/products/espresso-blend.jpg'}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col p-5">
                      <span className="text-[10px] uppercase tracking-[0.14em] text-[#c2b3a6]">
                        {product.roastLevel} · {product.origin}
                      </span>
                      <Link
                        to={`/product/${product.slug}`}
                        className="mt-1.5 text-xl font-medium text-[#f6eee6] hover:text-[#d4844a]"
                        style={{ fontFamily: 'var(--serif)' }}
                      >
                        {product.name}
                      </Link>
                      <p className="mt-2 text-base font-semibold text-[#d4844a]">
                        {formatCurrency(product.price)}
                      </p>

                      <div className="mt-auto flex items-center gap-2 pt-5">
                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={async () => {
                            await addItem(product);
                            await removeFromWishlist(product._id);
                          }}
                          className="flex-1 cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-full bg-[#d4844a] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#120d0c] transition hover:bg-[#e1965d] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          {outOfStock ? 'Out of Stock' : 'Move to Bag'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${product.name} from wishlist`}
                          onClick={() => void removeFromWishlist(product._id)}
                          className="cursor-pointer rounded-full border border-[rgba(246,238,230,0.2)] p-2.5 text-[#c2b3a6] hover:border-[#f08b7d] hover:text-[#f08b7d]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </StoreLayout>
  );
}
