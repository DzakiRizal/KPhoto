import React from 'react';
import { FILTER_OPTIONS, StripTemplate } from '../data/templates';

interface PhotoStripMockupProps {
  template: StripTemplate;
  compact?: boolean;
  onSelect?: (template: StripTemplate) => void;
  className?: string;
}

const SCENE_PALETTES = [
  { sky: '#E9DFD1', hill: '#C57B57', sun: '#F3D27A', accent: '#1F4E46' },
  { sky: '#DCE7E4', hill: '#1F4E46', sun: '#F6E3B4', accent: '#BD3F2E' },
  { sky: '#F4E5DC', hill: '#BD3F2E', sun: '#FAF7F2', accent: '#1C1917' },
  { sky: '#ECE6DC', hill: '#57534E', sun: '#E09F5A', accent: '#1F4E46' },
];

export const PhotoStripMockup: React.FC<PhotoStripMockupProps> = ({
  template,
  compact = false,
  onSelect,
  className = '',
}) => {
  const slotCount = template.layout === '1x4' ? 4 : template.layout === '1x3' ? 3 : template.layout === '2x2' ? 4 : 1;
  const isGrid = template.layout === '2x2';
  const filterObj = FILTER_OPTIONS.find((f) => f.id === template.filter);
  const cssFilter = filterObj?.cssFilter ?? 'none';

  const patternClass =
    template.pattern === 'dots'
      ? 'pattern-dots'
      : template.pattern === 'stripes'
        ? 'pattern-stripes'
        : template.pattern === 'grid'
          ? 'pattern-grid'
          : '';

  const content = (
    <div
      className={`strip-mockup ${patternClass} ${compact ? 'strip-mockup--compact' : ''} ${className}`}
      style={{
        backgroundColor: template.frameBg,
        color: template.frameText,
      }}
    >
      <div
        className={`strip-mockup__slots ${isGrid ? 'strip-mockup__slots--grid' : ''} ${
          template.layout === '1x1' ? 'strip-mockup__slots--single' : ''
        }`}
        style={{ filter: cssFilter }}
      >
        {Array.from({ length: slotCount }).map((_, idx) => {
          const palette = SCENE_PALETTES[idx % SCENE_PALETTES.length];
          return (
            <div key={idx} className="strip-mockup__frame" style={{ backgroundColor: palette.sky }}>
              <svg
                viewBox="0 0 120 90"
                className="strip-mockup__art"
                aria-hidden="true"
                preserveAspectRatio="xMidYMid slice"
              >
                <rect width="120" height="90" fill={palette.sky} />
                <circle cx={28 + idx * 14} cy={26 + (idx % 2) * 8} r="12" fill={palette.sun} />
                <path
                  d={
                    idx % 2 === 0
                      ? 'M0 72 Q35 45 72 64 T120 56 L120 90 L0 90 Z'
                      : 'M0 64 Q45 50 85 68 T120 52 L120 90 L0 90 Z'
                  }
                  fill={palette.hill}
                />
                <circle cx="88" cy="48" r="10" fill={palette.accent} opacity="0.22" />
              </svg>
            </div>
          );
        })}
      </div>
      <div className="strip-mockup__footer">
        <span className="strip-mockup__dot" style={{ backgroundColor: template.accentDot }} aria-hidden="true" />
        <span className="strip-mockup__caption">{template.caption}</span>
      </div>
    </div>
  );

  if (onSelect) {
    return (
      <button
        type="button"
        className="strip-mockup-btn"
        onClick={() => onSelect(template)}
        aria-label={`Pilih templat ${template.name} (${template.layout})`}
      >
        {content}
      </button>
    );
  }

  return content;
};
