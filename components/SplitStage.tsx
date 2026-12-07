'use client';

import { useEffect, useRef } from 'react';
import { RoomMode } from '../lib/protocol';

export interface StageSlot {
  id: string;
  label: string;
  stream: MediaStream | null;
  isLocal: boolean;
  empty?: boolean;
  cameraUnavailable?: boolean;
}

interface SplitStageProps {
  mode: RoomMode;
  slots: StageSlot[];
  filterCss?: string;
  countdown?: number | null;
  flashActive?: boolean;
  localVideoRef?: React.RefObject<HTMLVideoElement | null>;
}

function VideoTile({
  slot,
  filterCss,
  localVideoRef,
}: {
  slot: StageSlot;
  filterCss: string;
  localVideoRef?: React.RefObject<HTMLVideoElement | null>;
}) {
  const internalRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = internalRef.current;
    if (!video) return;
    if (slot.stream) {
      if (video.srcObject !== slot.stream) {
        video.srcObject = slot.stream;
      }
      void video.play().catch(() => {
        // Ignore autoplay rejection; playsInline + muted handles most browsers
      });
    } else {
      video.srcObject = null;
    }
  }, [slot.stream]);

  const setRefs = (el: HTMLVideoElement | null) => {
    internalRef.current = el;
    if (slot.isLocal && localVideoRef) {
      localVideoRef.current = el;
    }
  };

  return (
    <div className={`split-tile ${slot.empty ? 'split-tile--empty' : ''}`}>
      {slot.stream ? (
        <video
          ref={setRefs}
          autoPlay
          playsInline
          muted
          className={`split-tile__video ${slot.isLocal ? 'split-tile__video--local' : ''}`}
          style={slot.isLocal ? { filter: filterCss } : undefined}
        />
      ) : (
        <div className="split-tile__placeholder">
          <span>
            {slot.empty
              ? 'Menunggu peserta…'
              : slot.cameraUnavailable
                ? 'Kamera tidak aktif'
                : 'Menghubungkan kamera…'}
          </span>
        </div>
      )}

      <span className="split-tile__label">{slot.label}</span>
    </div>
  );
}

export function SplitStage({
  mode,
  slots,
  filterCss = 'none',
  countdown = null,
  flashActive = false,
  localVideoRef,
}: SplitStageProps) {
  const gridClass =
    mode === 4
      ? 'split-stage__grid--4'
      : mode === 2
        ? 'split-stage__grid--2'
        : 'split-stage__grid--1';

  return (
    <div className="split-stage">
      <div className={`split-stage__grid ${gridClass}`}>
        {slots.slice(0, mode).map((slot) => (
          <VideoTile
            key={slot.id}
            slot={slot}
            filterCss={filterCss}
            localVideoRef={localVideoRef}
          />
        ))}
      </div>

      {countdown !== null && (
        <div className="split-stage__countdown" aria-live="assertive">
          <span>{countdown}</span>
        </div>
      )}

      {flashActive && <div className="split-stage__flash" aria-hidden="true" />}
    </div>
  );
}
