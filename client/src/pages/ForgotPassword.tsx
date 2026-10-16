import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Mail } from 'lucide-react';
import PasswordRecoveryLayout, { recoveryButtonClass, recoveryInputClass } from '../components/PasswordRecoveryLayout';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE } from '../utils/config';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const inFlight = useRef(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current) return;
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail) || normalizedEmail.length > 254) {
      setError('Enter a valid email address.');
      return;
    }
    inFlight.current = true;
    setIsLoading(true);
    setError('');
    try {
      const response = await apiFetch(`${API_BASE}/auth/forgot-password`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        referrerPolicy: 'no-referrer', body: JSON.stringify({ email: normalizedEmail }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success !== true) {
        setError(response.status === 429 ? 'Too many requests. Please wait a few minutes before trying again.' : data.message || 'Unable to send a reset link right now. Please try again shortly.');
        return;
      }
      setSent(true);
    } catch {
      setError('Unable to connect. Please check your connection and try again.');
    } finally {
      inFlight.current = false;
      setIsLoading(false);
    }
  };

  return (
    <PasswordRecoveryLayout title={sent ? 'Check your email' : 'Forgot your password?'} description={sent ? 'Your next step is in your inbox.' : 'Enter your account email and we’ll send you a link to reset your password.'}>
      {sent ? (
        <div role="status" className="rounded-xl border border-teal-100 bg-teal-50 p-5 text-sm leading-relaxed text-[#042F2E]">
          <CheckCircle2 className="mb-3 h-7 w-7" aria-hidden="true" />
          <p>If an account exists with that email address, you’ll receive a password reset link. Check your spam folder too.</p>
          <button type="button" onClick={() => { setSent(false); setError(''); }} className="mt-4 min-h-11 font-bold underline underline-offset-4">Use a different email</button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5" aria-busy={isLoading}>
          {error && <div role="alert" id="recovery-error" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /><p>{error}</p></div>}
          <div>
            <label htmlFor="recovery-email" className="mb-1.5 ml-1 block text-xs font-bold text-slate-700">Email address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-400" aria-hidden="true" />
              <input id="recovery-email" name="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} disabled={isLoading} aria-describedby={error ? 'recovery-error' : undefined} className={recoveryInputClass} placeholder="Enter your email" />
            </div>
          </div>
          <button type="submit" disabled={isLoading} className={recoveryButtonClass}>
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}{isLoading ? 'Sending link…' : 'Send reset link'}
          </button>
        </form>
      )}
    </PasswordRecoveryLayout>
  );
}
