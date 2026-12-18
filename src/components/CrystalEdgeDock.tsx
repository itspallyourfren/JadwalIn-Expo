// src/components/CrystalEdgeDock.tsx - Vertical Sharp Crystal Dock for Secondary Controls
import React from 'react';
import { motion } from 'framer-motion';
import { Layers, ScrollText, Pause, HelpCircle, Info } from 'lucide-react';
import { soundManager } from './AudioPlayer';
import { useSettingsStore } from '../store/useSettingsStore';
import { t } from '../engine/i18n';

export interface CrystalEdgeDockProps {
  onOpenDeck: () => void;
  onOpenLog: () => void;
  onOpenDossier?: () => void;
  onOpenPause: () => void;
  onOpenHelp?: () => void;
  onOpenAbout?: () => void;
  id?: string;
}

const CrystalEdgeDockComponent: React.FC<CrystalEdgeDockProps> = ({
  onOpenDeck,
  onOpenLog,
  onOpenDossier: _onOpenDossier,
  onOpenPause,
  onOpenHelp,
  onOpenAbout,
  id,
}) => {
  const locale = useSettingsStore((s) => s.locale);

  const dockItems = [
    {
      id: 'tutorial-dock-deck',
      label: t('edgeDock.deck', undefined, locale),
      key: 'D',
      icon: Layers,
      action: onOpenDeck,
      accent: 'text-[#2D6A4F]',
      tooltip: t('edgeDock.deckTooltip', undefined, locale),
    },
    {
      id: 'tutorial-dock-log',
      label: t('edgeDock.log', undefined, locale),
      key: 'L',
      icon: ScrollText,
      action: onOpenLog,
      accent: 'text-[#B45309]',
      tooltip: t('edgeDock.logTooltip', undefined, locale),
    },
    {
      id: 'tutorial-dock-help',
      label: t('edgeDock.help', undefined, locale),
      key: 'H',
      icon: HelpCircle,
      action: onOpenHelp ?? (() => {}),
      accent: 'text-[#1D4ED8]',
      tooltip: t('edgeDock.helpTooltip', undefined, locale),
    },
    ...(onOpenAbout
      ? [
          {
            id: 'expo-dock-about',
            label: t('edgeDock.about', undefined, locale),
            key: 'I',
            icon: Info,
            action: onOpenAbout,
            accent: 'text-[#6B21A8]',
            tooltip: t('edgeDock.aboutTooltip', undefined, locale),
          },
        ]
      : []),
    {
      id: 'tutorial-dock-pause',
      label: t('edgeDock.pause', undefined, locale),
      key: 'ESC',
      icon: Pause,
      action: onOpenPause,
      accent: 'text-[#B91C1C]',
      tooltip: t('edgeDock.pauseTooltip', undefined, locale),
    },
  ];

  return (
    <div
      id={id ?? 'tutorial-edge-dock'}
      className="absolute right-4 bottom-24 z-30 flex flex-col gap-2 select-none pointer-events-auto"
    >
      {/* Outer Dock Panel: Flat Desk Paper Bar */}
      <div className="bg-[#FAF6EE] border-2 border-[#D4C3A3] p-2 rounded-2xl flex flex-col gap-2 shadow-md">
        {dockItems.map((item) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              id={item.id}
              whileHover={{ x: -2, scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                soundManager.playSfx('click');
                item.action();
              }}
              className="flat-sheen w-16 h-16 bg-[#F5EFE6] hover:bg-[#EADBCE] border-2 border-[#D4C3A3] hover:border-[#8C6D53] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[#3D2614] transition-colors cursor-pointer relative shadow-sm"
              title={item.tooltip}
            >
              <Icon size={20} className={item.accent} />
              <span className="text-xs font-black tracking-wider leading-none mt-0.5">{item.label}</span>
              <span className="keyboard-shortcut-badge absolute -top-1 -right-1 px-1.5 py-0.5 bg-[#3D2614] border border-[#8C6D53] text-xs text-[#FAF6EE] font-black rounded-md shadow-xs leading-none">
                {item.key}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

export const CrystalEdgeDock = React.memo(CrystalEdgeDockComponent);
