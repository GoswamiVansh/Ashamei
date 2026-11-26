import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Loader2, Mail } from 'lucide-react';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE } from '../utils/config';

type State = 'loading' | 'success' | 'error';

const Unsubscribe = () => {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [state, setState] = useState<State>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!token) {
        setState('error');
        setMessage('This unsubscribe link is missing its token. Please use the link from your email.');
        return;
      }
      try {
        const res = await apiFetch(`${API_BASE}/newsletter/unsubscribe`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (res.ok && data.success) {
          setState('success');
          setMessage(data.message || 'You have been unsubscribed.');
        } else {
          setState('error');
          setMessage(data.error || 'This unsubscribe link is invalid or has expired.');
        }
      } catch {
        if (!active) return;
        setState('error');
        setMessage('Something went wrong. Please try again later.');
      }
    };
    run();
    return () => { active = false; };
  }, [token]);

  return (
    <main className="min-h-[70vh] bg-slate-50 flex items-center justify-center px-6 py-24">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-gray-100 p-8 sm:p-10 text-center">
        {state === 'loading' && (
          <>
            <Loader2 className="w-12 h-12 text-orange-500 animate-spin mx-auto" />
            <h1 className="mt-5 text-xl font-black text-[#042F2E]">Processing your request…</h1>
          </>
        )}

        {state === 'success' && (
          <>
            <div className="w-16 h-16 rounded-2xl bg-teal-50 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9 text-teal-600" />
            </div>
            <h1 className="mt-5 text-2xl font-black text-[#042F2E]">You're unsubscribed</h1>
            <p className="mt-2 text-gray-500">{message}</p>
            <p className="mt-4 text-sm text-gray-400">Changed your mind? You can re-subscribe anytime from the footer of our website.</p>
          </>
        )}

        {state === 'error' && (
          <>
            <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mx-auto">
              <AlertCircle className="w-9 h-9 text-red-500" />
            </div>
            <h1 className="mt-5 text-2xl font-black text-[#042F2E]">Unable to unsubscribe</h1>
            <p className="mt-2 text-gray-500">{message}</p>
          </>
        )}

        <Link
          to="/"
          className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-[#ff8904] px-6 py-3 text-sm font-bold text-[#042F2E] hover:bg-[#ed7d00] transition-colors"
        >
          <Mail size={16} /> Back to Ashamei Foundation
        </Link>
      </div>
    </main>
  );
};

export default Unsubscribe;
