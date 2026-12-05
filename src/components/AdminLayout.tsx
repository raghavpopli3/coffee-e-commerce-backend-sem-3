import { type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Coffee,
  FolderTree,
  PackageCheck,
} from 'lucide-react';
import { StoreLayout } from './StoreLayout';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Overview', icon: BarChart3, end: true },
  { to: '/admin/products', label: 'Products & Stock', icon: Coffee, end: false },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree, end: false },
  { to: '/admin/orders', label: 'Orders', icon: PackageCheck, end: false },
];

export function AdminLayout({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <StoreLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[230px_1fr]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-4">
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#d4844a]">
                Roastery Console
              </p>
              <nav aria-label="Admin navigation" className="flex flex-col gap-1">
                {ADMIN_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium uppercase tracking-[0.11em] transition ${
                          isActive
                            ? 'bg-[#d4844a] text-[#120d0c] font-semibold'
                            : 'text-[#c2b3a6] hover:bg-[#1b1412] hover:text-[#f6eee6]'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          </aside>

          <section className="min-w-0 space-y-6">
            <header className="flex flex-col gap-4 border-b border-[rgba(246,238,230,0.12)] pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#d4844a]">
                  Admin Management
                </p>
                <h1
                  className="mt-1 text-4xl font-medium tracking-[-0.02em] text-[#f6eee6]"
                  style={{ fontFamily: 'var(--serif)' }}
                >
                  {title}
                </h1>
                {subtitle && (
                  <p className="mt-1 text-sm text-[#c2b3a6]">{subtitle}</p>
                )}
              </div>
              {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
            </header>
            {children}
          </section>
        </div>
      </div>
    </StoreLayout>
  );
}
