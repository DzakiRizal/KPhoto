'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  KPhotoLogoMark,
  MenuIcon,
} from './Icons';
import { JoinRoomModal } from './JoinRoomModal';
import { PhotoStripMockup } from './PhotoStripMockup';
import { FAQ_ITEMS, STRIP_TEMPLATES, StripTemplate } from '../data/templates';

const CATEGORIES = ['Semua', 'Klasik', 'Editorial', 'Acara', 'Film'] as const;

export function LandingPage() {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<(typeof CATEGORIES)[number]>('Semua');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [joinModalOpen, setJoinModalOpen] = useState<boolean>(false);

  const carouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleSelectTemplate = (template: StripTemplate) => {
    router.push(`/create?template=${encodeURIComponent(template.id)}`);
  };

  const scrollCarousel = (direction: 'prev' | 'next') => {
    if (!carouselRef.current) return;
    const amount = direction === 'next' ? 320 : -320;
    carouselRef.current.scrollBy({ left: amount, behavior: 'smooth' });
  };

  const filteredTemplates =
    activeCategory === 'Semua'
      ? STRIP_TEMPLATES
      : STRIP_TEMPLATES.filter((t) => t.category === activeCategory);

  const heroTemplates = [
    STRIP_TEMPLATES[0],
    STRIP_TEMPLATES[2],
    STRIP_TEMPLATES[3],
    STRIP_TEMPLATES[1],
  ];

  const openJoinFromMobile = () => {
    setMobileMenuOpen(false);
    setJoinModalOpen(true);
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Langsung ke konten utama
      </a>
      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="brand-link" aria-label="KPhoto Beranda">
            <KPhotoLogoMark size={30} />
            <span className="brand-name">KPhoto</span>
          </a>

          <nav className="desktop-nav" aria-label="Navigasi utama">
            <a href="#templat" className="nav-link">
              Templat
            </a>
            <a href="#format" className="nav-link">
              Format Strip
            </a>
            <a href="#cara-pakai" className="nav-link">
              Cara Pakai
            </a>
            <a href="#faq" className="nav-link">
              FAQ
            </a>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary header-cta"
              onClick={() => setJoinModalOpen(true)}
            >
              Gabung Room
            </button>
            <Link href="/create" className="btn btn-primary header-cta">
              Buat Room
            </Link>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            >
              {mobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav id="mobile-nav-drawer" className="mobile-nav" aria-label="Navigasi seluler">
            <a href="#templat" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
              Templat
            </a>
            <a href="#format" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
              Format Strip
            </a>
            <a href="#cara-pakai" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
              Cara Pakai
            </a>
            <a href="#faq" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
              FAQ
            </a>
            <div className="mobile-nav-actions">
              <Link
                href="/create"
                className="btn btn-primary mobile-nav-cta"
                onClick={() => setMobileMenuOpen(false)}
              >
                Buat Room
              </Link>
              <button
                type="button"
                className="btn btn-secondary mobile-nav-cta"
                onClick={openJoinFromMobile}
              >
                Gabung Room
              </button>
            </div>
          </nav>
        )}
      </header>

      <main id="main-content">
        {/* Hero Section */}
        <section className="hero-section">
          <div className="container hero-grid">
            <div className="hero-copy">
              <h1 className="hero-title">Photobooth Online untuk Momen Berkesan</h1>
              <p className="hero-desc">
                Ambil strip foto langsung dari kamera laptop atau HP, sendiri maupun bersama teman
                secara live. Pilih bingkai favorit, atur filter hangat, dan unduh file PNG tanpa
                watermark.
              </p>
              <div className="hero-ctas">
                <Link href="/create" className="btn btn-primary">
                  Buat Room
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setJoinModalOpen(true)}
                >
                  Gabung Room
                </button>
              </div>
              <p className="hero-trust">
                Gratis · Tanpa akun · Diproses di browser · Tanpa watermark
              </p>
            </div>

            <div className="hero-collage" aria-label="Pratinjau templat strip KPhoto yang dapat diklik">
              <div className="collage-stage">
                {heroTemplates.map((tpl, index) => (
                  <div key={tpl.id} className={`collage-card collage-card--${index + 1}`}>
                    <PhotoStripMockup template={tpl} compact onSelect={handleSelectTemplate} />
                  </div>
                ))}
              </div>
              <p className="collage-hint">Klik salah satu strip untuk membuat room dengan templat ini</p>
            </div>
          </div>
        </section>

        {/* Template Carousel */}
        <section id="templat" className="templates-section" aria-labelledby="templat-heading">
          <div className="container">
            <div className="templates-top">
              <div>
                <h2 id="templat-heading" className="section-title">
                  Pilih Gaya Strip KPhoto
                </h2>
                <p className="section-subtitle">
                  Klik kartu templat untuk langsung membukanya di halaman Buat Room.
                </p>
              </div>
              <div className="carousel-controls">
                <button
                  type="button"
                  className="icon-circle-btn"
                  onClick={() => scrollCarousel('prev')}
                  aria-label="Geser templat ke kiri"
                >
                  <ChevronLeftIcon />
                </button>
                <button
                  type="button"
                  className="icon-circle-btn"
                  onClick={() => scrollCarousel('next')}
                  aria-label="Geser templat ke kanan"
                >
                  <ChevronRightIcon />
                </button>
              </div>
            </div>

            <div className="category-tabs" role="tablist" aria-label="Filter kategori templat">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat}
                  className={`chip-btn ${activeCategory === cat ? 'chip-btn--active' : ''}`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div ref={carouselRef} className="templates-rail">
              {filteredTemplates.map((tpl) => (
                <article key={tpl.id} className="template-card">
                  <div className="template-card__preview">
                    <PhotoStripMockup template={tpl} compact onSelect={handleSelectTemplate} />
                  </div>
                  <div className="template-card__body">
                    <div className="template-card__meta">
                      <span className="template-card__category">{tpl.category}</span>
                      <span className="template-card__layout">{tpl.layout}</span>
                    </div>
                    <h3 className="template-card__title">{tpl.name}</h3>
                    <p className="template-card__desc">{tpl.description}</p>
                    <button
                      type="button"
                      className="btn btn-secondary template-card__btn"
                      onClick={() => handleSelectTemplate(tpl)}
                    >
                      Pakai Templat
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Format Strip Showcase (Asymmetric Split) */}
        <section id="format" className="format-section" aria-labelledby="format-heading">
          <div className="container format-grid">
            <div className="format-visual">
              <div className="format-visual__strip">
                <PhotoStripMockup template={STRIP_TEMPLATES[0]} />
              </div>
              <div className="format-visual__grid">
                <PhotoStripMockup template={STRIP_TEMPLATES[2]} />
              </div>
            </div>

            <div className="format-copy">
              <h2 id="format-heading" className="section-title">
                Tata Letak Strip untuk Setiap Suasana
              </h2>
              <p className="section-subtitle">
                Dari strip vertikal 4 potret bergaya photobox klasik hingga grid 2×2 yang ringkas
                untuk dibagikan ke cerita harian.
              </p>

              <ul className="format-list">
                <li className="format-item">
                  <strong>1 × 4 Potret Klasik</strong>
                  <span>Empat pose berurutan dalam satu strip memanjang yang ikonik.</span>
                </li>
                <li className="format-item">
                  <strong>2 × 2 Grid Ringkas</strong>
                  <span>Empat bingkai seimbang, pas untuk foto berdua atau grup kecil.</span>
                </li>
                <li className="format-item">
                  <strong>1 × 3 &amp; 1 × 1 Tunggal</strong>
                  <span>Pilihan ringkas tiga potret atau satu bingkai besar dengan catatan.</span>
                </li>
              </ul>

              <div className="hero-ctas">
                <Link href="/create" className="btn btn-primary">
                  Buat Room
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setJoinModalOpen(true)}
                >
                  Gabung Room
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="cara-pakai" className="steps-section" aria-labelledby="steps-heading">
          <div className="container">
            <div className="steps-box">
              <div className="steps-header">
                <h2 id="steps-heading" className="section-title">
                  Cara Pakai KPhoto
                </h2>
                <p className="section-subtitle">
                  Tiga langkah langsung di browser tanpa instalasi aplikasi tambahan.
                </p>
              </div>

              <ol className="steps-grid">
                <li className="step-item">
                  <span className="step-num">01</span>
                  <h3 className="step-title">Pilih mode &amp; bingkai</h3>
                  <p className="step-desc">
                    Buat room untuk 1, 2, atau 4 orang lalu tentukan templat strip yang sesuai.
                  </p>
                </li>
                <li className="step-item">
                  <span className="step-num">02</span>
                  <h3 className="step-title">Ambil foto bersama</h3>
                  <p className="step-desc">
                    Bagikan token 6 karakter ke teman, lihat kamera secara live, dan ikuti countdown.
                  </p>
                </li>
                <li className="step-item">
                  <span className="step-num">03</span>
                  <h3 className="step-title">Atur filter &amp; unduh PNG</h3>
                  <p className="step-desc">
                    Gabungkan foto ke dalam strip bersih tanpa watermark dan unduh langsung sebagai PNG.
                  </p>
                </li>
              </ol>

              <div className="steps-cta-wrap hero-ctas" style={{ justifyContent: 'center' }}>
                <Link href="/create" className="btn btn-primary">
                  Buat Room
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setJoinModalOpen(true)}
                >
                  Gabung Room
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="faq-section" aria-labelledby="faq-heading">
          <div className="container faq-grid">
            <div className="faq-intro">
              <h2 id="faq-heading" className="section-title">
                Pertanyaan seputar KPhoto
              </h2>
              <p className="section-subtitle">
                Informasi singkat mengenai privasi kamera, format hasil unduhan, dan cara kerja
                studio di browser.
              </p>
            </div>

            <div className="faq-list">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.q} className={`faq-item ${isOpen ? 'faq-item--open' : ''}`}>
                    <button
                      type="button"
                      className="faq-trigger"
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${idx}`}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    >
                      <span>{item.q}</span>
                      <span className="faq-plus" aria-hidden="true">
                        {isOpen ? '−' : '+'}
                      </span>
                    </button>
                    {isOpen && (
                      <div id={`faq-panel-${idx}`} className="faq-panel">
                        <p>{item.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <a href="#top" className="brand-link">
              <KPhotoLogoMark size={26} />
              <span className="brand-name">KPhoto</span>
            </a>
            <p className="footer-tagline">
              Studio photobooth web yang ringkas untuk mengabadikan momen langsung dari browser.
            </p>
          </div>

          <nav className="footer-nav" aria-label="Tautan bagian halaman">
            <a href="#templat" className="footer-link">
              Templat
            </a>
            <a href="#format" className="footer-link">
              Format Strip
            </a>
            <a href="#cara-pakai" className="footer-link">
              Cara Pakai
            </a>
            <a href="#faq" className="footer-link">
              FAQ
            </a>
          </nav>

          <p className="footer-copy">
            © {new Date().getFullYear()} KPhoto. Seluruh proses foto berjalan lokal di perangkat Anda.
          </p>
        </div>
      </footer>

      <JoinRoomModal open={joinModalOpen} onClose={() => setJoinModalOpen(false)} />
    </div>
  );
}
