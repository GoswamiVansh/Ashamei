import React, { useState, useEffect, useCallback } from 'react';
import { Search, Download, Trash2, ChevronLeft, ChevronRight, Loader2, Mail, Users } from 'lucide-react';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE } from '../utils/config';

interface Subscriber {
  _id: string;
  email: string;
  active: boolean;
  source?: string;
  subscribedAt?: string;
  unsubscribedAt?: string;
}

interface ListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  activeCount: number;
}

const STATUS_OPTIONS = [
  { value: '', label: 'All subscribers' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Unsubscribed' },
];

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

const AdminSubscribers: React.FC = () => {
  const [list, setList] = useState<Subscriber[]>([]);
  const [meta, setMeta] = useState<ListMeta>({ total: 0, page: 1, limit: 20, totalPages: 1, activeCount: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  const fetchList = useCallback(async (opts: { status: string; search: string; page: number }) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(opts.page), limit: '20' });
      if (opts.status) params.set('status', opts.status);
      if (opts.search.trim()) params.set('search', opts.search.trim());
      const res = await apiFetch(`${API_BASE}/newsletter/admin/subscribers?${params}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setList(json.data || []);
          if (json.meta) setMeta(json.meta);
          setError('');
        }
      } else {
        setError('Could not load subscribers.');
      }
    } catch {
      setError('Could not load subscribers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => fetchList({ status: statusFilter, search, page }), search ? 350 : 0);
    return () => clearTimeout(id);
  }, [statusFilter, search, page, fetchList]);

  const handleExport = async () => {
    setDownloading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiFetch(`${API_BASE}/newsletter/admin/subscribers/export?${params}`);
      if (!res.ok) throw new Error('export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ashamei-subscribers-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Could not export subscribers. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleRemove = async (sub: Subscriber) => {
    if (!window.confirm(`Permanently remove ${sub.email} from the list? This cannot be undone.`)) return;
    try {
      const res = await apiFetch(`${API_BASE}/newsletter/admin/subscribers/${sub._id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchList({ status: statusFilter, search, page });
      } else {
        setError('Could not remove the subscriber.');
      }
    } catch {
      setError('Could not remove the subscriber.');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 flex items-center justify-center text-teal-600"><Users size={22} /></div>
          <div>
            <p className="text-slate-500 text-sm font-bold uppercase tracking-wider">Active Subscribers</p>
            <h4 className="text-3xl font-black text-slate-900">{meta.activeCount}</h4>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center text-orange-500"><Mail size={22} /></div>
          <div>
            <p className="text-slate-500 text-sm font-bold uppercase tracking-wider">Total Records</p>
            <h4 className="text-3xl font-black text-slate-900">{meta.total}</h4>
          </div>
        </div>
      </div>

      {/* List */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
        <div className="p-6 border-b border-slate-200 bg-slate-50/50 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-lg font-black text-slate-900">Newsletter Subscribers</h3>
            <p className="text-xs text-slate-500 mt-0.5">{meta.total} record{meta.total !== 1 ? 's' : ''} {statusFilter ? `· ${statusFilter}` : ''}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search email…"
                className="h-10 w-full sm:w-56 pl-9 pr-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-orange-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="h-10 px-3 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 bg-white focus:outline-none focus:border-orange-500"
            >
              {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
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
                <th className="p-4 pl-6">Email</th>
                <th className="p-4">Status</th>
                <th className="p-4">Source</th>
                <th className="p-4">Subscribed</th>
                <th className="p-4 text-right pr-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr><td colSpan={5} className="p-10 text-center text-slate-400"><Loader2 size={22} className="animate-spin inline" /></td></tr>
              ) : list.length === 0 ? (
                <tr><td colSpan={5} className="p-10 text-center text-slate-400 font-bold">No subscribers found</td></tr>
              ) : (
                list.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 pl-6 font-bold text-slate-900 break-all">{s.email}</td>
                    <td className="p-4">
                      <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                        s.active ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}>
                        {s.active ? 'Active' : 'Unsubscribed'}
                      </span>
                    </td>
                    <td className="p-4 text-xs font-bold text-slate-600 capitalize">{s.source || '—'}</td>
                    <td className="p-4 text-xs text-slate-500 whitespace-nowrap">{formatDate(s.subscribedAt)}</td>
                    <td className="p-4 text-right pr-6">
                      <button
                        onClick={() => handleRemove(s)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700"
                      >
                        <Trash2 size={14} /> Remove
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
    </div>
  );
};

export default AdminSubscribers;
