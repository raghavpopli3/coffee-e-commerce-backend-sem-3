import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { PageBlockSkeleton } from '../components/Skeletons';
import { StoreLayout } from '../components/StoreLayout';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useWishlist } from '../context/WishlistContext';
import { apiRequest } from '../services/api';
import type { Category, Product, Review } from '../types/store';
import { formatCurrency, getVariantPrice } from '../utils/pricing';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeImage, setActiveImage] = useState(0);
  const [selectedGrind, setSelectedGrind] = useState('');
  const [selectedBagSize, setSelectedBagSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError(null);

    apiRequest<{ success: boolean; product: Product; reviews: Review[] }>(
      `/products/${slug}`
    )
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setReviews(res.reviews || []);
        setActiveImage(0);
        setSelectedGrind(res.product.variants?.grindTypes?.[0] || 'Whole Bean');
        setSelectedBagSize(res.product.variants?.bagSizes?.[0] || '250g');
        setQuantity(1);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Product could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const handleAddToCart = async () => {
    if (!product || product.stock < 1) return;
    setAdding(true);
    try {
      await addItem(
        product,
        { grindType: selectedGrind, bagSize: selectedBagSize },
        quantity
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add item.', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleReviewSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!product) return;
    if (comment.trim().length < 3) {
      showToast('Please write at least 3 characters for your review.', 'error');
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await apiRequest<{
        success: boolean;
        review: Review;
        averageRating: number;
        reviewCount: number;
      }>(`/products/${product._id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });

      setReviews((prev) => {
        const filtered = prev.filter((r) => r._id !== res.review._id);
        return [res.review, ...filtered];
      });
      setProduct((prev) =>
        prev
          ? {
              ...prev,
              averageRating: res.averageRating,
              reviewCount: res.reviewCount,
            }
          : prev
      );
      setComment('');
      showToast('Review saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!product) return;
    try {
      const res = await apiRequest<{
        success: boolean;
        averageRating: number;
        reviewCount: number;
      }>(`/products/${product._id}/reviews/${reviewId}`, {
        method: 'DELETE',
      });
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
      setProduct((prev) =>
        prev
          ? {
              ...prev,
              averageRating: res.averageRating,
              reviewCount: res.reviewCount,
            }
          : prev
      );
      showToast('Review deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete review.', 'error');
    }
  };

  if (loading) {
    return (
      <StoreLayout>
        <PageBlockSkeleton />
      </StoreLayout>
    );
  }

  if (error || !product) {
    return (
      <StoreLayout>
        <div className="mx-auto max-w-3xl px-4 py-16">
          <EmptyState
            title="Coffee Selection Not Found"
            description={error || 'This roast may have been archived or moved.'}
            actionLabel="Back to Shop"
            actionTo="/shop"
          />
        </div>
      </StoreLayout>
    );
  }

  const category =
    typeof product.categoryId === 'object' && product.categoryId !== null
      ? (product.categoryId as Category)
      : null;

  const images =
    product.images?.length > 0
      ? product.images
      : ['/images/products/espresso-blend.jpg'];

  const activePrice = getVariantPrice(product.price, selectedBagSize);
  const outOfStock = product.stock <= 0;
  const wishlisted = isWishlisted(product._id);

  return (
    <StoreLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="mb-8 flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.13em] text-[#c2b3a6]">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex cursor-pointer items-center gap-1 hover:text-[#d4844a]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <span>/</span>
          <Link to="/shop" className="hover:text-[#d4844a]">
            Shop
          </Link>
          {category && (
            <>
              <span>/</span>
              <Link
                to={`/shop?category=${category.slug}`}
                className="hover:text-[#d4844a]"
              >
                {category.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-[#f6eee6]">{product.name}</span>
        </nav>

        {/* Product Detail Grid */}
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative aspect-square overflow-hidden rounded-3xl border border-[rgba(246,238,230,0.14)] bg-[#120d0c]">
              <img
                src={images[activeImage] || images[0]}
                alt={product.name}
                className="h-full w-full object-cover"
              />
              {outOfStock && (
                <div className="absolute top-4 left-4 rounded-full bg-[#8f1f19]/90 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#ffe6e2]">
                  Out of Stock
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-3">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    className={`h-20 w-20 cursor-pointer overflow-hidden rounded-xl border-2 transition ${
                      idx === activeImage
                        ? 'border-[#d4844a]'
                        : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt={`${product.name} view ${idx + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info & Variant Controls */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d4844a]">
              <span>{category?.name || 'Roastery Collection'}</span>
              <span>·</span>
              <span>{product.roastLevel}</span>
            </div>

            <h1
              className="mt-2 text-4xl font-medium leading-[1.02] text-[#f6eee6] sm:text-5xl"
              style={{ fontFamily: 'var(--serif)' }}
            >
              {product.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-4">
              <span className="text-3xl font-semibold text-[#f6eee6]">
                {formatCurrency(activePrice)}
              </span>

              {product.reviewCount > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(246,238,230,0.16)] bg-[#231916] px-3 py-1 text-xs text-[#f6eee6]">
                  <Star className="h-3.5 w-3.5 fill-[#d4844a] text-[#d4844a]" />
                  {product.averageRating.toFixed(1)} ({product.reviewCount} review
                  {product.reviewCount === 1 ? '' : 's'})
                </span>
              )}

              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                  outOfStock
                    ? 'text-[#f08b7d]'
                    : product.stock <= 8
                      ? 'text-[#d4844a]'
                      : 'text-emerald-400'
                }`}
              >
                {outOfStock
                  ? 'Currently out of stock'
                  : `${product.stock} in stock — ships fresh`}
              </span>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[#c2b3a6]">
              {product.description}
            </p>

            {/* Origin & Tasting Notes */}
            <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#c2b3a6]">
                  Origin / Craft
                </p>
                <p className="mt-1 text-sm font-medium text-[#f6eee6]">{product.origin}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#c2b3a6]">
                  Roast Profile
                </p>
                <p className="mt-1 text-sm font-medium text-[#f6eee6]">
                  {product.roastLevel}
                </p>
              </div>
              {product.tastingNotes?.length > 0 && (
                <div className="col-span-2 border-t border-[rgba(246,238,230,0.08)] pt-3">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#c2b3a6]">
                    Tasting Notes &amp; Highlights
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {product.tastingNotes.map((note) => (
                      <span
                        key={note}
                        className="rounded-full border border-[#d4844a]/30 bg-[#1b1412] px-3 py-1 text-xs text-[#f6eee6]"
                      >
                        {note}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Interactive Variants */}
            <div className="mt-6 space-y-5">
              {product.variants?.grindTypes?.length > 0 && (
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#c2b3a6]">
                    Grind / Style:{' '}
                    <span className="text-[#f6eee6]">{selectedGrind}</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {product.variants.grindTypes.map((grind) => {
                      const active = grind === selectedGrind;
                      return (
                        <button
                          key={grind}
                          type="button"
                          onClick={() => setSelectedGrind(grind)}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
                            active
                              ? 'bg-[#f6eee6] text-[#120d0c] font-semibold'
                              : 'border border-[rgba(246,238,230,0.2)] bg-[#231916] text-[#c2b3a6] hover:border-[#d4844a] hover:text-[#f6eee6]'
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5" />}
                          {grind}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {product.variants?.bagSizes?.length > 0 && (
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#c2b3a6]">
                    Weight / Format:{' '}
                    <span className="text-[#f6eee6]">{selectedBagSize}</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {product.variants.bagSizes.map((size) => {
                      const active = size === selectedBagSize;
                      const sizePrice = getVariantPrice(product.price, size);
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSelectedBagSize(size)}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
                            active
                              ? 'bg-[#d4844a] text-[#120d0c] font-semibold'
                              : 'border border-[rgba(246,238,230,0.2)] bg-[#231916] text-[#c2b3a6] hover:border-[#d4844a] hover:text-[#f6eee6]'
                          }`}
                        >
                          <span>{size}</span>
                          <span className="opacity-75">· {formatCurrency(sizePrice)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Quantity + Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-[rgba(246,238,230,0.22)] bg-[#231916] p-1">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1 || outOfStock}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#f6eee6] transition hover:bg-[#1b1412] disabled:opacity-35"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-medium text-[#f6eee6]">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={quantity >= product.stock || outOfStock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#f6eee6] transition hover:bg-[#1b1412] disabled:opacity-35"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock || adding}
                onClick={() => void handleAddToCart()}
                className="flex-1 cursor-pointer inline-flex items-center justify-center gap-2 rounded-full bg-[#d4844a] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#120d0c] transition hover:bg-[#e1965d] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ShoppingBag className="h-4 w-4" />
                {outOfStock
                  ? 'Out of Stock'
                  : adding
                    ? 'Adding to Bag…'
                    : `Add to Bag · ${formatCurrency(activePrice * quantity)}`}
              </button>

              <button
                type="button"
                onClick={() => void toggleWishlist(product._id)}
                aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                className={`inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border transition ${
                  wishlisted
                    ? 'border-[#d4844a] bg-[#d4844a]/20 text-[#d4844a]'
                    : 'border-[rgba(246,238,230,0.22)] bg-[#231916] text-[#f6eee6] hover:border-[#d4844a] hover:text-[#d4844a]'
                }`}
              >
                <Heart className={`h-5 w-5 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <section
          aria-labelledby="reviews-heading"
          className="mt-16 border-t border-[rgba(246,238,230,0.14)] pt-12"
        >
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Write a Review */}
            <div className="lg:col-span-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#d4844a]">
                Tasting Ledger
              </p>
              <h2
                id="reviews-heading"
                className="mt-1 text-3xl font-medium text-[#f6eee6]"
                style={{ fontFamily: 'var(--serif)' }}
              >
                Customer Reviews
              </h2>
              <p className="mt-2 text-sm text-[#c2b3a6]">
                Share your dial-in notes, extraction ratio, or brewing feedback.
              </p>

              {isAuthenticated ? (
                <form
                  onSubmit={handleReviewSubmit}
                  className="mt-6 space-y-4 rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-5"
                >
                  <div>
                    <span className="block text-[11px] font-medium uppercase tracking-[0.13em] text-[#c2b3a6]">
                      Your Rating
                    </span>
                    <div className="mt-2 flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setRating(value)}
                          aria-label={`Rate ${value} star${value === 1 ? '' : 's'}`}
                          className="cursor-pointer rounded-lg p-1.5 transition hover:bg-[#1b1412]"
                        >
                          <Star
                            className={`h-5 w-5 ${
                              value <= rating
                                ? 'fill-[#d4844a] text-[#d4844a]'
                                : 'text-[#c2b3a6]/40'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="review-comment"
                      className="block text-[11px] font-medium uppercase tracking-[0.13em] text-[#c2b3a6]"
                    >
                      Tasting Notes &amp; Review
                    </label>
                    <textarea
                      id="review-comment"
                      rows={3}
                      required
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="How did this cup taste on your bar?"
                      className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.16)] bg-[#1b1412] p-3 text-sm text-[#f6eee6] placeholder:text-[#c2b3a6]/50 focus:border-[#d4844a] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="w-full cursor-pointer rounded-full bg-[#d4844a] py-2.5 text-xs font-semibold uppercase tracking-[0.13em] text-[#120d0c] transition hover:bg-[#e1965d] disabled:opacity-50"
                  >
                    {submittingReview ? 'Submitting…' : 'Publish Review'}
                  </button>
                </form>
              ) : (
                <div className="mt-6 rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-5">
                  <p className="text-sm text-[#c2b3a6]">
                    Sign in to leave a verified review for {product.name}.
                  </p>
                  <Link
                    to="/login"
                    state={{ from: `/product/${product.slug}` }}
                    className="mt-4 inline-block rounded-full border border-[#d4844a] px-5 py-2 text-xs font-medium uppercase tracking-[0.13em] text-[#d4844a] transition hover:bg-[#d4844a] hover:text-[#120d0c]"
                  >
                    Sign In to Review
                  </Link>
                </div>
              )}
            </div>

            {/* Review List */}
            <div className="lg:col-span-7 space-y-4">
              {reviews.length === 0 ? (
                <EmptyState
                  title="No reviews yet"
                  description="Be the first barista or home brewer to leave tasting notes on this selection."
                />
              ) : (
                reviews.map((rev) => {
                  const authorName =
                    typeof rev.userId === 'object' && rev.userId !== null
                      ? rev.userId.name
                      : 'Coffee Member';
                  const authorId =
                    typeof rev.userId === 'object' && rev.userId !== null
                      ? rev.userId._id
                      : String(rev.userId);
                  const canDelete =
                    isAdmin || (user && authorId === user._id);

                  return (
                    <article
                      key={rev._id}
                      className="rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <strong className="text-sm font-medium text-[#f6eee6]">
                              {authorName}
                            </strong>
                            <span className="text-xs text-[#c2b3a6]">
                              · {new Date(rev.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`h-3.5 w-3.5 ${
                                  i < rev.rating
                                    ? 'fill-[#d4844a] text-[#d4844a]'
                                    : 'text-[#c2b3a6]/30'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteReview(rev._id)}
                            aria-label="Delete review"
                            className="cursor-pointer rounded-lg p-1.5 text-[#c2b3a6] transition hover:bg-[#1b1412] hover:text-[#f08b7d]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-[#f6eee6]/90">
                        {rev.comment}
                      </p>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </section>
      </div>
    </StoreLayout>
  );
}
