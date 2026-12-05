import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { StoreLayout } from '../components/StoreLayout';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';

export function ForgotPasswordPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRequestCode = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid account email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{
        success: boolean;
        message: string;
        simulatedResetCode: string;
      }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setDemoCode(res.simulatedResetCode);
      setResetCode(res.simulatedResetCode);
      setStep('reset');
      showToast('Simulated reset code generated.', 'info');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate reset code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!resetCode.trim()) {
      setError('Please enter the reset code.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          resetCode: resetCode.trim(),
          newPassword,
        }),
      });
      showToast('Password updated! You can now sign in.', 'success');
      navigate('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StoreLayout>
      <div className="mx-auto flex min-h-[calc(100vh-180px)] max-w-md flex-col justify-center px-4 py-12">
        <div className="rounded-3xl border border-[rgba(246,238,230,0.14)] bg-[#231916] p-7 shadow-2xl sm:p-9">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d4844a]/40 bg-[#d4844a]/15 text-[#d4844a]">
            <KeyRound className="h-5 w-5" />
          </div>
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#d4844a]">
            Simulated Password Recovery
          </p>
          <h1
            className="mt-1 text-3xl font-medium text-[#f6eee6]"
            style={{ fontFamily: 'var(--serif)' }}
          >
            Reset Password
          </h1>
          <p className="mt-2 text-sm text-[#c2b3a6]">
            {step === 'request'
              ? 'Enter your account email to generate a simulated verification code stored on your MongoDB user record.'
              : 'Enter the verification code and choose a new password.'}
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

          {demoCode && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#d4844a]/40 bg-[#1b1412] p-3.5 text-xs text-[#f6eee6]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#d4844a]" />
              <div>
                <p className="font-semibold text-[#d4844a]">
                  Demo Reset Code (Simulated Inbox):{' '}
                  <span className="font-mono tracking-widest text-[#f6eee6]">
                    {demoCode}
                  </span>
                </p>
                <p className="mt-1 text-[#c2b3a6]">
                  Valid for 15 minutes. No external email was transmitted.
                </p>
              </div>
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequestCode} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-[11px] font-medium uppercase tracking-[0.13em] text-[#c2b3a6]"
                >
                  Account Email
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="customer@tastingbar.coffee"
                  className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-4 py-3 text-sm text-[#f6eee6] focus:border-[#d4844a] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full cursor-pointer rounded-full bg-[#d4844a] py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#120d0c] transition hover:bg-[#e1965d] disabled:opacity-50"
              >
                {submitting ? 'Generating Code…' : 'Generate Reset Code'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="reset-code"
                  className="block text-[11px] font-medium uppercase tracking-[0.13em] text-[#c2b3a6]"
                >
                  Verification Code
                </label>
                <input
                  id="reset-code"
                  type="text"
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-4 py-3 font-mono text-sm uppercase tracking-widest text-[#f6eee6] focus:border-[#d4844a] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="reset-new-pw"
                  className="block text-[11px] font-medium uppercase tracking-[0.13em] text-[#c2b3a6]"
                >
                  New Password
                </label>
                <input
                  id="reset-new-pw"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-4 py-3 text-sm text-[#f6eee6] focus:border-[#d4844a] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full cursor-pointer rounded-full bg-[#d4844a] py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#120d0c] transition hover:bg-[#e1965d] disabled:opacity-50"
              >
                {submitting ? 'Updating Password…' : 'Set New Password'}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-[#c2b3a6]">
            Remembered your password?{' '}
            <Link to="/login" className="font-medium text-[#d4844a] hover:underline">
              Back to login
            </Link>
          </p>
        </div>
      </div>
    </StoreLayout>
  );
}
