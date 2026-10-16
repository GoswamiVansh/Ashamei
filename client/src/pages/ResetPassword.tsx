import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import PasswordRecoveryLayout, { recoveryButtonClass, recoveryInputClass } from '../components/PasswordRecoveryLayout';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE } from '../utils/config';
import { useUser } from '../context/userContext';

export default function ResetPassword() {
  const { setUser } = useUser();
  // Fragments are not sent to the web server. Keep the token only in this
  // component's memory and remove it from the visible URL after capture.
  const [token, setToken] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [expired, setExpired] = useState(false);
  const inFlight = useRef(false);
  const invalidToken = !/^[a-f0-9]{64}$/i.test(token) || expired;

  useEffect(() => {
    if (window.location.hash) window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`);
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current || invalidToken || complete) return;
    if (password.length < 8) { setError('Use at least 8 characters for your new password.'); return; }
    if (new TextEncoder().encode(password).length > 72) { setError('Your password is too long. Use 72 UTF-8 bytes or fewer.'); return; }
    if (password !== confirmPassword) { setError('The passwords do not match. Please enter them again.'); return; }
    inFlight.current = true;
    setIsLoading(true);
    setError('');
    try {
      const response = await apiFetch(`${API_BASE}/auth/reset-password`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        referrerPolicy: 'no-referrer', body: JSON.stringify({ token, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success !== true) {
        if (response.status === 410 || data.code === 'INVALID_RESET_TOKEN' || (response.status === 400 && /token|expired|reset link/i.test(data.message || ''))) {
          setExpired(true);
          setPassword('');
          setConfirmPassword('');
          setToken('');
        }
        setError(response.status === 429 ? 'Too many attempts. Please wait a few minutes before trying again.' : data.message || 'Unable to reset your password right now. Please try again shortly.');
        return;
      }
      setPassword('');
      setConfirmPassword('');
      setToken('');
      setUser(undefined);
      setComplete(true);
    } catch {
      setError('Unable to connect. Please check your connection and try again.');
    } finally {
      inFlight.current = false;
      setIsLoading(false);
    }
  };

  return (
    <PasswordRecoveryLayout title={complete ? 'Password updated' : invalidToken ? 'Request a new reset link' : 'Set a new password'} description={complete ? 'You can now sign in with your new password.' : invalidToken ? 'This password reset link is invalid or has expired.' : 'Choose a new password to secure your account.'}>
      {complete ? (
        <div role="status" className="rounded-xl border border-teal-100 bg-teal-50 p-5 text-sm leading-relaxed text-[#042F2E]">
          <CheckCircle2 className="mb-3 h-7 w-7" aria-hidden="true" />
          <p>Your password has been changed. Please sign in again on any devices you use.</p>
        </div>
      ) : invalidToken ? (
        <div className="space-y-5">
          <p role="alert" className="text-sm leading-relaxed text-slate-600">For your security, each reset link can be used once. Request a new link to continue.</p>
          <Link to="/forgot-password" className={recoveryButtonClass}>Request new link</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5" aria-busy={isLoading}>
          {error && <div role="alert" id="reset-error" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /><p>{error}</p></div>}
          <p id="password-guidance" className="text-xs leading-relaxed text-slate-500">Use at least 8 characters. A longer, unique password is best.</p>
          {[{ id: 'new-password', label: 'New password', value: password, setValue: setPassword }, { id: 'confirm-password', label: 'Confirm new password', value: confirmPassword, setValue: setConfirmPassword }].map(field => (
            <div key={field.id}>
              <label htmlFor={field.id} className="mb-1.5 ml-1 block text-xs font-bold text-slate-700">{field.label}</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-400" aria-hidden="true" />
                <input id={field.id} name={field.id} type={showPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={8} maxLength={72} value={field.value} onChange={event => field.setValue(event.target.value)} disabled={isLoading} aria-describedby={`password-guidance${error ? ' reset-error' : ''}`} className={`${recoveryInputClass} pr-12`} />
                {field.id === 'new-password' && <button type="button" aria-label={showPassword ? 'Hide passwords' : 'Show passwords'} aria-pressed={showPassword} aria-controls="new-password confirm-password" disabled={isLoading} onClick={() => setShowPassword(value => !value)} className="absolute inset-y-0 right-0 flex min-h-11 min-w-11 items-center justify-center rounded-r-xl px-3 text-slate-600 hover:text-[#042F2E] focus-visible:ring-2 focus-visible:ring-[#042F2E] focus-visible:ring-offset-2">{showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}</button>}
              </div>
            </div>
          ))}
          <button type="submit" disabled={isLoading} className={recoveryButtonClass}>
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}{isLoading ? 'Updating password…' : 'Reset password'}
          </button>
          <Link to="/forgot-password" className="flex min-h-11 items-center justify-center text-center text-xs font-semibold text-[#042F2E] underline underline-offset-4">Need a new reset link?</Link>
        </form>
      )}
    </PasswordRecoveryLayout>
  );
}
