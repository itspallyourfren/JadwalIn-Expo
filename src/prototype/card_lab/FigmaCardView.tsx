// src/prototype/card_lab/FigmaCardView.tsx - 1:1 Pixel-Perfect Modular Card from Figma Templates
import React from 'react';
import type { KarsaSinId, TechniqueData } from '../../data/types';
import { getStatColor, type EffectiveCardStats, type StatOutcomeStatus } from '../../engine/technique';
import { KarsaFigmaCardLayer } from './KarsaFigmaCardLayer';
import { resolveCardTemplateAndArt } from './figmaCardResolver';
import { useSettingsStore } from '../../store/useSettingsStore';
import { localizeTechnique } from '../../engine/i18n';

export interface FigmaCardViewProps {
  card: TechniqueData;
  width?: number;
  isPlayable?: boolean;
  isPlayed?: boolean;
  isHovered?: boolean;
  disabledReason?: string | null;
  effectiveEnergy?: number;
  effectiveStats?: EffectiveCardStats;
  karsaMaskOverride?: KarsaSinId | null;
  tweakedStats?: {
    energy?: number;
    progress?: number;
    understanding?: number;
    joy?: number;
    stress?: number;
    name?: string;
    description?: string;
  };
}

export function getDefaultFigmaCardCopy(card: TechniqueData, locale: string = 'id'): { name: string; description: string } {
  const cleanName = card.name.replace(/\s*\([^)]*\)/g, '').trim();
  if (card.id === 'TEK_23') {
    return {
      name: cleanName,
      description: locale === 'id' ? 'Refreshing produktif ngerjain proyek sampingan yang asyik buat balikin mood.' : card.description,
    };
  }
  if (card.id === 'TEK_38') {
    return {
      name: cleanName,
      description: 'The Star, the Sun, the Moon, it is I, who conquer The World.',
    };
  }
  if (card.id === 'TEK_36') {
    return {
      name: cleanName,
      description: locale === 'id' ? 'Membumilah.' : 'Adapt.',
    };
  }
  if (card.id === 'TEK_37') {
    return {
      name: cleanName,
      description: 'Revival',
    };
  }
  return {
    name: cleanName,
    description: card.description,
  };
}

