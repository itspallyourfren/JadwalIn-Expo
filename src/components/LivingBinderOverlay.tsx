// src/components/LivingBinderOverlay.tsx - Progressive Living Binder Sheet & Rasheed AI Circuit Overlay
import React from 'react';
import { motion } from 'framer-motion';

export interface LivingBinderOverlayProps {
  progressPct: number;
  understanding: number;
  variant?: 'manual' | 'ai';
}

export const LivingBinderOverlay: React.FC<LivingBinderOverlayProps> = ({
  progressPct,
  understanding,
  variant = 'manual',
}) => {
  const isFullMasterpiece = progressPct >= 100 && understanding >= 85;

  if (variant === 'ai') {
    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl">
        {/* Tepi Sirkuit Vertikal Kiri yang Mengisi Sesuai Progres AI */}
        <div className="absolute left-0 top-3 bottom-3 w-1.5 bg-[#BAE6FD]/50 rounded-r-full overflow-hidden">
          <motion.div
            className="w-full rounded-r-full"
            initial={false}
            animate={{
              height: `${Math.max(4, progressPct)}%`,
              backgroundColor: progressPct >= 100 ? '#059669' : '#0284C7',
            }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          />
        </div>

        {/* Corner Tech Brackets di Sudut Kanan yang Muncul Seiring Pemahaman AI Naik */}
        <motion.div
          initial={false}
          animate={{ opacity: understanding >= 35 ? 1 : 0.25 }}
          transition={{ duration: 0.4 }}
          className="absolute top-1.5 right-1.5 w-3.5 h-3.5 border-t-2 border-r-2 border-[#0284C7] rounded-tr-sm"
        />
        <motion.div
          initial={false}
          animate={{ opacity: understanding >= 65 ? 1 : 0 }}
          transition={{ duration: 0.4 }}
          className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[#059669] rounded-br-sm"
        />

        {/* Pita Penanda AI Optimal di Atas Kanan */}
        <motion.div
          initial={false}
          animate={{
            opacity: understanding >= 85 ? 1 : 0,
            y: understanding >= 85 ? 0 : -10,
          }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="absolute right-6 top-0 w-3.5 h-6 bg-[#0284C7] border-x border-b border-[#0369A1]"
          style={{ clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 50% 70%, 0% 100%)' }}
        />

        {/* Lencana Node AI di Area Kosong Atas Tengah */}
        <motion.div
          initial={false}
          animate={{
            opacity: progressPct >= 50 ? 0.85 : 0.2,
            scale: progressPct >= 100 ? 1.05 : 1,
          }}
          transition={{ duration: 0.4 }}
          className="absolute left-1/2 -translate-x-1/2 top-2 flex items-center gap-1.5"
        >
          <span className={`w-1.5 h-1.5 rounded-full ${progressPct >= 25 ? 'bg-[#0284C7]' : 'bg-[#BAE6FD]'}`} />
          <span className={`w-1.5 h-1.5 rounded-full ${progressPct >= 60 ? 'bg-[#0284C7]' : 'bg-[#BAE6FD]'}`} />
          <span className={`w-1.5 h-1.5 rounded-full ${progressPct >= 100 ? 'bg-emerald-600' : 'bg-[#BAE6FD]'}`} />
        </motion.div>

        {/* CPU Chip & Jalur Sirkuit Merambat Halus */}
        <svg
          viewBox="0 0 360 124"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full"
        >
          <motion.path
            d="M 14 114 L 180 114 L 194 102 L 288 102"
            fill="none"
            stroke={progressPct >= 100 ? '#059669' : '#0284C7'}
            strokeWidth="2"
            strokeLinecap="round"
            initial={false}
            animate={{
              pathLength: Math.max(0.05, progressPct / 100),
              opacity: 0.24,
            }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
          <motion.path
            d="M 288 74 L 312 74 L 324 62 L 348 62"
            fill="none"
            stroke={progressPct >= 100 ? '#059669' : '#0284C7'}
            strokeWidth="1.8"
            strokeLinecap="round"
            initial={false}
            animate={{
              pathLength: progressPct >= 50 ? Math.min(1, (progressPct - 50) / 50) : 0,
              opacity: progressPct >= 50 ? 0.22 : 0,
            }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />

          <motion.g
            initial={false}
            animate={{
              opacity: understanding >= 20 ? 0.28 : 0.1,
              scale: understanding >= 65 ? 1 : 0.92,
            }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            style={{ transformOrigin: '306px 88px' }}
          >
            <path
              d="M294 72 V67 M302 72 V67 M310 72 V67 M294 103 V108 M302 103 V108 M310 103 V108 M287 80 H282 M287 88 H282 M287 96 H282 M317 80 H322 M317 88 H322 M317 96 H322"
              stroke={understanding >= 85 ? '#059669' : '#0284C7'}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <rect
              x="287"
              y="72"
              width="30"
              height="31"
              rx="4"
              fill={understanding >= 65 ? '#BAE6FD' : 'none'}
              fillOpacity="0.45"
              stroke={understanding >= 85 ? '#059669' : '#0284C7'}
              strokeWidth="1.8"
            />
            <motion.rect
              x="294"
              y="79"
              width="16"
              height="17"
              rx="2"
              fill={understanding >= 85 ? '#059669' : '#0284C7'}
              initial={false}
              animate={{ opacity: understanding >= 50 ? 0.55 : 0.12 }}
              transition={{ duration: 0.4 }}
            />
          </motion.g>
        </svg>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl">
      {/* Margin Garis Vertikal Buku Catatan (Mengisi Warna dari Atas ke Bawah Sesuai Progres) */}
      <div className="absolute top-2 bottom-2 left-[24px] w-[2px] bg-[#DC2626]/12 rounded-full overflow-hidden">
        <motion.div
          className="w-full rounded-full"
          initial={false}
          animate={{
            height: `${Math.max(0, progressPct)}%`,
            backgroundColor: progressPct >= 100 ? '#16A34A' : '#D97706',
            opacity: progressPct >= 100 ? 0.65 : 0.45,
          }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        />
      </div>

      {/* 3 Lubang Binder di Sisi Kiri yang Terisi Penuh Bertahap (33%, 66%, 100%) */}
      <div className="absolute left-1.5 top-3 bottom-3 flex flex-col justify-between">
        {[33, 66, 100].map((threshold, holeIdx) => {
          const filled = progressPct >= threshold;
          return (
            <motion.div
              key={holeIdx}
              initial={false}
              animate={{
                scale: filled ? 1.1 : 1,
                backgroundColor: isFullMasterpiece
                  ? '#FDE68A'
                  : filled
                    ? progressPct >= 100
                      ? '#BBF7D0'
                      : '#FED7AA'
                    : '#FAF6EE',
                borderColor: isFullMasterpiece
                  ? '#D97706'
                  : filled
                    ? progressPct >= 100
                      ? '#16A34A'
                      : '#D97706'
                    : '#CBB59D',
              }}
              transition={{ duration: 0.35 }}
              className="w-2.5 h-2.5 rounded-full border-2"
            />
          );
        })}
      </div>

      {/* Sticky Flags Kecil di Tepi Atas (Muncul Bertahap Seiring Pemahaman Naik) */}
      <div className="absolute right-8 top-0 flex items-start gap-1">
        <motion.div
          initial={false}
          animate={{
            opacity: understanding >= 35 ? 1 : 0,
            y: understanding >= 35 ? 0 : -8,
          }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="w-2.5 h-3.5 bg-[#FDBA74] border-x border-b border-[#EA580C]/50 rounded-b-xs"
        />
        <motion.div
          initial={false}
          animate={{
            opacity: understanding >= 65 ? 1 : 0,
            y: understanding >= 65 ? 0 : -10,
          }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="w-2.5 h-4.5 bg-[#FDE047] border-x border-b border-[#CA8A04]/50 rounded-b-xs"
        />
        <motion.div
          initial={false}
          animate={{
            opacity: understanding >= 90 ? 1 : 0,
            y: understanding >= 90 ? 0 : -12,
          }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="w-3.5 h-6 bg-[#F59E0B] border-x border-b border-[#B45309]/70 shadow-2xs"
          style={{ clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 50% 70%, 0% 100%)' }}
        />
      </div>

      {/* Corner Brass / Sudut Emas di Kanan Bawah Saat Pemahaman Tinggi (>= 80 pt) */}
      <motion.div
        initial={false}
        animate={{ opacity: understanding >= 80 ? 1 : 0, scale: understanding >= 80 ? 1 : 0.7 }}
        transition={{ duration: 0.4 }}
        className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[#D97706] rounded-br-sm"
      />

      {/* Mini Grafik Balok di Kanan (Opacity Halus agar Tidak Mengganggu Bar & Teks) */}
      <svg
        viewBox="0 0 360 124"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
      >
        <motion.g
          initial={false}
          animate={{
            opacity: progressPct >= 35 ? 0.14 : 0,
            scale: progressPct >= 35 ? 1 : 0.9,
          }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          style={{ transformOrigin: '305px 62px' }}
        >
          <rect
            x="270"
            y="38"
            width="66"
            height="44"
            rx="5"
            fill="none"
            stroke={progressPct >= 100 ? '#15803D' : '#8C6D53'}
            strokeWidth="1.6"
            strokeDasharray="4 3"
          />
          <rect
            x="280"
            y="64"
            width="9"
            height={progressPct >= 75 ? 12 : 7}
            rx="1.5"
            fill={progressPct >= 100 ? '#16A34A' : '#B45309'}
          />
          <rect
            x="295"
            y={progressPct >= 80 ? 52 : 58}
            width="9"
            height={progressPct >= 80 ? 24 : 18}
            rx="1.5"
            fill={progressPct >= 100 ? '#16A34A' : '#B45309'}
          />
          <rect
            x="310"
            y={progressPct >= 95 ? 44 : 52}
            width="9"
            height={progressPct >= 95 ? 32 : 24}
            rx="1.5"
            fill={progressPct >= 100 ? '#16A34A' : '#B45309'}
          />
        </motion.g>
      </svg>
    </div>
  );
};
