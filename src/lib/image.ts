/** Client-side: downscale and re-encode an image file before upload. */
export async function compressImage(file: File, max = 1600, quality = 0.82, mime = "image/jpeg"): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(async () => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await img.decode();
    return img as unknown as ImageBitmap;
  });
  const w = (bitmap as ImageBitmap).width;
  const h = (bitmap as ImageBitmap).height;
  const scale = Math.min(1, max / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d")!;
  if (mime === "image/jpeg") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bitmap as CanvasImageSource, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL(mime, quality);
}
