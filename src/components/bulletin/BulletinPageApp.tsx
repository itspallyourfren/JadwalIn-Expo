// src/components/bulletin/BulletinPageApp.tsx — Aplikasi Pendamping Jadwal-In
import React from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, Smartphone, CheckCircle2 } from 'lucide-react';
import { soundManager } from '../AudioPlayer';
import { useSettingsStore } from '../../store/useSettingsStore';
import { getWartaContent } from '../../data/patchNotesData';

export const BulletinPageApp: React.FC = () => {
  const locale = useSettingsStore((s) => s.locale);
  const { app } = getWartaContent(locale);

  return (
    <motion.div
      key="page-app"
      initial={{ opacity: 0, x: 14 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -14 }}
      transition={{ duration: 0.18 }}
      className="h-full overflow-y-auto pr-2 custom-scrollbar grid grid-cols-12 gap-6 items-start"
    >
      {/* Left: Value Proposition & 3 Clear Features */}
      <div className="col-span-7 space-y-5">
        <div className="border-b-2 border-[#D4C3A3] pb-4 space-y-2">
          <h3 className="text-2xl font-black text-[#3D2614] leading-snug">
            {app.headline}
          </h3>
          <p className="text-base font-medium text-[#5C3D24] leading-relaxed">
            {app.summary}
          </p>
        </div>

        <div className="divide-y divide-[#D4C3A3]">
          {app.features.map((feat) => (
            <div key={feat.title} className="py-3.5 flex items-start gap-3">
              <CheckCircle2 size={20} className="text-[#166534] shrink-0 mt-1" />
              <div className="space-y-1">
                <h4 className="text-lg font-black text-[#3D2614] leading-snug">
                  {feat.title}
                </h4>
                <p className="text-base font-medium text-[#5C3D24] leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Companion App Card & High-Contrast CTA */}
      <div className="col-span-5 bg-[#FFFBEB] border-2 border-[#3D2614] rounded-2xl p-6 space-y-5 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#3D2614] text-[#FAF6EE] flex items-center justify-center shrink-0">
            <Smartphone size={24} />
          </div>
          <div>
            <h4 className="text-xl font-black text-[#3D2614] leading-tight">
              {app.cardTitle}
            </h4>
            <p className="text-sm font-bold text-[#7A583A]">{app.cardSub}</p>
          </div>
        </div>

        <p className="text-base font-semibold text-[#3D2614] leading-relaxed bg-[#FAF6EE] border border-[#D4C3A3] rounded-xl p-4">
          {app.quote}
        </p>

        <p className="text-sm font-bold text-[#166534]">
          {app.transparencyText}
        </p>

        <a
          href="https://app.jadwalin.xyz/"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => soundManager.playSfx('click')}
          className="w-full py-4 px-5 rounded-2xl bg-[#B45309] hover:bg-[#92400E] text-[#FAF6EE] border-2 border-[#3D2614] flex items-center justify-between gap-3 transition-colors shadow-sm flat-sheen"
        >
          <div className="flex flex-col text-left">
            <span className="text-base font-black tracking-wide uppercase">
              {app.ctaLabel}
            </span>
            <span className="text-sm font-bold text-[#FEF3C7]">
              {app.urlLabel}
            </span>
          </div>
          <ExternalLink size={22} className="shrink-0" />
        </a>
      </div>
    </motion.div>
  );
};
