import React, { memo, useState, useEffect } from 'react';

export interface CrystalBackdropProps {
  src?: string;
  srcClassName?: string;
  mousePosition?: { x: number; y: number };
  children?: React.ReactNode;
}

function NotebookBackdropComponent({
  src,
  srcClassName = '',
  children,
}: CrystalBackdropProps) {
  const [imgSrc, setImgSrc] = useState<string | undefined>(src);

  useEffect(() => {
    setImgSrc(src);
  }, [src]);

  return (
    <div className="absolute inset-0 -z-0 pointer-events-none overflow-hidden select-none bg-[var(--color-coffee-dark)]">
      {/* Lapisan 1: Art Latar Gambar Asli dengan Fallback Aman */}
      {imgSrc && (
        <img
          src={imgSrc}
          alt=""
          className={`absolute inset-0 w-full h-full object-cover ${srcClassName}`}
          loading="eager"
          decoding="async"
          onError={() => {
            // Jika gambar 404/broken, fallback ke latar kampus yang valid agar tidak broken image
            if (imgSrc !== '/assets/bg/bg_college_time.webp') {
              setImgSrc('/assets/bg/bg_college_time.webp');
            } else {
              setImgSrc(undefined);
            }
          }}
        />
      )}

      {/* Lapisan 2: Flat Warm Earth Scrim (Memberikan kejelasan dan keterbacaan teks tanpa blur) */}
      <div className="absolute inset-0 bg-[var(--color-coffee-dark)]/35 pointer-events-none" />

      {/* Optional custom children */}
      {children}
    </div>
  );
}

export const CrystalBackdrop = memo(NotebookBackdropComponent);
export const NotebookBackdrop = CrystalBackdrop;
