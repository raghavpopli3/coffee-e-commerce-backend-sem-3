import { useEffect, useState, type FormEvent } from 'react';
import { MapPin, Plus, ShieldCheck, Trash2, User as UserIcon } from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { PageBlockSkeleton } from '../components/Skeletons';
import { StoreLayout } from '../components/StoreLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/api';
import type { Address, User } from '../types/store';

const EMPTY_ADDR = {
  fullName: '',
  phone: '',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  isDefault: false,
};

export function ProfilePage() {
  const { user, setUserState } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR);
  const [savingAddr, setSavingAddr] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Address | null>(null);

  useEffect(() => {
    apiRequest<{ success: boolean; user: User; addresses: Address[] }>('/users/profile')
      .then((res) => {
        setName(res.user.name);
        setEmail(res.user.email);
        setAddresses(res.addresses || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      showToast('Name must be at least 2 characters.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await apiRequest<{ success: boolean; user: User; message: string }>(
        '/users/profile',
        {
          method: 'PUT',
          body: JSON.stringify({ name: name.trim(), email: email.trim() }),
        }
      );
      setUserState(res.user);
      showToast(res.message || 'Profile saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault();
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await apiRequest<{ success: boolean; message: string }>(
        '/users/password',
        {
          method: 'PUT',
          body: JSON.stringify({ currentPassword, newPassword }),
        }
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast(res.message || 'Password updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to change password.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleAddAddress = async (event: FormEvent) => {
    event.preventDefault();
    setSavingAddr(true);
    try {
      const res = await apiRequest<{ success: boolean; address: Address }>(
        '/users/addresses',
        {
          method: 'POST',
          body: JSON.stringify(addrForm),
        }
      );
      const listRes = await apiRequest<{ success: boolean; addresses: Address[] }>(
        '/users/addresses'
      );
      setAddresses(listRes.addresses || [res.address]);
      setAddrForm(EMPTY_ADDR);
      setShowAddrForm(false);
      showToast('Delivery address saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save address.', 'error');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleSetDefaultAddress = async (addressId: string) => {
    try {
      await apiRequest(`/users/addresses/${addressId}`, {
        method: 'PUT',
        body: JSON.stringify({ isDefault: true }),
      });
      setAddresses((prev) =>
        prev.map((a) => ({ ...a, isDefault: a._id === addressId }))
      );
      showToast('Default delivery address updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update default.', 'error');
    }
  };

  const handleConfirmDeleteAddress = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/users/addresses/${deleteTarget._id}`, {
        method: 'DELETE',
      });
      const listRes = await apiRequest<{ success: boolean; addresses: Address[] }>(
        '/users/addresses'
      );
      setAddresses(listRes.addresses || []);
      showToast('Address removed.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete address.', 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <StoreLayout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[rgba(246,238,230,0.14)] pb-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d4844a]">
              Account Settings
            </p>
            <h1
              className="mt-1 text-4xl font-medium text-[#f6eee6]"
              style={{ fontFamily: 'var(--serif)' }}
            >
              Profile &amp; Saved Addresses
            </h1>
          </div>
          {user && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4844a]/40 bg-[#231916] px-3.5 py-1.5 text-xs uppercase tracking-[0.12em] text-[#d4844a]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Role: {user.role}
            </span>
          )}
        </header>

        {loading ? (
          <PageBlockSkeleton />
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            {/* Profile & Password */}
            <div className="space-y-6 lg:col-span-5">
              <form
                onSubmit={handleSaveProfile}
                className="rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-6 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <UserIcon className="h-4 w-4 text-[#d4844a]" />
                  <h2
                    className="text-2xl font-medium text-[#f6eee6]"
                    style={{ fontFamily: 'var(--serif)' }}
                  >
                    Account Details
                  </h2>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-4 py-2.5 text-sm text-[#f6eee6]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-4 py-2.5 text-sm text-[#f6eee6]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="cursor-pointer rounded-full bg-[#d4844a] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.13em] text-[#120d0c] transition hover:bg-[#e1965d] disabled:opacity-50"
                >
                  {savingProfile ? 'Saving…' : 'Save Profile'}
                </button>
              </form>

              <form
                onSubmit={handleChangePassword}
                className="rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-6 space-y-4"
              >
                <h2
                  className="text-2xl font-medium text-[#f6eee6]"
                  style={{ fontFamily: 'var(--serif)' }}
                >
                  Change Password
                </h2>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-4 py-2.5 text-sm text-[#f6eee6]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-4 py-2.5 text-sm text-[#f6eee6]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[#c2b3a6]">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-4 py-2.5 text-sm text-[#f6eee6]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="cursor-pointer rounded-full border border-[rgba(246,238,230,0.28)] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.13em] text-[#f6eee6] transition hover:border-[#d4844a] hover:text-[#d4844a] disabled:opacity-50"
                >
                  {savingPassword ? 'Updating…' : 'Update Password'}
                </button>
              </form>
            </div>

            {/* Saved Addresses */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#d4844a]" />
                  <h2
                    className="text-2xl font-medium text-[#f6eee6]"
                    style={{ fontFamily: 'var(--serif)' }}
                  >
                    Saved Delivery Addresses
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddrForm((p) => !p)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#d4844a] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#120d0c] hover:bg-[#e1965d]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {showAddrForm ? 'Close Form' : 'Add Address'}
                </button>
              </div>

              {showAddrForm && (
                <form
                  onSubmit={handleAddAddress}
                  className="grid gap-4 rounded-2xl border border-[#d4844a]/40 bg-[#231916] p-5 sm:grid-cols-2"
                >
                  <input
                    required
                    placeholder="Full Name"
                    value={addrForm.fullName}
                    onChange={(e) =>
                      setAddrForm((p) => ({ ...p, fullName: e.target.value }))
                    }
                    className="rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                  />
                  <input
                    required
                    placeholder="Phone"
                    value={addrForm.phone}
                    onChange={(e) =>
                      setAddrForm((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                  />
                  <input
                    required
                    placeholder="Street Address"
                    value={addrForm.street}
                    onChange={(e) =>
                      setAddrForm((p) => ({ ...p, street: e.target.value }))
                    }
                    className="rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6] sm:col-span-2"
                  />
                  <input
                    required
                    placeholder="City"
                    value={addrForm.city}
                    onChange={(e) =>
                      setAddrForm((p) => ({ ...p, city: e.target.value }))
                    }
                    className="rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                  />
                  <input
                    required
                    placeholder="State"
                    value={addrForm.state}
                    onChange={(e) =>
                      setAddrForm((p) => ({ ...p, state: e.target.value }))
                    }
                    className="rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                  />
                  <input
                    required
                    placeholder="Postal Code"
                    value={addrForm.postalCode}
                    onChange={(e) =>
                      setAddrForm((p) => ({ ...p, postalCode: e.target.value }))
                    }
                    className="rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                  />
                  <input
                    required
                    placeholder="Country"
                    value={addrForm.country}
                    onChange={(e) =>
                      setAddrForm((p) => ({ ...p, country: e.target.value }))
                    }
                    className="rounded-xl border border-[rgba(246,238,230,0.18)] bg-[#1b1412] px-3.5 py-2.5 text-sm text-[#f6eee6]"
                  />
                  <label className="flex items-center gap-2 text-xs text-[#c2b3a6] sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={addrForm.isDefault}
                      onChange={(e) =>
                        setAddrForm((p) => ({ ...p, isDefault: e.target.checked }))
                      }
                      className="accent-[#d4844a]"
                    />
                    Set as default shipping address
                  </label>
                  <button
                    type="submit"
                    disabled={savingAddr}
                    className="cursor-pointer rounded-full bg-[#d4844a] py-2.5 text-xs font-semibold uppercase tracking-[0.13em] text-[#120d0c] sm:col-span-2"
                  >
                    {savingAddr ? 'Saving…' : 'Save Address'}
                  </button>
                </form>
              )}

              {addresses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[rgba(246,238,230,0.18)] p-8 text-center text-sm text-[#c2b3a6]">
                  No saved addresses yet. Add a delivery address for faster checkout.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {addresses.map((addr) => (
                    <article
                      key={addr._id}
                      className="flex flex-col justify-between rounded-2xl border border-[rgba(246,238,230,0.12)] bg-[#231916] p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-sm font-medium text-[#f6eee6]">
                            {addr.fullName}
                          </strong>
                          {addr.isDefault && (
                            <span className="rounded-full bg-[#d4844a]/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#d4844a]">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#c2b3a6]">
                          {addr.street}
                          <br />
                          {addr.city}, {addr.state} {addr.postalCode}
                          <br />
                          {addr.country} · {addr.phone}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-[rgba(246,238,230,0.08)] pt-3">
                        {!addr.isDefault ? (
                          <button
                            type="button"
                            onClick={() => void handleSetDefaultAddress(addr._id)}
                            className="cursor-pointer text-xs text-[#d4844a] hover:underline"
                          >
                            Set as default
                          </button>
                        ) : (
                          <span className="text-xs text-[#c2b3a6]/60">Primary address</span>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(addr)}
                          aria-label="Delete address"
                          className="cursor-pointer rounded p-1 text-[#c2b3a6] hover:text-[#f08b7d]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <ConfirmModal
          open={Boolean(deleteTarget)}
          title="Remove saved address?"
          description={`Remove the shipping address for ${deleteTarget?.fullName || ''}?`}
          confirmLabel="Delete Address"
          onConfirm={() => void handleConfirmDeleteAddress()}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </StoreLayout>
  );
}
