// src/components/FloatingNumbersFx.tsx - Anime Combat-Style Floating Action Text & Numbers
import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, BookOpen, Zap, Smile, Flame, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { useSettingsStore } from '../store/useSettingsStore';
import { localizeFloatingBadgeText } from '../engine/i18n';

export interface FloatingItem {
  id: string;
  batchId?: string;
  text: string;
  type: 'gain' | 'loss' | 'stress' | 'progress' | 'info';
  x?: number;
  y?: number;
  staggerMs?: number;
}

export interface FloatingNumbersFxProps {
  items: FloatingItem[];
  onCompleteItem?: (id: string) => void;
  onCompleteBatch?: (batchId: string) => void;
}

interface RenderBatch {
  batchId: string;
  items: FloatingItem[];
}

function getBadgeConfig(item: FloatingItem) {
  const text = item.text;

  // 0. Kesesatan Logika / Logical Fallacy (LF) (🔴 Merah Bahaya Keras: Solid Red Paper + Maroon Ink)
  if (
    text.includes('Kesesatan Logika') ||
    text.includes('Logical Fallacy') ||
    text.includes('逻辑谬误') ||
    text.includes('誤謬') ||
    text.includes('Falacia') ||
    text.includes('Ad Hominem') ||
    text.includes('Straw Man') ||
    text.includes('Survivorship Bias') ||
    text.includes('Appeal to Authority') ||
    text.includes('False Dilemma')
  ) {
    return {
      bg: 'bg-[#FEF2F2]',
      border: 'border-[#EF4444]',
      text: 'text-[#991B1B]',
      icon: <AlertTriangle size={14} className="text-[#DC2626] shrink-0" />,
    };
  }

  // 0b. Janji Komitmen & Niat Implementasi (🔵 Biru Langit: Solid Sky Paper + Cyan Ink)
  if (
    text.includes('Komitmen') ||
    text.includes('Janji') ||
    text.includes('Commitment') ||
    text.includes('Promise') ||
    text.includes('承诺') ||
    text.includes('約束') ||
    text.includes('Compromiso')
  ) {
    return {
      bg: 'bg-[#F0F9FF]',
      border: 'border-[#38BDF8]',
      text: 'text-[#0369A1]',
      icon: <BookOpen size={14} className="text-[#0284C7] shrink-0" />,
    };
  }

  // 0c. Tebakan Metakognisi & Cari Ide (🟡 Kuning Emas: Solid Butter Paper + Golden Ink)
  if (
    text.includes('Tebakan') ||
    text.includes('Cari Ide') ||
    text.includes('Guess') ||
    text.includes('Prediction') ||
    text.includes('Reroll') ||
    text.includes('重掷') ||
    text.includes('リロール')
  ) {
    return {
      bg: 'bg-[#FEFCE8]',
      border: 'border-[#FACC15]',
      text: 'text-[#854D0E]',
      icon: <Sparkles size={14} className="text-[#CA8A04] shrink-0" />,
    };
  }

  // 0d. Pergerakan Kartu Masuk / Keluar (Pikiran Negatif / Exhaust / Simpan / Kembali / Reroll)
  if (
    text.includes('Pikiran Negatif') ||
    text.includes('Negative Thought') ||
    text.includes('Dark Thought') ||
    text.includes('Pensamiento Negativo') ||
    text.includes('ネガティブ思考') ||
    text.includes('消极思绪') ||
    text.includes('Exhaust') ||
    text.includes('Hangus') ||
    text.includes('Burnt') ||
    text.includes('Agotada') ||
    text.includes('消耗')
  ) {
    return {
      bg: 'bg-[#FEF2F2]',
      border: 'border-[#F87171]',
      text: 'text-[#991B1B]',
      icon: <AlertTriangle size={14} className="text-[#DC2626] shrink-0" />,
    };
  }

  // 1. Progres Tugas (🟣 Pink Magenta: Solid Pastel Paper + Deep Plum Ink)
  if (
    text.includes('Progres') ||
    text.includes('Progress') ||
    text.includes('进度') ||
    text.includes('進捗') ||
    text.includes('Progreso') ||
    item.type === 'progress'
  ) {
    return {
      bg: 'bg-[#FDF4FF]',
      border: 'border-[#E879F9]',
      text: 'text-[#86198F]',
      icon: <Sparkles size={14} className="text-[#C026D3] shrink-0" />,
    };
  }

  // 2. Pemahaman Matkul (🟠 Oranye Salmón: Solid Apricot Paper + Terracotta Ink)
  if (
    text.includes('Pemahaman') ||
    text.includes('Understanding') ||
    text.includes('理解度') ||
    text.includes('Comprensión')
  ) {
    return {
      bg: 'bg-[#FFF7ED]',
      border: 'border-[#FB923C]',
      text: 'text-[#9A3412]',
      icon: <BookOpen size={14} className="text-[#EA580C] shrink-0" />,
    };
  }

  // 3. Stres (🔴 Merah Bahaya vs 🟢 Hijau Lega: Solid Paper + High Contrast)
  if (
    text.includes('Stres') ||
    text.includes('Stress') ||
    text.includes('压力') ||
    text.includes('ストレス') ||
    text.includes('Estrés') ||
    item.type === 'stress'
  ) {
    const isRelief = text.startsWith('-') || /:\s*-\d+\s*(Stres|Stress|压力|ストレス|Estrés)/i.test(text);
    if (isRelief) {
      return {
        bg: 'bg-[#F0FDF4]',
        border: 'border-[#4ADE80]',
        text: 'text-[#166534]',
        icon: <CheckCircle2 size={14} className="text-[#16A34A] shrink-0" />,
      };
    }
    return {
      bg: 'bg-[#FEF2F2]',
      border: 'border-[#F87171]',
      text: 'text-[#991B1B]',
      icon: <Flame size={14} className="text-[#DC2626] shrink-0" />,
    };
  }

  // 4. Energi (🔵 Biru: Solid Sky Paper + Deep Navy Ink)
  if (
    text.includes('Energi') ||
    text.includes('Energy') ||
    text.includes('能量') ||
    text.includes('エネルギー') ||
    text.includes('Energía')
  ) {
    const isGain = text.startsWith('+') || item.type === 'gain';
    if (isGain) {
      return {
        bg: 'bg-[#EFF6FF]',
        border: 'border-[#60A5FA]',
        text: 'text-[#1E40AF]',
        icon: <Zap size={14} className="text-[#2563EB] shrink-0" />,
      };
    }
    return {
      bg: 'bg-[#FAF6EE]',
      border: 'border-[#A8A29E]',
      text: 'text-[#3D2614]',
      icon: <Zap size={14} className="text-[#78716C] shrink-0" />,
    };
  }

  // 5. Joy (🟡 Kuning Emas Harmonis: Solid Butter Cream Paper + Golden Amber Ink)
  // Menghindari neon-kuning flat yang silau/kontras rendah sesuai prinsip ergonomis UX
  if (
    text.includes('Joy') ||
    text.includes('心情') ||
    text.includes('やる気') ||
    text.includes('Ánimo')
  ) {
    const isGain = text.startsWith('+') || item.type === 'gain';
    if (isGain) {
      return {
        bg: 'bg-[#FEFCE8]',
        border: 'border-[#FACC15]',
        text: 'text-[#854D0E]',
        icon: <Smile size={14} className="text-[#CA8A04] shrink-0" />,
      };
    }
    return {
      bg: 'bg-[#FAF6EE]',
      border: 'border-[#A8A29E]',
      text: 'text-[#3D2614]',
      icon: <Smile size={14} className="text-[#78716C] shrink-0" />,
    };
  }

  // 6. Cadangan Energi (🔵 Biru Muda / Sky: Solid Paper + Cyan Ink)
  if (
    text.includes('Cadangan') ||
    text.includes('Reserve') ||
    text.includes('储备') ||
    text.includes('予備') ||
    text.includes('Reserva')
  ) {
    return {
      bg: 'bg-[#F0F9FF]',
      border: 'border-[#38BDF8]',
      text: 'text-[#0369A1]',
      icon: <Zap size={14} className="text-[#0284C7] shrink-0" />,
    };
  }

  // 7. Beban Mental / Adaptasi (🟣 Ungu: Solid Paper + Purple Ink)
  if (
    text.includes('Beban') ||
    text.includes('Burden') ||
    text.includes('负担') ||
    text.includes('負担') ||
    text.includes('Carga')
  ) {
    return {
      bg: 'bg-[#FAF5FF]',
      border: 'border-[#C084FC]',
      text: 'text-[#6B21A8]',
      icon: <Flame size={14} className="text-[#9333EA] shrink-0" />,
    };
  }

  // 8. Buff Spesial & Efek Aktif (🟢 Hijau Zamrud / Emerald: Solid Paper + Green Ink)
  if (
    text.includes('Subconscious') ||
    text.includes('Conscious') ||
    text.includes('Efek') ||
    text.includes('Kondisi') ||
    text.includes('aktif') ||
    text.includes('Aktif')
  ) {
    return {
      bg: 'bg-[#ECFDF5]',
      border: 'border-[#34D399]',
      text: 'text-[#065F46]',
      icon: <Sparkles size={14} className="text-[#059669] shrink-0" />,
    };
  }

  // 9. Skip Babak / Waktu Terlewati (Aksen Kertas Amber Hangat + Tinta Cokelat Kayu / Rust)
  if (
    text.includes('Terlewati') ||
    text.includes('terlewati') ||
    text.includes('Melewati') ||
    text.includes('Skip')
  ) {
    return {
      bg: 'bg-[#FEF3C7]',
      border: 'border-[#F59E0B]',
      text: 'text-[#92400E]',
      icon: <Clock size={14} className="text-[#B45309] shrink-0" />,
    };
  }

  // Fallback
  if (item.type === 'gain') {
    return {
      bg: 'bg-[#F0FDF4]',
      border: 'border-[#4ADE80]',
      text: 'text-[#166534]',
      icon: <Sparkles size={14} className="text-[#16A34A] shrink-0" />,
    };
  }
  if (item.type === 'loss') {
    return {
      bg: 'bg-[#FAF6EE]',
      border: 'border-[#A8A29E]',
      text: 'text-[#3D2614]',
      icon: <Zap size={14} className="text-[#78716C] shrink-0" />,
    };
  }
  return {
    bg: 'bg-[#FAF6EE]',
    border: 'border-[#8C6D53]',
    text: 'text-[#3D2614]',
    icon: <Sparkles size={14} className="text-[#8C6D53] shrink-0" />,
  };
}

