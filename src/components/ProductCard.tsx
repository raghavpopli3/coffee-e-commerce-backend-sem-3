import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import type { Category, Product } from '../types/store';
import { formatCurrency } from '../utils/pricing';

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [adding, setAdding] = useState(false);

  const wishlisted = isWishlisted(product._id);
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 8;
  const categoryName =
    typeof product.categoryId === 'object' && product.categoryId !== null
      ? (product.categoryId as Category).name
      : 'Coffee Selection';

  const handleQuickAdd = async () => {
    if (outOfStock || adding) return;
    setAdding(true);
    try {
      await addItem(product, {
        grindType: product.variants?.grindTypes?.[0] || 'Whole Bean',
        bagSize: product.variants?.bagSizes?.[0] || '250g',
      });
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] transition-all duration-300 hover:border-[#d4844a]/50 hover:shadow-[0_20px_40px_rgba(0,0,0,0.35)]">
      <div className="relative aspect-square overflow-hidden bg-[#120d0c]">
        <Link to={`/product/${product.slug}`} className="block h-full w-full">
          <img
            src={product.images?.[0] || '/images/products/espresso-blend.jpg'}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Top Left Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[#120d0c]/80 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-[#f6eee6] backdrop-blur-sm">
            {product.roastLevel}
          </span>
          {outOfStock ? (
            <span className="rounded-full bg-[#8f1f19]/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#ffe6e2]">
              Out of Stock
            </span>
          ) : lowStock ? (
            <span className="rounded-full bg-[#b84824]/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#fff1e2]">
              Only {product.stock} left
            </span>
          ) : null}
        </div>

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={() => void toggleWishlist(product._id)}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition backdrop-blur-sm ${
            wishlisted
              ? 'border-[#d4844a] bg-[#d4844a] text-[#120d0c]'
              : 'border-[rgba(246,238,230,0.28)] bg-[#120d0c]/70 text-[#f6eee6] hover:border-[#d4844a] hover:text-[#d4844a]'
          }`}
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.14em] text-[#c2b3a6]">
          <span className="truncate">{categoryName}</span>
          {product.reviewCount > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[#d4844a]">
              <Star className="h-3 w-3 fill-current" />
              {product.averageRating.toFixed(1)}
            </span>
          )}
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="mt-2 block text-xl font-medium leading-tight text-[#f6eee6] transition-colors group-hover:text-[#d4844a]"
          style={{ fontFamily: 'var(--serif)' }}
        >
          {product.name}
        </Link>

        <p className="mt-1.5 text-xs text-[#c2b3a6] line-clamp-2">{product.origin}</p>

        {product.tastingNotes?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {product.tastingNotes.slice(0, 3).map((note) => (
              <span
                key={note}
                className="rounded-md border border-[rgba(246,238,230,0.12)] bg-[#1b1412] px-2 py-0.5 text-[10px] text-[#c2b3a6]"
              >
                {note}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-[rgba(246,238,230,0.1)] pt-4 mt-4">
          <div>
            <span className="text-lg font-semibold text-[#f6eee6]">
              {formatCurrency(product.price)}
            </span>
            <span className="ml-1 text-[10px] uppercase tracking-wider text-[#c2b3a6]">
              / {product.variants?.bagSizes?.[0] || 'unit'}
            </span>
          </div>

          <button
            type="button"
            disabled={outOfStock || adding}
            onClick={() => void handleQuickAdd()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#d4844a]/70 bg-[#d4844a]/15 px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[#f6eee6] transition hover:bg-[#d4844a] hover:text-[#120d0c] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {outOfStock ? 'Sold Out' : adding ? 'Adding…' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
