'use client';

import { ChangeEvent, useRef, useState } from 'react';
import { detectHoles } from '../lib/detectHoles';
import { Rect } from '../lib/protocol';
import { DownloadIcon, UploadIcon } from './Icons';

export interface CustomFrameData {
  pngDataUrl: string;
  holes: Rect[];
  width: number;
  height: number;
  fileName: string;
}

interface FrameUploaderProps {
  value: CustomFrameData | null;
  onChange: (frame: CustomFrameData | null) => void;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_FRAME_WIDTH = 1200;

function downloadGuideTemplate() {
  const width = 800;
  const height = 2000;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, width, height);

  const padX = 64;
  const holeW = width - padX * 2;
  const holeH = 380;
  const gap = 44;
  const startY = 72;

  for (let i = 0; i < 4; i++) {
    const y = startY + i * (holeH + gap);
    ctx.clearRect(padX, y, holeW, holeH);
    ctx.strokeStyle = '#BD3F2E';
    ctx.lineWidth = 4;
    ctx.strokeRect(padX, y, holeW, holeH);
  }

  ctx.fillStyle = '#1C1917';
  ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KPhoto · Panduan Frame PNG (4 Lubang)', width / 2, height - 110);
  ctx.fillStyle = '#57534E';
  ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Area dalam kotak sudah transparan (alpha = 0)', width / 2, height - 66);

  const link = document.createElement('a');
  link.download = 'kphoto-panduan-frame.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function FrameUploader({ value, onChange }: FrameUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string>('');
  const [warning, setWarning] = useState<string>('');
  const [processing, setProcessing] = useState<boolean>(false);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setWarning('');

    if (file.type !== 'image/png') {
      setError('Format file harus PNG (.png) dengan area transparan untuk foto.');
      onChange(null);
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setError('Ukuran file PNG maksimal 5 MB.');
      onChange(null);
      return;
    }

    setProcessing(true);
    try {
      const bitmap = await createImageBitmap(file);
      const scale = bitmap.width > MAX_FRAME_WIDTH ? MAX_FRAME_WIDTH / bitmap.width : 1;
      const targetW = Math.max(1, Math.round(bitmap.width * scale));
      const targetH = Math.max(1, Math.round(bitmap.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas tidak tersedia.');
      }

      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(bitmap, 0, 0, targetW, targetH);
      bitmap.close();

      const imgData = ctx.getImageData(0, 0, targetW, targetH);
      const rawHoles = detectHoles(imgData, { maxHoles: 9 });

      if (rawHoles.length === 0) {
        setError(
          'Tidak ada lubang transparan yang terdeteksi pada frame PNG ini. Pastikan area foto memiliki alpha transparan dan luas minimal 2%.'
        );
        onChange(null);
        return;
      }

      const holes = rawHoles.slice(0, 8);
      if (rawHoles.length > 8) {
        setWarning(
          'Terdeteksi lebih dari 8 lubang transparan. Maksimal 8 lubang pertama yang akan digunakan.'
        );
      }

      const pngDataUrl = canvas.toDataURL('image/png');
      onChange({
        pngDataUrl,
        holes,
        width: targetW,
        height: targetH,
        fileName: file.name,
      });
    } catch {
      setError('Gagal membaca file PNG. Pastikan file gambar valid.');
      onChange(null);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="frame-uploader">
      <div className="frame-uploader__actions">
        <input
          ref={inputRef}
          type="file"
          accept="image/png"
          className="sr-only"
          id="custom-frame-input"
          onChange={handleFileChange}
        />
        <button
          type="button"
          className="btn btn-primary"
          disabled={processing}
          onClick={() => inputRef.current?.click()}
        >
          <UploadIcon size={18} />
          <span>{processing ? 'Memproses PNG…' : value ? 'Ganti Frame PNG' : 'Pilih Frame PNG'}</span>
        </button>

        <button type="button" className="btn btn-secondary" onClick={downloadGuideTemplate}>
          <DownloadIcon size={18} />
          <span>Unduh templat panduan</span>
        </button>
      </div>

      <p className="frame-uploader__hint">
        Format PNG saja, maksimal 5 MB. Area foto harus transparan agar terdeteksi otomatis (maksimal 8 lubang).
      </p>

      {error && (
        <div className="room-alert room-alert--warning" role="alert">
          <p>{error}</p>
        </div>
      )}

      {warning && (
        <div className="room-alert" role="status">
          <p>{warning}</p>
        </div>
      )}

      {value && (
        <div className="frame-preview-card">
          <div className="frame-preview-meta">
            <strong>{value.fileName}</strong>
            <span>
              {value.width} × {value.height} px · <strong>{value.holes.length} lubang</strong> terdeteksi ({value.holes.length} ronde)
            </span>
          </div>

          <div
            className="frame-preview-stage"
            style={{ aspectRatio: `${value.width} / ${value.height}` }}
          >
            {value.holes.map((hole, idx) => (
              <div
                key={idx}
                className="frame-preview-sample"
                style={{
                  left: `${(hole.x / value.width) * 100}%`,
                  top: `${(hole.y / value.height) * 100}%`,
                  width: `${(hole.w / value.width) * 100}%`,
                  height: `${(hole.h / value.height) * 100}%`,
                }}
              >
                <span>Contoh {idx + 1}</span>
              </div>
            ))}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value.pngDataUrl}
              alt="Pratinjau frame PNG custom"
              className="frame-preview-overlay"
            />
            {value.holes.map((hole, idx) => (
              <div
                key={`box-${idx}`}
                className="frame-preview-hole-box"
                style={{
                  left: `${(hole.x / value.width) * 100}%`,
                  top: `${(hole.y / value.height) * 100}%`,
                  width: `${(hole.w / value.width) * 100}%`,
                  height: `${(hole.h / value.height) * 100}%`,
                }}
              >
                <span className="frame-preview-hole-num">{idx + 1}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
