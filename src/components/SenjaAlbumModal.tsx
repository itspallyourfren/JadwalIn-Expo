// src/components/SenjaAlbumModal.tsx - Vintage Polaroid Film Album & Nostalgia Rewind Selector
import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Flame, Heart, Images, Sparkles, X, Zap, BookOpen } from 'lucide-react';
import { SENJA_ALBUM_MAX_SLOTS } from '../data/constants';
import { getFallacyCard } from '../data/fallacyCards';
import { getSenjaNegativeThoughtCard } from '../data/senjaCards';
import teknikJson from '../data/teknik.json';
import type { SenjaPhotoSnapshot, TechniqueData, TechniqueId } from '../data/types';
import { cleanCardName, localizeTechnique, t, tCourse, tPhase, type LocaleId } from '../engine/i18n';
import { useSettingsStore } from '../store/useSettingsStore';
import { soundManager } from './AudioPlayer';

interface SenjaAlbumModalProps {
  isOpen: boolean;
  mode: 'view' | 'nostalgia';
  album: SenjaPhotoSnapshot[];
  filmRollsLeft: number;
  onClose: () => void;
  onSelectNostalgiaPhoto: (photoId: string) => void;
}

const resolveCardLabel = (cardId: TechniqueId, locale: LocaleId): string => {
  const raw =
    (teknikJson as TechniqueData[]).find((c) => c.id === cardId) ??
    getFallacyCard(cardId) ??
    getSenjaNegativeThoughtCard(cardId);
  if (!raw) return '-';
  return cleanCardName(localizeTechnique(raw, locale).name);
};

