import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CreateRoomClient } from '../../components/CreateRoomClient';

export const metadata: Metadata = {
  title: 'Buat Room — KPhoto',
  description: 'Pilih mode 1, 2, atau 4 orang dan templat strip untuk memulai sesi KPhoto.',
};

export default function CreatePage() {
  return (
    <Suspense fallback={<div className="container" style={{ padding: '48px 24px' }}>Memuat pilihan room…</div>}>
      <CreateRoomClient />
    </Suspense>
  );
}
