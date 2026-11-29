import { AppConfig } from '../types/appConfig';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const normalized =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(normalized, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function getContrastingInk(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#0F172A' : '#FFFFFF';
}

export async function renderAppIconDataUrl(
  config: AppConfig,
  size = 512,
  roundedMask = false
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return '';
  }

  if (roundedMask) {
    const r = size * 0.22;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(size - r, 0);
    ctx.quadraticCurveTo(size, 0, size, r);
    ctx.lineTo(size, size - r);
    ctx.quadraticCurveTo(size, size, size - r, size);
    ctx.lineTo(r, size);
    ctx.quadraticCurveTo(0, size, 0, size - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.clip();
  }

  if (config.iconStyle === 'uploaded' && config.uploadedIconDataUrl) {
    try {
      const img = await loadImage(config.uploadedIconDataUrl);
      const minDim = Math.min(img.width, img.height);
      const sx = (img.width - minDim) / 2;
      const sy = (img.height - minDim) / 2;
      ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
      return canvas.toDataURL('image/png');
    } catch {
      // Fallback to generated monogram if uploaded image fails
    }
  }

  // Background fill with subtle directional sheen
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, config.accentColor);
  grad.addColorStop(1, config.splashBackground);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const ink = getContrastingInk(config.accentColor);

  if (config.iconStyle === 'geometric') {
    // Architectural concentric frames & diagonal emblem
    ctx.strokeStyle = ink === '#FFFFFF' ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)';
    ctx.lineWidth = Math.max(2, size * 0.025);
    const inset = size * 0.16;
    ctx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);

    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.26);
    ctx.lineTo(size * 0.74, size * 0.5);
    ctx.lineTo(size * 0.5, size * 0.74);
    ctx.lineTo(size * 0.26, size * 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = config.accentColor;
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, size * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Crisp monogram emblem
    ctx.strokeStyle = ink === '#FFFFFF' ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.14)';
    ctx.lineWidth = Math.max(2, size * 0.02);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.38, 0, Math.PI * 2);
    ctx.stroke();

    const text = (config.iconText || config.appName.slice(0, 2) || 'AF')
      .trim()
      .slice(0, 2)
      .toUpperCase();
    ctx.fillStyle = ink;
    ctx.font = `700 ${Math.round(size * 0.36)}px "Outfit", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, size / 2, size / 2 + size * 0.02);
  }

  return canvas.toDataURL('image/png');
}

export function dataUrlToBase64(dataUrl: string): string {
  const idx = dataUrl.indexOf(',');
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrlToBase64(dataUrl);
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
