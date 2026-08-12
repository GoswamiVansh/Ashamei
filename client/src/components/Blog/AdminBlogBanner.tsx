import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, FileText, CheckCircle, XCircle } from "lucide-react";
import { DEFAULT_BLOG_BANNER, type BlogBanner } from "./constants";
import resolveMediaUrl from "../../utils/mediaUrl";
import { API_BASE } from "../../utils/config";

type BannerField = keyof BlogBanner;

const FIELDS: { key: BannerField; label: string; hint: string; ratio: string }[] = [
  {
    key: "backgroundImage",
    label: "Hero Background",
    hint: "Wide photo faded behind the banner. Landscape, 1600×900 or larger.",
    ratio: "aspect-[16/9]",
  },
  {
    key: "mainImage",
    label: "Main Banner Image",
    hint: "The tall portrait photo in the collage. 900×1200 works best.",
    ratio: "aspect-[3/4]",
  },
  {
    key: "sideImageOne",
    label: "Small Image — Top",
    hint: "Upper thumbnail beside the main image.",
    ratio: "aspect-[4/3]",
  },
  {
    key: "sideImageTwo",
    label: "Small Image — Bottom",
    hint: "Lower thumbnail beside the main image.",
    ratio: "aspect-[4/3]",
  },
];

interface AdminBlogBannerProps {
  onToast: (message: string) => void;
}

/** Admin panel section for swapping the /blogs hero banner artwork. */
const AdminBlogBanner = ({ onToast }: AdminBlogBannerProps) => {
  const [banner, setBanner] = useState<BlogBanner>(DEFAULT_BLOG_BANNER);
  const [files, setFiles] = useState<Partial<Record<BannerField, File>>>({});
  const [urlDrafts, setUrlDrafts] = useState<Partial<Record<BannerField, string>>>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const inputRefs = useRef<Partial<Record<BannerField, HTMLInputElement | null>>>({});

  useEffect(() => {
    fetch(`${API_BASE}/blog-banner`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.data) setBanner({ ...DEFAULT_BLOG_BANNER, ...data.data });
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  // Local object URLs so an admin sees the new image before saving.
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

  const dirty = Object.keys(files).length > 0 || Object.values(urlDrafts).some((v) => (v || "").trim());

  const handleSave = async () => {
    if (!dirty) return;
    setSaving(true);
    try {
      const formData = new FormData();
      FIELDS.forEach(({ key }) => {
        const file = files[key];
        const url = (urlDrafts[key] || "").trim();
        if (file) formData.append(key, file);
        else if (url) formData.append(key, url);
      });

      const res = await fetch(`${API_BASE}/blog-banner`, {
        method: "PUT",
        credentials: "include",
        body: formData,
      });
      const json = await res.json();

      if (res.ok && json.success) {
        setBanner({ ...DEFAULT_BLOG_BANNER, ...json.data });
        setFiles({});
        setUrlDrafts({});
        FIELDS.forEach(({ key }) => {
          const input = inputRefs.current[key];
          if (input) input.value = "";
        });
        onToast("🖼️ Blog banner updated successfully!");
      } else {
        onToast(`⚠️ ${json.message || "Could not update the banner"}`);
      }
    } catch {
      onToast("⚠️ Could not reach the server. Banner not updated.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm("Restore the default banner images?")) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/blog-banner`, { method: "DELETE", credentials: "include" });
      const json = await res.json();
      if (res.ok && json.success) {
        setBanner({ ...DEFAULT_BLOG_BANNER, ...json.data });
        setFiles({});
        setUrlDrafts({});
        onToast("↩️ Default banner images restored.");
      } else {
        onToast(`⚠️ ${json.message || "Could not restore defaults"}`);
      }
    } catch {
      onToast("⚠️ Could not reach the server.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-xl shadow-slate-200/60">
      <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60">
        <div className="min-w-0">
          <h3 className="text-lg font-black text-slate-900">🖼️ Blog Page Banner</h3>
          <p className="text-sm text-slate-500 mt-0.5">
            Replace the imagery shown in the <span className="font-bold">/blogs</span> hero. Upload a file or paste an image URL.
          </p>
        </div>
        <span className="text-xs font-bold text-slate-500 bg-white px-3 py-1 rounded-full border border-slate-200 self-start sm:self-auto flex-shrink-0">
          {loading ? "Loading…" : "Live on the public site"}
        </span>
      </div>

      <div className="p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {FIELDS.map(({ key, label, hint, ratio }) => {
          const current = previews[key] || resolveMediaUrl((urlDrafts[key] || "").trim() || banner[key], DEFAULT_BLOG_BANNER[key]);
          return (
            <div key={key} className="flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-sm font-black text-slate-900">{label}</span>
                {(files[key] || (urlDrafts[key] || "").trim()) && (
                  <span className="text-[11px] font-extrabold text-orange-600 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-full flex-shrink-0">
                    Unsaved
                  </span>
                )}
              </div>

              <div className={`relative ${ratio} w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 mb-3`}>
                <img
                  src={current}
                  alt={label}
                  className="absolute inset-0 w-full h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = DEFAULT_BLOG_BANNER[key]; }}
                />
              </div>

              <input
                ref={(el) => { inputRefs.current[key] = el; }}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  setFiles((prev) => {
                    const next = { ...prev };
                    if (file) next[key] = file;
                    else delete next[key];
                    return next;
                  });
                }}
                className="w-full text-xs font-semibold text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700 file:font-extrabold file:text-xs hover:file:bg-slate-200 file:cursor-pointer cursor-pointer"
              />

              <input
                type="url"
                placeholder="…or paste an image URL"
                value={urlDrafts[key] || ""}
                onChange={(e) => setUrlDrafts((prev) => ({ ...prev, [key]: e.target.value }))}
                className="mt-2 w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-orange-500 transition-colors font-medium"
              />

              <p className="text-[11px] text-slate-400 font-medium mt-2 leading-snug">{hint}</p>
            </div>
          );
        })}
      </div>

      <div className="px-6 pb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
        <button
          onClick={handleReset}
          disabled={saving}
          className="px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-extrabold text-sm transition-colors disabled:opacity-50"
        >
          Restore defaults
        </button>
        <button
          onClick={handleSave}
          disabled={!dirty || saving}
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-sm shadow-lg shadow-orange-500/25 transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
        >
          {saving ? "Saving…" : "Save banner"}
        </button>
      </div>
    </div>
  );
};

export default AdminBlogBanner;