export const FloatingNumbersFx: React.FC<FloatingNumbersFxProps> = ({
  items,
  onCompleteItem,
  onCompleteBatch,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const batches = useMemo(() => {
    const map = new Map<string, FloatingItem[]>();
    for (const item of items) {
      const bId =
        item.batchId ??
        (item.id.startsWith('fx-') || item.id.startsWith('b-')
          ? item.id.split('-').slice(0, 2).join('-')
          : item.id);
      const list = map.get(bId) ?? [];
      list.push(item);
      map.set(bId, list);
    }
    const result: RenderBatch[] = [];
    map.forEach((batchItems, batchId) => {
      result.push({ batchId, items: batchItems });
    });
    return result;
  }, [items]);

  const handleBatchComplete = (batch: RenderBatch) => {
    if (onCompleteBatch) {
      onCompleteBatch(batch.batchId);
    }
    if (onCompleteItem) {
      batch.items.forEach((it) => onCompleteItem(it.id));
    }
  };

  return (
    <div className="absolute inset-x-0 top-[34%] pointer-events-none z-[150] flex flex-col items-center justify-center">
      <AnimatePresence>
        {batches.map((batch) => (
          <motion.div
            key={batch.batchId}
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{
              opacity: [0, 1, 1, 0],
              y: [16, -12, -28, -52],
              scale: [0.92, 1.02, 1, 0.96],
            }}
            transition={{
              duration: 1.45,
              times: [0, 0.16, 0.76, 1],
              ease: 'easeOut',
            }}
            onAnimationComplete={() => handleBatchComplete(batch)}
            className="absolute flex flex-row items-center justify-center gap-3.5 md:gap-4 flex-wrap max-w-4xl px-4 pointer-events-none select-none transform-gpu"
          >
            {batch.items.map((item) => {
              const cfg = getBadgeConfig(item);
              return (
                <div
                  key={item.id}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border-2 shadow-[0_4px_12px_rgba(40,24,12,0.18)] whitespace-nowrap select-none font-black text-xs md:text-sm tracking-wide shrink-0 ${cfg.bg} ${cfg.border} ${cfg.text}`}
                >
                  {cfg.icon}
                  <span>{localizeFloatingBadgeText(item.text, locale)}</span>
                </div>
              );
            })}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
