import { apiFetch } from '../utils/apiFetch';
import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { API_BASE } from '../utils/config';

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

interface RecentDonation {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  amount: number;
  program: string;
  frequency: string;
  status: string;
  createdAt: string;
}

const COLORS = ['#0f766e', '#f97316', '#0284c7', '#8b5cf6', '#ec4899', '#f59e0b'];

const AdminDonations: React.FC = () => {
  const [summary, setSummary] = useState<DonationSummary | null>(null);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryData[]>([]);
  const [recentDonations, setRecentDonations] = useState<RecentDonation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await apiFetch(`${API_BASE}/donate/analytics`, { credentials: 'include' });
        if (res.status === 404) {
          setError('Donation reporting is not enabled.');
        } else if (res.ok) {
          const { data } = await res.json();
          if (!data?.summary || !Array.isArray(data.categoryBreakdown) || !Array.isArray(data.recentDonations)) throw new Error('Invalid donation report');
          setSummary(data.summary);
          setCategoryBreakdown(data.categoryBreakdown);
          setRecentDonations(data.recentDonations);
        } else {
          setError('Donation reporting is unavailable. Please try again later.');
        }
      } catch (err) {
        setError('Donation reporting is unavailable. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (error) return <div role="status" className="rounded-2xl border border-[#dde4dd] bg-white p-8 text-center text-[#48625b]">{error}</div>;

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-center">
          <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-2">Total Amount Raised</p>
          <h4 className="text-3xl font-black text-slate-900">{formatCurrency(summary?.totalAmount || 0)}</h4>
          <p className="text-xs text-slate-400 mt-2 font-medium">From completed donations</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-center">
          <p className="text-slate-500 text-sm font-bold uppercase tracking-wider mb-2">Total Donations</p>
          <h4 className="text-3xl font-black text-slate-900">{summary?.totalDonations || 0}</h4>
          <p className="text-xs text-slate-400 mt-2 font-medium">All recorded donations</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Pie Chart */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 mb-6">Donations by Category</h3>
          <div className="h-[300px] w-full">
            {categoryBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    dataKey="totalAmount"
                    nameKey="_id"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ name, percent }) =>
                      `${name || 'Unspecified'} (${Math.round((percent ?? 0) * 100)}%)`
                    }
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
              <div className="h-full flex items-center justify-center text-slate-400 font-bold">
                No categorical data available
              </div>
            )}
          </div>
        </div>

        {/* Recent Donations */}
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm flex flex-col">
          <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
            <h3 className="text-lg font-black text-slate-900">Recent Donations</h3>
            <span className="text-xs font-bold text-slate-500 px-3 py-1 bg-white rounded-full border border-slate-200">Latest 10</span>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/80 text-slate-600 text-[10px] font-extrabold uppercase tracking-wider border-b border-slate-200">
                  <th className="p-4 pl-6">Donor</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Program</th>
                  <th className="p-4 text-right pr-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentDonations.map((donation) => (
                  <tr key={donation._id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 pl-6">
                      <div className="font-bold text-slate-900">{donation.firstName} {donation.lastName}</div>
                      <div className="text-xs text-slate-500">{donation.email}</div>
                    </td>
                    <td className="p-4 font-black text-slate-900">{formatCurrency(donation.amount)}</td>
                    <td className="p-4 text-xs font-bold text-slate-700">{donation.program || 'General Fund'}</td>
                    <td className="p-4 text-right pr-6">
                      <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                        donation.status === 'completed' ? 'bg-teal-50 text-teal-700 border-teal-200' :
                        donation.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                        'bg-red-50 text-red-700 border-red-200'
                      }`}>
                        {donation.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {recentDonations.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-400 font-bold">
                      No recent donations
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDonations;
