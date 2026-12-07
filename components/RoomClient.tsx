'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FILTER_OPTIONS, FilterId, LAYOUT_OPTIONS, STRIP_TEMPLATES } from '../data/templates';
import { captureVideoCell, getSubcellAspectRatio } from '../lib/captureFrame';
import { Msg, RoomConfig, RoomMode } from '../lib/protocol';
import { isValidRoomToken } from '../lib/roomToken';
import { usePeerRoom } from '../lib/usePeerRoom';
import { FilterBar } from './FilterBar';
import type { CustomFrameData } from './FrameUploader';
import { ChevronLeftIcon, KPhotoLogoMark } from './Icons';
import { ResultCanvas } from './ResultCanvas';
import { RoundThumbnails } from './RoundThumbnails';
import { SplitStage, StageSlot } from './SplitStage';

type SessionPhase = 'lobby' | 'shooting' | 'done';

function ActiveRoomView({
  token,
  isHost,
  initialMode,
  initialConfig,
  initialFilter,
  initialFramePng = null,
}: {
  token: string;
  isHost: boolean;
  initialMode: RoomMode;
  initialConfig: RoomConfig;
  initialFilter: FilterId;
  initialFramePng?: ArrayBuffer | null;
}) {
  const router = useRouter();
  const [activeToken, setActiveToken] = useState<string>(token);
  const [copyFeedback, setCopyFeedback] = useState<'token' | 'link' | null>(null);
  const [phase, setPhase] = useState<SessionPhase>('lobby');
  const [activeRound, setActiveRound] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flashActive, setFlashActive] = useState<boolean>(false);
  const [filterId, setFilterId] = useState<FilterId>(initialFilter);
  const [shotsByRound, setShotsByRound] = useState<Record<number, Record<string, string>>>({});
  const [shotBuffersByRound, setShotBuffersByRound] = useState<Array<Record<string, ArrayBuffer | undefined>>>([]);
  const [frameBuffer, setFrameBuffer] = useState<ArrayBuffer | null>(initialFramePng);
  const [sessionPeers, setSessionPeers] = useState<string[]>([]);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const shotBuffersRef = useRef<Map<number, Map<string, ArrayBuffer>>>(new Map());
  const objectUrlsRef = useRef<string[]>([]);
  const roundIntervalRef = useRef<number | null>(null);
  const hostWaitTimerRef = useRef<number | null>(null);
  const hostAdvancedRoundRef = useRef<number>(-1);
  const hostSingleRoundRef = useRef<boolean>(false);
  const myIdRef = useRef<string>('');
  const peersRef = useRef<string[]>([]);
  const filterCssRef = useRef<string>('none');
  const totalRoundsRef = useRef<number>(initialConfig.slots);
  const targetAspectRef = useRef<number>(4 / 3);
  const roomConfigRef = useRef<RoomConfig>(initialConfig);
  const modeRef = useRef<RoomMode>(initialMode);
  const broadcastRef = useRef<(msg: Msg) => void>(() => {});
  const runLocalRoundRef = useRef<(roundIdx: number) => void>(() => {});

  const clearTimers = useCallback(() => {
    if (roundIntervalRef.current !== null) {
      window.clearInterval(roundIntervalRef.current);
      roundIntervalRef.current = null;
    }
    if (hostWaitTimerRef.current !== null) {
      window.clearTimeout(hostWaitTimerRef.current);
      hostWaitTimerRef.current = null;
    }
  }, []);

  const resetShots = useCallback(() => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrlsRef.current = [];
    shotBuffersRef.current.clear();
    setShotsByRound({});
    setShotBuffersByRound([]);
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current = [];
    };
  }, [clearTimers]);

  const advanceHostFromRound = useCallback((roundIdx: number) => {
    if (!isHost || hostAdvancedRoundRef.current >= roundIdx) return;
    hostAdvancedRoundRef.current = roundIdx;
    if (hostWaitTimerRef.current !== null) {
      window.clearTimeout(hostWaitTimerRef.current);
      hostWaitTimerRef.current = null;
    }
    const nextRound = roundIdx + 1;
    if (!hostSingleRoundRef.current && nextRound < totalRoundsRef.current) {
      broadcastRef.current({ t: 'round', i: nextRound });
      runLocalRoundRef.current(nextRound);
    } else {
      hostSingleRoundRef.current = false;
      broadcastRef.current({ t: 'end' });
      setPhase('done');
      setActiveRound(null);
      setCountdown(null);
    }
  }, [isHost]);

  const recordShot = useCallback(
    (roundIdx: number, peerId: string, img: ArrayBuffer) => {
      let roundMap = shotBuffersRef.current.get(roundIdx);
      if (!roundMap) {
        roundMap = new Map();
        shotBuffersRef.current.set(roundIdx, roundMap);
      }
      roundMap.set(peerId, img);

      const url = URL.createObjectURL(new Blob([img], { type: 'image/jpeg' }));
      objectUrlsRef.current.push(url);
      setShotsByRound((prev) => ({
        ...prev,
        [roundIdx]: { ...(prev[roundIdx] ?? {}), [peerId]: url },
      }));
      setShotBuffersByRound((prev) => {
        const next = [...prev];
        next[roundIdx] = { ...(next[roundIdx] ?? {}), [peerId]: img };
        return next;
      });

      if (isHost && peersRef.current.every((id) => roundMap?.has(id))) {
        advanceHostFromRound(roundIdx);
      }
    },
    [advanceHostFromRound, isHost]
  );

  const runLocalRound = useCallback(
    (roundIdx: number) => {
      clearTimers();
      setPhase('shooting');
      setActiveRound(roundIdx);
      let remaining = 3;
      setCountdown(remaining);

      roundIntervalRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining > 0) {
          setCountdown(remaining);
          return;
        }
        if (roundIntervalRef.current !== null) {
          window.clearInterval(roundIntervalRef.current);
          roundIntervalRef.current = null;
        }
        setCountdown(null);
        setFlashActive(true);
        window.setTimeout(() => setFlashActive(false), 260);

        const video = localVideoRef.current;
        if (video && video.readyState >= 2) {
          const cfg = roomConfigRef.current;
          const hole = cfg.hasFrame ? cfg.holes?.[roundIdx] : undefined;
          const aspect = hole
            ? modeRef.current === 2
              ? hole.w / 2 / hole.h
              : hole.w / hole.h
            : targetAspectRef.current;
          void captureVideoCell(video, aspect, filterCssRef.current)
            .then((img) => {
              if (myIdRef.current) {
                recordShot(roundIdx, myIdRef.current, img);
              }
              broadcastRef.current({ t: 'shot', i: roundIdx, img });
            })
            .catch(() => {});
        }

        if (isHost) {
          hostWaitTimerRef.current = window.setTimeout(() => {
            advanceHostFromRound(roundIdx);
          }, 8000);
        }
      }, 1000);
    },
    [advanceHostFromRound, clearTimers, isHost, recordShot]
  );

  useEffect(() => {
    runLocalRoundRef.current = runLocalRound;
  }, [runLocalRound]);

  const handleMessage = useCallback(
    (msg: Msg, fromPeerId: string) => {
      if (msg.t === 'frame') {
        setFrameBuffer(msg.png);
      } else if (msg.t === 'start') {
        resetShots();
        setSessionPeers([...peersRef.current]);
        setPhase('shooting');
      } else if (msg.t === 'round') {
        runLocalRoundRef.current(msg.i);
      } else if (msg.t === 'shot') {
        recordShot(msg.i, fromPeerId, msg.img);
      } else if (msg.t === 'end') {
        clearTimers();
        setPhase('done');
        setActiveRound(null);
        setCountdown(null);
      }
    },
    [clearTimers, recordShot, resetShots]
  );

  const {
    myId,
    peers,
    mode,
    roomConfig,
    localStream,
    remoteStreams,
    status,
    error,
    cameraError,
    broadcast,
    leave,
    lockSession,
  } = usePeerRoom({
    token: activeToken,
    isHost,
    initialMode,
    initialConfig,
    initialFramePng,
    onTokenChange: (newToken) => {
      try {
        const saved = sessionStorage.getItem(`kphoto-frame-${activeToken}`);
        if (saved) {
          sessionStorage.setItem(`kphoto-frame-${newToken}`, saved);
        }
      } catch {
        // ignore storage errors
      }
      setActiveToken(newToken);
      const params = new URLSearchParams(window.location.search);
      router.replace(`/room/${newToken}?${params.toString()}`);
    },
    onMessage: handleMessage,
  });

  const activeTemplate =
    STRIP_TEMPLATES.find((t) => t.id === roomConfig.templateId) ?? STRIP_TEMPLATES[0];
  const totalRounds = roomConfig.slots;
  const currentFilterCss = FILTER_OPTIONS.find((f) => f.id === filterId)?.cssFilter ?? 'none';

  useEffect(() => {
    myIdRef.current = myId;
    peersRef.current = peers;
    filterCssRef.current = currentFilterCss;
    totalRoundsRef.current = totalRounds;
    targetAspectRef.current = getSubcellAspectRatio(activeTemplate.layout, mode);
    roomConfigRef.current = roomConfig;
    modeRef.current = mode;
    broadcastRef.current = broadcast;
  }, [myId, peers, currentFilterCss, totalRounds, activeTemplate.layout, mode, roomConfig, broadcast]);

  const slots: StageSlot[] = useMemo(() => {
    const orderedPeers = peers.length > 0 ? peers : myId ? [myId] : [];
    const hostPeerId = `kphoto-${activeToken}`;
    const result: StageSlot[] = orderedPeers.map((peerId, idx) => {
      const isLocal = peerId === myId;
      return {
        id: peerId,
        label: isLocal ? 'Kamu' : peerId === hostPeerId ? 'Host' : `Peserta ${idx + 1}`,
        stream: isLocal ? localStream : remoteStreams.get(peerId) ?? null,
        isLocal,
        cameraUnavailable: isLocal && Boolean(cameraError),
      };
    });
    while (result.length < mode) {
      const idx = result.length;
      result.push({ id: `empty-${idx}`, label: `Slot ${idx + 1}`, stream: null, isLocal: false, empty: true });
    }
    return result;
  }, [peers, myId, activeToken, localStream, remoteStreams, cameraError, mode]);

  const handleStartSession = () => {
    if (!isHost || peers.length < mode) return;
    lockSession();
    resetShots();
    setSessionPeers([...peers]);
    hostSingleRoundRef.current = false;
    hostAdvancedRoundRef.current = -1;
    broadcast({ t: 'start' });
    broadcast({ t: 'round', i: 0 });
    runLocalRound(0);
  };

  const handleRetakeRound = (roundIdx: number) => {
    if (!isHost || phase !== 'done') return;
    hostSingleRoundRef.current = true;
    hostAdvancedRoundRef.current = -1;
    broadcast({ t: 'round', i: roundIdx, single: true });
    runLocalRound(roundIdx);
  };

  const handleCopyToken = async () => {
    try {
      await navigator.clipboard.writeText(activeToken);
      setCopyFeedback('token');
      window.setTimeout(() => setCopyFeedback(null), 2000);
    } catch {}
  };

  const handleShareLink = async () => {
    const shareUrl = `${window.location.origin}/room/${activeToken}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Gabung Room KPhoto (${activeToken})`,
          text: `Masuk ke room photobooth KPhoto dengan token ${activeToken}`,
          url: shareUrl,
        });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyFeedback('link');
      window.setTimeout(() => setCopyFeedback(null), 2000);
    } catch {}
  };

  const handleLeave = () => {
    clearTimers();
    leave();
    router.push('/');
  };

  const allJoined = peers.length >= mode;

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <Link href="/" className="brand-link" onClick={() => leave()}>
            <KPhotoLogoMark size={30} />
            <span className="brand-name">KPhoto</span>
          </Link>
          <button type="button" className="btn btn-secondary" onClick={handleLeave}>
            <ChevronLeftIcon size={16} />
            <span>Keluar Room</span>
          </button>
        </div>
      </header>

      <main className="room-shell">
        <div className="container room-layout">
          <section className="lobby-bar" aria-label="Informasi room">
            <div className="lobby-token-block">
              <span className="room-role-badge">
                {isHost ? 'Pembuat Room (Host)' : 'Peserta'} ·{' '}
                {phase === 'shooting' && activeRound !== null
                  ? `Foto ${activeRound + 1} / ${totalRounds}`
                  : phase === 'done'
                    ? 'Sesi Selesai'
                    : status === 'connected'
                      ? 'Terhubung'
                      : 'Menghubungkan…'}
              </span>
              <div className="lobby-token-row">
                <h1 className="room-token-display">{activeToken}</h1>
                <div className="lobby-share-actions">
                  <button type="button" className="btn btn-secondary" onClick={handleCopyToken}>
                    {copyFeedback === 'token' ? 'Token Tersalin!' : 'Salin Token'}
                  </button>
                  <button type="button" className="btn btn-primary" onClick={handleShareLink}>
                    {copyFeedback === 'link' ? 'Tautan Tersalin!' : 'Bagikan Tautan'}
                  </button>
                </div>
              </div>
            </div>

            <div className="lobby-meta">
              <div className="lobby-stat">
                <span className="lobby-stat__label">Peserta</span>
                <strong className="lobby-stat__value">
                  {Math.min(peers.length, mode)} / {mode}
                </strong>
              </div>
              <div className="lobby-stat">
                <span className="lobby-stat__label">{roomConfig.hasFrame ? 'Frame' : 'Templat'}</span>
                <strong className="lobby-stat__value">
                  {roomConfig.hasFrame
                    ? `Frame Custom (${totalRounds} lubang)`
                    : `${activeTemplate.name} (${activeTemplate.layout})`}
                </strong>
              </div>
            </div>
          </section>

          {cameraError && (
            <div className="room-alert room-alert--warning" role="alert">
              <p>{cameraError}</p>
            </div>
          )}

          {status === 'error' && error ? (
            <section className="room-status-card" role="alert">
              <h2 className="section-title">Tidak Dapat Terhubung</h2>
              <p className="section-subtitle">{error}</p>
              <div className="hero-ctas" style={{ marginTop: 20 }}>
                <Link href="/create" className="btn btn-primary">Buat Room Baru</Link>
                <Link href="/" className="btn btn-secondary">Kembali ke Beranda</Link>
              </div>
            </section>
          ) : (
            <>
              <SplitStage
                mode={mode}
                slots={slots}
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
                  {isHost && phase !== 'shooting' && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!allJoined}
                      onClick={handleStartSession}
                    >
                      {!allJoined
                        ? `Menunggu Peserta (${peers.length}/${mode})…`
                        : phase === 'done'
                          ? 'Foto Lagi'
                          : 'Mulai Sesi'}
                    </button>
                  )}
                  {!isHost && phase === 'lobby' && (
                    <span className="lobby-hint">
                      {allJoined ? 'Menunggu host menekan Mulai…' : `Menunggu peserta (${peers.length}/${mode})…`}
                    </span>
                  )}
                </div>
              </div>

              <RoundThumbnails
                totalRounds={totalRounds}
                peers={sessionPeers.length > 0 ? sessionPeers : peers}
                mode={mode}
                shotsByRound={shotsByRound}
                activeRound={activeRound}
                onRetakeRound={isHost && phase === 'done' ? handleRetakeRound : undefined}
                retakeDisabled={phase === 'shooting'}
              />

              {phase === 'done' && (
                <ResultCanvas
                  token={activeToken}
                  mode={mode}
                  peers={sessionPeers.length > 0 ? sessionPeers : peers}
                  shotsByRound={shotBuffersByRound}
                  template={roomConfig.hasFrame ? undefined : activeTemplate}
                  customFrame={
                    roomConfig.hasFrame && frameBuffer && roomConfig.holes
                      ? { png: frameBuffer, holes: roomConfig.holes }
                      : undefined
                  }
                  isHost={isHost}
                  onRetake={handleStartSession}
                />
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export function RoomClient({ token }: { token: string }) {
  const searchParams = useSearchParams();
  const isValid = isValidRoomToken(token);
  const initialMode: RoomMode = searchParams.get('mode') === '4' ? 4 : 2;
  const isHost = searchParams.get('host') === '1';
  const isCustomFrame = searchParams.get('frame') === '1';
  const templateParam = searchParams.get('template');
  const template = STRIP_TEMPLATES.find((t) => t.id === templateParam) ?? STRIP_TEMPLATES[0];
  const slots = LAYOUT_OPTIONS.find((l) => l.id === template.layout)?.count ?? 4;

  const [loadedFrame, setLoadedFrame] = useState<{
    ready: boolean;
    error: boolean;
    config: RoomConfig | null;
    pngBuffer: ArrayBuffer | null;
  }>({
    ready: !(isHost && isCustomFrame),
    error: false,
    config: null,
    pngBuffer: null,
  });

  useEffect(() => {
    if (!isValid || !isHost || !isCustomFrame) return;
    let cancelled = false;

    const load = async () => {
      try {
        const raw = sessionStorage.getItem(`kphoto-frame-${token}`);
        if (!raw) {
          if (!cancelled) setLoadedFrame({ ready: true, error: true, config: null, pngBuffer: null });
          return;
        }
        const parsed = JSON.parse(raw) as CustomFrameData;
        const res = await fetch(parsed.pngDataUrl);
        const pngBuffer = await res.arrayBuffer();
        if (!cancelled) {
          setLoadedFrame({
            ready: true,
            error: false,
            config: {
              hasFrame: true,
              holes: parsed.holes,
              slots: parsed.holes.length,
            },
            pngBuffer,
          });
        }
      } catch {
        if (!cancelled) setLoadedFrame({ ready: true, error: true, config: null, pngBuffer: null });
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [isValid, isHost, isCustomFrame, token]);

  if (!isValid) {
    return (
      <div className="app-shell">
        <header className="site-header">
          <div className="container header-inner">
            <Link href="/" className="brand-link" aria-label="Kembali ke beranda KPhoto">
              <KPhotoLogoMark size={30} />
              <span className="brand-name">KPhoto</span>
            </Link>
          </div>
        </header>
        <main className="room-shell">
          <div className="container">
            <section className="room-status-card" aria-labelledby="invalid-token-title">
              <h1 id="invalid-token-title" className="section-title">Token Room Tidak Valid</h1>
              <p className="section-subtitle">
                Token <code>{token}</code> tidak sesuai format 6 karakter KPhoto (tanpa huruf O, I, L dan angka 0, 1).
              </p>
              <div className="hero-ctas" style={{ marginTop: 20 }}>
                <Link href="/create" className="btn btn-primary">Buat Room Baru</Link>
                <Link href="/" className="btn btn-secondary">Kembali ke Beranda</Link>
              </div>
            </section>
          </div>
        </main>
      </div>
    );
  }

  if (!loadedFrame.ready) {
    return (
      <div className="container" style={{ padding: '48px 24px' }}>
        Memuat frame PNG custom…
      </div>
    );
  }

  if (loadedFrame.error) {
    return (
      <div className="app-shell">
        <header className="site-header">
          <div className="container header-inner">
            <Link href="/" className="brand-link" aria-label="Kembali ke beranda KPhoto">
              <KPhotoLogoMark size={30} />
              <span className="brand-name">KPhoto</span>
            </Link>
          </div>
        </header>
        <main className="room-shell">
          <div className="container">
            <section className="room-status-card">
              <h1 className="section-title">Frame PNG Tidak Ditemukan</h1>
              <p className="section-subtitle">
                Data frame PNG custom tidak ditemukan pada sesi browser ini. Silakan buat room ulang dan unggah frame kembali.
              </p>
              <div className="hero-ctas" style={{ marginTop: 20 }}>
                <Link href="/create" className="btn btn-primary">Buat Room Baru</Link>
              </div>
            </section>
          </div>
        </main>
      </div>
    );
  }

  return (
    <ActiveRoomView
      token={token}
      isHost={isHost}
      initialMode={initialMode}
      initialFilter={isCustomFrame ? 'original' : template.filter}
      initialConfig={loadedFrame.config ?? { templateId: template.id, hasFrame: false, slots }}
      initialFramePng={loadedFrame.pngBuffer}
    />
  );
}
