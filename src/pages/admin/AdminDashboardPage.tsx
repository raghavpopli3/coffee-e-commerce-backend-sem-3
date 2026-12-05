import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  DollarSign,
  Package,
  Users,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { PageBlockSkeleton } from '../../components/Skeletons';
import { apiRequest } from '../../services/api';
import type { AdminAnalytics } from '../../types/store';
import { formatCurrency } from '../../utils/pricing';

export function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ success: boolean; analytics: AdminAnalytics }>('/admin/analytics')
      .then((res) => setAnalytics(res.analytics))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminLayout
      title="Roastery Overview"
      subtitle="Live store KPIs, low-stock alerts, and recent customer orders."
      actions={
        <Link
          to="/admin/products"
          className="rounded-full bg-[#d4844a] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.13em] text-[#120d0c] transition hover:bg-[#e1965d]"
        >
          Manage Inventory
        </Link>
      }
    >
      {loading || !analytics ? (
        <PageBlockSkeleton />
      ) : (
        <div className="space-y-8">
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[#c2b3a6]">
                  Total Revenue
                </span>
                <DollarSign className="h-4 w-4 text-[#d4844a]" />
              </div>
              <p className="mt-3 text-3xl font-semibold text-[#f6eee6]">
                {formatCurrency(analytics.totalRevenue)}
              </p>
              <p className="mt-1 text-xs text-[#c2b3a6]">
                From paid, active orders
              </p>
            </article>

            <article className="rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[#c2b3a6]">
                  Total Orders
                </span>
                <Package className="h-4 w-4 text-[#d4844a]" />
              </div>
              <p className="mt-3 text-3xl font-semibold text-[#f6eee6]">
                {analytics.totalOrders}
              </p>
              <p className="mt-1 text-xs text-[#c2b3a6]">
                {analytics.ordersByStatus?.Placed || 0} newly placed
              </p>
            </article>

            <article className="rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[#c2b3a6]">
                  Low Stock Alerts
                </span>
                <AlertTriangle className="h-4 w-4 text-[#f08b7d]" />
              </div>
              <p className="mt-3 text-3xl font-semibold text-[#f08b7d]">
                {analytics.lowStockCount}
              </p>
              <p className="mt-1 text-xs text-[#c2b3a6]">
                {analytics.outOfStockCount} out of stock (threshold ≤ {analytics.lowStockThreshold})
              </p>
            </article>

            <article className="rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[#c2b3a6]">
                  Total Customers
                </span>
                <Users className="h-4 w-4 text-[#d4844a]" />
              </div>
              <p className="mt-3 text-3xl font-semibold text-[#f6eee6]">
                {analytics.totalCustomers}
              </p>
              <p className="mt-1 text-xs text-[#c2b3a6]">
                Across {analytics.totalProducts} products &amp; {analytics.totalCategories} categories
              </p>
            </article>
          </div>

          {/* Low Stock Alerts Table */}
          <section className="rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2
                  className="text-2xl font-medium text-[#f6eee6]"
                  style={{ fontFamily: 'var(--serif)' }}
                >
                  Low Stock &amp; Restock Alerts
                </h2>
                <p className="text-xs text-[#c2b3a6]">
                  Products at or below {analytics.lowStockThreshold} remaining units.
                </p>
              </div>
              <Link
                to="/admin/products"
                className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.12em] text-[#d4844a] hover:underline"
              >
                Update Stock <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {analytics.lowStockProducts.length === 0 ? (
              <p className="mt-4 text-sm text-emerald-400">
                All roasts and brewing vessels are well stocked.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[rgba(246,238,230,0.1)] text-[10px] uppercase tracking-[0.14em] text-[#c2b3a6]">
                      <th className="py-2.5 pr-4">Product</th>
                      <th className="py-2.5 pr-4">Roast / Type</th>
                      <th className="py-2.5 pr-4">Price</th>
                      <th className="py-2.5">Stock Remaining</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(246,238,230,0.08)]">
                    {analytics.lowStockProducts.map((prod) => (
                      <tr key={prod._id}>
                        <td className="py-3 pr-4 font-medium text-[#f6eee6]">
                          {prod.name}
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#c2b3a6]">
                          {prod.roastLevel}
                        </td>
                        <td className="py-3 pr-4 text-[#f6eee6]">
                          {formatCurrency(prod.price)}
                        </td>
                        <td className="py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              prod.stock === 0
                                ? 'bg-[#8f1f19]/40 text-[#ffd9d4]'
                                : 'bg-[#d4844a]/20 text-[#d4844a]'
                            }`}
                          >
                            {prod.stock === 0 ? 'Out of Stock' : `${prod.stock} left`}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Recent Orders */}
          <section className="rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2
                  className="text-2xl font-medium text-[#f6eee6]"
                  style={{ fontFamily: 'var(--serif)' }}
                >
                  Recent Customer Orders
                </h2>
                <p className="text-xs text-[#c2b3a6]">
                  Latest checkout activity across the store.
                </p>
              </div>
              <Link
                to="/admin/orders"
                className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.12em] text-[#d4844a] hover:underline"
              >
                All Orders <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {analytics.recentOrders.length === 0 ? (
              <p className="mt-4 text-sm text-[#c2b3a6]">No orders yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[rgba(246,238,230,0.1)] text-[10px] uppercase tracking-[0.14em] text-[#c2b3a6]">
                      <th className="py-2.5 pr-4">Order #</th>
                      <th className="py-2.5 pr-4">Customer</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 pr-4">Total</th>
                      <th className="py-2.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(246,238,230,0.08)]">
                    {analytics.recentOrders.map((ord) => {
                      const customer =
                        typeof ord.userId === 'object' && ord.userId !== null
                          ? ord.userId.name
                          : ord.addressSnapshot.fullName;
                      return (
                        <tr key={ord._id}>
                          <td className="py-3 pr-4 font-mono text-xs text-[#d4844a]">
                            <Link to={`/orders/${ord._id}`} className="hover:underline">
                              {ord.orderNumber}
                            </Link>
                          </td>
                          <td className="py-3 pr-4 text-[#f6eee6]">{customer}</td>
                          <td className="py-3 pr-4">
                            <span className="rounded-full bg-[#1b1412] px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-[#f6eee6]">
                              {ord.orderStatus}
                            </span>
                          </td>
                          <td className="py-3 pr-4 font-medium text-[#f6eee6]">
                            {formatCurrency(ord.totalAmount)}
                          </td>
                          <td className="py-3 text-xs text-[#c2b3a6]">
                            {new Date(ord.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </AdminLayout>
  );
}
