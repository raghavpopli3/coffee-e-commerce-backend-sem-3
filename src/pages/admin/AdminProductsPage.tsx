import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { ConfirmModal } from '../../components/ConfirmModal';
import { PageBlockSkeleton } from '../../components/Skeletons';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../services/api';
import type { Category, Product, RoastLevel } from '../../types/store';
import { formatCurrency } from '../../utils/pricing';

const STUDIO_IMAGES = [
  { label: 'Espresso Blend', path: '/images/products/espresso-blend.jpg' },
  { label: 'Pour-Over Lot', path: '/images/products/pour-over-single-origin.jpg' },
  { label: 'Single Origin Roast', path: '/images/products/single-origin-roast.jpg' },
  { label: 'Cold Brew Bottle', path: '/images/products/cold-brew-concentrate.jpg' },
  { label: 'Cappuccino Bowl', path: '/images/products/cappuccino-bowl.jpg' },
  { label: 'French Press Brass', path: '/images/products/french-press-gear.jpg' },
  { label: 'Turkish Copper Cezve', path: '/images/products/turkish-cezve.jpg' },
];

interface ProductFormState {
  name: string;
  slug: string;
  description: string;
  origin: string;
  brewStyle: string;
  price: string;
  stock: string;
  categoryId: string;
  roastLevel: RoastLevel;
  status: 'active' | 'draft';
  tastingNotes: string;
  grindTypes: string;
  bagSizes: string;
  imageUrl: string;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  slug: '',
  description: '',
  origin: 'Small-Lot Roastery Selection',
  brewStyle: '',
  price: '22.00',
  stock: '20',
  categoryId: '',
  roastLevel: 'Medium',
  status: 'active',
  tastingNotes: 'Dark Cacao, Caramel, Roasted Almond',
  grindTypes: 'Whole Bean, Pour-Over, Espresso, French Press',
  bagSizes: '250g, 500g, 1kg',
  imageUrl: '/images/products/espresso-blend.jpg',
};

