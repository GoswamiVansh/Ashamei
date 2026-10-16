import { useState, type FormEvent } from 'react';
import { api } from '../utils/api';
import type { ApiResponse } from '../types';

const ContactForm = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setStatus(null);

    try {
      const response = await api.post<ApiResponse>('/contact', formData);
      if (response.success) {
        setStatus({ type: 'success', message: response.message || 'Message sent successfully!' });
        setFormData({ name: '', email: '', subject: '', message: '' });
      } else {
        setStatus({ type: 'error', message: response.error || 'Something went wrong' });
      }
    } catch {
      setStatus({ type: 'error', message: 'Failed to send message. Please try again later.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8 sm:p-10 space-y-6">
      <div>
        <h2 className="text-2xl font-black text-[#042F2E]">Send Us a Message</h2>
        <p className="text-sm text-gray-500 mt-1">We typically respond within 24 hours.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label htmlFor="contact-name" className="text-xs font-bold uppercase tracking-wider text-gray-700">
            Your Name *
          </label>
          <input
            type="text"
            id="contact-name"
            name="name"
            autoComplete="name"
            placeholder="John Doe"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:bg-white focus:border-orange-500 transition-all"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-email" className="text-xs font-bold uppercase tracking-wider text-gray-700">
            Email Address *
          </label>
          <input
            type="email"
            id="contact-email"
            name="email"
            autoComplete="email"
            placeholder="john@example.com"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:bg-white focus:border-orange-500 transition-all"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="contact-subject" className="text-xs font-bold uppercase tracking-wider text-gray-700">
          Subject *
        </label>
        <input
          type="text"
          id="contact-subject"
          placeholder="How can we help you today?"
          value={formData.subject}
          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
          required
          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:bg-white focus:border-orange-500 transition-all"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="contact-message" className="text-xs font-bold uppercase tracking-wider text-gray-700">
          Message *
        </label>
        <textarea
          id="contact-message"
          rows={4}
          placeholder="Tell us more about your inquiry..."
          value={formData.message}
          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          required
          className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:bg-white focus:border-orange-500 transition-all resize-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-[#042F2E] font-bold py-4 rounded-xl shadow-lg shadow-orange-500/25 transition-all text-sm uppercase tracking-wider disabled:opacity-50"
      >
        {loading ? '⏳ Sending Message...' : '📧 Send Message'}
      </button>

      {status && (
        <div
          role={status.type === 'error' ? 'alert' : 'status'}
          className={`p-4 rounded-xl text-sm font-medium ${
            status.type === 'success' ? 'bg-teal-50 text-teal-800 border border-teal-200' : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {status.message}
        </div>
      )}
    </form>
  );
};

export default ContactForm;
