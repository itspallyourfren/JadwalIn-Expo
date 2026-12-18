// src/components/CampusBulletinModal.tsx - Clean Notebook Warta Modal (Modular Multi-Page)
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Newspaper,
  Layers,
  ClipboardList,
  Sparkles,
  Users,
} from 'lucide-react';
import { soundManager } from './AudioPlayer';
import { ModalBackdrop } from './ModalBackdrop';
import { getWartaContent } from '../data/patchNotesData';
import type { BulletinTabId } from '../data/locales/wartaTypes';
import { BulletinPageLatest } from './bulletin/BulletinPageLatest';
import { BulletinPageSystems } from './bulletin/BulletinPageSystems';
import { BulletinPageCards } from './bulletin/BulletinPageCards';
import { BulletinPageApp } from './bulletin/BulletinPageApp';
import { useSettingsStore } from '../store/useSettingsStore';

export type BulletinTab = BulletinTabId;

// =========================================================================
// 1. FULL POP-UP MODAL (Single Clean Notebook Sheet)
// =========================================================================
export interface CampusBulletinModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CampusBulletinModal: React.FC<CampusBulletinModalProps> = ({
  isOpen,
  onClose,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const warta = getWartaContent(locale);
  const [activeTab, setActiveTab] = useState<BulletinTab>('latest');

  const tabIcons: Record<BulletinTab, React.ReactNode> = {
    latest: <Sparkles size={18} />,
    systems: <Users size={18} />,
    cards: <Layers size={18} />,
    app: <ClipboardList size={18} />,
  };

  const tabs = warta.tabs;
  const currentTabIdx = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === activeTab)
  );

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundManager.playSfx('click');
    const prevIdx = (currentTabIdx - 1 + tabs.length) % tabs.length;
    setActiveTab(tabs[prevIdx].id);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundManager.playSfx('click');
    const nextIdx = (currentTabIdx + 1) % tabs.length;
    setActiveTab(tabs[nextIdx].id);
  };

  const selectTab = (tab: BulletinTab) => {
    soundManager.playSfx('click');
    setActiveTab(tab);
  };

  if (!isOpen) return null;

  const pageCounterText = warta.shell.pageCounterTemplate
    .replace('{current}', String(currentTabIdx + 1))
    .replace('{total}', String(tabs.length));

  return (
    <ModalBackdrop zIndex="z-[105]" onClose={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-[1260px] max-w-[96%] h-[880px] max-h-[92%] bg-[#FAF6EE] border-4 border-[#3D2614] rounded-3xl shadow-2xl z-10 flex flex-col overflow-hidden select-none"
      >
        {/* Clean Header + Tab Bar */}
        <div className="bg-[#F5EFE6] border-b-2 border-[#D4C3A3] px-7 pt-5 pb-4 space-y-4 shrink-0">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#3D2614] text-[#FAF6EE] flex items-center justify-center shrink-0">
                <Newspaper size={24} />
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-2xl font-black text-[#3D2614] tracking-tight">
                  {warta.shell.title}
                </h2>
                <span className="px-3 py-1 rounded-lg bg-[#B45309] text-[#FAF6EE] text-xs font-black uppercase tracking-wider">
                  {warta.shell.versionTag}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundManager.playSfx('click');
                onClose();
              }}
              aria-label={warta.shell.closeTitle}
              title={warta.shell.closeTitle}
              className="w-11 h-11 rounded-xl bg-[#FAF6EE] hover:bg-[#EADBCE] text-[#3D2614] border-2 border-[#3D2614] flex items-center justify-center cursor-pointer transition-colors shrink-0"
            >
              <X size={22} />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => selectTab(tab.id)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl border-2 text-left transition-colors cursor-pointer min-h-[56px] ${
                    isActive
                      ? 'bg-[#3D2614] text-[#FAF6EE] border-[#241711] shadow-sm'
                      : 'bg-[#FAF6EE] text-[#3D2614] border-[#D4C3A3] hover:bg-[#EADBCE]'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-[#B45309] text-[#FAF6EE]'
                        : 'bg-[#EADBCE] text-[#3D2614]'
                    }`}
                  >
                    {tabIcons[tab.id]}
                  </div>
                  <div className="min-w-0">
                    <span className="block text-base font-black leading-tight">
                      {tab.label}
                    </span>
                    <span
                      className={`block text-xs font-bold mt-0.5 ${
                        isActive ? 'text-[#FCD34D]' : 'text-[#7A583A]'
                      }`}
                    >
                      {tab.sub}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Single Clean Content Sheet Body */}
        <div className="flex-1 min-h-0 overflow-hidden px-7 py-6">
          <AnimatePresence mode="wait">
            {activeTab === 'latest' && <BulletinPageLatest key="page-latest" />}
            {activeTab === 'systems' && <BulletinPageSystems key="page-systems" />}
            {activeTab === 'cards' && <BulletinPageCards key="page-cards" />}
            {activeTab === 'app' && <BulletinPageApp key="page-app" />}
          </AnimatePresence>
        </div>

        {/* Ergonomic Navigation & Close Footer */}
        <div className="bg-[#F5EFE6] border-t-2 border-[#D4C3A3] px-7 py-3.5 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrev}
              className="px-4 py-2.5 rounded-xl bg-[#FAF6EE] hover:bg-[#EADBCE] border-2 border-[#CBB59D] text-[#3D2614] text-sm font-black flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ChevronLeft size={18} />
              <span>{warta.shell.prevLabel}</span>
            </button>

            <span className="px-3 text-sm font-black text-[#5C3D24]">
              {pageCounterText}
            </span>

            <button
              type="button"
              onClick={handleNext}
              className="px-4 py-2.5 rounded-xl bg-[#FAF6EE] hover:bg-[#EADBCE] border-2 border-[#CBB59D] text-[#3D2614] text-sm font-black flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span>{warta.shell.nextLabel}</span>
              <ChevronRight size={18} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              soundManager.playSfx('click');
              onClose();
            }}
            className="px-6 py-2.5 rounded-xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] text-sm font-black uppercase tracking-wider cursor-pointer transition-colors flat-sheen"
          >
            {warta.shell.closeButton}
          </button>
        </div>
      </motion.div>
    </ModalBackdrop>
  );
};
