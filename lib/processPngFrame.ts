import { detectHoles } from './detectHoles';
import { Rect } from './protocol';

export interface CustomFrameData {
  pngDataUrl: string;
  holes: Rect[];
  width: number;
  height: number;
  fileName: string;
}

export interface ProcessFrameResult {
  frame: CustomFrameData | null;
  error: string;
  warning: string;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_FRAME_WIDTH = 1200;

export async function processPngFrame(blob: Blob, fileName: string): Promise<ProcessFrameResult> {
  if (blob.type && blob.type !== 'image/png') {
    return {
      frame: null,
      error: 'Format file harus PNG (.png) dengan area transparan untuk foto.',
      warning: '',
    };
  }

  if (blob.size > MAX_FILE_BYTES) {
    return {
      frame: null,
      error: 'Ukuran file PNG maksimal 5 MB.',
      warning: '',
    };
  }

  try {
    const bitmap = await createImageBitmap(blob);
    const scale = bitmap.width > MAX_FRAME_WIDTH ? MAX_FRAME_WIDTH / bitmap.width : 1;
    const targetW = Math.max(1, Math.round(bitmap.width * scale));
    const targetH = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return { frame: null, error: 'Canvas tidak tersedia.', warning: '' };
    }

    ctx.clearRect(0, 0, targetW, targetH);
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();

    const imgData = ctx.getImageData(0, 0, targetW, targetH);
    const rawHoles = detectHoles(imgData, { maxHoles: 9 });

    if (rawHoles.length === 0) {
      return {
        frame: null,
        error:
          'Tidak ada lubang transparan yang terdeteksi pada frame PNG ini. Pastikan area foto memiliki alpha transparan dan luas minimal 2%.',
        warning: '',
      };
    }

    const warning =
      rawHoles.length > 8
        ? 'Terdeteksi lebih dari 8 lubang transparan. Maksimal 8 lubang pertama yang akan digunakan.'
        : '';

    return {
      frame: {
        pngDataUrl: canvas.toDataURL('image/png'),
        holes: rawHoles.slice(0, 8),
        width: targetW,
        height: targetH,
        fileName,
      },
      error: '',
      warning,
    };
  } catch {
    return {
      frame: null,
      error: 'Gagal membaca file PNG. Pastikan file gambar valid.',
      warning: '',
    };
  }
}
