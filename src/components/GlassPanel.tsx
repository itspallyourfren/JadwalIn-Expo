import React from 'react';

export type GlassShape =
  | 'rect'
  | 'cutTR'
  | 'cutBL'
  | 'cutBoth'
  | 'parallelogram'
  | 'chevron'
  | 'hexagon'
  | 'diamond'
  | 'shard';

export interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  shape?: GlassShape;
  tone?: 'glass' | 'glass-strong' | 'glass-accent' | 'glass-primary' | 'paper';
  children?: React.ReactNode;
  innerClassName?: string;
  shadowOffset?: string;
  strokeColor?: string;
}

export const SHAPE_POINTS: Record<GlassShape, string> = {
  rect: '0,0 100,0 100,100 0,100',
  cutTR: '0,0 98,0 100,3.2 100,100 0,100',
  cutBL: '0,0 100,0 100,100 2,100 0,96.8',
  cutBoth: '0,0 98,0 100,3.2 100,100 2,100 0,96.8',
  parallelogram: '6,0 100,0 94,100 0,100',
  chevron: '0,0 90,0 100,50 90,100 0,100 6,50',
  hexagon: '25,0 75,0 100,50 75,100 25,100 0,50',
  diamond: '50,0 100,50 50,100 0,50',
  shard: '10,0 100,8 88,100 0,78',
};

export function shapeToClipPath(shape: GlassShape): string {
  const points = SHAPE_POINTS[shape];
  const polyStr = points
    .trim()
    .split(/\s+/)
    .map((coord) => {
      const [x, y] = coord.split(',');
      return `${x}% ${y}%`;
    })
    .join(', ');
  return `polygon(${polyStr})`;
}

export function GlassPanel({
  shape = 'cutBoth',
  tone = 'glass',
  className = '',
  innerClassName = '',
  shadowOffset = '',
  strokeColor,
  children,
  ...rest
}: GlassPanelProps) {
  const points = SHAPE_POINTS[shape];
  const clipPath = shapeToClipPath(shape);

  // Flat filled solid colors (School Notebook & Stationery)
  const getToneClass = () => {
    switch (tone) {
      case 'glass-strong':
        return 'bg-[var(--color-paper-warm)] text-[var(--color-ink)]';
      case 'glass-accent':
        return 'bg-[var(--color-peanut-tan)] text-[var(--color-coffee-dark)]';
      case 'glass-primary':
        return 'bg-[var(--color-coffee-roast)] text-[var(--color-paper-cream)]';
      case 'paper':
        return 'bg-[var(--color-paper-white)] text-[var(--color-ink)]';
      case 'glass':
      default:
        return 'bg-[var(--color-paper-cream)] text-[var(--color-ink)]';
    }
  };

  const defaultStroke =
    tone === 'glass-primary'
      ? 'var(--color-coffee-umber)'
      : tone === 'glass-accent'
      ? 'var(--color-coffee-umber)'
      : 'var(--color-coffee-roast)';

  return (
    <div className={`relative ${className}`} {...rest}>
      {/* Flat Paper Sheet Body */}
      <div
        className={`absolute inset-0 ${getToneClass()} pointer-events-none transition-colors duration-150 z-0`}
        style={{ clipPath }}
      />

      {/* Clean Flat Solid Edge Line */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible"
      >
        <polygon
          points={points}
          fill="none"
          stroke={strokeColor || defaultStroke}
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Content Layer (elevated above border line so popovers/tooltips never get cut through) */}
      <div className={`relative w-full h-full z-20 ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
}

// Canonical semantic alias for the new theme
export const NotebookPanel = GlassPanel;
