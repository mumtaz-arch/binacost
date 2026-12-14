const MAX_BYTES = 3 * 1024 * 1024; // 3 MB
const MAX_DIMENSION = 1280;

export async function compressImageForUpload(
  file: File
): Promise<{ blob: Blob; filename: string; previewDataUrl: string }> {
  if (!file.type.startsWith("image/")) {
    throw new Error("File harus berupa gambar (JPG, PNG, atau WebP).");
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new window.Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Format gambar tidak dapat diproses."));
    el.src = dataUrl;
  });

  let { width, height } = img;
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung kompresi gambar.");
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.8;
  let blob: Blob | null = null;
  while (quality >= 0.4) {
    blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", quality)
    );
    if (blob && blob.size <= MAX_BYTES) break;
    quality -= 0.15;
  }

  if (!blob || blob.size > MAX_BYTES) {
    throw new Error("Ukuran foto melebihi batas 3 MB bahkan setelah kompresi.");
  }

  const safeBase = file.name.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_");
  const filename = `${safeBase || "progres"}.jpg`;
  const previewDataUrl = canvas.toDataURL("image/jpeg", 0.72);

  return { blob, filename, previewDataUrl };
}
