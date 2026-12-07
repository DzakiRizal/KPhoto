'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { PRESET_FRAMES, PresetFrame, STRIP_TEMPLATES } from '../data/templates';
import { processPngFrame } from '../lib/processPngFrame';
import { generateRoomToken } from '../lib/roomToken';
import { CustomFrameData, FrameUploader } from './FrameUploader';
import { CameraIcon, ChevronLeftIcon, KPhotoLogoMark } from './Icons';
import { PhotoStripMockup } from './PhotoStripMockup';

type RoomMode = 1 | 2 | 4;
type FrameSource = 'template' | 'custom';

const MODE_OPTIONS: { mode: RoomMode; title: string; desc: string }[] = [
  { mode: 1, title: '1 Orang (Solo)', desc: 'Foto sendiri langsung di studio lokal tanpa koneksi room.' },
  { mode: 2, title: '2 Orang', desc: 'Layar terbagi 2 kolom secara live lewat token room.' },
  { mode: 4, title: '4 Orang', desc: 'Grid 2×2 bersama teman lewat token room.' },
];

export function CreateRoomClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const templateParam = searchParams.get('template');

  const initialTemplate =
    STRIP_TEMPLATES.find((t) => t.id === templateParam)?.id ?? STRIP_TEMPLATES[0].id;

  const [mode, setMode] = useState<RoomMode>(1);
  const [frameSource, setFrameSource] = useState<FrameSource>('template');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(initialTemplate);
  const [customFrame, setCustomFrame] = useState<CustomFrameData | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const [presetError, setPresetError] = useState<string>('');
  const [loadingPresetId, setLoadingPresetId] = useState<string | null>(null);

  const handleSelectPresetFrame = async (preset: PresetFrame) => {
    setPresetError('');
    setLoadingPresetId(preset.id);
    setSelectedPresetId(preset.id);
    try {
      const res = await fetch(preset.src);
      if (!res.ok) {
        throw new Error('Gagal memuat gambar frame.');
      }
      const blob = await res.blob();
      const result = await processPngFrame(blob, preset.name);
      if (result.error || !result.frame) {
        setPresetError(result.error || 'Frame tidak valid.');
        setCustomFrame(null);
      } else {
        setCustomFrame(result.frame);
      }
    } catch {
      setPresetError('Gagal memuat frame bawaan.');
      setCustomFrame(null);
    } finally {
      setLoadingPresetId(null);
    }
  };

  const selectedTemplate =
    STRIP_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? STRIP_TEMPLATES[0];

  const isCustomValid =
    frameSource === 'custom' && mode !== 1 && customFrame !== null && customFrame.holes.length > 0;
  const canStart = frameSource === 'template' || isCustomValid;

  const handleStart = () => {
    if (!canStart) return;
    if (mode === 1) {
      router.push(`/room/solo?template=${encodeURIComponent(selectedTemplate.id)}`);
      return;
    }
    const token = generateRoomToken();
    if (frameSource === 'custom' && customFrame) {
      try {
        sessionStorage.setItem(`kphoto-frame-${token}`, JSON.stringify(customFrame));
      } catch {
        // ignore storage quota errors
      }
      router.push(`/room/${token}?mode=${mode}&frame=1&host=1`);
      return;
    }
    router.push(
      `/room/${token}?mode=${mode}&template=${encodeURIComponent(selectedTemplate.id)}&host=1`
    );
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <Link href="/" className="brand-link" aria-label="Kembali ke beranda KPhoto">
            <KPhotoLogoMark size={30} />
            <span className="brand-name">KPhoto</span>
          </Link>

          <Link href="/" className="btn btn-secondary">
            <ChevronLeftIcon size={16} />
            <span>Beranda</span>
          </Link>
        </div>
      </header>

      <main className="create-page">
        <div className="container">
          <div className="create-header">
            <h1 className="section-title">Buat Room Photo Booth</h1>
            <p className="section-subtitle">
              Pilih jumlah peserta dan gaya bingkai untuk memulai sesi foto di browser.
            </p>
          </div>

          <section className="create-section" aria-labelledby="mode-heading">
            <h2 id="mode-heading" className="create-section-title">
              1. Pilih Mode Peserta
            </h2>
            <div className="mode-grid" role="radiogroup" aria-label="Jumlah peserta">
              {MODE_OPTIONS.map((opt) => {
                const isSelected = mode === opt.mode;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`mode-card ${isSelected ? 'mode-card--selected' : ''}`}
                    onClick={() => setMode(opt.mode)}
                  >
                    <span className="mode-card__badge">{opt.mode}×</span>
                    <span className="mode-card__title">{opt.title}</span>
                    <span className="mode-card__desc">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="create-section" aria-labelledby="frame-source-heading">
            <h2 id="frame-source-heading" className="create-section-title">
              2. Pilih Templat atau Frame
            </h2>

            <div className="category-tabs" role="tablist" aria-label="Sumber bingkai">
              <button
                type="button"
                role="tab"
                aria-selected={frameSource === 'template'}
                className={`chip-btn ${frameSource === 'template' ? 'chip-btn--active' : ''}`}
                onClick={() => setFrameSource('template')}
              >
                Templat Bawaan
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={frameSource === 'custom'}
                className={`chip-btn ${frameSource === 'custom' ? 'chip-btn--active' : ''}`}
                onClick={() => setFrameSource('custom')}
              >
                Frame PNG Custom
              </button>
            </div>

            {frameSource === 'template' ? (
              <div className="create-templates-grid">
                {STRIP_TEMPLATES.map((tpl) => {
                  const isSelected = tpl.id === selectedTemplate.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      className={`create-template-card ${
                        isSelected ? 'create-template-card--selected' : ''
                      }`}
                      onClick={() => setSelectedTemplateId(tpl.id)}
                      aria-pressed={isSelected}
                    >
                      <div className="create-template-card__preview">
                        <PhotoStripMockup template={tpl} compact />
                      </div>
                      <div className="create-template-card__info">
                        <span className="template-card__layout">{tpl.layout}</span>
                        <strong className="create-template-card__name">{tpl.name}</strong>
                        <span className="create-template-card__cat">{tpl.category}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div style={{ marginTop: 18 }}>
                {mode === 1 && (
                  <div className="room-alert room-alert--warning" role="status" style={{ marginBottom: 14 }}>
                    <p>
                      Frame PNG custom tersedia untuk mode <strong>2 Orang</strong> dan{' '}
                      <strong>4 Orang</strong>. Pilih mode 2 atau 4 orang di atas untuk memulai.
                    </p>
                  </div>
                )}

                {PRESET_FRAMES.length > 0 && (
                  <div className="preset-frames-block">
                    <p className="preset-frames-label">Pilih Frame PNG Bawaan atau unggah milikmu:</p>
                    <div className="preset-frames-grid">
                      {PRESET_FRAMES.map((preset) => {
                        const isSelected = selectedPresetId === preset.id && customFrame !== null;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            disabled={loadingPresetId !== null}
                            aria-pressed={isSelected}
                            className={`preset-frame-card ${
                              isSelected ? 'preset-frame-card--selected' : ''
                            }`}
                            onClick={() => void handleSelectPresetFrame(preset)}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={preset.src}
                              alt={preset.name}
                              className="preset-frame-card__img"
                            />
                            <span className="preset-frame-card__name">
                              {loadingPresetId === preset.id ? 'Memuat…' : preset.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {presetError && (
                      <div className="room-alert room-alert--warning" role="alert" style={{ marginTop: 10 }}>
                        <p>{presetError}</p>
                      </div>
                    )}
                  </div>
                )}

                <FrameUploader
                  value={customFrame}
                  onChange={(frame) => {
                    setSelectedPresetId(null);
                    setPresetError('');
                    setCustomFrame(frame);
                  }}
                />
              </div>
            )}
          </section>

          <div className="camera-notice" role="note">
            <CameraIcon size={18} />
            <p>
              {mode === 1
                ? 'Mode Solo dapat memakai kamera perangkat Anda (browser akan meminta izin saat diaktifkan) atau mengunggah foto dari galeri.'
                : 'Sesi room membutuhkan akses kamera perangkat Anda. Browser akan meminta izin kamera saat masuk room, dan video diproses langsung antar peserta tanpa disimpan di server.'}
            </p>
          </div>

          <div className="create-footer-bar">
            <div className="create-summary">
              <span>
                Mode: <strong>{mode} Orang</strong>
              </span>
              <span>·</span>
              {frameSource === 'template' ? (
                <span>
                  Templat: <strong>{selectedTemplate.name}</strong> ({selectedTemplate.layout})
                </span>
              ) : customFrame ? (
                <span>
                  Frame Custom: <strong>{customFrame.holes.length} lubang</strong>
                </span>
              ) : (
                <span>Belum ada frame PNG valid dipilih</span>
              )}
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleStart}
              disabled={!canStart}
            >
              {mode === 1 ? 'Mulai Mode Solo' : 'Buat Room'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
