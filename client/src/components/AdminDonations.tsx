import { apiFetch } from '../utils/apiFetch';
import React, { useState, useEffect, useCallback } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Search, Download, X, ChevronLeft, ChevronRight, Loader2, Eye } from 'lucide-react';
import { API_BASE } from '../utils/config';
import { programs } from '../utils/data';

interface DonationSummary {
  totalDonations: number;
  completedDonations: number;
  pendingDonations: number;
  totalAmount: number;
  allAmount: number;
}

interface CategoryData {
  _id: string;
  totalAmount: number;
  count: number;
}

interface Contribution {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  pan?: string;
  amount: number;
  currency?: string;
  program?: string;
  frequency: string;
  status: string;
  message?: string;
  paymentMethod?: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  completedAt?: string;
  createdAt: string;
}

interface ListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const COLORS = ['#0f766e', '#f97316', '#0284c7', '#8b5cf6', '#ec4899', '#f59e0b'];

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'completed', label: 'Completed' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'cancelled', label: 'Cancelled' },
];

const formatCurrency = (amount: number, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

// Show the readable pillar name instead of the raw slug stored on the donation.
// A blank/unknown program falls back to "General Fund".
const getProgramTitle = (slug?: string) => {
  if (!slug) return 'General Fund';
  return programs.find((p) => p.slug === slug)?.title || slug;
};

const statusClass = (status: string) =>
  status === 'completed' ? 'bg-teal-50 text-teal-700 border-teal-200' :
  status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-200' :
  status === 'refunded' ? 'bg-blue-50 text-blue-700 border-blue-200' :
  'bg-red-50 text-red-700 border-red-200';

const StatusPill = ({ status }: { status: string }) => (
  <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${statusClass(status)}`}>
    {status}
  </span>
);

const DetailRow = ({ label, value, mono }: { label: string; value?: React.ReactNode; mono?: boolean }) => (
  <div className="flex items-start justify-between gap-4 py-2 border-b border-slate-100 last:border-0">
    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex-shrink-0">{label}</span>
    <span className={`text-sm text-slate-900 text-right break-words ${mono ? 'font-mono tracking-wider' : 'font-medium'}`}>
      {value || '—'}
    </span>
  </div>
);

const AdminDonations: React.FC = () => {
  const [summary, setSummary] = useState<DonationSummary | null>(null);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filterable contribution list
  const [list, setList] = useState<Contribution[]>([]);
  const [meta, setMeta] = useState<ListMeta>({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [listLoading, setListLoading] = useState(true);

  const [selected, setSelected] = useState<Contribution | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await apiFetch(`${API_BASE}/donate/analytics`);
        if (res.status === 404) {
          setError('Contribution reporting is not enabled.');
        } else if (res.ok) {
          const { data } = await res.json();
          if (!data?.summary || !Array.isArray(data.categoryBreakdown)) throw new Error('Invalid report');
          setSummary(data.summary);
          setCategoryBreakdown(data.categoryBreakdown);
        } else {
          setError('Contribution reporting is unavailable. Please try again later.');
        }
      } catch {
        setError('Contribution reporting is unavailable. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  const fetchList = useCallback(async (opts: { status: string; search: string; page: number }) => {
    setListLoading(true);
    try {
      const params = new URLSearchParams({ page: String(opts.page), limit: '20' });
      if (opts.status) params.set('status', opts.status);
      if (opts.search.trim()) params.set('search', opts.search.trim());
      const res = await apiFetch(`${API_BASE}/donate?${params}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setList(json.data || []);
          if (json.meta) setMeta(json.meta);
        }
      }
    } catch {
      /* table shows its own empty state */
    } finally {
      setListLoading(false);
    }
  }, []);

  // Refetch on filter/page change; debounce the free-text search.
  useEffect(() => {
    const id = setTimeout(() => fetchList({ status: statusFilter, search, page }), search ? 350 : 0);
    return () => clearTimeout(id);
  }, [statusFilter, search, page, fetchList]);

  const changeStatus = (value: string) => { setStatusFilter(value); setPage(1); };
  const changeSearch = (value: string) => { setSearch(value); setPage(1); };

  const handleExport = async () => {
    setDownloading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiFetch(`${API_BASE}/donate/export?${params}`);
      if (!res.ok) throw new Error('export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ashamei-contributions-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Could not export contributions. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (error && !summary) {
    return <div role="status" className="rounded-2xl border border-[#dde4dd] bg-white p-8 text-center text-[#48625b]">{error}</div>;
  }

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-center">
          <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-2">Total Amount Raised</p>
          <h4 className="text-3xl font-black text-slate-900">{formatCurrency(summary?.totalAmount || 0)}</h4>
          <p className="text-xs text-slate-400 mt-2 font-medium">From completed contributions</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-center">
          <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-2">Total Contributions</p>
          <h4 className="text-3xl font-black text-slate-900">{summary?.totalDonations || 0}</h4>
          <p className="text-xs text-slate-400 mt-2 font-medium">All recorded contributions</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-center">
          <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-2">Completed</p>
          <h4 className="text-3xl font-black text-teal-600">{summary?.completedDonations || 0}</h4>
          <p className="text-xs text-slate-400 mt-2 font-medium">Successfully processed</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-center">
          <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-2">Pending</p>
          <h4 className="text-3xl font-black text-orange-500">{summary?.pendingDonations || 0}</h4>
          <p className="text-xs text-slate-400 mt-2 font-medium">Awaiting final status</p>
        </div>
      </div>

      {/* Category Pie Chart */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
        <h3 className="text-lg font-black text-slate-900 mb-6">Contributions by Category</h3>
        <div className="h-[300px] w-full">
          {categoryBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown.map((c) => ({ ...c, label: getProgramTitle(c._id) }))}
                  dataKey="totalAmount"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={({ name, percent }) => `${name || 'Unspecified'} (${Math.round((percent ?? 0) * 100)}%)`}
                  labelLine={false}
                >
                  {categoryBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(Number(value) || 0)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400 font-bold">No categorical data available</div>
          )}
        </div>
      </div>

      {/* All Contributions — filter, search, export, detail */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
        <div className="p-6 border-b border-slate-200 bg-slate-50/50 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-lg font-black text-slate-900">All Contributions</h3>
            <p className="text-xs text-slate-500 mt-0.5">{meta.total} record{meta.total !== 1 ? 's' : ''} {statusFilter ? `· ${statusFilter}` : ''}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => changeSearch(e.target.value)}
                placeholder="Search name, email, PAN…"
                className="h-10 w-full sm:w-60 pl-9 pr-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-orange-500"
              />
            </div>
            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={(e) => changeStatus(e.target.value)}
              className="h-10 px-3 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 bg-white focus:outline-none focus:border-orange-500"
            >
              {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            {/* Export */}
            <button
              onClick={handleExport}
              disabled={downloading || meta.total === 0}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#042F2E] text-white text-sm font-bold hover:bg-[#063c39] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {downloading ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
              Download Excel
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/80 text-slate-600 text-[10px] font-extrabold uppercase tracking-wider border-b border-slate-200">
                <th className="p-4 pl-6">Contributor</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Program</th>
                <th className="p-4">Date</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right pr-6">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {listLoading ? (
                <tr><td colSpan={6} className="p-10 text-center text-slate-400"><Loader2 size={22} className="animate-spin inline" /></td></tr>
              ) : list.length === 0 ? (
                <tr><td colSpan={6} className="p-10 text-center text-slate-400 font-bold">No contributions match your filters</td></tr>
              ) : (
                list.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 pl-6">
                      <div className="font-bold text-slate-900">{c.firstName} {c.lastName}</div>
                      <div className="text-xs text-slate-500">{c.email}</div>
                      {c.pan && <div className="text-xs font-mono text-slate-400 tracking-wider">PAN: {c.pan}</div>}
                    </td>
                    <td className="p-4 font-black text-slate-900">{formatCurrency(c.amount, c.currency)}</td>
                    <td className="p-4 text-xs font-bold text-slate-700">{getProgramTitle(c.program)}</td>
                    <td className="p-4 text-xs text-slate-500 whitespace-nowrap">{formatDate(c.completedAt || c.createdAt)}</td>
                    <td className="p-4"><StatusPill status={c.status} /></td>
                    <td className="p-4 text-right pr-6">
                      <button
                        onClick={() => setSelected(c)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700"
                      >
                        <Eye size={14} /> View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {meta.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 p-4 border-t border-slate-200">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={meta.page <= 1}
              className="p-2 rounded-lg border border-slate-200 hover:border-orange-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-sm font-medium text-slate-600 px-3">Page {meta.page} of {meta.totalPages}</span>
            <button
              onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
              disabled={meta.page >= meta.totalPages}
              className="p-2 rounded-lg border border-slate-200 hover:border-orange-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Detail modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 sm:p-8 space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-3xl font-black text-slate-900">{formatCurrency(selected.amount, selected.currency)}</div>
                  <div className="text-sm text-slate-500 mt-1">{selected.firstName} {selected.lastName}</div>
                </div>
                <button onClick={() => setSelected(null)} className="p-2 rounded-lg hover:bg-slate-100 transition-colors">
                  <X size={18} />
                </button>
              </div>

              <StatusPill status={selected.status} />

              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-black uppercase tracking-widest text-slate-900">Contributor</h4>
                <DetailRow label="Name" value={`${selected.firstName} ${selected.lastName}`} />
                <DetailRow label="Email" value={selected.email} />
                <DetailRow label="Phone" value={selected.phone} />
                <DetailRow label="PAN" value={selected.pan} mono />
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-slate-900">Contribution</h4>
                <DetailRow label="Amount" value={formatCurrency(selected.amount, selected.currency)} />
                <DetailRow label="Program" value={getProgramTitle(selected.program)} />
                <DetailRow label="Frequency" value={selected.frequency} />
                <DetailRow label="Date" value={formatDate(selected.completedAt || selected.createdAt)} />
                {selected.message && <DetailRow label="Message" value={selected.message} />}
              </div>

              {(selected.paymentMethod || selected.gatewayOrderId || selected.gatewayPaymentId) && (
                <div className="space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-900">Payment</h4>
                  <DetailRow label="Method" value={selected.paymentMethod} />
                  <DetailRow label="Order ID" value={selected.gatewayOrderId} mono />
                  <DetailRow label="Payment ID" value={selected.gatewayPaymentId} mono />
                </div>
              )}

              <a
                href={`${API_BASE}/donate/${selected._id}/certificate`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition-colors"
              >
                <Download size={16} /> Download Certificate
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDonations;
