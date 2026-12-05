import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { StoreLayout } from '../components/StoreLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register(name.trim(), email.trim(), password);
      showToast(`Welcome to Tasting Bar, ${user.name}!`, 'success');
      navigate('/shop', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StoreLayout>
      <div className="mx-auto flex min-h-[calc(100vh-180px)] max-w-md flex-col justify-center px-4 py-12">
        <div className="rounded-3xl border border-[rgba(246,238,230,0.14)] bg-[#231916] p-7 shadow-2xl sm:p-9">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#d4844a]">
            New Member
          </p>
          <h1
            className="mt-1 text-4xl font-medium text-[#f6eee6]"
            style={{ fontFamily: 'var(--serif)' }}
          >
            Create Account
          </h1>
          <p className="mt-2 text-sm text-[#c2b3a6]">
            Save favorite micro-lots, persist your bag, and review seasonal coffee releases.
          </p>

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
                htmlFor="reg-name"
                className="block text-[11px] font-medium uppercase tracking-[0.13em] text-[#c2b3a6]"
              >
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Mehta"
                className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-4 py-3 text-sm text-[#f6eee6] placeholder:text-[#c2b3a6]/45 focus:border-[#d4844a] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-[11px] font-medium uppercase tracking-[0.13em] text-[#c2b3a6]"
              >
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aarav@example.com"
                className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-4 py-3 text-sm text-[#f6eee6] placeholder:text-[#c2b3a6]/45 focus:border-[#d4844a] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="block text-[11px] font-medium uppercase tracking-[0.13em] text-[#c2b3a6]"
              >
                Password (min. 6 characters)
              </label>
              <input
                id="reg-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-4 py-3 text-sm text-[#f6eee6] placeholder:text-[#c2b3a6]/45 focus:border-[#d4844a] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reg-confirm"
                className="block text-[11px] font-medium uppercase tracking-[0.13em] text-[#c2b3a6]"
              >
                Confirm Password
              </label>
              <input
                id="reg-confirm"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-4 py-3 text-sm text-[#f6eee6] placeholder:text-[#c2b3a6]/45 focus:border-[#d4844a] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full cursor-pointer rounded-full bg-[#d4844a] py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#120d0c] transition hover:bg-[#e1965d] disabled:opacity-50"
            >
              {submitting ? 'Creating Account…' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#c2b3a6]">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-[#d4844a] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </StoreLayout>
  );
}
