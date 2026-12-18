// src/components/bulletin/BulletinPageSystems.tsx — Halaman Karakter, Event & Aturan Kampus
import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { soundManager } from '../AudioPlayer';
import { useSettingsStore } from '../../store/useSettingsStore';
import { getWartaContent } from '../../data/patchNotesData';
import type { SystemCategoryKey } from '../../data/locales/wartaTypes';

const CATEGORY_ORDER: SystemCategoryKey[] = ['CHARACTER', 'EVENT', 'RULE', 'FIX'];

export const BulletinPageSystems: React.FC = () => {
  const locale = useSettingsStore((s) => s.locale);
  const { systems } = getWartaContent(locale);
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | SystemCategoryKey>('ALL');

  const counts = useMemo(() => {
    const map: Record<'ALL' | SystemCategoryKey, number> = {
      ALL: systems.items.length,
      CHARACTER: 0,
      EVENT: 0,
      RULE: 0,
      FIX: 0,
    };
    for (const item of systems.items) {
      map[item.categoryKey] += 1;
    }
    return map;
  }, [systems.items]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'ALL') return systems.items;
    return systems.items.filter((item) => item.categoryKey === selectedCategory);
  }, [selectedCategory, systems.items]);

  const getTagStyle = (key: SystemCategoryKey) => {
    switch (key) {
      case 'CHARACTER':
        return 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]';
      case 'EVENT':
        return 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]';
      case 'RULE':
        return 'bg-[#DBEAFE] text-[#1D4ED8] border-[#93C5FD]';
      case 'FIX':
        return 'bg-[#F3E8FF] text-[#6B21A8] border-[#D8B4FE]';
    }
  };

  return (
    <motion.div
      key="page-systems"
      initial={{ opacity: 0, x: 14 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -14 }}
      transition={{ duration: 0.18 }}
      className="h-full flex flex-col gap-4 overflow-hidden"
    >
      {/* Header & Topic Filters */}
      <div className="border-b-2 border-[#D4C3A3] pb-4 space-y-3 shrink-0">
        <div>
          <h3 className="text-2xl font-black text-[#3D2614] leading-snug">
            {systems.headline}
          </h3>
          <p className="text-base font-medium text-[#5C3D24] leading-relaxed mt-1">
            {systems.summary}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              soundManager.playSfx('click');
              setSelectedCategory('ALL');
            }}
            className={`px-4 py-2 rounded-xl text-sm font-black cursor-pointer border-2 transition-colors ${
              selectedCategory === 'ALL'
                ? 'bg-[#3D2614] text-[#FAF6EE] border-[#241711]'
                : 'bg-[#F5EFE6] text-[#3D2614] border-[#D4C3A3] hover:bg-[#EADBCE]'
            }`}
          >
            {systems.filterAllLabel} ({counts.ALL})
          </button>
          {CATEGORY_ORDER.map((catKey) => (
            <button
              key={catKey}
              type="button"
              onClick={() => {
                soundManager.playSfx('click');
                setSelectedCategory(catKey);
              }}
              className={`px-4 py-2 rounded-xl text-sm font-black cursor-pointer border-2 transition-colors ${
                selectedCategory === catKey
                  ? 'bg-[#3D2614] text-[#FAF6EE] border-[#241711]'
                  : 'bg-[#F5EFE6] text-[#3D2614] border-[#D4C3A3] hover:bg-[#EADBCE]'
              }`}
            >
              {systems.categoryLabels[catKey]} ({counts[catKey]})
            </button>
          ))}
        </div>
      </div>

      {/* Breathable Topic List */}
      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar divide-y divide-[#D4C3A3]">
        {filteredItems.map((item) => (
          <div key={item.title} className="py-4 space-y-1.5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h4 className="text-lg font-black text-[#3D2614] leading-snug">
                {item.title}
              </h4>
              <span
                className={`px-2.5 py-0.5 rounded-lg border text-xs font-black uppercase shrink-0 ${getTagStyle(
                  item.categoryKey
                )}`}
              >
                {item.categoryLabel}
              </span>
            </div>
            <p className="text-base font-medium text-[#5C3D24] leading-relaxed">
              {item.desc}
            </p>
          </div>
        ))}
      </div>
    </motion.div>
  );
};
