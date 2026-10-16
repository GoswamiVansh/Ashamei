import { apiFetch } from '../utils/apiFetch';
import React, { useState, useEffect, useRef } from 'react';
import { api } from '../utils/api';
import { API_BASE } from '../utils/config';

interface BeneficiaryApplication {
  _id: string;
  name: string;
  email: string;
  phone: string;
  pillar: string;
  description: string;
  status: 'Pending' | 'Reviewed' | 'Approved' | 'Rejected';
  createdAt: string;
}

const AdminApplications = () => {
  const [applications, setApplications] = useState<BeneficiaryApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusUpdating, setStatusUpdating] = useState<Set<string>>(new Set());
  const updatingIds = useRef(new Set<string>());
  const [updateMessage, setUpdateMessage] = useState('');
  const [updateError, setUpdateError] = useState('');

  const fetchApplications = async () => {
    setLoading(true);
    setError('');
    setUpdateError('');
    setUpdateMessage('');
    try {
      const response = await api.get<{ success: boolean; data: BeneficiaryApplication[] }>('/applications');
      if (!response.success || !Array.isArray(response.data)) throw new Error('Invalid application list');
      setApplications(response.data);
    } catch {
      setError('Failed to fetch applications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    if (updatingIds.current.has(id)) return;
    updatingIds.current.add(id);
    setStatusUpdating(new Set(updatingIds.current));
    setUpdateError('');
    setUpdateMessage('');
    try {
      // `api` only wraps GET/POST, so PATCH goes through fetch directly — but it
      // must still resolve against API_BASE, not a hard-coded dev origin.
      const res = await apiFetch(`${API_BASE}/applications/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
        credentials: 'include'
      });
      const data: { success: boolean; data?: BeneficiaryApplication } = await res.json();
      if (!res.ok || !data.success || data.data?._id !== id) throw new Error('Could not update application');
      const updated = data.data;
      setApplications(apps => apps.map(app => app._id === id ? updated : app));
      setUpdateMessage(`Status updated to ${updated.status}.`);
    } catch {
      setUpdateError('Could not confirm the status update. Refresh the list before trying again.');
    } finally {
      updatingIds.current.delete(id);
      setStatusUpdating(new Set(updatingIds.current));
    }
  };

  if (loading) return <div role="status" className="p-8 text-center text-slate-500 font-bold">Loading applications...</div>;
  if (error) return <div role="alert" className="p-8 text-center text-red-500 font-bold">{error} <button className="underline ml-2" onClick={fetchApplications}>Retry</button></div>;

  return (
    <div className="bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-xl shadow-slate-200/60">
      <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
        <h3 className="text-lg font-black text-slate-900">📑 Beneficiary Applications ({applications.length})</h3>
        <span className="text-xs font-bold text-slate-500 bg-white px-3 py-1 rounded-full border border-slate-200">Financial, Medical, & Educational Grants</span>
      </div>
      {updateError && <div role="alert" className="px-6 py-3 text-red-700">{updateError} <button disabled={statusUpdating.size > 0} className="underline font-bold" onClick={fetchApplications}>Refresh list</button></div>}
      {updateMessage && <p role="status" className="px-6 py-3 text-teal-700">{updateMessage}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100/90 text-slate-600 text-xs font-extrabold uppercase tracking-wider border-b border-slate-200">
              <th className="p-4 pl-6">Applicant Details</th>
              <th className="p-4">Category</th>
              <th className="p-4">Description of Need</th>
              <th className="p-4">Date</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right pr-6">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {applications.map((app) => (
              <tr key={app._id} className="hover:bg-slate-50/80 transition-colors">
                <td className="p-4 pl-6">
                  <div className="font-black text-slate-900 text-base">{app.name}</div>
                  <div className="text-xs text-slate-500">{app.email}</div>
                  <div className="text-xs font-bold text-slate-600">{app.phone}</div>
                </td>
                <td className="p-4">
                  <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-extrabold uppercase">
                    {app.pillar}
                  </span>
                </td>
                <td className="p-4 text-slate-600 text-xs max-w-xs whitespace-pre-wrap break-words">
                  {app.description}
                </td>
                <td className="p-4 font-bold text-slate-700">
                  {new Date(app.createdAt).toLocaleDateString()}
                </td>
                <td className="p-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase border ${
                    app.status === 'Approved' ? 'bg-green-50 text-green-700 border-green-200' :
                    app.status === 'Rejected' ? 'bg-red-50 text-red-700 border-red-200' :
                    app.status === 'Reviewed' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                    'bg-orange-50 text-orange-700 border-orange-200'
                  }`}>
                    {app.status}
                  </span>
                </td>
                <td className="p-4 text-right pr-6">
                  <select
                    aria-label={`Status for ${app.name}`}
                    value={app.status}
                    onChange={(e) => handleStatusUpdate(app._id, e.target.value)}
                    disabled={statusUpdating.has(app._id)}
                    className="text-xs font-bold border border-slate-300 rounded-lg px-2 py-1 bg-white disabled:opacity-50"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Reviewed">Reviewed</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </td>
              </tr>
            ))}
            {applications.length === 0 && (
              <tr>
                <td colSpan={6} className="p-12 text-center text-slate-400 font-bold">
                  No applications found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminApplications;
