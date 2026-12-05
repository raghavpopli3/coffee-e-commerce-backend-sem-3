import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Coffee,
  Heart,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useWishlist } from '../context/WishlistContext';

interface NavbarProps {
  variant?: 'tasting-bar' | 'editorial';
  subtitleRight?: ReactNode;
}

export function Navbar({ variant = 'editorial', subtitleRight }: NavbarProps) {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { cart } = useCart();
  const { items: wishlistItems } = useWishlist();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isOverlay = variant === 'tasting-bar';

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    showToast('Signed out cleanly. See you at the bar.', 'info');
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors whitespace-nowrap ${
      isActive
        ? 'text-[var(--accent,#d4844a)]'
        : isOverlay
          ? 'text-[var(--ink-soft,#c2b3a6)] hover:text-[var(--ink,#f6eee6)]'
          : 'text-[#c2b3a6] hover:text-[#f6eee6]'
    }`;

  return (
    <header
      className={
        isOverlay
          ? 'fixed top-0 right-0 left-0 z-30 pointer-events-auto'
          : 'sticky top-0 z-30 border-b border-[rgba(246,238,230,0.14)] bg-[#1b1412]/90 backdrop-blur-md'
      }
    >
      <div
        className={`mx-auto flex items-center justify-between gap-4 ${
          isOverlay ? 'px-5 py-4 md:px-9 md:py-5' : 'max-w-7xl px-4 py-3.5 sm:px-6 lg:px-8'
        }`}
      >
        <Link
          to="/"
          className="group flex items-center gap-3 text-left no-underline"
          onClick={() => setMobileOpen(false)}
        >
          <div className="flex flex-col">
            <strong
              className="font-serif text-[1.45rem] font-medium leading-none tracking-[-0.02em] transition-colors"
              style={{
                fontFamily: 'var(--serif)',
                color: isOverlay ? 'var(--ink)' : '#f6eee6',
              }}
            >
              Tasting Bar
            </strong>
            <span
              className="mt-1 text-[0.6rem] font-medium uppercase tracking-[0.15em]"
              style={{
                color: isOverlay ? 'var(--ink-soft)' : '#c2b3a6',
              }}
            >
              Seven signature coffee pours
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-5 lg:flex"
        >
          <NavLink to="/" end className={navLinkClass}>
            <Coffee className="h-3.5 w-3.5" />
            Home
          </NavLink>

          <NavLink to="/shop" className={navLinkClass}>
            Shop Coffee
          </NavLink>

          <NavLink to="/wishlist" className={navLinkClass}>
            <Heart className="h-3.5 w-3.5" />
            Wishlist
            {isAuthenticated && wishlistItems.length > 0 && (
              <span className="rounded-full bg-[#d4844a]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#d4844a]">
                {wishlistItems.length}
              </span>
            )}
          </NavLink>

          <NavLink to="/cart" className={navLinkClass}>
            <ShoppingBag className="h-3.5 w-3.5" />
            Cart
            <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#d4844a] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[#120d0c]">
              {cart.itemCount}
            </span>
          </NavLink>

          {isAuthenticated && (
            <NavLink to="/orders" className={navLinkClass}>
              <Package className="h-3.5 w-3.5" />
              My Orders
            </NavLink>
          )}

          {isAuthenticated && (
            <NavLink to="/profile" className={navLinkClass}>
              <UserIcon className="h-3.5 w-3.5" />
              Profile
            </NavLink>
          )}

          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] transition ${
                  isActive
                    ? 'border-[#d4844a] bg-[#d4844a] text-[#120d0c]'
                    : 'border-[#d4844a]/50 text-[#d4844a] hover:bg-[#d4844a]/15'
                }`
              }
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </NavLink>
          )}

          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-current/25 px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] transition hover:border-[#d4844a] hover:text-[#d4844a]"
              style={{
                color: isOverlay ? 'var(--ink)' : '#f6eee6',
              }}
            >
              <LogOut className="h-3 w-3" />
              Logout
            </button>
          ) : (
            <NavLink
              to="/login"
              className="inline-flex items-center rounded-full border px-4 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] transition hover:bg-[#d4844a] hover:border-[#d4844a] hover:text-[#120d0c]"
              style={{
                borderColor: isOverlay
                  ? 'color-mix(in srgb, var(--ink) 40%, transparent)'
                  : 'rgba(246, 238, 230, 0.35)',
                color: isOverlay ? 'var(--ink)' : '#f6eee6',
              }}
            >
              Login
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3 lg:hidden">
          <Link
            to="/cart"
            className="relative inline-flex items-center gap-1 rounded-full border border-current/25 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em]"
            style={{ color: isOverlay ? 'var(--ink)' : '#f6eee6' }}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{cart.itemCount}</span>
          </Link>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-current/25"
            style={{ color: isOverlay ? 'var(--ink)' : '#f6eee6' }}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {subtitleRight && (
        <div className="hidden justify-end px-9 md:flex">{subtitleRight}</div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[rgba(246,238,230,0.16)] bg-[#1b1412]/95 px-5 py-5 backdrop-blur-lg lg:hidden">
          <div className="flex flex-col gap-3.5">
            {isAuthenticated && user && (
              <div className="mb-1 border-b border-[rgba(246,238,230,0.12)] pb-3 text-xs text-[#c2b3a6]">
                Signed in as <strong className="text-[#f6eee6]">{user.name}</strong> (
                {user.role})
              </div>
            )}
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="text-xs uppercase tracking-[0.14em] text-[#f6eee6]"
            >
              Home (Tasting Bar)
            </Link>
            <Link
              to="/shop"
              onClick={() => setMobileOpen(false)}
              className="text-xs uppercase tracking-[0.14em] text-[#f6eee6]"
            >
              Shop Coffee
            </Link>
            <Link
              to="/wishlist"
              onClick={() => setMobileOpen(false)}
              className="text-xs uppercase tracking-[0.14em] text-[#f6eee6]"
            >
              Wishlist {wishlistItems.length > 0 ? `(${wishlistItems.length})` : ''}
            </Link>
            <Link
              to="/cart"
              onClick={() => setMobileOpen(false)}
              className="text-xs uppercase tracking-[0.14em] text-[#f6eee6]"
            >
              Cart ({cart.itemCount})
            </Link>
            {isAuthenticated && (
              <>
                <Link
                  to="/orders"
                  onClick={() => setMobileOpen(false)}
                  className="text-xs uppercase tracking-[0.14em] text-[#f6eee6]"
                >
                  My Orders
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="text-xs uppercase tracking-[0.14em] text-[#f6eee6]"
                >
                  Profile
                </Link>
              </>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="text-xs font-semibold uppercase tracking-[0.14em] text-[#d4844a]"
              >
                Admin Dashboard
              </Link>
            )}
            <div className="pt-2 border-t border-[rgba(246,238,230,0.12)]">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-full border border-[rgba(246,238,230,0.3)] py-2 text-xs uppercase tracking-[0.14em] text-[#f6eee6]"
                >
                  Logout
                </button>
              ) : (
                <div className="flex gap-3">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-full border border-[rgba(246,238,230,0.3)] py-2 text-center text-xs uppercase tracking-[0.14em] text-[#f6eee6]"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-full bg-[#d4844a] py-2 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#120d0c]"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