export const SenjaAlbumModal: React.FC<SenjaAlbumModalProps> = ({
  isOpen,
  mode,
  album,
  filmRollsLeft,
  onClose,
  onSelectNostalgiaPhoto,
}) => {
  const locale = useSettingsStore((s) => s.locale);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundManager.playCue('close');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const slots = Array.from({ length: SENJA_ALBUM_MAX_SLOTS }, (_, idx) => album[idx] ?? null);
  const isNostalgiaMode = mode === 'nostalgia';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#1A0F0A]/75 p-6 select-none"
          onClick={() => {
            soundManager.playCue('close');
            onClose();
          }}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 14 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 10 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[1060px] max-h-[92%] flex flex-col bg-[#1F140E] border-2 border-[#6E4E37] rounded-2xl shadow-2xl overflow-hidden text-[#2C1810]"
          >
            {/* Top 35mm Analog Film Sprocket Strip */}
            <div
              aria-hidden="true"
              className="h-3.5 bg-[#120B08] border-b border-[#4A3222] px-4 flex items-center justify-between shrink-0"
            >
              {Array.from({ length: 18 }).map((_, i) => (
                <span key={`top-perf-${i}`} className="w-4 h-2 rounded-xs bg-[#FAF6EE]/25" />
              ))}
            </div>

            {/* Header Strip */}
            <div
              className={`px-6 py-4 border-b-2 border-[#3D2614] flex items-center justify-between gap-4 shrink-0 ${
                isNostalgiaMode ? 'bg-[#FEF3C7]' : 'bg-[#F5EFE6]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center shrink-0 ${
                    isNostalgiaMode
                      ? 'bg-[#241711] border-[#B45309] text-[#FDE68A]'
                      : 'bg-[#241711] border-[#3D2614] text-[#FAF6EE]'
                  }`}
                >
                  {isNostalgiaMode ? <Sparkles size={20} /> : <Images size={20} />}
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-black text-[#2C1810] leading-tight">
                    {isNostalgiaMode
                      ? t('senja.nostalgiaModalTitle', undefined, locale)
                      : t('senja.albumModalTitle', undefined, locale)}
                  </h2>
                  <p className="text-sm font-semibold text-[#5C3A21] mt-0.5">
                    {isNostalgiaMode
                      ? t('senja.nostalgiaModalSubtitle', undefined, locale)
                      : t('senja.albumModalSubtitle', { count: album.length, max: SENJA_ALBUM_MAX_SLOTS, rolls: filmRollsLeft }, locale)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundManager.playCue('close');
                  onClose();
                }}
                aria-label={t('common.close', undefined, locale)}
                className="w-11 h-11 rounded-xl border-2 border-[#3D2614] bg-[#FAF6EE] hover:bg-[#EDE4D3] flex items-center justify-center cursor-pointer transition-transform active:scale-95 shrink-0 touch-manipulation"
              >
                <X size={20} />
              </button>
            </div>

            {/* 3 Vintage Polaroid Contact Sheet Slots */}
            <div className="p-6 grid grid-cols-3 gap-5 bg-[#2A1B14] overflow-y-auto custom-scrollbar flex-1">
              {slots.map((photo, slotIdx) => {
                if (!photo) {
                  return (
                    <div
                      key={`empty-${slotIdx}`}
                      className="rounded-xl border-2 border-dashed border-[#8C6D53] bg-[#1C120D] p-5 flex flex-col items-center justify-center text-center min-h-[320px] gap-3 relative"
                    >
                      <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-[#2E1E16] border border-[#6E4E37] text-xs font-black tracking-wider text-[#D4C3A3]">
                        #0{slotIdx + 1}
                      </span>
                      <div className="w-14 h-14 rounded-full border-2 border-[#6E4E37] bg-[#241711] flex items-center justify-center text-[#D4C3A3]">
                        <Camera size={26} />
                      </div>
                      <span className="text-sm font-black uppercase tracking-wider text-[#FAF6EE]">
                        {t('senja.emptySlotTitle', { num: slotIdx + 1 }, locale)}
                      </span>
                      <p className="text-xs font-semibold text-[#D4C3A3] leading-relaxed max-w-[230px]">
                        {t('senja.emptySlotDesc', undefined, locale)}
                      </p>
                    </div>
                  );
                }

                return (
                  <div
                    key={photo.id}
                    className={`rounded-xl border-2 p-3.5 flex flex-col justify-between min-h-[320px] transition-all shadow-lg ${
                      isNostalgiaMode
                        ? 'bg-[#FFFDF5] border-[#F59E0B]'
                        : 'bg-[#FAF6EE] border-[#5C3D24]'
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Polaroid Darkroom Exposure Frame */}
                      <div className="relative rounded-lg bg-[#1A110C] border-2 border-[#3D2614] p-3 text-[#FAF6EE]">
                        {/* Viewfinder Corner Reticles */}
                        <span aria-hidden="true" className="absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 border-[#FCD34D]/80" />
                        <span aria-hidden="true" className="absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t-2 border-r-2 border-[#FCD34D]/80" />
                        <span aria-hidden="true" className="absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b-2 border-l-2 border-[#FCD34D]/80" />
                        <span aria-hidden="true" className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 border-[#FCD34D]/80" />

                        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#FAF6EE]/15">
                          <span className="px-2 py-0.5 rounded bg-[#3D2614] border border-[#8C6D53] text-[#FDE68A] text-xs font-black uppercase tracking-wider">
                            #0{slotIdx + 1} · {t('common.cycle', { cycle: photo.cycle }, locale)}
                          </span>
                          <span className="text-sm font-black text-[#FCD34D] uppercase tracking-wide">
                            {tPhase(photo.phase, locale)}
                          </span>
                        </div>

                        {/* Captured Vital Telemetry */}
                        <div className="grid grid-cols-3 gap-1.5 pt-2.5">
                          <div className="rounded-md border border-[#60A5FA]/50 bg-[#172554] py-1.5 px-2 text-center">
                            <div className="flex items-center justify-center gap-1 text-xs font-black text-[#DBEAFE]">
                              <Zap size={13} className="text-[#93C5FD]" />
                              <span>{photo.stats.energy}</span>
                            </div>
                          </div>
                          <div className="rounded-md border border-[#FACC15]/50 bg-[#422006] py-1.5 px-2 text-center">
                            <div className="flex items-center justify-center gap-1 text-xs font-black text-[#FEF9C3]">
                              <Heart size={13} className="text-[#FDE047]" />
                              <span>{photo.stats.joy}</span>
                            </div>
                          </div>
                          <div className="rounded-md border border-[#FB7185]/50 bg-[#4C0519] py-1.5 px-2 text-center">
                            <div className="flex items-center justify-center gap-1 text-xs font-black text-[#FFE4E6]">
                              <Flame size={13} className="text-[#FDA4AF]" />
                              <span>{photo.stats.stress}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Captured Hand Preview (Film Negative Chips) */}
                      <div className="space-y-1.5">
                        <div className="text-xs font-black uppercase tracking-wider text-[#5C3A21]">
                          {t('senja.snapshotHandLabel', { count: photo.hand.length }, locale)}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {photo.hand.map((cid, cIdx) => (
                            <span
                              key={`${photo.id}-${cid}-${cIdx}`}
                              className="px-2 py-0.5 rounded-md bg-[#2C1E16] border border-[#6E4E37] text-xs font-bold text-[#FAF6EE]"
                            >
                              {resolveCardLabel(cid, locale)}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Last Studied Course */}
                      {photo.lastStudiedCourse && (
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#3D2614] bg-[#EDE4D3] border border-[#C7B393] rounded-lg px-2.5 py-1.5">
                          <BookOpen size={14} className="shrink-0 text-[#9A3412]" />
                          <span className="truncate">{tCourse(photo.lastStudiedCourse, locale)}</span>
                        </div>
                      )}
                    </div>

                    {isNostalgiaMode ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundManager.playNostalgiaChime();
                          onSelectNostalgiaPhoto(photo.id);
                          onClose();
                        }}
                        className="mt-4 w-full py-3 px-3 rounded-xl border-2 border-[#78350F] bg-[#D97706] hover:bg-[#B45309] text-[#FFFBEB] text-sm font-black uppercase tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 flat-sheen touch-manipulation"
                      >
                        <Sparkles size={16} />
                        <span>{t('senja.rewindHereBtn', undefined, locale)}</span>
                      </button>
                    ) : (
                      <div className="mt-4 pt-2.5 border-t border-[#D4C3A3] text-xs font-bold text-[#5C3A21] flex items-center justify-between">
                        <span>{t('senja.conditionsCountLabel', { count: photo.activeConditions.length }, locale)}</span>
                        <span className="px-2 py-0.5 rounded bg-[#EDE4D3] border border-[#C7B393] text-[#3D2614] font-black">
                          {t('senja.savedInAlbumLabel', undefined, locale)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bottom 35mm Analog Film Sprocket Strip */}
            <div
              aria-hidden="true"
              className="h-3.5 bg-[#120B08] border-t border-[#4A3222] px-4 flex items-center justify-between shrink-0"
            >
              {Array.from({ length: 18 }).map((_, i) => (
                <span key={`bot-perf-${i}`} className="w-4 h-2 rounded-xs bg-[#FAF6EE]/25" />
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
