import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RoomClient } from '../../../components/RoomClient';

export const metadata: Metadata = {
  title: 'Room Photo Booth — KPhoto',
  description: 'Bergabung atau mulai sesi photobooth multi-peserta KPhoto.',
};

interface RoomPageProps {
  params: Promise<{ token: string }>;
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { token } = await params;
  const normalizedToken = decodeURIComponent(token).toUpperCase();

  return (
    <Suspense fallback={<div className="container" style={{ padding: '48px 24px' }}>Memuat room…</div>}>
      <RoomClient token={normalizedToken} />
    </Suspense>
  );
}
