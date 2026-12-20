"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createProduct, updateProduct, getCategories } from "../actions";
import { supabase } from "@/lib/supabase/client";

export default function ProductForm({ initialData }: { initialData?: any }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [thumbnailUrl, setThumbnailUrl] = useState(initialData?.thumbnail_url || "");
  const [detailImages, setDetailImages] = useState<string[]>(
    initialData?.product_images?.map((img: any) => img.url) || []
  );
  const [uploadingNewDetail, setUploadingNewDetail] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const detailFileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      setError(null);

      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('products')
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('products')
        .getPublicUrl(filePath);

      setThumbnailUrl(publicUrl);
    } catch (err: any) {
      console.error('Upload error:', err);
      setError(err.message || "Failed to upload image.");
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDetailImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingNewDetail(true);
      setError(null);

      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('products')
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('products')
        .getPublicUrl(filePath);

      setDetailImages((prev) => [...prev, publicUrl]);
    } catch (err: any) {
      console.error('Detail upload error:', err);
      setError(err.message || "Failed to upload detail image.");
    } finally {
      setUploadingNewDetail(false);
      if (detailFileInputRef.current) {
        detailFileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveDetailImage = (indexToRemove: number) => {
    setDetailImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  useEffect(() => {
    async function fetchCategories() {
      const data = await getCategories();
      setCategories(data);
    }
    fetchCategories();
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(event.currentTarget);
    formData.append("detail_images", JSON.stringify(detailImages));
    const result = initialData 
      ? await updateProduct(initialData.id, formData)
      : await createProduct(formData);

    if (result.success) {
      router.push("/admin/products");
    } else {
      setError(result.error || "An error occurred");
      setLoading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="glass-card rounded-2xl border border-white/10 bg-[#0A1010]/50 backdrop-blur-xl shadow-2xl overflow-hidden">
        {/* Form Header */}
        <div className="px-8 py-8 border-b border-white/5 bg-white/2">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-[#6FF7E8] animate-pulse"></span>
            <span className="text-[10px] font-black text-[#6FF7E8] uppercase tracking-[0.4em]">Neural Archive / Creation</span>
          </div>
          <h2 className="text-3xl font-black text-white font-headline tracking-tighter uppercase">
            Asset <span className="text-stroke-cyan opacity-50">Initialization</span>
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8 bg-[#06151a]">
<fieldset className="ol-panel"><legend>Cấu hình laptop chuẩn</legend><p>Giá bán và tồn giao dịch do từng nhà bán cập nhật trong mục Nhà bán.</p>
<div className="ol-row">{Object.entries({sku:"SKU",brand:"Hãng",cpu:"CPU",gpu:"GPU",cpu_score:"Điểm CPU",gpu_score:"Điểm GPU",ram_gb:"RAM (GB)",ssd_gb:"SSD (GB)",battery_wh:"Pin (Wh)",weight_kg:"Khối lượng (kg)"}).map(([key,title])=><label key={key}>{title}<input className="block w-36" required name={key} defaultValue={initialData?.laptop?.[key]} type={['sku','brand','cpu','gpu'].includes(key)?'text':'number'} min="0" max={key.endsWith('score')?100:undefined} step={key==='weight_kg'?0.01:1}/></label>)}
<select name="group" defaultValue={initialData?.laptop?.group}>{['study','office','design','gaming'].map(g=><option key={g}>{g}</option>)}</select>
</div></fieldset>
          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs font-bold uppercase tracking-widest">
              Synchronization Error: {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Left Column: Core Identity */}
            <div className="space-y-6">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#6FF7E8]">Core Identity</h3>
              
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest ml-1">Asset Name</label>
                <input
                  required
                  defaultValue={initialData?.name}
                  name="name"
                  type="text"
                  placeholder="Enter artifact name..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/10 focus:ring-1 ring-[#6FF7E8]/50 focus:border-[#6FF7E8]/30 outline-none transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest ml-1">Neural Slug (Identity)</label>
                <input
                  defaultValue={initialData?.slug}
                  name="slug"
                  type="text"
                  placeholder="neon-overlord-gold"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white font-mono placeholder:text-white/10 focus:ring-1 ring-[#6FF7E8]/50 focus:border-[#6FF7E8]/30 outline-none transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest ml-1">Classification</label>
                <select
                  required
                  defaultValue={initialData?.category_id}
                  name="category_id"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:ring-1 ring-[#6FF7E8]/50 focus:border-[#6FF7E8]/30 outline-none transition-all appearance-none"
                >
                  <option value="" className="bg-[#06151a]">Select Category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id} className="bg-[#06151a]">
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest ml-1">Neural Description</label>
                <textarea
                  required
                  defaultValue={initialData?.description}
                  name="description"
                  rows={4}
                  placeholder="Describe the artifact's essence..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/10 focus:ring-1 ring-[#6FF7E8]/50 focus:border-[#6FF7E8]/30 outline-none transition-all resize-none"
                />
              </div>
            </div>

            {/* Right Column: Parameters */}
            <div className="space-y-6">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#6FF7E8]">Valuation & Logistics</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest ml-1">Price (VNĐ)</label>
                  <input
                    required
                    defaultValue={initialData?.price}
                    name="price"
                    type="number"
                    placeholder="0"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white font-mono placeholder:text-white/10 focus:ring-1 ring-[#6FF7E8]/50 focus:border-[#6FF7E8]/30 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest ml-1">Core Stock</label>
                  <input
                    required
                    defaultValue={initialData?.stock}
                    name="stock"
                    type="number"
                    placeholder="0"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white font-mono placeholder:text-white/10 focus:ring-1 ring-[#6FF7E8]/50 focus:border-[#6FF7E8]/30 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest ml-1">Visual Protocol (URL)</label>
                <input
                  required
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  name="thumbnail_url"
                  type="url"
                  placeholder="https://visual-archive.ai/image.png"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/10 focus:ring-1 ring-[#6FF7E8]/50 focus:border-[#6FF7E8]/30 outline-none transition-all"
                />
              </div>

              <div 
                className={`p-6 bg-white/2 border border-white/5 rounded-2xl border-dashed cursor-pointer transition-all hover:bg-white/5 hover:border-[#6FF7E8]/50 ${uploadingImage ? 'opacity-50 pointer-events-none' : ''}`}
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="flex flex-col items-center justify-center gap-2 text-on-surface-variant opacity-60">
                  {uploadingImage ? (
                    <>
                      <div className="w-8 h-8 rounded-full border-2 border-[#6FF7E8]/20 border-t-[#6FF7E8] animate-spin mb-1" />
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#6FF7E8] animate-pulse">UPLOADING TO MAINFRAME...</p>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-4xl mb-1 group-hover:text-[#6FF7E8] transition-colors">cloud_upload</span>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em]">Neural Uplink Interface</p>
                      <p className="text-[8px] uppercase tracking-widest opacity-50">Click to Select Local File</p>
                    </>
                  )}
                </div>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                />
              </div>

              {/* Detail Images Slider section */}
              <div className="space-y-4 pt-6 border-t border-white/5">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6FF7E8]"></span>
                  <label className="text-[10px] font-bold text-[#6FF7E8] uppercase tracking-[0.2em] ml-1">Detail Images (Slider Carousel)</label>
                </div>
                
                {detailImages.length > 0 && (
                  <div className="grid grid-cols-4 gap-4 p-4 rounded-xl bg-white/2 border border-white/5">
                    {detailImages.map((url, idx) => (
                      <div key={idx} className="relative w-full aspect-square rounded-lg bg-white/5 border border-white/10 overflow-hidden group/img shadow-inner">
                        <img src={url} alt={`Detail ${idx + 1}`} className="w-full h-full object-cover" />
                        <button 
                          type="button"
                          onClick={() => handleRemoveDetailImage(idx)}
                          className="absolute inset-0 bg-black/70 opacity-0 group-hover/img:opacity-100 flex flex-col items-center justify-center text-red-400 hover:text-red-300 transition-all gap-1 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-lg">delete</span>
                          <span className="text-[8px] uppercase font-black tracking-widest">Remove</span>
                        </button>
                      </div>
                    ))}
                    {uploadingNewDetail && (
                      <div className="relative w-full aspect-square rounded-lg bg-white/5 border border-white/10 border-dashed overflow-hidden flex flex-col items-center justify-center">
                        <div className="w-6 h-6 rounded-full border-2 border-[#6FF7E8]/20 border-t-[#6FF7E8] animate-spin" />
                      </div>
                    )}
                  </div>
                )}

                <div 
                  className={`p-6 bg-white/2 border border-white/5 rounded-xl border-dashed cursor-pointer text-center transition-all hover:bg-white/5 hover:border-[#6FF7E8]/50 ${uploadingNewDetail ? 'opacity-50 pointer-events-none' : ''}`}
                  onClick={() => detailFileInputRef.current?.click()}
                >
                  <div className="flex flex-col items-center justify-center gap-2 text-on-surface-variant opacity-60">
                    {uploadingNewDetail ? (
                      <>
                        <div className="w-6 h-6 rounded-full border-2 border-[#6FF7E8]/20 border-t-[#6FF7E8] animate-spin" />
                        <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#6FF7E8] animate-pulse">UPLINKING TO CLOUD...</p>
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-2xl group-hover:text-[#6FF7E8] transition-colors">add_photo_alternate</span>
                        <p className="text-[9px] font-black uppercase tracking-[0.15em]">Neural Detail Attachment</p>
                        <p className="text-[7px] uppercase tracking-widest opacity-50">Add Secondary Slide Image</p>
                      </>
                    )}
                  </div>
                  <input 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    ref={detailFileInputRef}
                    onChange={handleDetailImageUpload}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-white/5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => router.back()}
              className="text-on-surface-variant hover:text-white text-xs font-bold uppercase tracking-widest transition-colors"
            >
              Abort Mission
            </button>
            <button
              disabled={loading}
              type="submit"
              className="px-10 py-4 bg-gradient-to-br from-[#6ff7e8] to-[#1f7ea1] rounded-xl shadow-[0_0_20px_rgba(111,247,232,0.3)] transition-all hover:scale-[1.05] active:scale-[0.95] disabled:opacity-50 disabled:scale-100"
            >
              <span className="text-sm font-black text-[#003732] uppercase tracking-widest">
                {loading ? "Processing..." : "Commit Changes"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
