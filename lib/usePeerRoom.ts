'use client';

import type { DataConnection, MediaConnection, Peer as PeerType } from 'peerjs';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Msg, RoomConfig, RoomMode, parseMsg } from './protocol';
import { generateRoomToken } from './roomToken';

export type PeerRoomStatus = 'initializing' | 'connecting' | 'connected' | 'error' | 'left';

interface UsePeerRoomOptions {
  token: string;
  isHost: boolean;
  initialMode: RoomMode;
  initialConfig: RoomConfig;
  initialFramePng?: ArrayBuffer | null;
  onTokenChange?: (newToken: string) => void;
  onMessage?: (msg: Msg, fromPeerId: string) => void;
}

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];

async function fetchIceServers(): Promise<RTCIceServer[]> {
  try {
    const res = await fetch('/api/turn', { cache: 'no-store' });
    if (!res.ok) return DEFAULT_ICE_SERVERS;
    const data = (await res.json()) as { iceServers?: RTCIceServer[] };
    if (Array.isArray(data.iceServers) && data.iceServers.length > 0) {
      return data.iceServers;
    }
  } catch {
    // Fallback to public STUN when /api/turn cannot be reached
  }
  return DEFAULT_ICE_SERVERS;
}

export function usePeerRoom({
  token,
  isHost,
  initialMode,
  initialConfig,
  initialFramePng = null,
  onTokenChange,
  onMessage,
}: UsePeerRoomOptions) {
  const [myId, setMyId] = useState<string>('');
  const [peers, setPeers] = useState<string[]>([]);
  const [mode, setMode] = useState<RoomMode>(initialMode);
  const [roomConfig, setRoomConfig] = useState<RoomConfig>(initialConfig);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(() => new Map());
  const [status, setStatus] = useState<PeerRoomStatus>('initializing');
  const [error, setError] = useState<string>('');
  const [cameraError, setCameraError] = useState<string>('');

  const peerRef = useRef<PeerType | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const dataConnsRef = useRef<Map<string, DataConnection>>(new Map());
  const mediaConnsRef = useRef<Map<string, MediaConnection>>(new Map());
  const remoteStreamsRef = useRef<Map<string, MediaStream>>(new Map());
  const peersRef = useRef<string[]>([]);
  const modeRef = useRef<RoomMode>(initialMode);
  const configRef = useRef<RoomConfig>(initialConfig);
  const framePngRef = useRef<ArrayBuffer | null>(initialFramePng);
  const destroyedRef = useRef<boolean>(false);
  const terminalErrorRef = useRef<boolean>(false);
  const sessionLockedRef = useRef<boolean>(false);

  const lockSession = useCallback(() => {
    sessionLockedRef.current = true;
  }, []);

  const onMessageRef = useRef(onMessage);
  const onTokenChangeRef = useRef(onTokenChange);

  useEffect(() => {
    onMessageRef.current = onMessage;
    onTokenChangeRef.current = onTokenChange;
    framePngRef.current = initialFramePng;
  }, [onMessage, onTokenChange, initialFramePng]);

  const cleanupAll = useCallback(() => {
    destroyedRef.current = true;
    dataConnsRef.current.forEach((conn) => {
      try {
        conn.close();
      } catch {
        // ignore close error during cleanup
      }
    });
    dataConnsRef.current.clear();

    mediaConnsRef.current.forEach((call) => {
      try {
        call.close();
      } catch {
        // ignore close error during cleanup
      }
    });
    mediaConnsRef.current.clear();
    remoteStreamsRef.current.clear();
    setRemoteStreams(new Map());

    if (peerRef.current) {
      try {
        peerRef.current.destroy();
      } catch {
        // ignore destroy error
      }
      peerRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }
  }, []);

  const leave = useCallback(() => {
    cleanupAll();
    setStatus('left');
  }, [cleanupAll]);

  const send = useCallback((peerId: string, msg: Msg) => {
    const conn = dataConnsRef.current.get(peerId);
    if (conn && conn.open) {
      conn.send(msg);
    }
  }, []);

  const broadcast = useCallback((msg: Msg) => {
    dataConnsRef.current.forEach((conn) => {
      if (conn.open) {
        conn.send(msg);
      }
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    destroyedRef.current = false;
    terminalErrorRef.current = false;
    modeRef.current = initialMode;
    configRef.current = initialConfig;

    const attachMediaCall = (call: MediaConnection) => {
      const remotePeerId = call.peer;
      mediaConnsRef.current.set(remotePeerId, call);

      call.on('stream', (stream) => {
        if (cancelled) return;
        remoteStreamsRef.current.set(remotePeerId, stream);
        setRemoteStreams(new Map(remoteStreamsRef.current));
      });

      const handleMediaClose = () => {
        mediaConnsRef.current.delete(remotePeerId);
        if (remoteStreamsRef.current.delete(remotePeerId)) {
          setRemoteStreams(new Map(remoteStreamsRef.current));
        }
      };

      call.on('close', handleMediaClose);
      call.on('error', handleMediaClose);
    };

    const callPeerIfNeeded = (peer: PeerType, myPeerId: string, remotePeerId: string) => {
      if (!localStreamRef.current) return;
      if (myPeerId >= remotePeerId) return;
      if (mediaConnsRef.current.has(remotePeerId)) return;
      const call = peer.call(remotePeerId, localStreamRef.current);
      if (call) {
        attachMediaCall(call);
      }
    };

    const setupDataConnection = (
      peer: PeerType,
      myPeerId: string,
      conn: DataConnection,
      currentToken: string
    ) => {
      const remotePeerId = conn.peer;
      dataConnsRef.current.set(remotePeerId, conn);

      conn.on('open', () => {
        if (cancelled) return;
        if (!isHost && remotePeerId === `kphoto-${currentToken}`) {
          conn.send({ t: 'hello', name: 'Peserta' } satisfies Msg);
          setStatus('connected');
        }
      });

      conn.on('data', (raw) => {
        if (cancelled) return;
        const msg = parseMsg(raw);
        if (!msg) return;

        if (isHost && msg.t === 'hello') {
          const existing = peersRef.current;
          if (!existing.includes(remotePeerId)) {
            if (sessionLockedRef.current) {
              conn.send({
                t: 'error',
                code: 'session-started',
                message: 'Sesi foto sudah dimulai.',
              } satisfies Msg);
              window.setTimeout(() => conn.close(), 250);
              return;
            }
            if (existing.length >= modeRef.current) {
              conn.send({
                t: 'error',
                code: 'room-full',
                message: 'Room sudah penuh.',
              } satisfies Msg);
              window.setTimeout(() => conn.close(), 250);
              return;
            }
            const nextPeers = [...existing, remotePeerId];
            peersRef.current = nextPeers;
            setPeers(nextPeers);

            const rosterMsg: Msg = {
              t: 'roster',
              peers: nextPeers,
              mode: modeRef.current,
            };
            const configMsg: Msg = { t: 'config', ...configRef.current };
            dataConnsRef.current.forEach((c) => {
              if (c.open) {
                c.send(rosterMsg);
                c.send(configMsg);
              }
            });
            if (configRef.current.hasFrame && framePngRef.current && conn.open) {
              conn.send({ t: 'frame', png: framePngRef.current } satisfies Msg);
            }
          }
          callPeerIfNeeded(peer, myPeerId, remotePeerId);
        }

        if (!isHost && msg.t === 'error') {
          terminalErrorRef.current = true;
          setError(msg.message);
          setStatus('error');
          cleanupAll();
          return;
        }

        if (!isHost && msg.t === 'roster') {
          peersRef.current = msg.peers;
          modeRef.current = msg.mode;
          setPeers(msg.peers);
          setMode(msg.mode);

          msg.peers.forEach((otherId) => {
            if (otherId === myPeerId) return;
            if (myPeerId < otherId) {
              if (!dataConnsRef.current.has(otherId)) {
                const meshConn = peer.connect(otherId, { serialization: 'binary' });
                setupDataConnection(peer, myPeerId, meshConn, currentToken);
              }
              callPeerIfNeeded(peer, myPeerId, otherId);
            }
          });
        }

        if (!isHost && msg.t === 'config') {
          const nextConfig: RoomConfig = {
            templateId: msg.templateId,
            hasFrame: msg.hasFrame,
            holes: msg.holes,
            slots: msg.slots,
          };
          configRef.current = nextConfig;
          setRoomConfig(nextConfig);
        }

        onMessageRef.current?.(msg, remotePeerId);
      });

      const handleClose = () => {
        if (cancelled) return;
        dataConnsRef.current.delete(remotePeerId);
        const call = mediaConnsRef.current.get(remotePeerId);
        if (call) {
          call.close();
          mediaConnsRef.current.delete(remotePeerId);
        }
        if (remoteStreamsRef.current.delete(remotePeerId)) {
          setRemoteStreams(new Map(remoteStreamsRef.current));
        }

        if (isHost) {
          const nextPeers = peersRef.current.filter((id) => id !== remotePeerId);
          if (nextPeers.length !== peersRef.current.length) {
            peersRef.current = nextPeers;
            setPeers(nextPeers);
            const rosterMsg: Msg = {
              t: 'roster',
              peers: nextPeers,
              mode: modeRef.current,
            };
            dataConnsRef.current.forEach((c) => {
              if (c.open) c.send(rosterMsg);
            });
          }
        } else if (remotePeerId === `kphoto-${currentToken}` && !terminalErrorRef.current) {
          terminalErrorRef.current = true;
          setError('Pembuat room keluar atau koneksi ke host terputus.');
          setStatus('error');
        }
      };

      conn.on('close', handleClose);
      conn.on('error', handleClose);
    };

    const start = async () => {
      setStatus('initializing');
      setError('');
      setCameraError('');

      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } },
            audio: false,
          });
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          localStreamRef.current = stream;
          setLocalStream(stream);
        } catch {
          if (!cancelled) {
            setCameraError(
              'Izin kamera ditolak atau kamera tidak ditemukan. Izinkan akses kamera di browser lalu muat ulang.'
            );
          }
        }
      } else {
        setCameraError('Browser ini tidak mendukung akses kamera langsung.');
      }

      const iceServers = await fetchIceServers();
      if (cancelled) return;

      const { default: Peer } = await import('peerjs');
      if (cancelled) return;

      let activeToken = token;
      let idRetries = 0;

      const initPeer = () => {
        if (cancelled) return;
        setStatus('connecting');

        const peer = isHost
          ? new Peer(`kphoto-${activeToken}`, { config: { iceServers } })
          : new Peer({ config: { iceServers } });

        peerRef.current = peer;

        peer.on('open', (id) => {
          if (cancelled) {
            peer.destroy();
            return;
          }
          setMyId(id);

          if (isHost) {
            peersRef.current = [id];
            setPeers([id]);
            setStatus('connected');
          } else {
            const hostConn = peer.connect(`kphoto-${activeToken}`, { serialization: 'binary' });
            setupDataConnection(peer, id, hostConn, activeToken);
          }
        });

        peer.on('connection', (conn) => {
          if (cancelled) {
            conn.close();
            return;
          }
          setupDataConnection(peer, peer.id, conn, activeToken);
        });

        peer.on('call', (call) => {
          if (cancelled) {
            call.close();
            return;
          }
          if (localStreamRef.current) {
            call.answer(localStreamRef.current);
          } else {
            call.answer();
          }
          attachMediaCall(call);
        });

        peer.on('disconnected', () => {
          if (!cancelled && !destroyedRef.current && !terminalErrorRef.current) {
            try {
              peer.reconnect();
            } catch {
              // ignore reconnect errors
            }
          }
        });

        peer.on('error', (err) => {
          if (cancelled) return;
          if (isHost && err.type === 'unavailable-id' && idRetries < 3) {
            idRetries += 1;
            activeToken = generateRoomToken();
            onTokenChangeRef.current?.(activeToken);
            peer.destroy();
            initPeer();
            return;
          }

          terminalErrorRef.current = true;
          if (err.type === 'peer-unavailable') {
            setError('Room dengan token tersebut tidak ditemukan atau sudah ditutup.');
          } else if (err.type === 'unavailable-id') {
            setError('Token room sedang dipakai. Silakan buat room baru.');
          } else {
            setError('Koneksi room terputus atau gagal terhubung ke server signaling.');
          }
          setStatus('error');
        });
      };

      initPeer();
    };

    void start();

    return () => {
      cancelled = true;
      cleanupAll();
    };
    // We intentionally initialize once per token/isHost change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, isHost]);

  return {
    myId,
    peers,
    mode,
    roomConfig,
    localStream,
    remoteStreams,
    status,
    error,
    cameraError,
    send,
    broadcast,
    leave,
    lockSession,
  };
}
