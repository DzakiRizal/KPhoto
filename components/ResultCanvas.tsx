'use client';

import { useEffect, useState } from 'react';
import { StripTemplate } from '../data/templates';
import { composeStrip } from '../lib/composeStrip';
import { Rect, RoomMode } from '../lib/protocol';
import { DownloadIcon, RefreshIcon } from './Icons';

interface ResultCanvasProps {
  token: string;
  mode: RoomMode;
  peers: string[];
  shotsByRound: Array<Record<string, ArrayBuffer | undefined>>;
  template?: StripTemplate;
  customFrame?: {
    png: ArrayBuffer;
    holes: Rect[];
  };
  isHost: boolean;
  onRetake?: () => void;
}

export function ResultCanvas({
  token,
  mode,
  peers,
  shotsByRound,
  template,
  customFrame,
  isHost,
  onRetake,
}: ResultCanvasProps) {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [composing, setComposing] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = '';

    const run = async () => {
      setComposing(true);
      setError('');
      try {
        const canvas = await composeStrip({
          mode,
          peers,
          shotsByRound,
          template,
          customFrame,
        });
        if (cancelled) return;
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/png')
        );
        if (!blob) {
          throw new Error('Gagal membuat file PNG.');
        }
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      } catch {
        if (!cancelled) {
          setError('Gagal menggabungkan foto menjadi strip PNG.');
        }
      } finally {
        if (!cancelled) {
          setComposing(false);
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [mode, peers, shotsByRound, template, customFrame]);

  const handleDownload = () => {
    if (!previewUrl) return;
    const link = document.createElement('a');
    link.download = `kphoto-${token}.png`;
    link.href = previewUrl;
    link.click();
  };

  return (
    <section className="result-card" aria-labelledby="result-heading">
      <div className="result-card__header">
        <div>
          <h2 id="result-heading" className="section-title">
            Hasil Strip Foto
          </h2>
          <p className="section-subtitle">
            Strip PNG tanpa watermark siap diunduh langsung di perangkatmu.
          </p>
        </div>

        <div className="result-card__actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!previewUrl || composing}
            onClick={handleDownload}
          >
            <DownloadIcon size={18} />
            <span>Unduh PNG</span>
          </button>

          {isHost && onRetake && (
            <button type="button" className="btn btn-secondary" onClick={onRetake}>
              <RefreshIcon size={16} />
              <span>Foto Lagi</span>
            </button>
          )}
        </div>
      </div>

      {composing && <p className="lobby-hint">Menggabungkan hasil foto…</p>}

      {error && (
        <div className="room-alert room-alert--warning" role="alert">
          <p>{error}</p>
        </div>
      )}

      {previewUrl && !composing && (
        <div className="result-preview-wrap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Hasil strip foto KPhoto"
            className="result-preview-img"
          />
        </div>
      )}
    </section>
  );
}
