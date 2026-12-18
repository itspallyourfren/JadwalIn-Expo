// src/components/LanguageConfirmModal.tsx - Clean In-Game Language Switch & Reload Confirmation Modal
import React from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, X } from 'lucide-react';
import { ModalBackdrop } from './ModalBackdrop';
import { modalVariants } from './motion';
import { soundManager } from './AudioPlayer';
import { LOCALE_OPTIONS, type LocaleId } from '../data/locales/types';
import { useSettingsStore } from '../store/useSettingsStore';
import { setActiveLocale, t } from '../engine/i18n';

interface LanguageConfirmModalProps {
  isOpen: boolean;
  targetLocale: LocaleId | null;
  onClose: () => void;
}

export const LanguageConfirmModal: React.FC<LanguageConfirmModalProps> = ({
  isOpen,
  targetLocale,
  onClose,
}) => {
  const currentLocale = useSettingsStore((s) => s.locale);
  const setLocale = useSettingsStore((s) => s.setLocale);

  if (!isOpen || !targetLocale) return null;

  const targetOpt = LOCALE_OPTIONS.find((opt) => opt.id === targetLocale) ?? LOCALE_OPTIONS[0];

  const handleConfirm = () => {
    soundManager.playCue('checkpoint');
    setActiveLocale(targetLocale);
    setLocale(targetLocale);

    try {
      if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
        const raw = globalThis.localStorage.getItem('jadwalin-settings');
        const parsed = raw ? JSON.parse(raw) : { state: {}, version: 0 };
        parsed.state = { ...(parsed.state || {}), locale: targetLocale };
        globalThis.localStorage.setItem('jadwalin-settings', JSON.stringify(parsed));
      }
    } catch {}

    setTimeout(() => {
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    }, 80);
  };

  const handleCancel = () => {
    soundManager.playCue('close');
    onClose();
  };

  return (
    <ModalBackdrop zIndex="z-[200]" onClose={handleCancel}>
      <motion.div
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="w-[520px] max-w-[94%] select-none"
      >
        <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-3xl p-6.5 shadow-2xl flex flex-col gap-4 relative overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-[#EADBCE] pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#EADBCE] border border-[#CBB59D] flex items-center justify-center text-xl shadow-2xs">
                <span>{targetOpt.flag}</span>
              </div>
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-[#8C6D53] block">
                  {t('mainMenu.bulletinEdition', undefined, currentLocale)} · {t('languageConfirm.subtitle', undefined, currentLocale)}
                </span>
                <h3 className="text-xl font-black text-[#3D2614] tracking-tight">
                  {targetOpt.nativeLabel} ({targetOpt.label})
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCancel}
              className="p-2 rounded-xl bg-[#F5EFE6] hover:bg-[#EADBCE] text-[#3D2614] border border-[#D4C3A3] cursor-pointer transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* Description & Notice */}
          <div className="bg-[#F5EFE6] border border-[#D4C3A3] rounded-2xl p-4.5 space-y-2">
            <p className="text-sm font-bold text-[#3D2614] leading-relaxed">
              {t('languageConfirm.confirmQuestion', { language: targetOpt.nativeLabel }, currentLocale)}
            </p>
            <p className="text-xs font-semibold text-[#7A583A] leading-relaxed">
              {t('languageConfirm.confirmDesc', undefined, currentLocale)}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleCancel}
              className="px-5 py-2.5 rounded-xl bg-[#EADBCE] hover:bg-[#D4C3A3] text-[#3D2614] text-xs font-black tracking-wider uppercase border border-[#CBB59D] cursor-pointer transition-colors"
            >
              {t('common.cancel', undefined, currentLocale)}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="flat-sheen px-6 py-2.5 rounded-xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] text-xs font-black tracking-wider uppercase flex items-center gap-2 border border-[#8C6D53] cursor-pointer shadow-md transition-all active:scale-95"
            >
              <RotateCcw size={15} />
              <span>{t('languageConfirm.applyBtn', undefined, currentLocale)}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </ModalBackdrop>
  );
};
