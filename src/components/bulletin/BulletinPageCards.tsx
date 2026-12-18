// src/components/bulletin/BulletinPageCards.tsx — Catatan Kartu Baru & Penyeimbangan
import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Search, ArrowRight } from 'lucide-react';
import { soundManager } from '../AudioPlayer';
import { useSettingsStore } from '../../store/useSettingsStore';
import { getWartaContent } from '../../data/patchNotesData';
import type { CardNoteType } from '../../data/locales/wartaTypes';

export const BulletinPageCards: React.FC = () => {
  const locale = useSettingsStore((s) => s.locale);
  const { cards } = getWartaContent(locale);
  const [patchFilter, setPatchFilter] = useState<'ALL' | CardNoteType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const patchCounts = useMemo(
    () => ({
      ALL: cards.notes.length,
      NEW: cards.notes.filter((n) => n.type === 'NEW').length,
      BUFF: cards.notes.filter((n) => n.type === 'BUFF').length,
      ADJUST: cards.notes.filter((n) => n.type === 'ADJUST').length,
      REWORK: cards.notes.filter((n) => n.type === 'REWORK').length,
    }),
    [cards.notes]
  );

  const filteredPatchNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cards.notes.filter((note) => {
      const matchType = patchFilter === 'ALL' || note.type === patchFilter;
      const matchQuery =
        !q ||
        note.name.toLowerCase().includes(q) ||
        note.reason.toLowerCase().includes(q) ||
        note.scope.toLowerCase().includes(q) ||
        note.after.toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [cards.notes, patchFilter, searchQuery]);

  const getBadgeStyle = (type: CardNoteType) => {
    switch (type) {
      case 'NEW':
        return 'bg-[#F3E8FF] text-[#6B21A8] border-[#D8B4FE]';
      case 'BUFF':
        return 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]';
      case 'REWORK':
        return 'bg-[#DBEAFE] text-[#1D4ED8] border-[#93C5FD]';
      case 'ADJUST':
        return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]';
    }
  };

  return (
    <motion.div
      key="page-cards"
      initial={{ opacity: 0, x: 14 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -14 }}
      transition={{ duration: 0.18 }}
      className="h-full flex flex-col gap-4 overflow-hidden"
    >
      {/* Header, Filter Chips & Touch-Friendly Search */}
      <div className="border-b-2 border-[#D4C3A3] pb-4 space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h3 className="text-2xl font-black text-[#3D2614] leading-snug">
            {cards.headline}
          </h3>

          <div className="relative flex items-center min-w-[280px] flex-1 max-w-md">
            <Search size={18} className="absolute left-3.5 text-[#7A583A] pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={cards.searchPlaceholder}
              className="w-full pl-10 pr-9 py-2 rounded-xl bg-[#F5EFE6] border-2 border-[#D4C3A3] focus:border-[#3D2614] text-base font-semibold text-[#3D2614] placeholder:text-[#A38262] outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 text-sm font-black text-[#7A583A] hover:text-[#3D2614] cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {(['ALL', 'NEW', 'BUFF', 'ADJUST', 'REWORK'] as const).map((filterKey) => (
            <button
              key={filterKey}
              type="button"
              onClick={() => {
                soundManager.playSfx('click');
                setPatchFilter(filterKey);
              }}
              className={`px-3.5 py-2 rounded-xl text-sm font-black cursor-pointer border-2 transition-colors ${
                patchFilter === filterKey
                  ? 'bg-[#3D2614] text-[#FAF6EE] border-[#241711]'
                  : 'bg-[#F5EFE6] text-[#3D2614] border-[#D4C3A3] hover:bg-[#EADBCE]'
              }`}
            >
              {cards.filterLabels[filterKey]} ({patchCounts[filterKey]})
            </button>
          ))}
        </div>
      </div>

      {/* Card List */}
      {filteredPatchNotes.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-center p-8">
          <p className="text-lg font-bold text-[#7A583A]">
            {cards.emptyTemplate.replace('{query}', searchQuery)}
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar divide-y divide-[#D4C3A3]">
          {filteredPatchNotes.map((note) => (
            <div key={note.name} className="py-4 space-y-2.5">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <h4 className="text-lg font-black text-[#3D2614] leading-snug">
                    {note.name}
                  </h4>
                  <p className="text-sm font-bold text-[#7A583A]">
                    {note.scope}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-lg border text-xs font-black uppercase shrink-0 ${getBadgeStyle(
                    note.type
                  )}`}
                >
                  {cards.typeBadges[note.type]}
                </span>
              </div>

              <div className="bg-[#F5EFE6] border border-[#D4C3A3] rounded-xl px-4 py-2.5 space-y-1.5 text-base font-bold">
                {note.before ? (
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-[#991B1B]">
                      <span className="text-xs uppercase tracking-wider opacity-80 mr-1.5">
                        {cards.beforeLabel}:
                      </span>
                      <span className="line-through">{note.before}</span>
                    </span>
                    <ArrowRight size={16} className="text-[#7A583A] shrink-0" />
                    <span className="text-[#166534]">
                      <span className="text-xs uppercase tracking-wider opacity-80 mr-1.5">
                        {cards.afterLabel}:
                      </span>
                      <span>{note.after}</span>
                    </span>
                  </div>
                ) : (
                  <div className="text-[#3D2614]">
                    <span>{note.after}</span>
                  </div>
                )}
              </div>

              <p className="text-base font-medium text-[#5C3D24] leading-relaxed">
                {note.reason}
              </p>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
};
