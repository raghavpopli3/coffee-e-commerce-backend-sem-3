import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, ShieldCheck, User as UserIcon } from 'lucide-react';
import { StoreLayout } from '../components/StoreLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from =
    (location.state as { from?: string } | null)?.from || '/shop';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.name}.`, 'success');
      if (user.role === 'admin' && from === '/shop') {
        navigate('/admin', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role: 'customer' | 'admin') => {
    setError(null);
    if (role === 'admin') {
      setEmail('admin@tastingbar.coffee');
      setPassword('RoasterAdmin123!');
    } else {
      setEmail('customer@tastingbar.coffee');
      setPassword('CoffeeDemo123!');
    }
  };

  return (
    <StoreLayout>
      <div className="mx-auto flex min-h-[calc(100vh-180px)] max-w-md flex-col justify-center px-4 py-12">
        <div className="rounded-3xl border border-[rgba(246,238,230,0.14)] bg-[#231916] p-7 shadow-2xl sm:p-9">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#d4844a]">
            Account Access
          </p>
          <h1
            className="mt-1 text-4xl font-medium text-[#f6eee6]"
            style={{ fontFamily: 'var(--serif)' }}
          >
            Sign in to the Bar
          </h1>
          <p className="mt-2 text-sm text-[#c2b3a6]">
            Sync your coffee bag, manage saved delivery addresses, and track roastery orders.
          </p>

          {/* Quick-Fill Demo Credentials */}
          <div className="mt-6 rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#1b1412] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#c2b3a6]">
              Quick-Fill Demo Accounts
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillDemo('customer')}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[rgba(246,238,230,0.2)] bg-[#231916] px-3 py-2 text-xs font-medium text-[#f6eee6] transition hover:border-[#d4844a] hover:text-[#d4844a]"
              >
                <UserIcon className="h-3.5 w-3.5" />
                Demo Customer
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin')}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#d4844a]/40 bg-[#d4844a]/10 px-3 py-2 text-xs font-medium text-[#d4844a] transition hover:bg-[#d4844a] hover:text-[#120d0c]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Demo Admin
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#e06a5a]/40 bg-[#3a1918] p-3.5 text-sm text-[#ffd9d4]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#f08b7d]" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block text-[11px] font-medium uppercase tracking-[0.13em] text-[#c2b3a6]"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@tastingbar.coffee"
                className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-4 py-3 text-sm text-[#f6eee6] placeholder:text-[#c2b3a6]/45 focus:border-[#d4844a] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-[11px] font-medium uppercase tracking-[0.13em] text-[#c2b3a6]"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-[#d4844a] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-4 py-3 pr-11 text-sm text-[#f6eee6] placeholder:text-[#c2b3a6]/45 focus:border-[#d4844a] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#c2b3a6] hover:text-[#f6eee6]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full cursor-pointer rounded-full bg-[#d4844a] py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#120d0c] transition hover:bg-[#e1965d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#c2b3a6]">
            New to Tasting Bar?{' '}
            <Link to="/register" className="font-medium text-[#d4844a] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </StoreLayout>
  );
}
