import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SoloRoomClient } from '../../../components/SoloRoomClient';

export const metadata: Metadata = {
  title: 'Mode Solo — KPhoto',
  description: 'Studio photobooth 1 orang KPhoto langsung di browser tanpa watermark.',
};

export default function SoloRoomPage() {
  return (
    <Suspense fallback={<div className="container" style={{ padding: '48px 24px' }}>Memuat studio solo…</div>}>
      <SoloRoomClient />
    </Suspense>
  );
}
