'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  FILTER_OPTIONS,
  FRAME_PALETTES,
  FilterId,
  LAYOUT_OPTIONS,
  PATTERN_OPTIONS,
  PatternId,
  StripLayout,
  StripTemplate,
} from '../data/templates';
import { CameraIcon, DownloadIcon, RefreshIcon, UploadIcon } from './Icons';

interface StudioSectionProps {
  activeTemplate: StripTemplate;
}

type CameraStatus = 'idle' | 'loading' | 'active' | 'error';

const emptySubscribe = () => () => {};
const getFormattedDate = () =>
  new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

function createDownloadFilename(layout: StripLayout): string {
  return `kphoto-${layout}-${Date.now()}.png`;
}

export const StudioSection: React.FC<StudioSectionProps> = ({ activeTemplate }) => {
  const [prevTemplate, setPrevTemplate] = useState<StripTemplate>(activeTemplate);
  const [layout, setLayout] = useState<StripLayout>(activeTemplate.layout);
  const [filter, setFilter] = useState<FilterId>(activeTemplate.filter);
  const [pattern, setPattern] = useState<PatternId>(activeTemplate.pattern);
  const [frameBg, setFrameBg] = useState<string>(activeTemplate.frameBg);
  const [frameText, setFrameText] = useState<string>(activeTemplate.frameText);
  const [caption, setCaption] = useState<string>(activeTemplate.caption);
  const [includeDate, setIncludeDate] = useState<boolean>(true);
  const [timerSeconds, setTimerSeconds] = useState<0 | 3>(3);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flashActive, setFlashActive] = useState<boolean>(false);

  const [photos, setPhotos] = useState<(string | null)[]>([null, null, null, null]);
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [cameraError, setCameraError] = useState<string>('');
  const [exportMessage, setExportMessage] = useState<string>('');
  const formattedDate = useSyncExternalStore(emptySubscribe, getFormattedDate, () => '');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync when user picks a template from the hero or carousel
  if (activeTemplate !== prevTemplate) {
    setPrevTemplate(activeTemplate);
    setLayout(activeTemplate.layout);
    setFilter(activeTemplate.filter);
    setPattern(activeTemplate.pattern);
    setFrameBg(activeTemplate.frameBg);
    setFrameText(activeTemplate.frameText);
    setCaption(activeTemplate.caption);
  }

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const slotCount = LAYOUT_OPTIONS.find((l) => l.id === layout)?.count ?? 4;
  const visiblePhotos = photos.slice(0, slotCount);
  const filledCount = visiblePhotos.filter(Boolean).length;
  const nextEmptyIndex = visiblePhotos.findIndex((p) => p === null);
  const isStripFull = filledCount === slotCount;
  const currentFilterCss = FILTER_OPTIONS.find((f) => f.id === filter)?.cssFilter ?? 'none';

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus('error');
      setCameraError('Browser ini tidak mendukung akses kamera langsung. Gunakan tombol Unggah Foto.');
      return;
    }

    setCameraStatus('loading');
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraStatus('active');
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCameraStatus('error');
      setCameraError(
        'Izin kamera ditolak atau perangkat kamera tidak ditemukan. Anda tetap bisa mengisi strip dengan Unggah Foto.'
      );
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraStatus('idle');
  };

  const captureFrameNow = () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 960;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Mirror selfie camera naturally
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/png');
    setFlashActive(true);
    setTimeout(() => setFlashActive(false), 180);

    setPhotos((prev) => {
      const copy = [...prev];
      const targetIdx = copy.slice(0, slotCount).findIndex((p) => p === null);
      if (targetIdx !== -1) {
        copy[targetIdx] = dataUrl;
      }
      return copy;
    });
    setExportMessage('');
  };

  const handleCaptureClick = () => {
    if (cameraStatus !== 'active' || isStripFull || countdown !== null) return;

    if (timerSeconds === 0) {
      captureFrameNow();
      return;
    }

    let remaining = timerSeconds;
    setCountdown(remaining);
    const interval = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        window.clearInterval(interval);
        setCountdown(null);
        captureFrameNow();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files).slice(0, slotCount);
    fileArray.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        const resultStr = reader.result;
        setPhotos((prev) => {
          const copy = [...prev];
          const idx = copy.slice(0, slotCount).findIndex((p) => p === null);
          if (idx !== -1) {
            copy[idx] = resultStr;
          } else {
            copy[slotCount - 1] = resultStr;
          }
          return copy;
        });
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
    setExportMessage('');
  };

  const clearSlot = (index: number) => {
    setPhotos((prev) => {
      const copy = [...prev];
      copy[index] = null;
      return copy;
    });
  };

  const clearAllSlots = () => {
    setPhotos([null, null, null, null]);
    setExportMessage('');
  };

  const handleDownloadPng = async () => {
    if (filledCount === 0) return;

    const isGrid = layout === '2x2';
    const cols = isGrid ? 2 : 1;
    const rows = isGrid ? 2 : slotCount;

    const pad = 36;
    const gap = 20;
    const cellW = isGrid ? 320 : 420;
    const cellH = isGrid ? 260 : 300;
    const footerH = 88;

    const canvasW = pad * 2 + cols * cellW + (cols - 1) * gap;
    const canvasH = pad * 2 + rows * cellH + (rows - 1) * gap + footerH;

    const canvas = document.createElement('canvas');
    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Frame background
    ctx.fillStyle = frameBg;
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Subtle frame pattern
    ctx.save();
    if (pattern === 'dots') {
      ctx.fillStyle = 'rgba(120, 113, 108, 0.22)';
      for (let x = 16; x < canvasW; x += 22) {
        for (let y = 16; y < canvasH; y += 22) {
          ctx.beginPath();
          ctx.arc(x, y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (pattern === 'stripes') {
      ctx.fillStyle = 'rgba(120, 113, 108, 0.12)';
      for (let x = 0; x < canvasW; x += 20) {
        ctx.fillRect(x, 0, 3, canvasH);
      }
    } else if (pattern === 'grid') {
      ctx.strokeStyle = 'rgba(120, 113, 108, 0.14)';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvasW; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvasH);
        ctx.stroke();
      }
      for (let y = 0; y < canvasH; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvasW, y);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Draw each slot
    const loadImage = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    for (let i = 0; i < slotCount; i++) {
      const col = isGrid ? i % 2 : 0;
      const row = isGrid ? Math.floor(i / 2) : i;
      const x = pad + col * (cellW + gap);
      const y = pad + row * (cellH + gap);

      const src = visiblePhotos[i];
      if (src) {
        const img = await loadImage(src);
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, cellW, cellH, 8);
        ctx.clip();
        ctx.filter = currentFilterCss;

        // Cover crop math
        const imgRatio = img.width / img.height;
        const cellRatio = cellW / cellH;
        let drawW = cellW;
        let drawH = cellH;
        let drawX = x;
        let drawY = y;
        if (imgRatio > cellRatio) {
          drawW = cellH * imgRatio;
          drawX = x - (drawW - cellW) / 2;
        } else {
          drawH = cellW / imgRatio;
          drawY = y - (drawH - cellH) / 2;
        }
        ctx.drawImage(img, drawX, drawY, drawW, drawH);
        ctx.restore();
      } else {
        ctx.fillStyle = 'rgba(120, 113, 108, 0.12)';
        ctx.beginPath();
        ctx.roundRect(x, y, cellW, cellH, 8);
        ctx.fill();
      }
    }

    // Footer caption
    ctx.fillStyle = frameText;
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const dateStr = includeDate
      ? ` · ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}`
      : '';
    ctx.fillText(`${caption.trim() || 'KPhoto'}${dateStr}`, canvasW / 2, canvasH - 36);

    const link = document.createElement('a');
    link.download = createDownloadFilename(layout);
    link.href = canvas.toDataURL('image/png');
    link.click();
    setExportMessage('Strip PNG berhasil diunduh ke perangkat Anda.');
  };

  const patternClass =
    pattern === 'dots'
      ? 'pattern-dots'
      : pattern === 'stripes'
        ? 'pattern-stripes'
        : pattern === 'grid'
          ? 'pattern-grid'
          : '';

  return (
    <section id="studio" className="studio-section" aria-labelledby="studio-heading">
      <div className="container">
        <div className="studio-header">
          <div>
            <h2 id="studio-heading" className="section-title">
              Studio Foto KPhoto
            </h2>
            <p className="section-subtitle">
              Atur tata letak, ambil foto dari kamera atau unggah dari perangkat, lalu unduh strip PNG tanpa watermark.
            </p>
          </div>
          <div className="studio-status-pill" aria-live="polite">
            {filledCount} / {slotCount} foto terisi
          </div>
        </div>

        <div className="studio-workspace">
          {/* Left: Camera & Controls */}
          <div className="studio-controls-col">
            <div className="studio-toolbar" role="group" aria-label="Pilih tata letak strip">
              {LAYOUT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`chip-btn ${layout === opt.id ? 'chip-btn--active' : ''}`}
                  onClick={() => setLayout(opt.id)}
                  aria-pressed={layout === opt.id}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="viewfinder-box">
              {cameraStatus === 'active' ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="viewfinder-video"
                    style={{ filter: currentFilterCss }}
                  />
                  {countdown !== null && (
                    <div className="viewfinder-countdown" aria-live="assertive">
                      {countdown}
                    </div>
                  )}
                  {flashActive && <div className="viewfinder-flash" aria-hidden="true" />}
                </>
              ) : cameraStatus === 'loading' ? (
                <div className="viewfinder-state" role="status">
                  <p className="viewfinder-state__title">Meminta izin kamera...</p>
                  <p className="viewfinder-state__desc">
                    Pilih Izinkan pada jendela browser agar pratinjau kamera muncul.
                  </p>
                </div>
              ) : cameraStatus === 'error' ? (
                <div className="viewfinder-state viewfinder-state--error" role="alert">
                  <p className="viewfinder-state__title">Kamera tidak dapat diakses</p>
                  <p className="viewfinder-state__desc">{cameraError}</p>
                  <div className="viewfinder-state__actions">
                    <button type="button" className="btn btn-secondary" onClick={startCamera}>
                      Coba Lagi
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <UploadIcon />
                      Unggah Foto
                    </button>
                  </div>
                </div>
              ) : (
                <div className="viewfinder-state">
                  <p className="viewfinder-state__title">Kamera belum aktif</p>
                  <p className="viewfinder-state__desc">
                    Nyalakan kamera perangkat Anda atau unggah foto langsung dari galeri.
                  </p>
                  <div className="viewfinder-state__actions">
                    <button type="button" className="btn btn-primary" onClick={startCamera}>
                      <CameraIcon />
                      Aktifkan Kamera
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <UploadIcon />
                      Unggah Foto
                    </button>
                  </div>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={handleFileUpload}
              aria-label="Unggah file foto dari perangkat"
            />

            {/* Capture Bar */}
            <div className="capture-bar">
              <div className="timer-switch" role="group" aria-label="Pengatur waktu jepret">
                <button
                  type="button"
                  className={`chip-btn ${timerSeconds === 0 ? 'chip-btn--active' : ''}`}
                  onClick={() => setTimerSeconds(0)}
                  aria-pressed={timerSeconds === 0}
                >
                  Langsung
                </button>
                <button
                  type="button"
                  className={`chip-btn ${timerSeconds === 3 ? 'chip-btn--active' : ''}`}
                  onClick={() => setTimerSeconds(3)}
                  aria-pressed={timerSeconds === 3}
                >
                  Timer 3 detik
                </button>
              </div>

              <div className="capture-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleCaptureClick}
                  disabled={cameraStatus !== 'active' || isStripFull || countdown !== null}
                >
                  <CameraIcon />
                  {isStripFull
                    ? 'Strip Penuh'
                    : countdown !== null
                      ? `Mengambil dalam ${countdown}...`
                      : `Ambil Foto ${nextEmptyIndex + 1} / ${slotCount}`}
                </button>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <UploadIcon />
                  Unggah
                </button>

                {cameraStatus === 'active' && (
                  <button type="button" className="btn btn-secondary" onClick={stopCamera}>
                    Matikan Kamera
                  </button>
                )}
              </div>
            </div>

            {/* Customization Controls */}
            <div className="customizer-card">
              <div className="customizer-group">
                <span className="customizer-label">Filter Foto</span>
                <div className="chip-row" role="group" aria-label="Pilih filter foto">
                  {FILTER_OPTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`chip-btn ${filter === f.id ? 'chip-btn--active' : ''}`}
                      onClick={() => setFilter(f.id)}
                      aria-pressed={filter === f.id}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="customizer-group">
                <span className="customizer-label">Warna Bingkai</span>
                <div className="swatch-row" role="group" aria-label="Pilih warna bingkai">
                  {FRAME_PALETTES.map((pal) => (
                    <button
                      key={pal.id}
                      type="button"
                      className={`swatch-btn ${frameBg === pal.bg ? 'swatch-btn--active' : ''}`}
                      style={{ backgroundColor: pal.bg }}
                      onClick={() => {
                        setFrameBg(pal.bg);
                        setFrameText(pal.text);
                      }}
                      aria-label={`Warna bingkai ${pal.label}`}
                      aria-pressed={frameBg === pal.bg}
                      title={pal.label}
                    />
                  ))}
                </div>
              </div>

              <div className="customizer-group">
                <span className="customizer-label">Pola Latar</span>
                <div className="chip-row" role="group" aria-label="Pilih pola latar bingkai">
                  {PATTERN_OPTIONS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`chip-btn ${pattern === p.id ? 'chip-btn--active' : ''}`}
                      onClick={() => setPattern(p.id)}
                      aria-pressed={pattern === p.id}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="customizer-group customizer-group--row">
                <div className="caption-field">
                  <label htmlFor="strip-caption" className="customizer-label">
                    Teks Bawah Strip
                  </label>
                  <input
                    id="strip-caption"
                    type="text"
                    maxLength={40}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="Tulis catatan singkat..."
                    className="text-input"
                  />
                </div>
                <label className="checkbox-label" htmlFor="strip-date-toggle">
                  <input
                    id="strip-date-toggle"
                    type="checkbox"
                    checked={includeDate}
                    onChange={(e) => setIncludeDate(e.target.checked)}
                  />
                  <span>Tampilkan tanggal</span>
                </label>
              </div>
            </div>
          </div>

          {/* Right: Live Strip Preview & Download */}
          <div className="studio-preview-col">
            <div className="preview-stage">
              <div
                className={`live-strip ${patternClass} ${layout === '2x2' ? 'live-strip--grid' : ''}`}
                style={{ backgroundColor: frameBg, color: frameText }}
              >
                <div
                  className={`live-strip__slots ${layout === '2x2' ? 'live-strip__slots--grid' : ''} ${
                    layout === '1x1' ? 'live-strip__slots--single' : ''
                  }`}
                >
                  {visiblePhotos.map((src, idx) => (
                    <div key={idx} className="live-strip__slot">
                      {src ? (
                        <>
                          <img
                            src={src}
                            alt={`Foto ke-${idx + 1} pada strip KPhoto`}
                            className="live-strip__img"
                            style={{ filter: currentFilterCss }}
                          />
                          <button
                            type="button"
                            className="slot-clear-btn"
                            onClick={() => clearSlot(idx)}
                            aria-label={`Hapus foto ke-${idx + 1}`}
                            title="Ambil ulang slot ini"
                          >
                            ×
                          </button>
                        </>
                      ) : (
                        <span className="live-strip__empty">Slot {idx + 1}</span>
                      )}
                    </div>
                  ))}
                </div>
                <div className="live-strip__footer">
                  <span>
                    {caption.trim() || 'KPhoto'}
                    {includeDate && formattedDate ? ` · ${formattedDate}` : ''}
                  </span>
                </div>
              </div>
            </div>

            <div className="preview-actions">
              <button
                type="button"
                className="btn btn-teal"
                onClick={handleDownloadPng}
                disabled={filledCount === 0}
              >
                <DownloadIcon />
                Unduh Strip PNG
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={clearAllSlots}
                disabled={filledCount === 0}
              >
                <RefreshIcon />
                Reset Semua
              </button>
            </div>

            {exportMessage && (
              <p className="export-feedback" role="status">
                {exportMessage}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
