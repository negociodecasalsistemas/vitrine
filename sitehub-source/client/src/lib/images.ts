/**
 * Compressão de imagens no navegador antes de guardar no Firestore.
 * Resultado: data URL (base64) em WebP/JPEG, com largura máxima configurável.
 */

export const MAX_IMAGE_BYTES = 380 * 1024; // ~380 KB por imagem (base64 já incluído)

export interface ProcessedImage {
  dataUrl: string;
  width: number;
  height: number;
  bytes: number;
}

export function dataUrlBytes(dataUrl: string) {
  const i = dataUrl.indexOf(",");
  const b64 = i >= 0 ? dataUrl.slice(i + 1) : dataUrl;
  const padding = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - padding;
}

export const formatBytes = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível ler esta imagem."));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error("Falha ao converter a imagem."))), type, quality);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Falha ao processar a imagem."));
    reader.readAsDataURL(blob);
  });
}

/**
 * Redimensiona e comprime. Mantém transparência (WebP) e cai para JPEG se preciso.
 */
export async function compressImage(file: File, maxWidth = 1400, maxBytes = MAX_IMAGE_BYTES): Promise<ProcessedImage> {
  if (!file.type.startsWith("image/")) throw new Error("Envie um arquivo de imagem (JPG, PNG ou WebP).");
  const img = await loadImage(file);
  const ratio = Math.min(1, maxWidth / img.naturalWidth);
  let width = Math.max(1, Math.round(img.naturalWidth * ratio));
  let height = Math.max(1, Math.round(img.naturalHeight * ratio));

  const supportsWebp = (() => {
    try {
      const c = document.createElement("canvas");
      c.width = c.height = 1;
      return c.toDataURL("image/webp").startsWith("data:image/webp");
    } catch {
      return false;
    }
  })();
  const type = supportsWebp ? "image/webp" : "image/jpeg";

  const draw = (w: number, h: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Seu navegador não suporta edição de imagem.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);
    return canvas;
  };

  let quality = 0.84;
  let blob: Blob | null = null;
  for (let attempt = 0; attempt < 10; attempt++) {
    blob = await canvasToBlob(draw(width, height), type, quality);
    if (blob.size <= maxBytes) break;
    if (quality > 0.6) quality -= 0.08;
    else {
      width = Math.round(width * 0.82);
      height = Math.round(height * 0.82);
      quality = 0.8;
    }
  }
  if (!blob) throw new Error("Falha ao processar a imagem.");
  const dataUrl = await blobToDataUrl(blob);
  return { dataUrl, width, height, bytes: blob.size };
}
