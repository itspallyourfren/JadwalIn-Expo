// src/prototype/card_lab/KarsaFigmaCardLayer.tsx - 1:1 Figma Layout Layer for Karsa 7 Deadly Sins Mask Frames
import React from 'react';
import type { KarsaSinId } from '../../data/types';
import { getStatColor, type StatOutcomeStatus } from '../../engine/technique';

type KarsaSinCoords = {
  illus: { left: number; top: number; w: number; h: number };
  frame: { left: number; top: number; w: number; h: number };
  energy: { x: number; y: number };
  joy: { x: number; y: number };
  stress: { x: number; y: number };
  understanding: { x: number; y: number };
  progress: { x: number; y: number };
  title: { x: number; y: number; w: number };
  desc: { x: number; top: number; w: number };
};

// Exact 1088x1456 pixel coordinates extracted 1:1 from Figma fileKey xzGST03g6XaWP36eY5509k
const KARSA_COORDS: Record<KarsaSinId, KarsaSinCoords> = {
  envy: {
    illus: { left: 141, top: 92, w: 805, h: 805 },
    frame: { left: 0, top: 0, w: 1088, h: 1456 },
    energy: { x: 344, y: 869 },
    joy: { x: 544, y: 869 },
    stress: { x: 743, y: 869 },
    understanding: { x: 177, y: 1277 },
    progress: { x: 917, y: 1277 },
    title: { x: 548, y: 1010, w: 736 },
    desc: { x: 546, top: 1047, w: 739 },
  },
  pride: {
    illus: { left: 148, top: 127, w: 792, h: 792 },
    frame: { left: 0, top: 0, w: 1087, h: 1456 },
    energy: { x: 344, y: 865.5 },
    joy: { x: 544, y: 865.5 },
    stress: { x: 749, y: 865.5 },
    understanding: { x: 183, y: 1272.5 },
    progress: { x: 919, y: 1272.5 },
    title: { x: 544, y: 1014, w: 708 },
    desc: { x: 544, top: 1041, w: 718 },
  },
  greed: {
    illus: { left: 118, top: 90, w: 812, h: 812 },
    frame: { left: 0, top: 0, w: 1087, h: 1456 },
    energy: { x: 351, y: 869.5 },
    joy: { x: 544, y: 869.5 },
    stress: { x: 748, y: 869.5 },
    understanding: { x: 178, y: 1271.5 },
    progress: { x: 914, y: 1271.5 },
    title: { x: 552, y: 1005, w: 702 },
    desc: { x: 549, top: 1041, w: 696 },
  },
  gluttony: {
    illus: { left: 137, top: 136, w: 813, h: 813 },
    frame: { left: 1, top: 0, w: 1087, h: 1456 },
    energy: { x: 350, y: 869.5 },
    joy: { x: 543, y: 869.5 },
    stress: { x: 747, y: 869.5 },
    understanding: { x: 177, y: 1271.5 },
    progress: { x: 913, y: 1271.5 },
    title: { x: 551, y: 1009.5, w: 702 },
    desc: { x: 548, top: 1041, w: 696 },
  },
  lust: {
    illus: { left: 138, top: 101, w: 812, h: 813 },
    frame: { left: 0, top: 0, w: 1088, h: 1457 },
    energy: { x: 349, y: 869.5 },
    joy: { x: 542, y: 869.5 },
    stress: { x: 746, y: 869.5 },
    understanding: { x: 176, y: 1271.5 },
    progress: { x: 912, y: 1271.5 },
    title: { x: 550, y: 1009.5, w: 702 },
    desc: { x: 547, top: 1041, w: 696 },
  },
  wrath: {
    illus: { left: 137, top: 72, w: 813, h: 812 },
    frame: { left: 0, top: 0, w: 1088, h: 1457 },
    energy: { x: 349, y: 874.5 },
    joy: { x: 542, y: 874.5 },
    stress: { x: 746, y: 874.5 },
    understanding: { x: 176, y: 1276.5 },
    progress: { x: 912, y: 1276.5 },
    title: { x: 550, y: 1014.5, w: 702 },
    desc: { x: 547, top: 1046, w: 696 },
  },
  sloth: {
    illus: { left: 142, top: 116, w: 805, h: 805 },
    frame: { left: 1, top: 0, w: 1087, h: 1456 },
    energy: { x: 345, y: 866.5 },
    joy: { x: 548, y: 866.5 },
    stress: { x: 755, y: 866.5 },
    understanding: { x: 188, y: 1274.5 },
    progress: { x: 919, y: 1274.5 },
    title: { x: 551, y: 1014.5, w: 702 },
    desc: { x: 548, top: 1046, w: 696 },
  },
};

