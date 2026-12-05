import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { ConfirmModal } from '../../components/ConfirmModal';
import { PageBlockSkeleton } from '../../components/Skeletons';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../services/api';
import type { Category } from '../../types/store';

export function AdminCategoriesPage() {
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ success: boolean; categories: Category[] }>(
        '/categories'
      );
      setCategories(res.categories || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      showToast('Category name is required.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await apiRequest(`/categories/${editing._id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: name.trim(),
            slug: slug.trim() || undefined,
            description: description.trim(),
          }),
        });
        showToast('Category updated.', 'success');
      } else {
        await apiRequest('/categories', {
          method: 'POST',
          body: JSON.stringify({
            name: name.trim(),
            slug: slug.trim() || undefined,
            description: description.trim(),
          }),
        });
        showToast('Category created.', 'success');
      }
      setEditing(null);
      setName('');
      setSlug('');
      setDescription('');
      await fetchCategories();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save category.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || '');
  };

  const cancelEdit = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setDescription('');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/categories/${deleteTarget._id}`, { method: 'DELETE' });
      showToast(`Deleted "${deleteTarget.name}".`, 'info');
      setDeleteTarget(null);
      await fetchCategories();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete category.', 'error');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title="Coffee Categories"
      subtitle="Organize coffee roasts, concentrates, and studio brewing equipment."
    >
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-4 rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-6 lg:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2
              className="text-2xl font-medium text-[#f6eee6]"
              style={{ fontFamily: 'var(--serif)' }}
            >
              {editing ? 'Edit Category' : 'Add Category'}
            </h2>
            {editing && (
              <button
                type="button"
                onClick={cancelEdit}
                className="cursor-pointer text-xs text-[#c2b3a6] hover:text-[#f6eee6]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
              Category Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Decaf Micro-Lots"
              className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
              Slug (optional)
            </label>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="decaf-micro-lots"
              className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short editorial description…"
              className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] p-3 text-sm text-[#f6eee6]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#d4844a] py-3 text-xs font-semibold uppercase tracking-[0.13em] text-[#120d0c] hover:bg-[#e1965d] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {saving ? 'Saving…' : editing ? 'Update Category' : 'Create Category'}
          </button>
        </form>

        {/* List */}
        <div className="space-y-3 lg:col-span-7">
          {loading ? (
            <PageBlockSkeleton />
          ) : (
            categories.map((cat) => (
              <article
                key={cat._id}
                className="flex items-start justify-between gap-4 rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3
                      className="text-xl font-medium text-[#f6eee6]"
                      style={{ fontFamily: 'var(--serif)' }}
                    >
                      {cat.name}
                    </h3>
                    <span className="rounded-full bg-[#1b1412] px-2.5 py-0.5 font-mono text-[11px] text-[#d4844a]">
                      /{cat.slug}
                    </span>
                    <span className="text-xs text-[#c2b3a6]">
                      · {cat.totalProductCount ?? cat.productCount ?? 0} product(s)
                    </span>
                  </div>
                  {cat.description && (
                    <p className="mt-1.5 text-sm text-[#c2b3a6]">{cat.description}</p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(cat)}
                    aria-label={`Edit ${cat.name}`}
                    className="cursor-pointer rounded-lg border border-[rgba(246,238,230,0.18)] p-1.5 text-[#f6eee6] hover:border-[#d4844a] hover:text-[#d4844a]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(cat)}
                    aria-label={`Delete ${cat.name}`}
                    className="cursor-pointer rounded-lg border border-[rgba(246,238,230,0.18)] p-1.5 text-[#c2b3a6] hover:border-[#f08b7d] hover:text-[#f08b7d]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete category?"
        description={`Delete "${deleteTarget?.name || ''}"? Categories with assigned products cannot be removed until products are reassigned.`}
        confirmLabel="Delete Category"
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
