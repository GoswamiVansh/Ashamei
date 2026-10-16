import { apiFetch } from '../../utils/apiFetch';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_BLOG_BANNER, type BlogBanner } from './constants';
import resolveMediaUrl from '../../utils/mediaUrl';
import { API_BASE } from '../../utils/config';

type BannerField = keyof BlogBanner;
const FIELDS: { key: BannerField; label: string; hint: string }[] = [
  { key: 'backgroundImage', label: 'Hero Background', hint: 'Wide photo faded behind the banner. Landscape, 1600×900 or larger.' },
  { key: 'mainImage', label: 'Main Banner Image', hint: 'The tall portrait photo in the collage. 900×1200 works best.' },
  { key: 'sideImageOne', label: 'Small Image — Top', hint: 'Upper thumbnail beside the main image.' },
  { key: 'sideImageTwo', label: 'Small Image — Bottom', hint: 'Lower thumbnail beside the main image.' },
];

interface AdminBlogBannerProps { onToast: (message: string) => void; }

const AdminBlogBanner = ({ onToast }: AdminBlogBannerProps) => {
  const [banner, setBanner] = useState<BlogBanner>(DEFAULT_BLOG_BANNER);
  const [files, setFiles] = useState<Partial<Record<BannerField, File>>>({});
  const [urlDrafts, setUrlDrafts] = useState<Partial<Record<BannerField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const savingRef = useRef(false);
  const inputRefs = useRef<Partial<Record<BannerField, HTMLInputElement | null>>>({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    apiFetch(`${API_BASE}/blog-banner`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not load banner');
        return response.json();
      })
      .then((data) => {
        if (!data?.success || !data.data) throw new Error('Could not load banner');
        if (active) setBanner({ ...DEFAULT_BLOG_BANNER, ...data.data });
      })
      .catch(() => { if (active) setLoadError('Could not load the current banner. Retry before making changes.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadAttempt]);

  const previews = useMemo(() => {
    const map: Partial<Record<BannerField, string>> = {};
    (Object.keys(files) as BannerField[]).forEach((key) => {
      const file = files[key];
      if (file) map[key] = URL.createObjectURL(file);
    });
    return map;
  }, [files]);

  useEffect(() => {
    return () => Object.values(previews).forEach((url) => url && URL.revokeObjectURL(url));
  }, [previews]);

  const dirty = Object.keys(files).length > 0 || Object.values(urlDrafts).some((v) => (v || '').trim());

  const handleSave = async () => {
    if (!dirty || savingRef.current || loading || loadError) return;
    for (const { key, label } of FIELDS) {
      const url = (urlDrafts[key] || '').trim();
      if (url) {
        try {
          if (!['http:', 'https:'].includes(new URL(url).protocol)) throw new Error('Invalid protocol');
        } catch {
          onToast(`${label}: enter a valid http(s) image URL.`);
          return;
        }
      }
    }
    savingRef.current = true;
    setSaving(true);
    try {
      const formData = new FormData();
      FIELDS.forEach(({ key }) => {
        const file = files[key];
        const url = (urlDrafts[key] || '').trim();
        if (file) formData.append(key, file);
        else if (url) formData.append(key, url);
      });
      const res = await apiFetch(`${API_BASE}/blog-banner`, {
        method: 'PUT',
        credentials: 'include',
        body: formData,
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setBanner({ ...DEFAULT_BLOG_BANNER, ...json.data });
        setFiles({});
        setUrlDrafts({});
        FIELDS.forEach(({ key }) => {
          const input = inputRefs.current[key];
          if (input) input.value = '';
        });
        onToast('Blog banner updated successfully!');
      } else {
        onToast(json.message || 'Could not update the banner');
      }
    } catch {
      onToast('Could not confirm the banner save. Reload to check before trying again.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (savingRef.current || loading || loadError || !window.confirm('Restore the default banner images?')) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const res = await apiFetch(`${API_BASE}/blog-banner`, { method: 'DELETE', credentials: 'include' });
      const json = await res.json();
      if (res.ok && json.success) {
        setBanner({ ...DEFAULT_BLOG_BANNER, ...json.data });
        setFiles({});
        setUrlDrafts({});
        FIELDS.forEach(({ key }) => {
          const input = inputRefs.current[key];
          if (input) input.value = '';
        });
        onToast('Default banner images restored.');
      } else {
        onToast(json.message || 'Could not restore defaults');
      }
    } catch {
      onToast('Could not reach the server.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-xl shadow-slate-200/60">
      <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60">
        <div className="min-w-0">
          <h3 className="text-lg font-black text-slate-900">🖼️ Blog Page Banner</h3>
          <p className="text-sm text-slate-500 mt-0.5">Replace the imagery shown in the <span className="font-bold">/blogs</span> hero. Upload a file or paste an image URL.</p>
        </div>
        <span className="text-xs font-bold text-slate-500 bg-white px-3 py-1 rounded-full border border-slate-200 self-start sm:self-auto flex-shrink-0">{loading ? 'Loading…' : loadError ? 'Unavailable' : 'Live on the public site'}</span>
      </div>
      {loadError && <div role="alert" className="px-6 pt-4 text-red-700">{loadError}<button className="ml-3 font-bold underline" onClick={() => setLoadAttempt(value => value + 1)}>Retry</button></div>}
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {FIELDS.map(({ key, label, hint }) => {
          const current = previews[key] || resolveMediaUrl((urlDrafts[key] || '').trim() || banner[key], DEFAULT_BLOG_BANNER[key]);
          const ratio = key === 'backgroundImage' ? 'aspect-[16/9]' : key === 'mainImage' ? 'aspect-[3/4]' : 'aspect-[4/3]';
          return (
            <div key={key} className="flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-sm font-black text-slate-900">{label}</span>
                {(files[key] || (urlDrafts[key] || '').trim()) && <span className="text-[11px] font-extrabold text-orange-600 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-full flex-shrink-0">Unsaved</span>}
              </div>
              <div className={`relative ${ratio} w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 mb-3`}>
                <img src={current} alt={label} className="absolute inset-0 w-full h-full object-cover" onError={(event) => { if (event.currentTarget.src !== DEFAULT_BLOG_BANNER[key]) event.currentTarget.src = DEFAULT_BLOG_BANNER[key]; }} />
              </div>
              <input
                ref={(element) => { inputRefs.current[key] = element; }}
                type="file"
                aria-label={`Upload ${label}`}
                disabled={saving || loading || !!loadError}
                accept="image/jpeg,image/png,image/gif,image/webp,image/avif"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file && (!['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'].includes(file.type) || file.size > 5 * 1024 * 1024)) {
                    event.target.value = '';
                    onToast('Choose a JPG, PNG, GIF, WebP, or AVIF image no larger than 5 MB.');
                    return;
                  }
                  if (file) setUrlDrafts(previous => { const next = { ...previous }; delete next[key]; return next; });
                  setFiles(previous => { const next = { ...previous }; if (file) next[key] = file; else delete next[key]; return next; });
                }}
                className="w-full text-xs font-semibold text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700 file:font-extrabold file:text-xs hover:file:bg-slate-200 file:cursor-pointer cursor-pointer"
              />
              <input
                type="url"
                aria-label={`${label} URL`}
                disabled={saving || loading || !!loadError}
                placeholder="…or paste an image URL"
                value={urlDrafts[key] || ''}
                onChange={(event) => {
                  setUrlDrafts(previous => ({ ...previous, [key]: event.target.value }));
                  setFiles(previous => { const next = { ...previous }; delete next[key]; return next; });
                  const input = inputRefs.current[key];
                  if (input) input.value = '';
                }}
                className="mt-2 w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-orange-500 transition-colors font-medium"
              />
              {(files[key] || (urlDrafts[key] || '').trim()) && <button disabled={saving} className="mt-2 text-xs text-slate-600 underline self-start" onClick={() => {
                setFiles(previous => { const next = { ...previous }; delete next[key]; return next; });
                setUrlDrafts(previous => { const next = { ...previous }; delete next[key]; return next; });
                const input = inputRefs.current[key];
                if (input) input.value = '';
              }}>Discard {label} change</button>}
              <p className="text-[11px] text-slate-400 font-medium mt-2 leading-snug">{hint}</p>
            </div>
          );
        })}
      </div>
      <div className="px-6 pb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
        <button onClick={handleReset} disabled={saving || loading || !!loadError} className="px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-extrabold text-sm transition-colors disabled:opacity-50">Restore defaults</button>
        <button onClick={handleSave} disabled={!dirty || saving || loading || !!loadError} className="px-6 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-sm shadow-lg shadow-orange-500/25 transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none">{saving ? 'Saving…' : 'Save banner'}</button>
      </div>
    </div>
  );
};

export default AdminBlogBanner;
