import { apiFetch } from '../utils/apiFetch';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, Check, FileText, Heart, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useUser } from '../context/userContext';
import resolveMediaUrl from '../utils/mediaUrl';

import { API_BASE } from '../utils/config';

const Profile = () => {
  const navigate = useNavigate();
  const { user, setUser, isLoading } = useUser();

  const [fullname, setFullname] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isLoading && !user) navigate('/login');
  }, [user, isLoading, navigate]);

  useEffect(() => {
    if (user) setFullname(user.fullname || '');
  }, [user]);

  const previewUrl = useMemo(() => (avatarFile ? URL.createObjectURL(avatarFile) : null), [avatarFile]);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  if (isLoading || !user) {
    return (
      <main className="min-h-screen bg-[#F9FAFB] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500" />
      </main>
    );
  }

  const avatarSrc = previewUrl || resolveMediaUrl(user.picture);
  const initial = (user.fullname || user.email || 'A')[0].toUpperCase();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus(null);

    if (newPassword && newPassword !== confirmPassword) {
      setStatus({ type: 'error', message: 'New password and confirmation do not match.' });
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('fullname', fullname);
      if (avatarFile) formData.append('avatar', avatarFile);
      if (newPassword) {
        formData.append('currentPassword', currentPassword);
        formData.append('newPassword', newPassword);
      }

      const res = await apiFetch(`${API_BASE}/auth/me`, {
        method: 'PATCH',
        credentials: 'include',
        body: formData,
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setUser(data.user);
        setAvatarFile(null);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        if (fileInputRef.current) fileInputRef.current.value = '';
        setStatus({ type: 'success', message: 'Profile updated successfully.' });
      } else {
        setStatus({ type: 'error', message: data.message || 'Could not update your profile.' });
      }
    } catch {
      setStatus({ type: 'error', message: 'Could not reach the server. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full h-12 bg-slate-50/80 hover:bg-white border border-slate-200 focus:border-orange-500 rounded-xl px-4 text-sm font-medium text-[#042F2E] focus:bg-white focus:outline-none focus:ring-4 focus:ring-orange-500/15 transition-all';
  const labelClass = 'text-xs font-extrabold uppercase tracking-wider text-[#042F2E]';

  return (
    <main className="min-h-screen bg-[#F9FAFB] font-sans">
      <section className="bg-[#042F2E] text-white pt-28 pb-16 sm:pt-32 sm:pb-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            Your Account
          </span>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight">
            Profile <span className="text-orange-400">Settings</span>
          </h1>
          <p className="text-teal-100/90 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Update your display name, profile photo, and password.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 sm:p-10 space-y-10"
        >
          {/* Identity */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="relative flex-shrink-0">
              <span className="block w-24 h-24 rounded-full overflow-hidden bg-[#042F2E] text-orange-400 flex items-center justify-center text-3xl font-black border-4 border-white shadow-lg">
                {avatarSrc ? (
                  <img src={avatarSrc} alt={user.fullname} className="w-full h-full object-cover" />
                ) : (
                  initial
                )}
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Change profile photo"
                className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center shadow-lg border-2 border-white transition-colors"
              >
                <Camera size={16} />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
              />
            </div>

            <div className="min-w-0 text-center sm:text-left">
              <h2 className="text-xl font-black text-[#042F2E] truncate">{user.fullname}</h2>
              <p className="text-sm text-gray-500 mt-1 break-words">{user.email}</p>
              <span className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-xs font-bold uppercase tracking-wider">
                <ShieldCheck size={13} />
                {user.role === 'admin' ? 'Administrator' : 'Member'}
              </span>
              {avatarFile && (
                <p className="text-xs font-bold text-orange-600 mt-3">New photo selected — save to apply.</p>
              )}
            </div>
          </div>

          {/* Account details */}
          <div className="space-y-6 pt-8 border-t border-gray-100">
            <h3 className="text-sm font-black uppercase tracking-widest text-[#042F2E]">Account Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label htmlFor="pf-name" className={labelClass}>Full Name</label>
                <input
                  id="pf-name"
                  type="text"
                  value={fullname}
                  onChange={(e) => setFullname(e.target.value)}
                  required
                  className={inputClass}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="pf-email" className={labelClass}>Email Address</label>
                <input
                  id="pf-email"
                  type="email"
                  value={user.email}
                  disabled
                  className={`${inputClass} opacity-60 cursor-not-allowed`}
                />
                <p className="text-xs text-gray-400">Email cannot be changed here.</p>
              </div>
            </div>
          </div>

          {/* Password */}
          <div className="space-y-6 pt-8 border-t border-gray-100">
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-[#042F2E]">Change Password</h3>
              <p className="text-sm text-gray-500 mt-1">Leave these blank to keep your current password.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label htmlFor="pf-current" className={labelClass}>Current Password</label>
                <input
                  id="pf-current"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="pf-new" className={labelClass}>New Password</label>
                <input
                  id="pf-new"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="pf-confirm" className={labelClass}>Confirm New Password</label>
                <input
                  id="pf-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {status && (
            <div
              className={`p-4 rounded-xl text-sm font-semibold flex items-center gap-2.5 ${
                status.type === 'success'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : 'bg-rose-50 text-rose-900 border border-rose-200'
              }`}
            >
              {status.type === 'success' && <Check size={16} className="flex-shrink-0" />}
              <span>{status.message}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-8 border-t border-gray-100">
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to="/myblogs"
                className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-xl bg-white border border-gray-200 text-[#042F2E] text-sm font-bold hover:border-orange-300 hover:text-orange-600 transition-colors"
              >
                <FileText size={16} />
                My Blogs
              </Link>
              {/* <Link
                to="/my-donations"
                className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-xl bg-white border border-gray-200 text-[#042F2E] text-sm font-bold hover:border-orange-300 hover:text-orange-600 transition-colors"
              >
                <Heart size={16} />
                My Donations
              </Link> */}
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <UserIcon size={16} />
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
};

export default Profile;
