import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, IndianRupee, CalendarClock, RotateCcw, ChevronDown,
  ChevronLeft, ChevronRight, X, Filter, Clock, CheckCircle2,
  XCircle, AlertCircle, RefreshCw, FileText, ArrowUpRight,
  Loader2, TrendingUp, BarChart3
} from 'lucide-react';
import { useUser } from '../context/userContext';
import { api } from '../utils/api';
import { API_BASE } from '../utils/config';
import { programs } from '../utils/data';
import type {
  Donation, DonationSummary, RecurringDonation,
  DonationDetail, PaginationMeta, DonationStatus, ApiResponse
} from '../types';

/* ── Helpers ────────────────────────────────────────────────────────────── */

const STATUS_CONFIG: Record<DonationStatus, { label: string; color: string; bg: string; icon: typeof CheckCircle2 }> = {
  completed:  { label: 'Successful',  color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200',  icon: CheckCircle2 },
  pending:    { label: 'Pending',     color: 'text-amber-700',   bg: 'bg-amber-50 border-amber-200',     icon: Clock },
  failed:     { label: 'Failed',      color: 'text-red-700',     bg: 'bg-red-50 border-red-200',         icon: XCircle },
  cancelled:  { label: 'Cancelled',   color: 'text-gray-600',    bg: 'bg-gray-50 border-gray-200',       icon: X },
  refunded:   { label: 'Refunded',    color: 'text-blue-700',    bg: 'bg-blue-50 border-blue-200',       icon: RefreshCw },
};

const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const formatFrequency = (f: string) => f === 'one-time' ? 'One-time' : f.charAt(0).toUpperCase() + f.slice(1);

const getProgramTitle = (slug?: string) => {
  if (!slug) return 'General Fund';
  const prog = programs.find(p => p.slug === slug);
  return prog?.title || slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
};

const StatusBadge = ({ status }: { status: DonationStatus }) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${cfg.bg} ${cfg.color}`}>
      <Icon size={12} />
      {cfg.label}
    </span>
  );
};

/* ── Main Component ──────────────────────────────────────────────────── */

const MyDonations = () => {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useUser();

  // Summary
  const [summary, setSummary] = useState<DonationSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  // Donations list
  const [donations, setDonations] = useState<Donation[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ total: 0, page: 1, limit: 10, totalPages: 0 });
  const [listLoading, setListLoading] = useState(true);

  // Recurring
  const [recurring, setRecurring] = useState<RecurringDonation[]>([]);
  const [recurringLoading, setRecurringLoading] = useState(true);

  // Detail modal
  const [selectedDonation, setSelectedDonation] = useState<DonationDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [showDetail, setShowDetail] = useState(false);

  // Filters
  const [filterOpen, setFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [programFilter, setProgramFilter] = useState('');
  const [frequencyFilter, setFrequencyFilter] = useState('');

  // Error state
  const [error, setError] = useState('');

  // Auth redirect
  useEffect(() => {
    if (!authLoading && !user) navigate('/login');
  }, [user, authLoading, navigate]);

  // Fetch summary
  const fetchSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const res = await api.get<ApiResponse<DonationSummary>>('/donate/my/summary');
      if (res.success && res.data) setSummary(res.data);
    } catch { setError('Could not load contribution summary.'); }
    finally { setSummaryLoading(false); }
  }, []);

  // Fetch donations
  const fetchDonations = useCallback(async (page = 1) => {
    setListLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (statusFilter) params.set('status', statusFilter);
      if (programFilter) params.set('program', programFilter);
      if (frequencyFilter) params.set('frequency', frequencyFilter);
      const res = await api.get<{ success: boolean; data: Donation[]; meta: PaginationMeta }>(`/donate/my?${params}`);
      if (res.success) { setDonations(res.data); setMeta(res.meta); }
    } catch { setError('Could not load contribution history.'); }
    finally { setListLoading(false); }
  }, [statusFilter, programFilter, frequencyFilter]);

  // Fetch recurring
  const fetchRecurring = useCallback(async () => {
    setRecurringLoading(true);
    try {
      const res = await api.get<ApiResponse<RecurringDonation[]>>('/donate/my/recurring');
      if (res.success && res.data) setRecurring(res.data);
    } catch { /* silently handle */ }
    finally { setRecurringLoading(false); }
  }, []);

  useEffect(() => {
    if (user) { fetchSummary(); fetchDonations(); fetchRecurring(); }
  }, [user, fetchSummary, fetchDonations, fetchRecurring]);

  // Open detail
  const openDetail = async (donationId: string) => {
    setDetailLoading(true);
    setShowDetail(true);
    try {
      const res = await api.get<ApiResponse<DonationDetail>>(`/donate/my/${donationId}`);
      if (res.success && res.data) setSelectedDonation(res.data);
    } catch { setSelectedDonation(null); }
    finally { setDetailLoading(false); }
  };

  if (authLoading || !user) {
    return (
      <main className="min-h-screen bg-[#F9FAFB] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500" />
      </main>
    );
  }

  const hasAnyDonations = summary && summary.allDonationsCount > 0;

  return (
    <main className="min-h-screen bg-[#F9FAFB] font-sans">
      {/* ── Hero ───────────────────────────────────────────────────────── */}
      <section className="bg-[#042F2E] text-white pt-28 pb-16 sm:pt-32 sm:pb-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <span className="bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-extrabold uppercase tracking-widest px-4 py-1.5 rounded-full inline-block">
            Your Contributions
          </span>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight">
            My <span className="text-orange-400">Contributions</span>
          </h1>
          <p className="text-teal-100/90 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Track your contributions, view payment details, and manage recurring contributions.
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {/* ── Summary Cards ──────────────────────────────────────────── */}
        {summaryLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1,2,3,4].map(i => <div key={i} className="h-28 bg-white rounded-2xl border border-gray-100 animate-pulse" />)}
          </div>
        ) : summary ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <SummaryCard icon={<IndianRupee size={20} />} label="Total Contributed" value={formatCurrency(summary.totalDonated)} accent="orange" />
            <SummaryCard icon={<Heart size={20} />} label="Contributions Made" value={String(summary.allDonationsCount)} accent="teal" />
            <SummaryCard icon={<RotateCcw size={20} />} label="Active Recurring" value={String(summary.activeRecurring)} accent="blue" />
            <SummaryCard icon={<TrendingUp size={20} />} label="Monthly Commitment" value={summary.recurringCommitment > 0 ? formatCurrency(summary.recurringCommitment) : '—'} accent="purple" />
          </div>
        ) : null}

        {/* ── Empty State ─────────────────────────────────────────────── */}
        {!summaryLoading && !hasAnyDonations && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-orange-50 flex items-center justify-center mx-auto">
              <Heart size={28} className="text-orange-400" />
            </div>
            <h3 className="text-xl font-black text-[#042F2E]">You haven't made any contributions yet</h3>
            <p className="text-gray-500 max-w-md mx-auto">
              Support an initiative and your contribution history will appear here. Every contribution makes a real difference.
            </p>
            <Link
              to="/donate"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 transition-all"
            >
              <Heart size={16} /> Make Your First Contribution
            </Link>
          </div>
        )}

        {/* ── Initiative Breakdown ──────────────────────────────────── */}
        {summary && summary.initiativeBreakdown.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
            <h2 className="text-lg font-black text-[#042F2E] uppercase tracking-wider mb-6 flex items-center gap-2">
              <BarChart3 size={18} className="text-orange-500" /> Initiative Breakdown
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {summary.initiativeBreakdown.map(item => (
                <div key={item._id} className="p-4 bg-gray-50 rounded-xl border border-gray-100 hover:border-orange-200 transition-colors">
                  <div className="text-sm font-bold text-[#042F2E] truncate">{getProgramTitle(item._id)}</div>
                  <div className="text-xl font-black text-orange-600 mt-1">{formatCurrency(item.totalAmount)}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{item.count} contribution{item.count !== 1 ? 's' : ''}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Active Recurring Donations ────────────────────────────── */}
        {!recurringLoading && recurring.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
            <h2 className="text-lg font-black text-[#042F2E] uppercase tracking-wider mb-6 flex items-center gap-2">
              <CalendarClock size={18} className="text-orange-500" /> Active Recurring Contributions
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recurring.filter(r => r.status === 'active').map(rec => (
                <div key={rec._id} className="p-5 bg-gradient-to-br from-teal-900 to-[#042F2E] text-white rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-teal-200">{getProgramTitle(rec.program)}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">Active</span>
                  </div>
                  <div className="text-2xl font-black text-orange-400">
                    {formatCurrency(rec.amount)} <span className="text-sm font-medium text-teal-300">/ {rec.frequency}</span>
                  </div>
                  {rec.nextPaymentDate && (
                    <div className="text-xs text-teal-300">Next payment: {formatDate(rec.nextPaymentDate)}</div>
                  )}
                  {rec.paymentMethodSummary && (
                    <div className="text-xs text-teal-400">{rec.paymentMethodSummary}</div>
                  )}
                  {/* Payment history for this recurring donation */}
                  {rec.payments && rec.payments.length > 0 && (
                    <div className="pt-3 border-t border-teal-700/50 space-y-1.5">
                      <div className="text-xs font-bold text-teal-300 uppercase tracking-wider">Recent Payments</div>
                      {rec.payments.slice(0, 4).map(p => (
                        <div key={p._id} className="flex items-center justify-between text-xs">
                          <span className="text-teal-200">{formatDate(p.createdAt)}</span>
                          <span className="text-white font-bold">{formatCurrency(p.amount)}</span>
                          <StatusBadge status={p.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Donation History ──────────────────────────────────────── */}
        {hasAnyDonations && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <h2 className="text-lg font-black text-[#042F2E] uppercase tracking-wider flex items-center gap-2">
                <FileText size={18} className="text-orange-500" /> Contribution History
              </h2>
              <button
                onClick={() => setFilterOpen(!filterOpen)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-bold transition-colors ${
                  filterOpen ? 'bg-orange-50 border-orange-300 text-orange-700' : 'bg-white border-gray-200 text-gray-700 hover:border-orange-300'
                }`}
              >
                <Filter size={14} /> Filters <ChevronDown size={14} className={`transition-transform ${filterOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {/* Filter bar */}
            <AnimatePresence>
              {filterOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden mb-6"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-gray-50 rounded-xl border border-gray-100">
                    <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); fetchDonations(1); }} className="h-10 px-3 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:border-orange-500">
                      <option value="">All Statuses</option>
                      <option value="completed">Successful</option>
                      <option value="pending">Pending</option>
                      <option value="failed">Failed</option>
                      <option value="refunded">Refunded</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <select value={programFilter} onChange={e => { setProgramFilter(e.target.value); fetchDonations(1); }} className="h-10 px-3 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:border-orange-500">
                      <option value="">All Initiatives</option>
                      {programs.map(p => <option key={p.slug} value={p.slug}>{p.title}</option>)}
                    </select>
                    <select value={frequencyFilter} onChange={e => { setFrequencyFilter(e.target.value); fetchDonations(1); }} className="h-10 px-3 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:border-orange-500">
                      <option value="">All Types</option>
                      <option value="one-time">One-time</option>
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="annually">Annually</option>
                    </select>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Donation list */}
            {listLoading ? (
              <div className="space-y-3">
                {[1,2,3].map(i => <div key={i} className="h-20 bg-gray-50 rounded-xl animate-pulse" />)}
              </div>
            ) : donations.length === 0 ? (
              <div className="text-center py-10 text-gray-500 text-sm">
                No contributions match the selected filters.
              </div>
            ) : (
              <div className="space-y-3">
                {donations.map(d => (
                  <button
                    key={d._id}
                    onClick={() => openDetail(d._id)}
                    className="w-full text-left p-4 sm:p-5 bg-gray-50/60 hover:bg-orange-50/40 border border-gray-100 hover:border-orange-200 rounded-xl transition-all group"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-lg font-black text-[#042F2E]">{formatCurrency(d.amount)}</span>
                          <StatusBadge status={d.status} />
                          {d.frequency !== 'one-time' && (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200">
                              <RotateCcw size={10} className="inline mr-1" />{formatFrequency(d.frequency)}
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-gray-600 mt-1 truncate">{getProgramTitle(d.program)}</div>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className="text-xs text-gray-500">{formatDate(d.createdAt)}</span>
                        <ArrowUpRight size={16} className="text-gray-400 group-hover:text-orange-500 transition-colors" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Pagination */}
            {meta.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6 pt-4 border-t border-gray-100">
                <button
                  onClick={() => fetchDonations(meta.page - 1)}
                  disabled={meta.page <= 1}
                  className="p-2 rounded-lg border border-gray-200 hover:border-orange-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-sm font-medium text-gray-600 px-3">
                  Page {meta.page} of {meta.totalPages}
                </span>
                <button
                  onClick={() => fetchDonations(meta.page + 1)}
                  disabled={meta.page >= meta.totalPages}
                  className="p-2 rounded-lg border border-gray-200 hover:border-orange-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ── Detail Modal ──────────────────────────────────────────────── */}
      <AnimatePresence>
        {showDetail && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => { setShowDetail(false); setSelectedDonation(null); }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              {detailLoading ? (
                <div className="p-12 flex items-center justify-center">
                  <Loader2 size={28} className="animate-spin text-orange-500" />
                </div>
              ) : selectedDonation ? (
                <div className="p-6 sm:p-8 space-y-6">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-3xl font-black text-[#042F2E]">{formatCurrency(selectedDonation.donation.amount)}</div>
                      <div className="text-sm text-gray-500 mt-1">{getProgramTitle(selectedDonation.donation.program)}</div>
                    </div>
                    <button onClick={() => { setShowDetail(false); setSelectedDonation(null); }} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
                      <X size={18} />
                    </button>
                  </div>

                  <StatusBadge status={selectedDonation.donation.status} />

                  {/* Certificate of Appreciation */}
                  <a
                    href={`${API_BASE}/donate/${selectedDonation.donation._id}/certificate`}
                    className="flex items-center justify-center gap-2 w-full bg-gradient-to-r from-orange-500 to-amber-500 text-[#042F2E] font-black py-3 rounded-xl shadow-md hover:from-orange-400 hover:to-amber-400 transition-all"
                  >
                    <FileText size={16} /> Download Certificate of Appreciation
                  </a>

                  {/* Donation Info */}
                  <div className="space-y-3 pt-4 border-t border-gray-100">
                    <h4 className="text-xs font-black uppercase tracking-widest text-[#042F2E]">Contribution Information</h4>
                    <DetailRow label="Amount" value={formatCurrency(selectedDonation.donation.amount)} />
                    <DetailRow label="Date" value={formatDate(selectedDonation.donation.createdAt)} />
                    <DetailRow label="Type" value={formatFrequency(selectedDonation.donation.frequency)} />
                    <DetailRow label="Initiative" value={getProgramTitle(selectedDonation.donation.program)} />
                    {selectedDonation.donation.pan && <DetailRow label="PAN" value={selectedDonation.donation.pan} mono />}
                    {selectedDonation.donation.message && <DetailRow label="Message" value={selectedDonation.donation.message} />}
                  </div>

                  {/* Payment Info */}
                  {selectedDonation.transaction && (
                    <div className="space-y-3 pt-4 border-t border-gray-100">
                      <h4 className="text-xs font-black uppercase tracking-widest text-[#042F2E]">Payment Information</h4>
                      <DetailRow label="Provider" value={selectedDonation.transaction.provider} />
                      {selectedDonation.transaction.providerTransactionId && (
                        <DetailRow label="Transaction ID" value={selectedDonation.transaction.providerTransactionId} mono />
                      )}
                      {selectedDonation.transaction.paymentMethod && (
                        <DetailRow label="Payment Method" value={selectedDonation.transaction.paymentMethod} />
                      )}
                      {selectedDonation.transaction.refundAmount && (
                        <DetailRow label="Refund Amount" value={formatCurrency(selectedDonation.transaction.refundAmount)} />
                      )}
                    </div>
                  )}

                  {/* Gateway info */}
                  {(selectedDonation.donation.gatewayPaymentId || selectedDonation.donation.gatewayOrderId) && (
                    <div className="space-y-3 pt-4 border-t border-gray-100">
                      <h4 className="text-xs font-black uppercase tracking-widest text-[#042F2E]">Transaction Reference</h4>
                      {selectedDonation.donation.gatewayOrderId && <DetailRow label="Order ID" value={selectedDonation.donation.gatewayOrderId} mono />}
                      {selectedDonation.donation.gatewayPaymentId && <DetailRow label="Payment ID" value={selectedDonation.donation.gatewayPaymentId} mono />}
                    </div>
                  )}

                  {/* Recurring Info */}
                  {selectedDonation.recurringDonation && (
                    <div className="space-y-3 pt-4 border-t border-gray-100">
                      <h4 className="text-xs font-black uppercase tracking-widest text-[#042F2E]">Recurring Plan</h4>
                      <DetailRow label="Amount" value={`${formatCurrency(selectedDonation.recurringDonation.amount)} / ${selectedDonation.recurringDonation.frequency}`} />
                      <DetailRow label="Status" value={selectedDonation.recurringDonation.status.charAt(0).toUpperCase() + selectedDonation.recurringDonation.status.slice(1)} />
                      {selectedDonation.recurringDonation.nextPaymentDate && (
                        <DetailRow label="Next Payment" value={formatDate(selectedDonation.recurringDonation.nextPaymentDate)} />
                      )}
                    </div>
                  )}

                  {/* Receipt */}
                  {selectedDonation.receipt && (
                    <div className="space-y-3 pt-4 border-t border-gray-100">
                      <h4 className="text-xs font-black uppercase tracking-widest text-[#042F2E]">Receipt</h4>
                      <DetailRow label="Receipt #" value={selectedDonation.receipt.receiptNumber} mono />
                      <DetailRow label="Issued" value={formatDate(selectedDonation.receipt.issueDate)} />
                      {selectedDonation.receipt.documentUrl && (
                        <a href={selectedDonation.receipt.documentUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-bold text-orange-600 hover:text-orange-700">
                          <FileText size={14} /> Download Receipt
                        </a>
                      )}
                    </div>
                  )}

                  {/* No payment info notice */}
                  {!selectedDonation.transaction && !selectedDonation.donation.gatewayPaymentId && selectedDonation.donation.status === 'pending' && (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
                      <strong>Payment pending.</strong> This contribution intent has been received. Payment processing will be available once a payment gateway is configured.
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-12 text-center text-gray-500 text-sm">Could not load contribution details.</div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
};

/* ── Sub-components ────────────────────────────────────────────────────── */

const ACCENT_MAP: Record<string, string> = {
  orange: 'bg-orange-50 text-orange-600 border-orange-100',
  teal:   'bg-teal-50 text-teal-600 border-teal-100',
  blue:   'bg-blue-50 text-blue-600 border-blue-100',
  purple: 'bg-purple-50 text-purple-600 border-purple-100',
};

const SummaryCard = ({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: string; accent: string }) => (
  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${ACCENT_MAP[accent] || ACCENT_MAP.orange}`}>
      {icon}
    </div>
    <div>
      <div className="text-xs font-bold uppercase tracking-wider text-gray-500">{label}</div>
      <div className="text-xl font-black text-[#042F2E] mt-0.5">{value}</div>
    </div>
  </div>
);

const DetailRow = ({ label, value, mono }: { label: string; value: string; mono?: boolean }) => (
  <div className="flex items-start justify-between gap-4">
    <span className="text-sm text-gray-500 flex-shrink-0">{label}</span>
    <span className={`text-sm font-medium text-[#042F2E] text-right ${mono ? 'tabular-nums text-xs' : ''}`}>{value}</span>
  </div>
);

export default MyDonations;
