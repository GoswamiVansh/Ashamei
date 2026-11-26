import { useState, useEffect, useRef, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import ScrollReveal from '../components/ScrollReveal';
import { api } from '../utils/api';
import { API_BASE } from '../utils/config';
import { loadRazorpayScript, type RazorpaySuccessResponse } from '../utils/razorpay';
import { useUser } from '../context/userContext';
import type { ApiResponse, Donation } from '../types';
import { programs } from '../utils/data';

interface DonationOrder {
  donation: Donation;
  order?: { id: string; amount: number; currency: string };
  keyId?: string;
}

const Donate = () => {
  const { user } = useUser();
  const amounts = [500, 1000, 2500, 5000, 10000, 25000];
  const frequencies = [
    { key: 'one-time', label: 'One-Time' },
    { key: 'monthly', label: 'Monthly' },
    { key: 'annually', label: 'Annually' },
  ];

  const [selectedAmount, setSelectedAmount] = useState<number>(2500);
  const [customAmount, setCustomAmount] = useState('');
  const [frequency, setFrequency] = useState('one-time');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    pan: '',
    program: '',
    message: '',
  });
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [certificateId, setCertificateId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inFlight = useRef(false);

  // Auto-fill form with user data when logged in
  useEffect(() => {
    if (user && !formData.email) {
      const nameParts = (user.fullname || '').split(' ');
      setFormData(prev => ({
        ...prev,
        firstName: prev.firstName || nameParts[0] || '',
        lastName: prev.lastName || nameParts.slice(1).join(' ') || '',
        email: prev.email || user.email || '',
      }));
    }
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const finalAmount = customAmount ? Number(customAmount) : selectedAmount;

  const getImpactMessage = (amount: number): string => {
    if (amount >= 25000) return '🏥 Sponsors a full diagnostic health camp for an entire rural village';
    if (amount >= 10000) return '🎓 Funds a student’s complete annual scholarship and learning materials';
    if (amount >= 5000) return '💊 Provides life-saving medicines and nutritional kits for 50 patients';
    if (amount >= 2500) return '📚 Equips a community learning center with textbooks and STEM supplies';
    if (amount >= 1000) return '🩺 Covers comprehensive health check-ups and diagnostic tests for 10 elderly citizens';
    return '❤️ Every rupee directly powers sustainable community interventions';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (inFlight.current) return;
    if (!Number.isFinite(finalAmount) || finalAmount < 1) {
      setStatus({ type: 'error', message: 'Enter a contribution amount of at least ₹1.' });
      return;
    }
    const pan = formData.pan.trim().toUpperCase();
    if (pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) {
      setStatus({ type: 'error', message: 'Enter a valid PAN (e.g. ABCDE1234F), or leave it blank.' });
      return;
    }
    inFlight.current = true;
    setLoading(true);
    setStatus(null);
    setCertificateId(null);

    const release = () => { inFlight.current = false; setLoading(false); };
    const donorName = `${formData.firstName} ${formData.lastName}`.trim();

    const onDonationComplete = (donationId: string, message: string) => {
      setStatus({ type: 'success', message });
      setCertificateId(donationId);
      setFormData({ firstName: '', lastName: '', email: '', phone: '', pan: '', program: '', message: '' });
      setCustomAmount('');
    };

    try {
      const response = await api.post<ApiResponse<DonationOrder>>('/donate', {
        ...formData,
        pan,
        amount: finalAmount,
        frequency,
      });

      if (!response.success || !response.data?.donation) {
        setStatus({ type: 'error', message: response.error || 'Something went wrong' });
        release();
        return;
      }

      const { donation, order, keyId } = response.data;

      // No gateway configured — the donation is recorded as an intent.
      if (!order || !keyId) {
        onDonationComplete(donation._id, response.message || 'Thank you for your generous contribution!');
        release();
        return;
      }

      const scriptReady = await loadRazorpayScript();
      if (!scriptReady || !window.Razorpay) {
        setStatus({ type: 'error', message: 'Could not load the payment window. Check your connection and try again.' });
        release();
        return;
      }

      const rzp = new window.Razorpay({
        key: keyId,
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
        name: 'Ashamei Foundation',
        description: `Contribution${frequency !== 'one-time' ? ` (${frequency})` : ''}`,
        prefill: { name: donorName, email: formData.email, contact: formData.phone },
        notes: { program: formData.program || 'General Fund' },
        theme: { color: '#042F2E' },
        handler: async (resp: RazorpaySuccessResponse) => {
          try {
            const verify = await api.post<ApiResponse<DonationOrder>>(`/donate/${donation._id}/verify`, {
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_signature: resp.razorpay_signature,
            });
            if (verify.success) {
              onDonationComplete(donation._id, verify.message || 'Payment successful. Thank you for your contribution!');
            } else {
              setStatus({ type: 'error', message: verify.error || 'We could not confirm your payment. Please contact us.' });
            }
          } catch {
            setStatus({ type: 'error', message: 'Payment received but confirmation failed. Please contact us with your payment ID.' });
          } finally {
            release();
          }
        },
        modal: {
          ondismiss: () => {
            setStatus({ type: 'error', message: 'Payment was cancelled. Your contribution has not been charged.' });
            release();
          },
        },
      });

      rzp.on('payment.failed', () => {
        setStatus({ type: 'error', message: 'The payment could not be completed. Please try again.' });
        release();
      });

      rzp.open();
    } catch {
      setStatus({ type: 'error', message: 'Failed to process contribution. Please try again.' });
      release();
    }
  };

  return (
    <main className="bg-white overflow-hidden">
      {/* Hero Banner */}
      <section className="bg-[#042F2E] text-white pt-28 pb-16 sm:pt-32 sm:pb-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            Support Direct Field Execution
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight">
            Fund On-Ground <span className="text-orange-400">Community Programs</span>
          </h1>
          <p className="text-teal-100/90 text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            Your contributions directly finance village medical screening camps, remedial learning centers, and revolving micro-capital. 100% tax-exempt under Section 80G.
          </p>
        </div>
      </section>

      {/* Main Donation Section */}
      <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Interactive Donation Card */}
          <ScrollReveal className="lg:col-span-7">
            <form onSubmit={handleSubmit} aria-busy={loading} aria-labelledby="donation-heading" className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-5 sm:p-12 space-y-8">
              <div>
                <h2 id="donation-heading" className="text-2xl sm:text-3xl font-black text-[#042F2E]">Select Contribution</h2>
                <p className="text-sm text-gray-500 mt-1">Choose contribution frequency and amount.</p>
              </div>

              {/* Frequency Tabs */}
              <div role="group" aria-label="Contribution frequency" className="grid grid-cols-3 gap-2 p-1.5 bg-gray-100 rounded-2xl">
                {frequencies.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={frequency === f.key}
                    onClick={() => setFrequency(f.key)}
                    className={`py-3 rounded-xl text-sm font-bold transition-all ${
                      frequency === f.key
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-[#042F2E] shadow-md'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Amount Selection Grid */}
              <div role="group" aria-label="Contribution amount" className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {amounts.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    aria-pressed={selectedAmount === amt && !customAmount}
                    onClick={() => { setSelectedAmount(amt); setCustomAmount(''); }}
                    className={`py-4 px-4 rounded-2xl border font-black text-lg sm:text-xl transition-all ${
                      selectedAmount === amt && !customAmount
                        ? 'bg-orange-50 border-orange-500 text-orange-700 shadow-md transform scale-[1.02]'
                        : 'bg-white border-gray-200 text-gray-800 hover:border-orange-300'
                    }`}
                  >
                    ₹{amt.toLocaleString()}
                  </button>
                ))}
              </div>

              {/* Custom Amount Input */}
              <div className="space-y-1.5">
                <label htmlFor="custom-amt" className="text-xs font-bold uppercase tracking-wider text-gray-700">
                  Or enter custom amount (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-lg">₹</span>
                  <input
                    type="number"
                    id="custom-amt"
                    placeholder="Enter any amount"
                    min="1"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    className="w-full pl-10 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-base font-bold focus:bg-white focus:border-orange-500 transition-all"
                  />
                </div>
              </div>

              {/* Impact Preview Box */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-teal-900 to-[#042F2E] text-white flex items-center gap-4 shadow-md">
                <div className="w-12 h-12 rounded-xl bg-orange-500 flex items-center justify-center text-2xl flex-shrink-0">
                  ✨
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-orange-300">Your Direct Impact</h3>
                  <p className="text-sm sm:text-base font-medium text-teal-100 mt-0.5">
                    {getImpactMessage(finalAmount)}
                  </p>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-6 space-y-6">
                <h3 className="text-lg font-bold text-[#042F2E]">Contributor Information</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label htmlFor="don-fn" className="text-xs font-bold uppercase tracking-wider text-gray-700">First Name *</label>
                    <input
                      type="text" id="don-fn" name="given-name" autoComplete="given-name" required placeholder="First name"
                      value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm focus:bg-white focus:border-orange-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="don-ln" className="text-xs font-bold uppercase tracking-wider text-gray-700">Last Name *</label>
                    <input
                      type="text" id="don-ln" name="family-name" autoComplete="family-name" required placeholder="Last name"
                      value={formData.lastName} onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm focus:bg-white focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label htmlFor="don-email" className="text-xs font-bold uppercase tracking-wider text-gray-700">Email Address *</label>
                    <input
                      type="email" id="don-email" name="email" autoComplete="email" required placeholder="donor@example.com"
                      value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm focus:bg-white focus:border-orange-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="don-phone" className="text-xs font-bold uppercase tracking-wider text-gray-700">Phone Number (Optional)</label>
                    <input
                      type="tel" id="don-phone" name="tel" autoComplete="tel" placeholder="+91 XXXXX XXXXX"
                      value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm focus:bg-white focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="don-pan" className="text-xs font-bold uppercase tracking-wider text-gray-700">PAN Number (Optional)</label>
                  <input
                    type="text" id="don-pan" name="pan" inputMode="text" autoCapitalize="characters" maxLength={10}
                    placeholder="ABCDE1234F"
                    value={formData.pan}
                    onChange={(e) => setFormData({ ...formData, pan: e.target.value.toUpperCase() })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm font-mono tracking-wider uppercase focus:bg-white focus:border-orange-500"
                  />
                  <p className="text-xs text-gray-400">Required for an 80G tax-exemption receipt on eligible contributions.</p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="don-prog" className="text-xs font-bold uppercase tracking-wider text-gray-700">Designate Contribution (Optional)</label>
                  <select
                    id="don-prog"
                    value={formData.program} onChange={(e) => setFormData({ ...formData, program: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm focus:bg-white focus:border-orange-500"
                  >
                    <option value="">General Fund — Where Most Needed</option>
                    {programs.map((p) => (
                      <option key={p.id} value={p.slug}>{p.icon} {p.title}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="don-msg" className="text-xs font-bold uppercase tracking-wider text-gray-700">Message of Support (Optional)</label>
                  <textarea
                    id="don-msg" rows={2} placeholder="Leave an inspiring note..."
                    value={formData.message} onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base sm:text-sm focus:bg-white focus:border-orange-500 resize-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-[#042F2E] font-black py-4 rounded-xl shadow-xl shadow-orange-500/30 transition-all text-base sm:text-lg uppercase tracking-wider disabled:opacity-50"
              >
                {loading
                  ? '⏳ Processing...'
                  : `❤️ Contribute ₹${finalAmount.toLocaleString()} ${frequency !== 'one-time' ? `/ ${frequency}` : ''}`}
              </button>

              {status && (
                <div
                  role={status.type === 'error' ? 'alert' : 'status'}
                  className={`p-4 rounded-xl text-sm font-medium ${
                    status.type === 'success' ? 'bg-teal-50 text-teal-900 border border-teal-200' : 'bg-red-50 text-red-900 border border-red-200'
                  }`}
                >
                  {status.message}
                  {status.type === 'success' && certificateId && (
                    <a
                      href={`${API_BASE}/donate/${certificateId}/certificate`}
                      className="mt-3 inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 text-[#042F2E] font-black px-5 py-2.5 rounded-xl shadow-md hover:from-orange-400 hover:to-amber-400 transition-all"
                    >
                      📜 Download Your Certificate of Appreciation
                    </a>
                  )}
                  {status.type === 'success' && user && (
                    <Link to="/my-donations" className="block mt-2 text-orange-700 font-bold hover:text-orange-700 underline underline-offset-2">
                      View your contribution history →
                    </Link>
                  )}
                </div>
              )}
            </form>
          </ScrollReveal>

          {/* Right Column: Trust Badges & Why Donate */}
          <div className="lg:col-span-5 space-y-8">
            <ScrollReveal delay={1}>
              <div className="bg-gradient-to-b from-white to-orange-50/40 border border-orange-100 rounded-3xl p-8 shadow-lg space-y-6">
                <h2 className="text-2xl font-black text-[#042F2E]">Why Contribute to Ashamei?</h2>
                <div className="space-y-4">
                  {[
                    '100% Tax Exemption under Section 80G',
                    'Direct Grassroots Allocation without middlemen',
                    'Audited Annual Utilization Summary sent to contributors',
                    'Transparent Project-wise Accounting',
                    'Section 8 Certified Non-Profit Governance',
                  ].map((reason, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                        ✓
                      </div>
                      <span className="text-sm font-medium text-gray-700">{reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={2}>
              <div className="bg-[#042F2E] text-white rounded-3xl p-8 shadow-xl space-y-4">
                <h2 className="text-lg font-bold text-orange-400 uppercase tracking-wider">
                  Verified & Secure
                </h2>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-3 bg-white/10 rounded-xl text-center text-xs font-semibold">🔒 256-bit SSL</div>
                  <div className="p-3 bg-white/10 rounded-xl text-center text-xs font-semibold">✅ 80G Compliant</div>
                  <div className="p-3 bg-white/10 rounded-xl text-center text-xs font-semibold">🏛️ CSR Certified</div>
                  <div className="p-3 bg-white/10 rounded-xl text-center text-xs font-semibold">📊 Audited Yearly</div>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={3}>
              <div className="bg-white rounded-3xl border border-gray-100 p-8 shadow-md space-y-2">
                <h2 className="text-lg font-bold text-[#042F2E]">Need Assistance?</h2>
                <p className="text-sm text-gray-600">
                  For wire transfers, CSR checks, or receipt queries, contact our finance desk at{' '}
                  <span className="text-orange-700 font-bold">donate@ashamei.org</span> or call{' '}
                  <a href="tel:+911247177751" className="text-[#042F2E] font-bold hover:text-orange-700">+91-124-717-7751</a>.
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Donate;
