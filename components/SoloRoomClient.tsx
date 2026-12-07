'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PRESET_FRAMES, STRIP_TEMPLATES } from '../data/templates';
import { CustomFrameData, processPngFrame } from '../lib/processPngFrame';
import { ChevronLeftIcon, KPhotoLogoMark } from './Icons';
import { SoloPngFrameStudio } from './SoloPngFrameStudio';
import { StudioSection } from './StudioSection';

export function SoloRoomClient() {
  const searchParams = useSearchParams();
  const templateParam = searchParams.get('template');
  const presetParam = searchParams.get('preset');
  const isCustomFrame = searchParams.get('frame') === '1';

  const activeTemplate =
    STRIP_TEMPLATES.find((t) => t.id === templateParam) ?? STRIP_TEMPLATES[0];

  const [pngState, setPngState] = useState<{
    ready: boolean;
    error: string;
    frame: CustomFrameData | null;
    buffer: ArrayBuffer | null;
  }>({
    ready: !(presetParam || isCustomFrame),
    error: '',
    frame: null,
    buffer: null,
  });

  useEffect(() => {
    if (!presetParam && !isCustomFrame) return;
    let cancelled = false;

    const load = async () => {
      try {
        let frameData: CustomFrameData | null = null;
        if (presetParam) {
          const preset = PRESET_FRAMES.find((p) => p.id === presetParam);
          if (!preset) {
            if (!cancelled) {
              setPngState({ ready: true, error: 'Frame bawaan tidak ditemukan.', frame: null, buffer: null });
            }
            return;
          }
          const res = await fetch(preset.src);
          if (!res.ok) throw new Error('Gagal memuat frame');
          const blob = await res.blob();
          const result = await processPngFrame(blob, preset.name);
          if (result.error || !result.frame) {
            if (!cancelled) {
              setPngState({ ready: true, error: result.error || 'Frame tidak valid.', frame: null, buffer: null });
            }
            return;
          }
          frameData = result.frame;
        } else {
          const raw = sessionStorage.getItem('kphoto-solo-frame');
          if (!raw) {
            if (!cancelled) {
              setPngState({
                ready: true,
                error: 'Data frame PNG tidak ditemukan. Silakan pilih ulang di Buat Room.',
                frame: null,
                buffer: null,
              });
            }
            return;
          }
          frameData = JSON.parse(raw) as CustomFrameData;
        }

        const bufRes = await fetch(frameData.pngDataUrl);
        const buffer = await bufRes.arrayBuffer();
        if (!cancelled) {
          setPngState({ ready: true, error: '', frame: frameData, buffer });
        }
      } catch {
        if (!cancelled) {
          setPngState({ ready: true, error: 'Gagal memuat frame PNG.', frame: null, buffer: null });
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [presetParam, isCustomFrame]);

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <Link href="/" className="brand-link" aria-label="Kembali ke beranda KPhoto">
            <KPhotoLogoMark size={30} />
            <span className="brand-name">KPhoto</span>
          </Link>

          <div className="header-actions">
            <Link href="/create" className="btn btn-secondary">
              <ChevronLeftIcon size={16} />
              <span>Ganti Mode</span>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {presetParam || isCustomFrame ? (
          !pngState.ready ? (
            <div className="container" style={{ padding: '48px 24px' }}>
              Memuat frame PNG…
            </div>
          ) : pngState.error || !pngState.frame || !pngState.buffer ? (
            <div className="container" style={{ padding: '48px 24px' }}>
              <section className="room-status-card">
                <h1 className="section-title">Frame Tidak Dapat Dimuat</h1>
                <p className="section-subtitle">{pngState.error}</p>
                <div className="hero-ctas" style={{ marginTop: 20 }}>
                  <Link href="/create" className="btn btn-primary">
                    Pilih Frame Lagi
                  </Link>
                </div>
              </section>
            </div>
          ) : (
            <SoloPngFrameStudio frame={pngState.frame} frameBuffer={pngState.buffer} />
          )
        ) : (
          <StudioSection activeTemplate={activeTemplate} />
        )}
      </main>
    </div>
  );
}
