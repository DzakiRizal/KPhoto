'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CameraIcon, CloseIcon } from './Icons';
import { isValidRoomToken, normalizeRoomToken } from '../lib/roomToken';

interface JoinRoomModalProps {
  open: boolean;
  onClose: () => void;
}

export function JoinRoomModal({ open, onClose }: JoinRoomModalProps) {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleChange = (raw: string) => {
    const normalized = normalizeRoomToken(raw);
    setToken(normalized);
    if (error) setError('');
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (token.length !== 6) {
      setError('Masukkan 6 karakter token room.');
      return;
    }
    if (!isValidRoomToken(token)) {
      setError('Format token tidak valid. Hindari huruf O, I, L dan angka 0, 1.');
      return;
    }
    onClose();
    router.push(`/room/${token}`);
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="join-room-title"
        aria-describedby="join-room-desc"
      >
        <div className="modal-header">
          <h2 id="join-room-title" className="modal-title">
            Gabung Room
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Tutup dialog gabung room"
          >
            <CloseIcon />
          </button>
        </div>

        <p id="join-room-desc" className="modal-desc">
          Masukkan 6 karakter token room yang dibagikan oleh temanmu.
        </p>

        <form onSubmit={handleSubmit} className="join-form" noValidate>
          <label htmlFor="room-token-input" className="sr-only">
            Token room 6 karakter
          </label>
          <input
            ref={inputRef}
            id="room-token-input"
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={6}
            value={token}
            onChange={(e) => handleChange(e.target.value)}
            placeholder="MIS. K7P4M9"
            className={`token-input ${error ? 'token-input--error' : ''}`}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'join-room-error' : undefined}
          />

          {error && (
            <p id="join-room-error" className="form-error" role="alert">
              {error}
            </p>
          )}

          <div className="camera-notice" role="note">
            <CameraIcon size={18} />
            <p>
              Setelah masuk room, browser akan meminta izin akses kamera perangkat Anda untuk tampil
              secara live bersama peserta lain.
            </p>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary">
              Masuk Room
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