const KARSA_STROKE_HEX: Record<KarsaSinId, string> = {
  envy: '#4B8E69',
  pride: '#668BA3',
  greed: '#FC984B',
  gluttony: '#FC984B',
  lust: '#FFC2EB',
  wrath: '#FF6629',
  sloth: '#9A879B',
};

export interface KarsaFigmaCardLayerProps {
  sin: KarsaSinId;
  frameSrc: string;
  illustrationSrc: string;
  name: string;
  description: string;
  energy: number;
  joy: number;
  stress: number;
  understanding: number;
  progress: number;
  energyStatus: StatOutcomeStatus;
  joyStatus: StatOutcomeStatus;
  stressStatus: StatOutcomeStatus;
  understandingStatus: StatOutcomeStatus;
  progressStatus: StatOutcomeStatus;
}

const getPulseClass = (status: StatOutcomeStatus) => {
  if (status === 'buff') return 'stat-pulse-buff';
  if (status === 'debuff') return 'stat-pulse-debuff';
  return '';
};

export const KarsaFigmaCardLayer: React.FC<KarsaFigmaCardLayerProps> = ({
  sin,
  frameSrc,
  illustrationSrc,
  name,
  description,
  energy,
  joy,
  stress,
  understanding,
  progress,
  energyStatus,
  joyStatus,
  stressStatus,
  understandingStatus,
  progressStatus,
}) => {
  const c = KARSA_COORDS[sin];
  const strokeHex = KARSA_STROKE_HEX[sin];

  const getTitleSize = (str: string) => {
    if (str.length > 26) return 44;
    if (str.length > 20) return 52;
    if (str.length > 16) return 58;
    return 64;
  };

  const getDescSize = (str: string) => {
    if (str.length > 120) return 26;
    if (str.length > 95) return 29;
    return 32;
  };

  const statColor = (
    kind: 'energy' | 'joy' | 'stress' | 'understanding' | 'progress',
    status: StatOutcomeStatus
  ) => (status === 'neutral' ? '#000000' : getStatColor(kind, status));

  const statFontSize = (val: number) => (String(val).length >= 3 ? 96 : 128);

  return (
    <>
      {/* 1. Artwork inside mask window */}
      <div
        className="absolute rounded-[28px] overflow-hidden bg-stone-950"
        style={{ left: c.illus.left, top: c.illus.top, width: c.illus.w, height: c.illus.h }}
      >
        <img
          src={illustrationSrc}
          alt={name}
          className="w-full h-full object-cover pointer-events-none"
          draggable={false}
        />
      </div>

      {/* 2. Mask Cover Frame Overlay */}
      <div
        className="absolute pointer-events-none"
        style={{ left: c.frame.left, top: c.frame.top, width: c.frame.w, height: c.frame.h }}
      >
        <img
          src={frameSrc}
          alt={`${sin} cover`}
          className="w-full h-full object-cover pointer-events-none"
          draggable={false}
        />
      </div>

      {/* 3. Energy Stat */}
      <div
        className={`-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center not-italic font-normal text-center ${getPulseClass(energyStatus)}`}
        style={{
          left: c.energy.x,
          top: c.energy.y,
          width: 146,
          height: 123,
          paddingTop: 12,
          fontFamily: "'New Rocker', cursive",
          fontSize: statFontSize(energy),
          lineHeight: 0.85,
          color: statColor('energy', energyStatus),
          WebkitTextStroke: `8px ${strokeHex}`,
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(-9px 4px 0px rgba(0, 0, 0, 0.5))',
        }}
      >
        <span>{energy}</span>
      </div>

      {/* 4. Joy Stat */}
      <div
        className={`-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center not-italic font-normal text-center ${getPulseClass(joyStatus)}`}
        style={{
          left: c.joy.x,
          top: c.joy.y,
          width: 146,
          height: 123,
          paddingTop: 12,
          fontFamily: "'New Rocker', cursive",
          fontSize: statFontSize(joy),
          lineHeight: 0.85,
          color: statColor('joy', joyStatus),
          WebkitTextStroke: `8px ${strokeHex}`,
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(-9px 4px 0px rgba(0, 0, 0, 0.5))',
        }}
      >
        <span>{joy}</span>
      </div>

      {/* 5. Stress Stat */}
      <div
        className={`-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center not-italic font-normal text-center ${getPulseClass(stressStatus)}`}
        style={{
          left: c.stress.x,
          top: c.stress.y,
          width: 146,
          height: 123,
          paddingTop: 12,
          fontFamily: "'New Rocker', cursive",
          fontSize: statFontSize(stress),
          lineHeight: 0.85,
          color: statColor('stress', stressStatus),
          WebkitTextStroke: `8px ${strokeHex}`,
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(-9px 4px 0px rgba(0, 0, 0, 0.5))',
        }}
      >
        <span>{stress}</span>
      </div>

      {/* 6. Title */}
      <div
        className="-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center not-italic font-normal text-center overflow-visible"
        style={{
          left: c.title.x,
          top: c.title.y + 4,
          width: c.title.w,
          fontFamily: "'New Rocker', cursive",
          fontSize: getTitleSize(name),
          lineHeight: 1.04,
          color: '#000000',
          WebkitTextStroke: `4px ${strokeHex}`,
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(6px 1px 0px rgba(0, 0, 0, 0.18))',
        }}
      >
        <span>{name}</span>
      </div>

      {/* 7. Description */}
      <div
        className="-translate-x-1/2 absolute not-italic font-normal text-center overflow-visible px-2"
        style={{
          left: c.desc.x,
          top: c.desc.top + 3,
          width: c.desc.w,
          fontFamily: "'New Rocker', cursive",
          fontSize: getDescSize(description),
          lineHeight: 1.28,
          color: '#000000',
          WebkitTextStroke: `2px ${strokeHex}`,
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(6px 1px 0px rgba(0, 0, 0, 0.18))',
        }}
      >
        <p>{description}</p>
      </div>

      {/* 8. Understanding (Left Corner) */}
      <div
        className={`-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center not-italic font-normal text-center ${getPulseClass(understandingStatus)}`}
        style={{
          left: c.understanding.x,
          top: c.understanding.y,
          width: 146,
          height: 123,
          paddingTop: 12,
          fontFamily: "'New Rocker', cursive",
          fontSize: statFontSize(understanding),
          lineHeight: 0.85,
          color: statColor('understanding', understandingStatus),
          WebkitTextStroke: `8px ${strokeHex}`,
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(-9px 4px 0px rgba(0, 0, 0, 0.5))',
        }}
      >
        <span>{understanding}</span>
      </div>

      {/* 9. Progress (Right Corner) */}
      <div
        className={`-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center not-italic font-normal text-center ${getPulseClass(progressStatus)}`}
        style={{
          left: c.progress.x,
          top: c.progress.y,
          width: 146,
          height: 123,
          paddingTop: 12,
          fontFamily: "'New Rocker', cursive",
          fontSize: statFontSize(progress),
          lineHeight: 0.85,
          color: statColor('progress', progressStatus),
          WebkitTextStroke: `8px ${strokeHex}`,
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(-9px 4px 0px rgba(0, 0, 0, 0.5))',
        }}
      >
        <span>{progress}</span>
      </div>
    </>
  );
};