export function AdminProductsPage() {
  const { showToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        apiRequest<{ success: boolean; products: Product[] }>('/admin/products', {
          params: {
            search: search.trim() || undefined,
            category: categoryFilter !== 'all' ? categoryFilter : undefined,
            limit: 50,
          },
        }),
        apiRequest<{ success: boolean; categories: Category[] }>('/categories'),
      ]);
      setProducts(prodRes.products || []);
      setCategories(catRes.categories || []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load products.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, showToast]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?._id || '',
    });
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    const catId =
      typeof product.categoryId === 'object' && product.categoryId !== null
        ? product.categoryId._id
        : String(product.categoryId);

    setForm({
      name: product.name,
      slug: product.slug,
      description: product.description,
      origin: product.origin || '',
      brewStyle: product.brewStyle || '',
      price: String(product.price),
      stock: String(product.stock),
      categoryId: catId,
      roastLevel: product.roastLevel,
      status: product.status,
      tastingNotes: (product.tastingNotes || []).join(', '),
      grindTypes: (product.variants?.grindTypes || []).join(', '),
      bagSizes: (product.variants?.bagSizes || []).join(', '),
      imageUrl: product.images?.[0] || '/images/products/espresso-blend.jpg',
    });
    setModalOpen(true);
  };

  const handleSaveProduct = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.description.trim() || !form.categoryId) {
      showToast('Please fill in product name, description, and category.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        description: form.description.trim(),
        origin: form.origin.trim(),
        brewStyle: form.brewStyle.trim(),
        price: Number(form.price),
        stock: Number(form.stock),
        categoryId: form.categoryId,
        roastLevel: form.roastLevel,
        status: form.status,
        tastingNotes: form.tastingNotes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        images: [form.imageUrl.trim() || '/images/products/espresso-blend.jpg'],
        variants: {
          grindTypes: form.grindTypes
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          bagSizes: form.bagSizes
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        },
      };

      if (editingProduct) {
        await apiRequest(`/products/${editingProduct._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast(`Updated "${payload.name}".`, 'success');
      } else {
        await apiRequest('/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(`Created "${payload.name}".`, 'success');
      }

      setModalOpen(false);
      await fetchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAdjustStock = async (product: Product, delta: number) => {
    const nextStock = Math.max(0, product.stock + delta);
    try {
      await apiRequest(`/products/${product._id}`, {
        method: 'PUT',
        body: JSON.stringify({ stock: nextStock }),
      });
      setProducts((prev) =>
        prev.map((p) => (p._id === product._id ? { ...p, stock: nextStock } : p))
      );
      showToast(`Stock for "${product.name}" updated to ${nextStock}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update stock.', 'error');
    }
  };

  const handleDeleteProduct = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/products/${deleteTarget._id}`, { method: 'DELETE' });
      showToast(`Deleted "${deleteTarget.name}".`, 'info');
      setDeleteTarget(null);
      await fetchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete product.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title="Products & Inventory"
      subtitle="Create new releases, edit variants, adjust live stock counts, or archive listings."
      actions={
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#d4844a] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.13em] text-[#120d0c] transition hover:bg-[#e1965d]"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      }
    >
      {/* Search & Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#c2b3a6]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter products by name, origin, or slug…"
            className="w-full rounded-xl border border-[rgba(246,238,230,0.16)] bg-[#1b1412] py-2.5 pr-4 pl-10 text-sm text-[#f6eee6]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-[rgba(246,238,230,0.16)] bg-[#1b1412] px-4 py-2.5 text-sm text-[#f6eee6]"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <PageBlockSkeleton />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[rgba(246,238,230,0.12)] text-[10px] uppercase tracking-[0.14em] text-[#c2b3a6]">
                  <th className="px-4 py-3.5">Product</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Roast</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Stock</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(246,238,230,0.08)]">
                {products.map((prod) => {
                  const catName =
                    typeof prod.categoryId === 'object' && prod.categoryId !== null
                      ? prod.categoryId.name
                      : '—';
                  return (
                    <tr key={prod._id} className="hover:bg-[#1b1412]/40">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={prod.images?.[0] || '/images/products/espresso-blend.jpg'}
                            alt={prod.name}
                            className="h-11 w-11 rounded-lg object-cover bg-[#120d0c]"
                          />
                          <div>
                            <p className="font-medium text-[#f6eee6]">{prod.name}</p>
                            <p className="text-xs text-[#c2b3a6]">{prod.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#c2b3a6]">{catName}</td>
                      <td className="px-4 py-3.5 text-xs text-[#f6eee6]">{prod.roastLevel}</td>
                      <td className="px-4 py-3.5 font-medium text-[#f6eee6]">
                        {formatCurrency(prod.price)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleAdjustStock(prod, -1)}
                            className="h-6 w-6 cursor-pointer rounded border border-[rgba(246,238,230,0.2)] text-xs hover:border-[#d4844a]"
                          >
                            -
                          </button>
                          <span
                            className={`min-w-[28px] text-center font-semibold ${
                              prod.stock === 0
                                ? 'text-[#f08b7d]'
                                : prod.stock <= 8
                                  ? 'text-[#d4844a]'
                                  : 'text-[#f6eee6]'
                            }`}
                          >
                            {prod.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleAdjustStock(prod, 1)}
                            className="h-6 w-6 cursor-pointer rounded border border-[rgba(246,238,230,0.2)] text-xs hover:border-[#d4844a]"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                            prod.status === 'active'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-[rgba(246,238,230,0.1)] text-[#c2b3a6]'
                          }`}
                        >
                          {prod.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(prod)}
                            aria-label={`Edit ${prod.name}`}
                            className="cursor-pointer rounded-lg border border-[rgba(246,238,230,0.18)] p-1.5 text-[#f6eee6] hover:border-[#d4844a] hover:text-[#d4844a]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(prod)}
                            aria-label={`Delete ${prod.name}`}
                            className="cursor-pointer rounded-lg border border-[rgba(246,238,230,0.18)] p-1.5 text-[#c2b3a6] hover:border-[#f08b7d] hover:text-[#f08b7d]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[rgba(246,238,230,0.18)] bg-[#231916] p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-[rgba(246,238,230,0.12)] pb-4">
              <h2
                className="text-3xl font-medium text-[#f6eee6]"
                style={{ fontFamily: 'var(--serif)' }}
              >
                {editingProduct ? 'Edit Product' : 'Create New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer rounded-full p-2 text-[#c2b3a6] hover:bg-[#1b1412] hover:text-[#f6eee6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                  Product Name
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                  Slug (optional)
                </label>
                <input
                  value={form.slug}
                  onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                  placeholder="auto-generated-from-name"
                  className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                  Category
                </label>
                <select
                  required
                  value={form.categoryId}
                  onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                  Roast Level / Type
                </label>
                <select
                  value={form.roastLevel}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, roastLevel: e.target.value as RoastLevel }))
                  }
                  className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                >
                  <option value="Light">Light</option>
                  <option value="Medium">Medium</option>
                  <option value="Dark">Dark</option>
                  <option value="Equipment">Equipment</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                  Base Price (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={form.price}
                  onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                  Stock Quantity
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.stock}
                  onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                  Origin / Craft
                </label>
                <input
                  value={form.origin}
                  onChange={(e) => setForm((p) => ({ ...p, origin: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      status: e.target.value as 'active' | 'draft',
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                >
                  <option value="active">Active (Visible in Shop)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                  Studio Product Image
                </label>
                <div className="mt-1 grid gap-2 sm:grid-cols-2">
                  <select
                    value={form.imageUrl}
                    onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                    className="rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                  >
                    {STUDIO_IMAGES.map((img) => (
                      <option key={img.path} value={img.path}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                  <input
                    value={form.imageUrl}
                    onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                    placeholder="/images/products/espresso-blend.jpg"
                    className="rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] p-3 text-sm text-[#f6eee6]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                  Tasting Notes (comma-separated)
                </label>
                <input
                  value={form.tastingNotes}
                  onChange={(e) => setForm((p) => ({ ...p, tastingNotes: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                  Grind Types (comma-separated)
                </label>
                <input
                  value={form.grindTypes}
                  onChange={(e) => setForm((p) => ({ ...p, grindTypes: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                  Bag Sizes / Formats (comma-separated)
                </label>
                <input
                  value={form.bagSizes}
                  onChange={(e) => setForm((p) => ({ ...p, bagSizes: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                />
              </div>

              <div className="mt-2 flex justify-end gap-3 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="cursor-pointer rounded-full border border-[rgba(246,238,230,0.28)] px-5 py-2.5 text-xs uppercase tracking-[0.12em] text-[#f6eee6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-full bg-[#d4844a] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.13em] text-[#120d0c] hover:bg-[#e1965d] disabled:opacity-50"
                >
                  {saving
                    ? 'Saving…'
                    : editingProduct
                      ? 'Save Changes'
                      : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete product?"
        description={`Permanently remove "${deleteTarget?.name || ''}" from the catalog? This also clears associated reviews and wishlist entries.`}
        confirmLabel="Delete Product"
        busy={deleting}
        onConfirm={() => void handleDeleteProduct()}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