export const FigmaCardView: React.FC<FigmaCardViewProps> = ({
  card: rawCard,
  width = 300,
  isPlayable = true,
  isPlayed = false,
  isHovered = false,
  disabledReason,
  effectiveEnergy,
  effectiveStats,
  karsaMaskOverride,
  tweakedStats,
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const card = localizeTechnique(rawCard, locale);
  const { templateType, frameSrc, illustrationSrc } = resolveCardTemplateAndArt(card.id, karsaMaskOverride);
  const isKarsaSinTemplate = templateType.startsWith('karsa_');
  const karsaSinId = isKarsaSinTemplate ? (templateType.replace('karsa_', '') as KarsaSinId) : null;
  const defaultCopy = getDefaultFigmaCardCopy(card, locale);

  // Dynamic values
  const energy = tweakedStats?.energy !== undefined
    ? tweakedStats.energy
    : (effectiveStats?.energy !== undefined ? effectiveStats.energy : (effectiveEnergy !== undefined ? effectiveEnergy : card.energy));
  const joy = tweakedStats?.joy !== undefined
    ? tweakedStats.joy
    : (effectiveStats?.joy !== undefined ? effectiveStats.joy : card.joy);
  const stress = tweakedStats?.stress !== undefined
    ? tweakedStats.stress
    : (effectiveStats?.stress !== undefined ? effectiveStats.stress : card.stress);
  const understanding = tweakedStats?.understanding !== undefined
    ? tweakedStats.understanding
    : (effectiveStats?.understanding !== undefined ? effectiveStats.understanding : card.understanding);
  const progress = tweakedStats?.progress !== undefined
    ? tweakedStats.progress
    : (effectiveStats?.progress !== undefined ? effectiveStats.progress : card.progress);
  const name = tweakedStats?.name !== undefined ? tweakedStats.name : defaultCopy.name;
  const description = tweakedStats?.description !== undefined ? tweakedStats.description : defaultCopy.description;

  // Status flags for dynamic visual coloring & soft breathing pulse
  const energyStatus: StatOutcomeStatus = effectiveStats?.status.energy ?? (
    energy !== card.energy ? (energy > card.energy ? 'buff' : 'debuff') : 'neutral'
  );
  const joyStatus: StatOutcomeStatus = effectiveStats?.status.joy ?? (
    joy !== card.joy ? (joy > card.joy ? 'buff' : 'debuff') : 'neutral'
  );
  const stressStatus: StatOutcomeStatus = effectiveStats?.status.stress ?? (
    stress !== card.stress ? (stress < card.stress ? 'buff' : 'debuff') : 'neutral'
  );
  const understandingStatus: StatOutcomeStatus = effectiveStats?.status.understanding ?? (
    understanding !== card.understanding ? (understanding > card.understanding ? 'buff' : 'debuff') : 'neutral'
  );
  const progressStatus: StatOutcomeStatus = effectiveStats?.status.progress ?? (
    progress !== card.progress ? (progress > card.progress ? 'buff' : 'debuff') : 'neutral'
  );

  const getPulseClass = (status: StatOutcomeStatus) => {
    if (status === 'buff') return 'stat-pulse-buff';
    if (status === 'debuff') return 'stat-pulse-debuff';
    return '';
  };

  // Scale calculation from Figma base size (1088 x 1456)
  const baseWidth = 1088;
  const baseHeight = 1456;
  const scale = width / baseWidth;
  const height = width * (baseHeight / baseWidth);

  // Responsive title font size to prevent overflow clipping (Figma base: 72px)
  const getStandardTitleFontSize = (str: string) => {
    if (str.length > 28) return '46px';
    if (str.length > 22) return '54px';
    if (str.length > 16) return '62px';
    return '72px';
  };

  return (
    <div
      style={{ width, height }}
      className={`relative select-none overflow-hidden rounded-2xl transition-all duration-200 ${
        isPlayed
          ? 'ring-4 ring-amber-400 shadow-2xl scale-[1.03]'
          : isHovered
          ? 'shadow-2xl -translate-y-2 scale-[1.02]'
          : isPlayable || templateType === 'logical_fallacy' || templateType === 'senja_negative'
          ? 'shadow-xl'
          : 'opacity-70 grayscale-[25%]'
      }`}
    >
      {/* 1088x1456 GPU-Scaled Master Canvas */}
      <div
        style={{
          width: baseWidth,
          height: baseHeight,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
        className="relative bg-transparent overflow-hidden"
      >
        {/* ========================================================= */}
        {/* 1. AUTO-SLOTTED CARD ILLUSTRATION (Underneath the Frame) */}
        {/* ========================================================= */}
        {templateType === 'standar' && (
          <div className="absolute left-[145px] top-[127px] w-[811px] h-[811px] rounded-[32px] overflow-hidden bg-stone-900">
            <img src={illustrationSrc} alt={name} className="w-full h-full object-cover pointer-events-none" draggable={false} />
          </div>
        )}
        {karsaSinId && (
          <KarsaFigmaCardLayer
            sin={karsaSinId}
            frameSrc={frameSrc}
            illustrationSrc={illustrationSrc}
            name={name}
            description={description}
            energy={energy}
            joy={joy}
            stress={stress}
            understanding={understanding}
            progress={progress}
            energyStatus={energyStatus}
            joyStatus={joyStatus}
            stressStatus={stressStatus}
            understandingStatus={understandingStatus}
            progressStatus={progressStatus}
          />
        )}
        {templateType === 'fabian' && (
          <div className="absolute left-[136px] top-[93px] w-[811px] h-[811px] rounded-[32px] overflow-hidden bg-stone-900">
            <img src={illustrationSrc} alt={name} className="w-full h-full object-cover pointer-events-none" draggable={false} />
          </div>
        )}
        {templateType === 'rendra' && (
          <div className="absolute left-[138px] top-[133px] w-[811px] h-[811px] rounded-[32px] overflow-hidden bg-stone-900">
            <img src={illustrationSrc} alt={name} className="w-full h-full object-cover pointer-events-none" draggable={false} />
          </div>
        )}
        {templateType === 'bhumi' && (
          <div className="absolute left-[138px] top-[134px] w-[811px] h-[811px] rounded-[32px] overflow-hidden bg-stone-900">
            <img src={illustrationSrc} alt={name} className="w-full h-full object-cover pointer-events-none" draggable={false} />
          </div>
        )}
        {templateType === 'mahika' && (
          <div className="absolute left-[138px] top-[137px] w-[811px] h-[811px] rounded-[32px] overflow-hidden bg-stone-900">
            <img src={illustrationSrc} alt={name} className="w-full h-full object-cover pointer-events-none" draggable={false} />
          </div>
        )}
        {templateType === 'logical_fallacy' && (
          <div className="absolute left-[139px] top-[99px] w-[811px] h-[811px] rounded-[32px] overflow-hidden bg-stone-900">
            <img src={illustrationSrc} alt={name} className="w-full h-full object-cover pointer-events-none" draggable={false} />
          </div>
        )}
        {templateType === 'senja_negative' && (
          <div className="absolute left-[131px] top-[93px] w-[825px] h-[825px] rounded-[32px] overflow-hidden bg-stone-950">
            <img src={illustrationSrc} alt={name} className="w-full h-full object-cover pointer-events-none" draggable={false} />
          </div>
        )}

        {/* ========================================================= */}
        {/* 2. THE HIGH-RESOLUTION FIGMA FRAME TEMPLATE COVER         */}
        {/* ========================================================= */}
        {templateType === 'standar' && (
          <div className="absolute left-0 top-0 w-[1089px] h-[1457px] pointer-events-none">
            <img src={frameSrc} alt="Card Frame" className="w-full h-full object-cover pointer-events-none" draggable={false} />
          </div>
        )}
        {templateType === 'fabian' && (
          <div className="absolute left-[-64px] top-[-87px] w-[1216px] h-[1629px] pointer-events-none">
            <img src={frameSrc} alt="Card Frame" className="w-full h-full object-cover pointer-events-none" draggable={false} />
          </div>
        )}
        {templateType === 'rendra' && (
          <div className="absolute left-[-49px] top-[-38px] w-[1185px] h-[1588px] pointer-events-none">
            <img src={frameSrc} alt="Card Frame" className="w-full h-full object-cover pointer-events-none" draggable={false} />
          </div>
        )}
        {templateType === 'bhumi' && (
          <div className="absolute left-[-37px] top-[-28px] w-[1162px] h-[1556px] pointer-events-none">
            <img src={frameSrc} alt="Card Frame" className="w-full h-full object-cover pointer-events-none" draggable={false} />
          </div>
        )}
        {templateType === 'mahika' && (
          <div className="absolute left-[-41px] top-[-55px] w-[1169px] h-[1566px] pointer-events-none">
            <img src={frameSrc} alt="Card Frame" className="w-full h-full object-cover pointer-events-none" draggable={false} />
          </div>
        )}
        {templateType === 'logical_fallacy' && (
          <div className="absolute left-0 top-0 w-[1088px] h-[1451px] pointer-events-none">
            <img src={frameSrc} alt="Card Frame" className="w-full h-full object-cover pointer-events-none" draggable={false} />
          </div>
        )}
        {templateType === 'senja_negative' && (
          <div className="absolute left-[-16px] top-[-22px] w-[1120px] h-[1500px] pointer-events-none">
            <img src={frameSrc} alt="Card Frame" className="w-full h-full object-cover pointer-events-none" draggable={false} />
          </div>
        )}

        {/* ========================================================= */}
        {/* 3. DYNAMIC TEXT & STAT NUMBERS PER TEMPLATE               */}
        {/* Verified 1:1 Pixel-Perfect Coordinates, Strokes & Shadows */}
        {/* ========================================================= */}

        {/* --- A. STANDARD TEMPLATE (Template-Kartu-Standar) --- */}
        {templateType === 'standar' && (
          <>
            {/* Joy (Middle circle: exact Figma center: 545.5px, 873px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex flex-col font-bold h-[130px] justify-center leading-[1.08] left-[545.5px] text-[84px] text-center top-[873px] tracking-[-8.4px] w-[131px]"
              style={{ fontFamily: "'Comfortaa', cursive, sans-serif" }}
            >
              <p
                className={getPulseClass(joyStatus)}
                style={{
                  color: getStatColor('joy', joyStatus),
                  ['--stat-base-color' as any]: '#f0e714',
                }}
              >
                {joy >= 0 ? `+${joy}` : joy}
              </p>
            </div>

            {/* Energy (Left circle: exact Figma center: 342.5px, 873px, dynamic modified color) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex flex-col font-bold h-[130px] justify-center leading-[1.08] left-[342.5px] text-[84px] text-center top-[873px] tracking-[-8.4px] w-[131px]"
              style={{ fontFamily: "'Comfortaa', cursive, sans-serif" }}
            >
              <p
                className={getPulseClass(energyStatus)}
                style={{
                  color: getStatColor('energy', energyStatus),
                  ['--stat-base-color' as any]: '#5170ff',
                }}
              >
                {energy}
              </p>
            </div>

            {/* Stress (Right circle: exact Figma center: 747.5px, 873px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex flex-col font-bold h-[130px] justify-center leading-[1.08] left-[747.5px] text-[84px] text-center top-[873px] tracking-[-8.4px] w-[131px]"
              style={{ fontFamily: "'Comfortaa', cursive, sans-serif" }}
            >
              <p
                className={getPulseClass(stressStatus)}
                style={{
                  color: getStatColor('stress', stressStatus),
                  ['--stat-base-color' as any]: '#ff3600',
                }}
              >
                {stress >= 0 ? `+${stress}` : stress}
              </p>
            </div>

            {/* Progress (Bottom-Right Rosette: exact Figma center: 917.5px, 1277px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex flex-col font-bold h-[134px] justify-center leading-[1.08] left-[917.5px] text-[84px] text-center top-[1277px] tracking-[-8.4px] w-[141px]"
              style={{ fontFamily: "'Comfortaa', cursive, sans-serif" }}
            >
              <p
                className={getPulseClass(progressStatus)}
                style={{
                  color: getStatColor('progress', progressStatus),
                  ['--stat-base-color' as any]: '#ff73fe',
                }}
              >
                +{progress}
              </p>
            </div>

            {/* Understanding (Bottom-Left Rosette: exact Figma center: 181px, 1277px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex flex-col font-bold h-[134px] justify-center leading-[1.08] left-[181px] text-[84px] text-center top-[1277px] tracking-[-8.4px] w-[142px]"
              style={{ fontFamily: "'Comfortaa', cursive, sans-serif" }}
            >
              <p
                className={getPulseClass(understandingStatus)}
                style={{
                  color: getStatColor('understanding', understandingStatus),
                  ['--stat-base-color' as any]: '#ff976a',
                }}
              >
                +{understanding}
              </p>
            </div>

            {/* Title (Positioned on the notebook title line at top: 1018px, whitespace-nowrap) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center left-[541px] text-[#1a1817] text-center top-[1018px] w-[784px] overflow-visible"
              style={{
                fontFamily: "'Indie Flower', cursive",
                fontSize: getStandardTitleFontSize(name),
                filter: 'drop-shadow(2px 2px 0px rgba(0,0,0,0.37))',
                textShadow: '2px 2px 0px rgba(0,0,0,0.37)',
                lineHeight: 1.1,
              }}
            >
              <span className="whitespace-nowrap px-2">{name}</span>
            </div>

            {/* Description (Topped at top-[1060px], left: 544px, width: 772px on notebook lines) */}
            <div
              className="-translate-x-1/2 absolute left-[544px] text-black text-center top-[1060px] tracking-[-1.2px] w-[772px] overflow-visible"
              style={{
                fontFamily: "'Indie Flower', cursive",
                fontSize: '38px',
                lineHeight: 1.12,
              }}
            >
              <p>{description}</p>
            </div>
          </>
        )}

        {/* --- B. FABIAN TEMPLATE (Template-Fabian - Side Hustle) --- */}
        {templateType === 'fabian' && (
          <>
            {/* Joy (exact Figma center: 545.5px, 868px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex flex-col h-[130px] justify-center leading-[1.08] left-[545.5px] not-italic text-[96px] text-center top-[868px] w-[131px]"
              style={{ fontFamily: "'Jockey One', sans-serif" }}
            >
              <p
                className={getPulseClass(joyStatus)}
                style={{
                  color: getStatColor('joy', joyStatus),
                  ['--stat-base-color' as any]: '#f0e714',
                }}
              >
                {joy >= 0 ? `+${joy}` : joy}
              </p>
            </div>

            {/* Energy (exact Figma center: 342.5px, 868px, dynamic modified color) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex flex-col h-[130px] justify-center leading-[1.08] left-[342.5px] not-italic text-[96px] text-center top-[868px] w-[131px]"
              style={{ fontFamily: "'Jockey One', sans-serif" }}
            >
              <p
                className={getPulseClass(energyStatus)}
                style={{
                  color: getStatColor('energy', energyStatus),
                  ['--stat-base-color' as any]: '#5170ff',
                }}
              >
                {energy}
              </p>
            </div>

            {/* Stress (exact Figma center: 747.5px, 868px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex flex-col h-[130px] justify-center leading-[1.08] left-[747.5px] not-italic text-[96px] text-center top-[868px] w-[131px]"
              style={{ fontFamily: "'Jockey One', sans-serif" }}
            >
              <p
                className={getPulseClass(stressStatus)}
                style={{
                  color: getStatColor('stress', stressStatus),
                  ['--stat-base-color' as any]: '#ff3600',
                }}
              >
                {stress >= 0 ? `+${stress}` : stress}
              </p>
            </div>

            {/* Progress (exact Figma center: 918.5px, 1273px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex flex-col h-[130px] justify-center leading-[1.08] left-[918.5px] not-italic text-[96px] text-center top-[1273px] w-[125px]"
              style={{ fontFamily: "'Jockey One', sans-serif" }}
            >
              <p
                className={getPulseClass(progressStatus)}
                style={{
                  color: getStatColor('progress', progressStatus),
                  ['--stat-base-color' as any]: '#ff73fe',
                }}
              >
                +{progress}
              </p>
            </div>

            {/* Understanding (exact Figma center: 176.5px, 1273px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex flex-col h-[130px] justify-center leading-[1.08] left-[176.5px] not-italic text-[96px] text-center top-[1273px] w-[125px]"
              style={{ fontFamily: "'Jockey One', sans-serif" }}
            >
              <p
                className={getPulseClass(understandingStatus)}
                style={{
                  color: getStatColor('understanding', understandingStatus),
                  ['--stat-base-color' as any]: '#ff976a',
                }}
              >
                +{understanding}
              </p>
            </div>

            {/* Title (Vibrant orange with drop-shadow, center: 545px, 1009px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center left-[545px] not-italic text-[#ff5a23] text-[96px] text-center top-[1009px] w-[784px] overflow-visible"
              style={{
                fontFamily: "'Jockey One', sans-serif",
                filter: 'drop-shadow(4px 2px 0px rgba(0,0,0,0.37))',
                textShadow: '4px 2px 0px rgba(0,0,0,0.37)',
                lineHeight: 1.1,
              }}
            >
              <span>{name}</span>
            </div>

            {/* Description (Topped at top-[1049px], warm orange, left: 541.5px) */}
            <div
              className="-translate-x-1/2 absolute left-[541.5px] not-italic text-[#e96033] text-[36px] text-center top-[1049px] w-[785px] overflow-visible"
              style={{
                fontFamily: "'Jockey One', sans-serif",
                lineHeight: 1.1,
                filter: 'drop-shadow(1px 1px 0px rgba(0,0,0,0.15))',
                textShadow: '1px 1px 0px rgba(0,0,0,0.15)',
              }}
            >
              <p>{description}</p>
            </div>
          </>
        )}

        {/* --- C. RENDRA TEMPLATE (Template-Rendra - The Devil Himself) --- */}
        {templateType === 'rendra' && (
          <>
            {/* Center Demon Orb (Deep Black with 6px Bright Red Stroke & Dual Shadow, center: 543.5px, 893.5px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center left-[543.5px] not-italic text-[256px] text-center top-[893.5px] w-[225px] overflow-visible"
              style={{
                fontFamily: "'New Rocker', cursive",
                color: '#000000',
                WebkitTextStroke: '6px #ff0000',
                paintOrder: 'stroke fill',
                filter: 'drop-shadow(9px 4px 0px rgba(255,0,0,0.45)) drop-shadow(-9px 4px 0px rgba(0,0,0,0.8))',
                lineHeight: 1,
              }}
            >
              <span>{energy}</span>
            </div>

            {/* Title (Black with 3px Red Stroke & Drop Shadow, center: 543px, 1049px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center left-[543px] not-italic text-[96px] text-center top-[1049px] w-[760px] overflow-visible"
              style={{
                fontFamily: "'New Rocker', cursive",
                color: '#000000',
                WebkitTextStroke: '3px #ff0000',
                paintOrder: 'stroke fill',
                filter: 'drop-shadow(6px 1px 0px rgba(0,0,0,0.25))',
                textShadow: '6px 1px 0px rgba(0,0,0,0.25)',
                lineHeight: 1.1,
              }}
            >
              <span>{name}</span>
            </div>

            {/* Description / Quote (Black with 1.5px Red Stroke & Drop Shadow, top: 1106px) */}
            <div
              className="-translate-x-1/2 absolute left-[543px] not-italic text-[36px] text-black text-center top-[1106px] w-[760px] overflow-visible"
              style={{
                fontFamily: "'New Rocker', cursive",
                lineHeight: 1.17,
                WebkitTextStroke: '1.5px #ff0000',
                paintOrder: 'stroke fill',
                filter: 'drop-shadow(6px 1px 0px rgba(0,0,0,0.18))',
                textShadow: '6px 1px 0px rgba(0,0,0,0.18)',
              }}
            >
              <p>{description}</p>
            </div>
          </>
        )}

        {/* --- D. BHUMI TEMPLATE (Template-Bhumi - Adapt) --- */}
        {templateType === 'bhumi' && (
          <>
            {/* Center Emerald Gem (Lime Green with 4.5px Dark Forest Green Stroke, center: 536.5px, 925px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center left-[536.5px] not-italic text-[#6bd12f] text-[256px] text-center top-[925px] w-[225px] overflow-visible"
              style={{
                fontFamily: "'Mrs Saint Delafield', cursive",
                WebkitTextStroke: '4.5px #084708',
                paintOrder: 'stroke fill',
                filter: 'drop-shadow(8px 4px 0px rgba(8,71,8,0.56))',
                textShadow: '8px 4px 0px rgba(8,71,8,0.56)',
                lineHeight: 1,
              }}
            >
              <span>{energy}</span>
            </div>

            {/* Quote ("Membumilah." with 3px Dark Forest Green Stroke & Drop Shadow, top: 1136.5px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center left-[544px] not-italic text-[#6bd12f] text-[96px] text-center top-[1136.5px] w-[760px] overflow-visible"
              style={{
                fontFamily: "'Niconne', cursive",
                WebkitTextStroke: '3px #084708',
                paintOrder: 'stroke fill',
                filter: 'drop-shadow(2px 3px 0px rgba(8,71,8,0.56))',
                textShadow: '2px 3px 0px rgba(8,71,8,0.56)',
                lineHeight: 1.1,
              }}
            >
              <span>{description || (locale === 'id' ? 'Membumilah.' : 'Adapt.')}</span>
            </div>
          </>
        )}

        {/* --- E. MAHIKA TEMPLATE (Template-Mahika - Revival) --- */}
        {templateType === 'mahika' && (
          <>
            {/* Center Medical Orb (White/Cyan with 4.5px Deep Navy Stroke, center: 543.5px, 882px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center left-[543.5px] not-italic text-[#e6fbfe] text-[256px] text-center top-[882px] w-[225px] overflow-visible"
              style={{
                fontFamily: "'Ephesis', cursive",
                WebkitTextStroke: '4.5px #0d3862',
                paintOrder: 'stroke fill',
                filter: 'drop-shadow(6px 1px 0px rgba(0,0,0,0.25))',
                textShadow: '6px 1px 0px rgba(0,0,0,0.25)',
                lineHeight: 1,
              }}
            >
              <span>{energy}</span>
            </div>

            {/* Title ("Revival" with 3.5px Deep Navy Stroke & Drop Shadow, top: 1145px) */}
            <div
              className="-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center left-[544px] not-italic text-[#e6fbfe] text-[128px] text-center top-[1145px] w-[760px] overflow-visible"
              style={{
                fontFamily: "'Ephesis', cursive",
                WebkitTextStroke: '3.5px #0d3862',
                paintOrder: 'stroke fill',
                filter: 'drop-shadow(6px 1px 0px rgba(0,0,0,0.25))',
                textShadow: '6px 1px 0px rgba(0,0,0,0.25)',
                lineHeight: 1.1,
              }}
            >
              <span>{name || 'Revival'}</span>
            </div>
          </>
        )}

        {/* --- F. LOGICAL FALLACY TEMPLATE (Template-Logical-Fallacy) --- */}
        {templateType === 'logical_fallacy' && (
          <>
            {/* Title (center: 548px, 909.5px, drop-shadow 4px 2px) */}
            <div
              className={`-translate-x-1/2 -translate-y-1/2 absolute flex items-center justify-center left-[548px] not-italic ${
                name.length > 16 ? 'text-[76px]' : 'text-[96px]'
              } text-black text-center top-[909.5px] w-[750px] overflow-visible`}
              style={{
                fontFamily: "'Jolly Lodger', cursive",
                filter: 'drop-shadow(4px 2px 0px rgba(0,0,0,0.37))',
                textShadow: '4px 2px 0px rgba(0,0,0,0.37)',
                lineHeight: 1.1,
              }}
            >
              <span>{name}</span>
            </div>

            {/* Description (Topped at top-[953px], drop-shadow 4px 4px) */}
            <div
              className="-translate-x-1/2 absolute left-[548px] not-italic text-[40px] text-black text-center top-[953px] w-[750px] overflow-visible"
              style={{
                fontFamily: "'Jolly Lodger', cursive",
                lineHeight: 1.08,
                filter: 'drop-shadow(4px 4px 0px rgba(0,0,0,0.24))',
                textShadow: '4px 4px 0px rgba(0,0,0,0.24)',
              }}
            >
              <p>{description}</p>
            </div>
          </>
        )}

        {/* --- G. SENJA NEGATIVE THOUGHT TEMPLATE (Template-Senja, Figma node 10:6) --- */}
        {templateType === 'senja_negative' && (
          <>
            {/* Title (center: 543px, 877.5px, Ephesis white with #ead628 stroke) */}
            <div
              className={`-translate-x-1/2 -translate-y-1/2 absolute flex flex-col justify-center left-[543px] not-italic ${
                name.length > 16 ? 'text-[76px]' : 'text-[96px]'
              } text-white text-center top-[877.5px] w-[676px] h-[107px] overflow-visible`}
              style={{
                fontFamily: "'Ephesis', cursive",
                lineHeight: 1.17,
                WebkitTextStroke: '3.5px #ead628',
                paintOrder: 'stroke fill',
              }}
            >
              <p>{name}</p>
            </div>

            {/* Description (top: 995px, dark #1c1919 ink without stroke/shadow) */}
            <div
              className="-translate-x-1/2 absolute left-[540.5px] not-italic text-[48px] text-[#1c1919] text-center top-[995px] w-[737px] h-[307px] overflow-visible"
              style={{
                fontFamily: "'Indie Flower', cursive",
                lineHeight: 0.98,
              }}
            >
              <p>{description}</p>
            </div>
          </>
        )}
      </div>

      {/* Disabled Scrim Overlay if not playable (excluded for Logical Fallacy & Senja Negative cards) */}
      {!isPlayable && !isPlayed && templateType !== 'logical_fallacy' && templateType !== 'senja_negative' && (
        <div className="absolute inset-0 bg-stone-950/85 rounded-2xl flex flex-col items-center justify-center p-3 text-center pointer-events-none z-30">
          <span className="text-xs font-black text-rose-300 leading-tight px-3 py-1 bg-black/90 border border-rose-500/40 rounded-lg shadow-md">
            {disabledReason ?? (
              locale === 'id' ? 'Energi Tidak Cukup' :
              locale === 'zh' ? '能量不足' :
              locale === 'ja' ? 'エネルギー不足' :
              locale === 'es-MX' ? 'Energía Insuficiente' :
              locale === 'en-slang' ? 'Out of Energy' :
              'Not Enough Energy'
            )}
          </span>
        </div>
      )}
    </div>
  );
};
