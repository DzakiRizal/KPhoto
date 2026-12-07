'use client';

import { RoomMode } from '../lib/protocol';

interface RoundThumbnailsProps {
  totalRounds: number;
  peers: string[];
  mode: RoomMode;
  shotsByRound: Record<number, Record<string, string>>;
  activeRound: number | null;
  onRetakeRound?: (roundIdx: number) => void;
  retakeDisabled?: boolean;
}

export function RoundThumbnails({
  totalRounds,
  peers,
  mode,
  shotsByRound,
  activeRound,
  onRetakeRound,
  retakeDisabled = false,
}: RoundThumbnailsProps) {
  const gridClass =
    mode === 4
      ? 'round-thumb__grid--4'
      : mode === 2
        ? 'round-thumb__grid--2'
        : 'round-thumb__grid--1';

  return (
    <section className="rounds-strip" aria-label="Hasil foto tiap ronde">
      {Array.from({ length: totalRounds }).map((_, roundIdx) => {
        const roundShots = shotsByRound[roundIdx] ?? {};
        const hasAnyShot = Object.keys(roundShots).length > 0;
        const isCurrent = activeRound === roundIdx;

        return (
          <div
            key={roundIdx}
            className={`round-thumb ${isCurrent ? 'round-thumb--active' : ''}`}
          >
            <div className={`round-thumb__grid ${gridClass}`}>
              {Array.from({ length: mode }).map((__, slotIdx) => {
                const peerId = peers[slotIdx];
                const url = peerId ? roundShots[peerId] : undefined;
                return (
                  <div key={slotIdx} className="round-thumb__cell">
                    {url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={url}
                        alt={`Foto ronde ${roundIdx + 1} peserta ${slotIdx + 1}`}
                        className="round-thumb__img"
                      />
                    ) : (
                      <span className="round-thumb__empty">
                        {hasAnyShot ? '-' : roundIdx + 1}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="round-thumb__footer">
              <span className="round-thumb__caption">Foto {roundIdx + 1}</span>
              {onRetakeRound && hasAnyShot && (
                <button
                  type="button"
                  className="round-thumb__retake"
                  disabled={retakeDisabled}
                  aria-label={`Foto ulang Foto ${roundIdx + 1}`}
                  onClick={() => onRetakeRound(roundIdx)}
                >
                  Ulangi
                </button>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
