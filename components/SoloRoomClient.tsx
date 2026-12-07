'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { STRIP_TEMPLATES } from '../data/templates';
import { ChevronLeftIcon, KPhotoLogoMark } from './Icons';
import { StudioSection } from './StudioSection';

export function SoloRoomClient() {
  const searchParams = useSearchParams();
  const templateParam = searchParams.get('template');
  const activeTemplate =
    STRIP_TEMPLATES.find((t) => t.id === templateParam) ?? STRIP_TEMPLATES[0];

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
        <StudioSection activeTemplate={activeTemplate} />
      </main>
    </div>
  );
}
