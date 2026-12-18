// src/components/bulletin/BulletinPageLatest.tsx — Sorotan Utama Versi Aktif
import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useSettingsStore } from '../../store/useSettingsStore';
import { getWartaContent } from '../../data/patchNotesData';

export const BulletinPageLatest: React.FC = () => {
  const locale = useSettingsStore((s) => s.locale);
  const { latest } = getWartaContent(locale);

  return (
    <motion.div
      key="page-latest"
      initial={{ opacity: 0, x: 14 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -14 }}
      transition={{ duration: 0.18 }}
      className="h-full overflow-y-auto pr-2 custom-scrollbar space-y-6"
    >
      {/* Hero Headline & Summary */}
      <div className="border-b-2 border-[#D4C3A3] pb-5 space-y-2">
        <span className="text-sm font-black uppercase tracking-wider text-[#B45309]">
          {latest.subtitle}
        </span>
        <h3 className="text-2xl font-black text-[#3D2614] leading-snug">
          {latest.headline}
        </h3>
        <p className="text-base font-medium text-[#5C3D24] leading-relaxed max-w-4xl">
          {latest.summary}
        </p>
      </div>

      {/* 3 Key Highlights */}
      <div className="space-y-3">
        <h4 className="text-sm font-black uppercase tracking-wider text-[#7A583A] flex items-center gap-2">
          <Sparkles size={16} className="text-[#B45309]" />
          <span>{latest.highlightsTitle}</span>
        </h4>
        <div className="grid grid-cols-3 gap-4">
          {latest.highlights.map((hl) => (
            <div
              key={hl.title}
              className="rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] p-4 space-y-1.5"
            >
              <span className="text-xs font-black uppercase tracking-wider text-[#B45309]">
                {hl.tag}
              </span>
              <h5 className="text-lg font-black text-[#3D2614] leading-snug">
                {hl.title}
              </h5>
              <p className="text-base font-medium text-[#5C3D24] leading-relaxed">
                {hl.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Feature Walkthrough (Clean Notebook Divider List) */}
      <div className="space-y-3 pt-1">
        <h4 className="text-sm font-black uppercase tracking-wider text-[#7A583A]">
          {latest.detailsTitle}
        </h4>
        <div className="divide-y divide-[#D4C3A3] border-t border-b border-[#D4C3A3]">
          {latest.details.map((item) => (
            <div key={item.title} className="py-4 space-y-1.5">
              <div className="flex items-baseline justify-between gap-3 flex-wrap">
                <h5 className="text-lg font-black text-[#3D2614] leading-snug">
                  {item.title}
                </h5>
                <span className="text-xs font-black uppercase tracking-wider text-[#7A583A]">
                  {item.tag}
                </span>
              </div>
              <p className="text-base font-medium text-[#5C3D24] leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};
