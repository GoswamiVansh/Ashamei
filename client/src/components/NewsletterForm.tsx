import { useState, type FormEvent } from 'react';
import { api } from '../utils/api';
import type { ApiResponse } from '../types';

interface NewsletterFormProps {
  variant?: 'default' | 'inline';
}

const NewsletterForm = ({ variant = 'default' }: NewsletterFormProps) => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email || loading) return;
    setLoading(true);
    setStatus(null);

    try {
      const response = await api.post<ApiResponse>('/newsletter', { email });
      if (response.success) {
        setStatus({ type: 'success', message: response.message || 'Thank you for subscribing!' });
        setEmail('');
      } else {
        setStatus({ type: 'error', message: response.error || 'Something went wrong' });
      }
    } catch {
      setStatus({ type: 'error', message: 'Failed to subscribe. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  if (variant === 'inline') {
    return (
      <div className="w-full">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
          <input
            aria-label="Email address for newsletter"
            name="email"
            autoComplete="email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="flex-1 bg-white text-gray-900 placeholder-gray-400 border border-gray-300 rounded-xl px-4 py-3 text-sm focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-[#042F2E] font-bold px-6 py-3 rounded-xl shadow-md transition-all text-sm disabled:opacity-50 flex items-center justify-center gap-1"
          >
            {loading ? 'Subscribing...' : 'Subscribe'}
          </button>
        </form>
        {status && (
          <p role={status.type === 'error' ? 'alert' : 'status'} className={`text-xs mt-2 font-medium ${status.type === 'success' ? 'text-teal-700' : 'text-red-700'}`}>
            {status.message}
          </p>
        )}
      </div>
    );
  }

  return (
    <section className="py-20 bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600 text-[#042F2E] relative overflow-hidden">
      {/* Decorative shapes */}
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 bg-white/10 rounded-full blur-2xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-80 h-80 bg-black/10 rounded-full blur-2xl pointer-events-none" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-6">
        <span className="bg-white/20 text-[#042F2E] text-xs font-bold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block backdrop-blur-md">
          Stay Informed
        </span>
        <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
          Join Our Newsletter
        </h2>
        <p className="text-[#042F2E] text-base sm:text-lg max-w-2xl mx-auto">
          Get updates on our ongoing healthcare initiatives, educational camps, and inspiring stories directly to your inbox.
        </p>

        <form onSubmit={handleSubmit} className="max-w-md mx-auto flex flex-col sm:flex-row gap-3 pt-2">
          <input
            aria-label="Email address for newsletter"
            name="email"
            autoComplete="email"
            type="email"
            placeholder="Enter your email address..."
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="flex-1 bg-white text-gray-800 placeholder-gray-400 rounded-xl px-4 py-3.5 text-sm shadow-lg transition-all"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-[#042F2E] hover:bg-[#031e1d] text-white font-bold px-7 py-3.5 rounded-xl shadow-lg transition-all text-sm tracking-wide disabled:opacity-50"
          >
            {loading ? '⏳...' : 'Subscribe'}
          </button>
        </form>

        {status && (
          <p role={status.type === 'error' ? 'alert' : 'status'} className="text-sm font-semibold pt-1 text-[#042F2E]">
            {status.message}
          </p>
        )}
      </div>
    </section>
  );
};

export default NewsletterForm;
