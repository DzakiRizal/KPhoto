import { StripLayout } from '../data/templates';
import { RoomMode } from './protocol';

export function getSubcellAspectRatio(layout: StripLayout, mode: RoomMode): number {
  const baseRatio = layout === '2x2' ? 320 / 260 : 420 / 300;
  if (mode === 2) {
    return baseRatio / 2;
  }
  return baseRatio;
}

function canvasToJpegBuffer(canvas: HTMLCanvasElement, quality: number): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error('Gagal mengonversi foto ke JPEG.'));
          return;
        }
        resolve(await blob.arrayBuffer());
      },
      'image/jpeg',
      quality
    );
  });
}

export async function captureVideoCell(
  video: HTMLVideoElement,
  targetAspect: number,
  cssFilter: string
): Promise<ArrayBuffer> {
  const vw = video.videoWidth || 640;
  const vh = video.videoHeight || 480;

  const outW = targetAspect >= 1 ? 640 : Math.round(640 * targetAspect);
  const outH = targetAspect >= 1 ? Math.round(640 / targetAspect) : 640;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D tidak tersedia.');
  }

  ctx.save();
  // Mirror horizontally to match local preview
  ctx.translate(outW, 0);
  ctx.scale(-1, 1);

  if (cssFilter && cssFilter !== 'none' && 'filter' in ctx) {
    try {
      ctx.filter = cssFilter;
    } catch {
      // Older Safari fallback without ctx.filter
    }
  }

  const videoRatio = vw / vh;
  let sx = 0;
  let sy = 0;
  let sw = vw;
  let sh = vh;

  if (videoRatio > targetAspect) {
    sw = vh * targetAspect;
    sx = (vw - sw) / 2;
  } else {
    sh = vw / targetAspect;
    sy = (vh - sh) / 2;
  }

  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);
  ctx.restore();

  let buffer = await canvasToJpegBuffer(canvas, 0.84);
  if (buffer.byteLength > 550 * 1024) {
    buffer = await canvasToJpegBuffer(canvas, 0.68);
  }
  return buffer;
}
