import { apiFetch } from '../utils/apiFetch';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE, resolveMediaUrl } from '../utils/config';
import { programs } from '../utils/data';
import { DEFAULT_PILLAR_GALLERY, MAX_GALLERY_PHOTOS, MAX_NEW_GALLERY_PHOTOS, type GalleryPhoto } from '../utils/pillarGallery';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** A photo being edited: a kept URL, or a new file previewed from an object URL. */
interface DraftPhoto { id: string; url: string; file?: File; preview: string; alt: string }
interface SavedGallery { images: GalleryPhoto[]; customized: boolean }

let nextPhotoId = 0;
const toDraft = (photo: GalleryPhoto): DraftPhoto => ({ id: `photo-${nextPhotoId++}`, url: photo.url, preview: resolveMediaUrl(photo.url), alt: photo.alt });
const matchesSaved = (draft: DraftPhoto[], saved: GalleryPhoto[]) =>
  draft.length === saved.length && draft.every((photo, index) => !photo.file && photo.url === saved[index].url && photo.alt.trim() === saved[index].alt);

interface AdminPillarGalleryProps { onToast: (message: string) => void; }

const AdminPillarGallery = ({ onToast }: AdminPillarGalleryProps) => {
  const [pillar, setPillar] = useState(programs[0].slug);
  const [saved, setSaved] = useState<SavedGallery | null>(null);
  const [draft, setDraft] = useState<DraftPhoto[]>([]);
  const [urlDraft, setUrlDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrls = useRef(new Set<string>());

  const releasePreviews = () => {
    objectUrls.current.forEach(url => URL.revokeObjectURL(url));
    objectUrls.current.clear();
  };
  useEffect(() => releasePreviews, []);

  /** A pillar without its own gallery is edited starting from the defaults it currently shows. */
  const applySaved = (data: SavedGallery) => {
    const images = data.customized ? data.images : DEFAULT_PILLAR_GALLERY;
    releasePreviews();
    setSaved({ images, customized: data.customized });
    setDraft(images.map(toDraft));
    setUrlDraft('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    setSaved(null);
    setDraft([]);
    apiFetch(`${API_BASE}/pillar-galleries/${pillar}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not load gallery');
        return response.json();
      })
      .then((json) => {
        if (!json?.success || !json.data || !Array.isArray(json.data.images)) throw new Error('Could not load gallery');
        if (active) applySaved(json.data);
      })
      .catch(() => { if (active) setLoadError('Could not load this gallery. Retry before making changes.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [pillar, loadAttempt]);

  const dirty = saved !== null && !matchesSaved(draft, saved.images);
  const locked = saving || loading || !!loadError;
  const pendingUploads = draft.filter(photo => photo.file).length;
  const current = programs.find(program => program.slug === pillar)!;

  const choosePillar = (slug: string) => {
    if (slug === pillar || savingRef.current) return;
    if (dirty && !window.confirm('Discard your unsaved changes to this gallery?')) return;
    setPillar(slug);
  };

  const addFiles = (list: FileList | null) => {
    const files = [...(list || [])];
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!files.length) return;
    if (files.some(file => !IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES)) {
      onToast('Choose JPG, PNG, GIF, WebP, or AVIF images no larger than 5 MB each.');
      return;
    }
    if (pendingUploads + files.length > MAX_NEW_GALLERY_PHOTOS) {
      onToast(`Upload up to ${MAX_NEW_GALLERY_PHOTOS} new photos at a time. Save, then add more.`);
      return;
    }
    if (draft.length + files.length > MAX_GALLERY_PHOTOS) {
      onToast(`A gallery can hold up to ${MAX_GALLERY_PHOTOS} photos.`);
      return;
    }
    const added = files.map((file) => {
      const preview = URL.createObjectURL(file);
      objectUrls.current.add(preview);
      return { id: `photo-${nextPhotoId++}`, url: '', file, preview, alt: '' };
    });
    setDraft(previous => [...previous, ...added]);
  };

  const addUrl = () => {
    const url = urlDraft.trim();
    try {
      if (!['http:', 'https:'].includes(new URL(url).protocol)) throw new Error('Invalid protocol');
    } catch {
      onToast('Enter a valid http(s) image URL.');
      return;
    }
    if (draft.length >= MAX_GALLERY_PHOTOS) {
      onToast(`A gallery can hold up to ${MAX_GALLERY_PHOTOS} photos.`);
      return;
    }
    setDraft(previous => [...previous, toDraft({ url, alt: '' })]);
    setUrlDraft('');
  };

  const removePhoto = (photo: DraftPhoto) => {
    if (photo.file) {
      URL.revokeObjectURL(photo.preview);
      objectUrls.current.delete(photo.preview);
    }
    setDraft(previous => previous.filter(item => item.id !== photo.id));
  };

  const movePhoto = (index: number, offset: number) => setDraft((previous) => {
    const target = index + offset;
    if (target < 0 || target >= previous.length) return previous;
    const next = [...previous];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  });

  const handleSave = async () => {
    if (!dirty || savingRef.current || loading || loadError) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const uploads: File[] = [];
      const images = draft.map((photo) => {
        if (!photo.file) return { url: photo.url, alt: photo.alt.trim() };
        uploads.push(photo.file);
        return { upload: uploads.length - 1, alt: photo.alt.trim() };
      });
      const formData = new FormData();
      formData.append('images', JSON.stringify(images));
      uploads.forEach(file => formData.append('photos', file));
      const res = await apiFetch(`${API_BASE}/pillar-galleries/${pillar}`, { method: 'PUT', body: formData });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        applySaved(json.data);
        onToast(`${current.title} gallery published.`);
      } else if (res.status === 401) {
        onToast('Your session expired. Sign in again to save the gallery.');
      } else {
        onToast(json?.message || `Could not save the gallery (HTTP ${res.status}). Nothing was saved.`);
      }
    } catch {
      onToast('Could not confirm the gallery save. Reload to check before trying again.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (savingRef.current || locked || !saved?.customized) return;
    if (!window.confirm(`Replace the ${current.title} gallery with the default photos?`)) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const res = await apiFetch(`${API_BASE}/pillar-galleries/${pillar}`, { method: 'DELETE' });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        applySaved(json.data);
        onToast('Default gallery photos restored.');
      } else {
        onToast(json?.message || `Could not restore the defaults (HTTP ${res.status}).`);
      }
    } catch {
      onToast('Could not reach the server.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const discardChanges = () => {
    if (!saved || savingRef.current) return;
    releasePreviews();
    setDraft(saved.images.map(toDraft));
    setUrlDraft('');
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-xl shadow-slate-200/60">
      <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60">
        <div className="min-w-0">
          <h3 className="text-lg font-black text-slate-900">📸 Thematic Area Galleries</h3>
          <p className="text-sm text-slate-500 mt-0.5">Choose a pillar, then add, remove, reorder, or describe the photos in its <span className="font-bold">Field Photo Gallery</span>.</p>
        </div>
        <span className="text-xs font-bold text-slate-500 bg-white px-3 py-1 rounded-full border border-slate-200 self-start sm:self-auto flex-shrink-0">
          {loading ? 'Loading…' : loadError ? 'Unavailable' : saved?.customized ? 'Custom gallery live' : 'Showing default photos'}
        </span>
      </div>

      <div className="px-6 pt-5 flex flex-wrap gap-2" role="group" aria-label="Thematic area">
        {programs.map(program => (
          <button
            key={program.slug}
            type="button"
            aria-pressed={program.slug === pillar}
            disabled={saving}
            onClick={() => choosePillar(program.slug)}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold border transition-colors ${program.slug === pillar ? 'bg-[#042F2E] text-white border-[#042F2E]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'}`}
          >
            {program.title}
          </button>
        ))}
      </div>

      {loadError && <div role="alert" className="mx-6 mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{loadError}<button className="ml-3 font-bold underline" onClick={() => setLoadAttempt(value => value + 1)}>Retry</button></div>}

      {!loadError && (
        <div className="p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="font-bold text-slate-700">
              {loading ? 'Loading photos…' : `${draft.length} of ${MAX_GALLERY_PHOTOS} photos`}
              {dirty && <span className="ml-2 text-[11px] font-extrabold text-orange-600 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-full">Unsaved changes</span>}
            </p>
            <Link to={`/programs/${pillar}`} target="_blank" rel="noopener" className="font-extrabold text-teal-700 hover:text-teal-900 underline">View {current.title} page ↗</Link>
          </div>

          {!loading && draft.length === 0 && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-800">
              This gallery is empty. If you save it this way, the Field Photo Gallery section is hidden on the {current.title} page.
            </p>
          )}

          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5" aria-label={`${current.title} gallery photos`}>
            {draft.map((photo, index) => (
              <li key={photo.id} className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img src={photo.preview} alt={photo.alt || `Gallery photo ${index + 1}`} className="absolute inset-0 w-full h-full object-cover" />
                  <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-black text-slate-800">
                    {String(index + 1).padStart(2, '0')}{index === 0 ? ' · Large tile' : ''}
                  </span>
                  {photo.file && <span className="absolute right-2 top-2 rounded-full bg-orange-500 px-2 py-0.5 text-[11px] font-black text-white">New</span>}
                </div>
                <label htmlFor={`${photo.id}-alt`} className="mt-3 block text-[11px] font-extrabold uppercase text-slate-500">Description (alt text)</label>
                <input
                  id={`${photo.id}-alt`}
                  type="text"
                  maxLength={200}
                  disabled={locked}
                  value={photo.alt}
                  onChange={(event) => { const alt = event.target.value; setDraft(previous => previous.map(item => item.id === photo.id ? { ...item, alt } : item)); }}
                  placeholder="e.g. Health camp in Gaya district"
                  className="mt-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-orange-500 font-medium"
                />
                <div className="mt-3 flex items-center gap-2">
                  <button type="button" disabled={locked || index === 0} onClick={() => movePhoto(index, -1)} aria-label={`Move photo ${index + 1} earlier`} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-extrabold text-xs hover:bg-slate-100">←</button>
                  <button type="button" disabled={locked || index === draft.length - 1} onClick={() => movePhoto(index, 1)} aria-label={`Move photo ${index + 1} later`} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-extrabold text-xs hover:bg-slate-100">→</button>
                  <button type="button" disabled={locked} onClick={() => removePhoto(photo)} aria-label={`Remove photo ${index + 1}`} className="ml-auto px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-600 font-extrabold text-xs hover:bg-red-100">Remove</button>
                </div>
              </li>
            ))}
          </ul>

          <div className="rounded-2xl border-2 border-dashed border-slate-200 p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div>
              <label htmlFor="pillar-gallery-upload" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Upload photos</label>
              <input
                id="pillar-gallery-upload"
                ref={fileInputRef}
                type="file"
                multiple
                disabled={locked || draft.length >= MAX_GALLERY_PHOTOS}
                accept={IMAGE_TYPES.join(',')}
                onChange={(event) => addFiles(event.target.files)}
                aria-describedby="pillar-gallery-upload-help"
                className="w-full text-xs font-semibold text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-orange-50 file:text-orange-700 file:font-extrabold file:text-xs hover:file:bg-orange-100 file:cursor-pointer cursor-pointer"
              />
              <p id="pillar-gallery-upload-help" className="text-[11px] text-slate-400 font-medium mt-2 leading-snug">JPG, PNG, GIF, WebP, or AVIF up to 5 MB each, {MAX_NEW_GALLERY_PHOTOS} at a time. Landscape photos look best. The first photo is shown as the large tile.</p>
            </div>
            <div>
              <label htmlFor="pillar-gallery-url" className="block text-xs font-extrabold uppercase text-slate-600 mb-1.5">Or add an image URL</label>
              <div className="flex gap-2">
                <input
                  id="pillar-gallery-url"
                  type="url"
                  disabled={locked || draft.length >= MAX_GALLERY_PHOTOS}
                  value={urlDraft}
                  onChange={(event) => setUrlDraft(event.target.value)}
                  onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addUrl(); } }}
                  placeholder="https://images.unsplash.com/…"
                  className="min-w-0 flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-orange-500 font-medium"
                />
                <button type="button" disabled={locked || !urlDraft.trim()} onClick={addUrl} className="px-4 py-2 rounded-xl bg-slate-900 text-white font-extrabold text-xs hover:bg-slate-700">Add</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="px-6 pb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
        <button onClick={handleReset} disabled={locked || !saved?.customized} className="px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-extrabold text-sm transition-colors">Restore default photos</button>
        {dirty && <button onClick={discardChanges} disabled={saving} className="px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-extrabold text-sm transition-colors">Discard changes</button>}
        <button onClick={handleSave} disabled={!dirty || locked} className="px-6 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-sm shadow-lg shadow-orange-500/25 transition-all disabled:shadow-none">{saving ? 'Saving…' : 'Save gallery'}</button>
      </div>
    </div>
  );
};

export default AdminPillarGallery;
