import { useRef, useState } from 'react';
import { API_BASE } from '../../utils/config';
import { apiFetch } from '../../utils/apiFetch';
import type { BlogPost } from './types';

export default function BlogAttachments({ post, admin = false }: { post: BlogPost; admin?: boolean }) {
  const downloadsInFlight = useRef(new Set<string>());
  const [downloading, setDownloading] = useState<Set<string>>(new Set());
  const [errors, setErrors] = useState<Record<string, string>>({});

  const downloadAttachment = async (attachment: NonNullable<BlogPost['attachments']>[number]) => {
    if (downloadsInFlight.current.has(attachment.key)) return;
    downloadsInFlight.current.add(attachment.key);
    setDownloading(new Set(downloadsInFlight.current));
    setErrors(previous => ({ ...previous, [attachment.key]: '' }));
    try {
      // A normal link navigation bypasses access-token refresh. Use the same
      // authenticated request path as other admin actions before saving bytes.
      const response = await apiFetch(`${API_BASE}/${admin ? 'admin/blogs' : 'blogs'}/${post._id}/attachments/${encodeURIComponent(attachment.key)}`);
      if (!response.ok) {
        if (response.status === 401) throw new Error('Please sign in again to download this attachment.');
        if (response.status === 403) throw new Error('You do not have permission to download this attachment.');
        if (response.status === 404) throw new Error('This attachment is no longer available.');
        throw new Error('The attachment could not be downloaded. Please try again.');
      }
      const file = await response.blob();
      if (!file.size || !['application/pdf', 'application/octet-stream'].includes(file.type.split(';')[0])) {
        throw new Error('The server did not return a PDF. Please try again.');
      }
      const objectUrl = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = attachment.name;
      link.hidden = true;
      document.body.appendChild(link);
      link.click();
      link.remove();
      // Keep the blob alive long enough for the browser to begin the download.
      setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
    } catch (error) {
      setErrors(previous => ({ ...previous, [attachment.key]: error instanceof Error ? error.message : 'The attachment could not be downloaded. Please try again.' }));
    } finally {
      downloadsInFlight.current.delete(attachment.key);
      setDownloading(new Set(downloadsInFlight.current));
    }
  };

  if (!post.attachments?.length) return null;
  return (
    <section className="my-6 rounded-xl border border-teal-100 bg-teal-50/50 p-5" aria-label="Story downloads">
      <h2 className="font-bold text-[#042F2E] mb-3">Download attachments</h2>
      <ul className="space-y-3">
        {post.attachments.map(attachment => (
          <li key={attachment.key}>
            <button type="button" onClick={() => downloadAttachment(attachment)} disabled={downloading.has(attachment.key)} aria-label={`Download ${attachment.name}`} aria-busy={downloading.has(attachment.key)} aria-describedby={errors[attachment.key] ? `download-error-${attachment.key}` : undefined} className="flex flex-wrap items-center gap-2 text-left text-sm font-semibold text-teal-800 hover:text-orange-700 underline underline-offset-4 disabled:opacity-60 disabled:cursor-wait">
              <span className="break-all">{attachment.name}</span>
              <span className="text-xs text-gray-500" role={downloading.has(attachment.key) ? 'status' : undefined}>{downloading.has(attachment.key) ? 'Downloading…' : `PDF · ${(attachment.size / 1024 / 1024).toFixed(1)} MB ↓`}</span>
            </button>
            {errors[attachment.key] && <p role="alert" id={`download-error-${attachment.key}`} className="mt-1 text-sm text-red-700">{errors[attachment.key]}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
