import { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { Image as ImageIcon, X, Upload, Info, Loader2, ArrowLeft } from "lucide-react";
import BlogEditor from "../components/Blog/BlogEditor";
import { CATEGORIES, IMPACT_PILLARS } from "../components/Blog/constants";
import ConfirmationModal from "../components/ConfirmationModal";
import { useUser } from "../context/userContext";
import type { BlogPost, ImpactPillar } from "../components/Blog/types";
import { PostStatus } from "../components/Blog/types";
import { API_BASE } from "../utils/config";
import resolveMediaUrl from "../utils/mediaUrl";

const AddBlog = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const editPost = location.state?.editBlog as BlogPost;
  
  const { user, isLoading } = useUser();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      navigate("/login");
    }
  }, [user, isLoading, navigate]);

  const [title, setTitle] = useState(editPost?.title || "");
  const [category, setCategory] = useState(editPost?.category || CATEGORIES[0].name);
  const [impactPillar, setImpactPillar] = useState(editPost?.impactPillar || IMPACT_PILLARS[0].name);
  const [content, setContent] = useState(editPost?.content || "");
  const [excerpt, setExcerpt] = useState(editPost?.excerpt || "");
  const [metaDescription, setMetaDescription] = useState(editPost?.metaDescription || "");
  
  const [tags, setTags] = useState<string[]>(editPost?.tags || []);
  const [tagInput, setTagInput] = useState("");
  
  const [imageFile, setImageFile] = useState<File | null>(null);
  
  let initialPreview = "";
  if (editPost?.featuredImage) {
    if (typeof editPost.featuredImage === 'string') {
      initialPreview = editPost.featuredImage;
    } else {
      initialPreview = editPost.featuredImage.url;
    }
  } else if ((editPost as any)?.image) {
    initialPreview = (editPost as any).image;
  }
  
  if (initialPreview) {
    initialPreview = resolveMediaUrl(initialPreview);
  }
  
  const [imagePreview, setImagePreview] = useState<string | null>(initialPreview);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalConfig, setModalConfig] = useState({
    isOpen: false,
    title: "",
    description: "",
    action: () => {},
    variant: "info" as any,
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        alert("Image size must be less than 5MB");
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const newTag = tagInput.trim().toLowerCase();
      if (newTag && !tags.includes(newTag)) {
        setTags([...tags, newTag]);
      }
      setTagInput("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const saveBlog = async (status: PostStatus) => {
    if (!title.trim() || !content.trim()) return;

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      if (imageFile) {
        formData.append("document", imageFile);
      }
      
      const payload = {
        title,
        category,
        impactPillar,
        content,
        excerpt,
        metaDescription,
        tags: JSON.stringify(tags),
        status,
      };
      
      formData.append("data", JSON.stringify(payload));

      const url = editPost 
        ? `${API_BASE}/blogs/${editPost._id}`
        : `${API_BASE}/blogs`;
        
      const res = await fetch(url, {
        method: editPost ? "PUT" : "POST",
        credentials: "include",
        body: formData,
      });
      
      const data = await res.json();
      
      if (data.success || data.editedBlog || data.data) {
        navigate("/myblogs");
      } else {
        alert(data.message || "Failed to save blog");
      }
    } catch (error) {
      console.error("Failed to save blog:", error);
      alert("Network error occurred");
    } finally {
      setIsSubmitting(false);
      setModalConfig((prev) => ({ ...prev, isOpen: false }));
    }
  };

  const handlePublishClick = () => {
    if (!title.trim() || !content.trim()) {
      alert("Please fill in the title and content");
      return;
    }
    
    setModalConfig({
      isOpen: true,
      title: "Submit for Review",
      description: "Are you sure you want to submit this post? An admin will review it before publishing.",
      variant: "info",
      action: () => saveBlog(PostStatus.Pending),
    });
  };

  const handleSaveDraftClick = () => {
    if (!title.trim()) {
      alert("Please enter a title to save as draft");
      return;
    }
    saveBlog(PostStatus.Draft);
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-20 pb-20 font-sans">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link
              to="/myblogs"
              className="p-2 hover:bg-white rounded-full transition-colors border border-transparent hover:border-gray-200"
            >
              <ArrowLeft size={20} className="text-gray-600" />
            </Link>
            <div>
              <h1 className="text-2xl font-black text-[#042F2E]">
                {editPost ? "Edit Blog Post" : "Create New Post"}
              </h1>
              <p className="text-gray-500 text-sm">
                Share stories and research with the Ashamei community.
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={handleSaveDraftClick}
              disabled={isSubmitting || !title.trim()}
              className="px-4 py-2 text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:text-orange-600 transition-colors font-bold text-sm disabled:opacity-50"
            >
              Save as Draft
            </button>
            <button
              onClick={handlePublishClick}
              disabled={isSubmitting || !title.trim() || !content.trim()}
              className="px-6 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors font-bold text-sm shadow-sm flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}
              Submit for Review
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Main Content Area */}
          <div className="flex-1 space-y-6">
            {/* Title */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <input
                type="text"
                placeholder="Article Title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full text-3xl font-black text-gray-900 placeholder:text-gray-300 focus:outline-none bg-transparent"
              />
            </div>

            {/* TipTap Editor */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <BlogEditor content={content} onChange={setContent} />
            </div>

            {/* Excerpt */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                Article Excerpt
                <span className="text-xs font-normal text-gray-400">(Optional)</span>
              </label>
              <textarea
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="A brief summary of the article (appears in blog cards)..."
                rows={3}
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all resize-none text-sm font-sans"
              />
            </div>
          </div>

          {/* Sidebar Area */}
          <div className="w-full lg:w-80 space-y-6">
            {/* Cover Image */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h3 className="font-bold text-[#042F2E] mb-4 text-sm uppercase tracking-wider">Cover Image</h3>
              
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageChange}
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
              />
              
              {imagePreview ? (
                <div className="relative group rounded-xl overflow-hidden aspect-video bg-gray-100 border border-gray-200">
                  <img
                    src={imagePreview}
                    alt="Cover preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-lg backdrop-blur-sm transition-colors text-xs font-bold"
                    >
                      Change
                    </button>
                    <button
                      onClick={() => {
                        setImageFile(null);
                        setImagePreview(null);
                      }}
                      className="px-3 py-1.5 bg-red-500/80 hover:bg-red-500 text-white rounded-lg backdrop-blur-sm transition-colors text-xs font-bold"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full aspect-video rounded-xl border-2 border-dashed border-gray-300 hover:border-orange-500 hover:bg-orange-50 transition-colors flex flex-col items-center justify-center cursor-pointer group"
                >
                  <div className="w-10 h-10 rounded-full bg-gray-100 group-hover:bg-orange-100 flex items-center justify-center mb-2 transition-colors">
                    <ImageIcon size={20} className="text-gray-400 group-hover:text-orange-500" />
                  </div>
                  <span className="text-sm font-bold text-gray-600 group-hover:text-orange-600">
                    Upload Cover
                  </span>
                  <span className="text-xs text-gray-400 mt-1">JPEG, PNG, WEBP</span>
                </div>
              )}
            </div>

            {/* Categorization */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h3 className="font-bold text-[#042F2E] mb-4 text-sm uppercase tracking-wider">Categorization</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all text-sm font-medium"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5">Impact Pillar</label>
                  <select
                    value={impactPillar}
                    onChange={(e) => setImpactPillar(e.target.value as any)}
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all text-sm font-medium"
                  >
                    {IMPACT_PILLARS.map((p) => (
                      <option key={p.id} value={p.name}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Tags */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h3 className="font-bold text-[#042F2E] mb-4 text-sm uppercase tracking-wider">Tags</h3>
              
              <div className="space-y-3">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  placeholder="Add tags (press Enter)"
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all text-sm"
                />
                
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 bg-gray-100 text-gray-700 text-xs font-medium rounded-lg border border-gray-200"
                      >
                        {tag}
                        <button
                          onClick={() => removeTag(tag)}
                          className="p-0.5 hover:bg-gray-200 rounded-full transition-colors"
                        >
                          <X size={12} className="text-gray-500" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* SEO Settings */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-[#042F2E] text-sm uppercase tracking-wider">SEO Settings</h3>
                <div className="group relative">
                  <Info size={14} className="text-gray-400 cursor-help" />
                  <div className="absolute right-0 bottom-full mb-2 w-48 p-2 bg-gray-900 text-white text-xs rounded shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                    Used for search engine results and social media sharing.
                  </div>
                </div>
              </div>
              
              <div>
                <label className="flex items-center justify-between text-xs font-bold text-gray-500 mb-1.5">
                  <span>Meta Description</span>
                  <span className={`${metaDescription.length > 160 ? "text-red-500" : "text-gray-400"}`}>
                    {metaDescription.length}/160
                  </span>
                </label>
                <textarea
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Brief description for search engines..."
                  rows={3}
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all resize-none text-sm"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmationModal
        isOpen={modalConfig.isOpen}
        onClose={() => setModalConfig((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={modalConfig.action}
        title={modalConfig.title}
        description={modalConfig.description}
        variant={modalConfig.variant}
        isLoading={isSubmitting}
      />
    </div>
  );
};

export default AddBlog;
