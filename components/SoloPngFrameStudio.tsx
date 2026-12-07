'use client';

import { ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';
import { FILTER_OPTIONS, FilterId } from '../data/templates';
import { captureVideoCell } from '../lib/captureFrame';
import { CustomFrameData } from '../lib/processPngFrame';
import { FilterBar } from './FilterBar';
import { CameraIcon, UploadIcon } from './Icons';
import { ResultCanvas } from './ResultCanvas';
import { RoundThumbnails } from './RoundThumbnails';
import { SplitStage } from './SplitStage';

interface SoloPngFrameStudioProps {
  frame: CustomFrameData;
  frameBuffer: ArrayBuffer;
}

type SoloPhase = 'ready' | 'shooting' | 'done';

export function SoloPngFrameStudio({ frame, frameBuffer }: SoloPngFrameStudioProps) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string>('');
  const [filterId, setFilterId] = useState<FilterId>('original');
  const [phase, setPhase] = useState<SoloPhase>('ready');
  const [activeRound, setActiveRound] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flashActive, setFlashActive] = useState<boolean>(false);
  const [shotsByRound, setShotsByRound] = useState<Record<number, Record<string, string>>>({});
  const [shotBuffersByRound, setShotBuffersByRound] = useState<
    Array<Record<string, ArrayBuffer | undefined>>
  >([]);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const urlsRef = useRef<string[]>([]);
  const filterCssRef = useRef<string>('none');
  const runRoundRef = useRef<(roundIdx: number, singleOnly?: boolean) => void>(() => {});

  const totalRounds = frame.holes.length;
  const currentFilterCss = FILTER_OPTIONS.find((f) => f.id === filterId)?.cssFilter ?? 'none';

  useEffect(() => {
    filterCssRef.current = currentFilterCss;
  }, [currentFilterCss]);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Browser ini tidak mendukung akses kamera langsung. Gunakan Unggah Foto.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        setLocalStream(stream);
      } catch {
        if (!cancelled) {
          setCameraError(
            'Izin kamera ditolak atau kamera tidak ditemukan. Anda tetap bisa mengisi frame dengan Unggah Foto.'
          );
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      clearTimer();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      urlsRef.current = [];
    };
  }, [clearTimer]);

  const saveShot = useCallback((roundIdx: number, buffer: ArrayBuffer) => {
    const url = URL.createObjectURL(new Blob([buffer], { type: 'image/jpeg' }));
    urlsRef.current.push(url);
    setShotsByRound((prev) => ({ ...prev, [roundIdx]: { solo: url } }));
    setShotBuffersByRound((prev) => {
      const next = [...prev];
      next[roundIdx] = { solo: buffer };
      return next;
    });
  }, []);

  const resetShots = useCallback(() => {
    urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    urlsRef.current = [];
    setShotsByRound({});
    setShotBuffersByRound([]);
  }, []);

  const runRound = useCallback(
    (roundIdx: number, singleOnly = false) => {
      clearTimer();
      setPhase('shooting');
      setActiveRound(roundIdx);
      let remaining = 3;
      setCountdown(remaining);

      timerRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining > 0) {
          setCountdown(remaining);
          return;
        }
        clearTimer();
        setCountdown(null);
        setFlashActive(true);
        window.setTimeout(() => setFlashActive(false), 260);

        const video = localVideoRef.current;
        const hole = frame.holes[roundIdx];
        const aspect = hole ? hole.w / hole.h : 4 / 3;

        if (video && video.readyState >= 2) {
          void captureVideoCell(video, aspect, filterCssRef.current)
            .then((img) => {
              saveShot(roundIdx, img);
            })
            .catch(() => {})
            .finally(() => {
              if (!singleOnly && roundIdx + 1 < totalRounds) {
                window.setTimeout(() => runRoundRef.current(roundIdx + 1, false), 450);
              } else {
                setPhase('done');
                setActiveRound(null);
              }
            });
        } else {
          setPhase('ready');
          setActiveRound(null);
        }
      }, 1000);
    },
    [clearTimer, frame.holes, saveShot, totalRounds]
  );

  useEffect(() => {
    runRoundRef.current = runRound;
  }, [runRound]);

  const handleStart = () => {
    if (!localStream) return;
    resetShots();
    runRound(0, false);
  };

  const handleRetakeRound = (roundIdx: number) => {
    if (!localStream || phase === 'shooting') return;
    runRound(roundIdx, true);
  };

  const handleUploadPhotos = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, totalRounds);
    if (files.length === 0) return;
    resetShots();

    for (let i = 0; i < files.length; i++) {
      try {
        const buffer = await files[i].arrayBuffer();
        saveShot(i, buffer);
      } catch {
        // skip unreadable file
      }
    }
    setPhase('done');
    e.target.value = '';
  };

  return (
    <section className="room-shell">
      <div className="container room-layout">
        <section className="lobby-bar" aria-label="Informasi sesi solo">
          <div className="lobby-token-block">
            <span className="room-role-badge">
              Mode Solo (1 Orang) ·{' '}
              {phase === 'shooting' && activeRound !== null
                ? `Foto ${activeRound + 1} / ${totalRounds}`
                : phase === 'done'
                  ? 'Sesi Selesai'
                  : 'Siap Memotret'}
            </span>
            <h1 className="section-title">{frame.fileName}</h1>
          </div>

          <div className="lobby-meta">
            <div className="lobby-stat">
              <span className="lobby-stat__label">Jumlah Foto</span>
              <strong className="lobby-stat__value">{totalRounds} lubang</strong>
            </div>
          </div>
        </section>

        {cameraError && (
          <div className="room-alert room-alert--warning" role="alert">
            <p>{cameraError}</p>
          </div>
        )}

        <SplitStage
          mode={1}
          slots={[
            {
              id: 'solo',
              label: 'Kamu',
              stream: localStream,
              isLocal: true,
              cameraUnavailable: Boolean(cameraError),
            },
          ]}
          filterCss={currentFilterCss}
          countdown={countdown}
          flashActive={flashActive}
          localVideoRef={localVideoRef}
        />

        <div className="lobby-footer">
          <FilterBar value={filterId} onChange={setFilterId} disabled={phase === 'shooting'} />

          <div className="lobby-footer-actions">
            {phase === 'shooting' && activeRound !== null && (
              <span className="round-counter-badge">
                Foto {activeRound + 1} / {totalRounds}
              </span>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={handleUploadPhotos}
            />
            <button
              type="button"
              className="btn btn-secondary"
              disabled={phase === 'shooting'}
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadIcon size={16} />
              <span>Unggah Foto</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!localStream || phase === 'shooting'}
              onClick={handleStart}
            >
              <CameraIcon size={16} />
              <span>{phase === 'done' ? 'Foto Lagi' : 'Mulai Foto'}</span>
            </button>
          </div>
        </div>

        <RoundThumbnails
          totalRounds={totalRounds}
          peers={['solo']}
          mode={1}
          shotsByRound={shotsByRound}
          activeRound={activeRound}
          onRetakeRound={localStream && phase === 'done' ? handleRetakeRound : undefined}
          retakeDisabled={phase === 'shooting'}
        />

        {phase === 'done' && (
          <ResultCanvas
            token="solo"
            mode={1}
            peers={['solo']}
            shotsByRound={shotBuffersByRound}
            customFrame={{ png: frameBuffer, holes: frame.holes }}
            isHost={true}
            onRetake={handleStart}
          />
        )}
      </div>
    </section>
  );
}
