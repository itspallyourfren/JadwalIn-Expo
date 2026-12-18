// src/components/CardAuraEffect.tsx - In-game GPU-Accelerated Visual Effects for Exclusive Cards
import React from 'react';
import type { TechniqueId } from '../data/types';

export interface CardAuraEffectProps {
  cardId: TechniqueId | string;
  isHovered?: boolean;
  isPlayed?: boolean;
  isPlayable?: boolean;
  layer?: 'back' | 'front';
  senjaMemoryStatus?: 'POSITIVE_3X' | 'NEGATIVE_EXHAUST' | null;
  isSenjaForcedCard?: boolean;
  isSenjaClaustrum?: boolean;
}

interface AshEmber {
  left: string;
  top: string;
  size: number;
  duration: string;
  delay: string;
  driftX: string;
  driftY: string;
  color: string;
  glow: string;
}

// 20 High-density ash and burning ember motes for Rendra (TEK_38)
const RENDRA_ASH_EMBERS: AshEmber[] = [
  { left: '18%', top: '80%', size: 5, duration: '2.5s', delay: '-0.3s', driftX: '-25px', driftY: '-130px', color: '#F59E0B', glow: '#D97706' },
  { left: '80%', top: '75%', size: 6, duration: '2.9s', delay: '-1.1s', driftX: '30px', driftY: '-150px', color: '#EF4444', glow: '#DC2626' },
  { left: '12%', top: '45%', size: 4, duration: '2.4s', delay: '-1.8s', driftX: '-35px', driftY: '-90px', color: '#F97316', glow: '#EA580C' },
  { left: '86%', top: '40%', size: 5, duration: '2.7s', delay: '-0.7s', driftX: '35px', driftY: '-95px', color: '#FDE047', glow: '#F59E0B' },
  { left: '50%', top: '88%', size: 7, duration: '3.1s', delay: '-2.1s', driftX: '8px', driftY: '-170px', color: '#DC2626', glow: '#991B1B' },
  { left: '26%', top: '22%', size: 4, duration: '2.2s', delay: '-1.5s', driftX: '-20px', driftY: '-80px', color: '#D97706', glow: '#B45309' },
  { left: '72%', top: '24%', size: 3, duration: '2.6s', delay: '-0.2s', driftX: '20px', driftY: '-85px', color: '#FEF08A', glow: '#FDE047' },
  { left: '6%', top: '60%', size: 5, duration: '3.0s', delay: '-2.4s', driftX: '-30px', driftY: '-110px', color: '#EF4444', glow: '#B91C1C' },
  { left: '92%', top: '58%', size: 4, duration: '2.5s', delay: '-0.9s', driftX: '28px', driftY: '-105px', color: '#EA580C', glow: '#C2410C' },
  { left: '44%', top: '92%', size: 5, duration: '3.2s', delay: '-1.7s', driftX: '-10px', driftY: '-160px', color: '#F59E0B', glow: '#D97706' },
  { left: '30%', top: '75%', size: 3, duration: '2.1s', delay: '-0.8s', driftX: '-18px', driftY: '-120px', color: '#F97316', glow: '#EA580C' },
  { left: '65%', top: '82%', size: 4, duration: '2.8s', delay: '-1.9s', driftX: '22px', driftY: '-140px', color: '#FEF08A', glow: '#F59E0B' },
  { left: '15%', top: '65%', size: 5, duration: '2.6s', delay: '-1.3s', driftX: '-28px', driftY: '-100px', color: '#DC2626', glow: '#7F1D1D' },
  { left: '84%', top: '62%', size: 4, duration: '2.7s', delay: '-0.5s', driftX: '26px', driftY: '-115px', color: '#F59E0B', glow: '#B45309' },
  { left: '35%', top: '88%', size: 3, duration: '2.3s', delay: '-2.2s', driftX: '-12px', driftY: '-135px', color: '#FB923C', glow: '#EA580C' },
  { left: '58%', top: '86%', size: 4, duration: '2.9s', delay: '-1.6s', driftX: '16px', driftY: '-145px', color: '#F87171', glow: '#DC2626' },
  { left: '8%', top: '35%', size: 3, duration: '2.0s', delay: '-1.0s', driftX: '-25px', driftY: '-70px', color: '#FACC15', glow: '#EAB308' },
  { left: '90%', top: '30%', size: 4, duration: '2.4s', delay: '-0.1s', driftX: '25px', driftY: '-75px', color: '#F59E0B', glow: '#D97706' },
  { left: '22%', top: '15%', size: 3, duration: '1.9s', delay: '-1.4s', driftX: '-15px', driftY: '-60px', color: '#EF4444', glow: '#B91C1C' },
  { left: '76%', top: '18%', size: 4, duration: '2.2s', delay: '-0.6s', driftX: '18px', driftY: '-65px', color: '#FB923C', glow: '#EA580C' },
];

// 8 lightweight gloomy black, pale white, and faded yellow motes for Senja (NEG_01..NEG_05)
const SENJA_GLOOM_MOTES: AshEmber[] = [
  { left: '16%', top: '82%', size: 5, duration: '2.6s', delay: '-0.2s', driftX: '-22px', driftY: '-125px', color: '#09090B', glow: 'none' },
  { left: '84%', top: '76%', size: 5, duration: '3.0s', delay: '-1.0s', driftX: '24px', driftY: '-135px', color: '#FAFAFA', glow: 'none' },
  { left: '12%', top: '46%', size: 4, duration: '2.4s', delay: '-1.7s', driftX: '-26px', driftY: '-85px', color: '#EAD628', glow: 'none' },
  { left: '88%', top: '42%', size: 5, duration: '2.7s', delay: '-0.6s', driftX: '26px', driftY: '-90px', color: '#18181B', glow: 'none' },
  { left: '48%', top: '90%', size: 6, duration: '3.1s', delay: '-2.0s', driftX: '6px', driftY: '-150px', color: '#09090B', glow: 'none' },
  { left: '26%', top: '22%', size: 4, duration: '2.3s', delay: '-1.4s', driftX: '-16px', driftY: '-70px', color: '#F4F4F5', glow: 'none' },
  { left: '74%', top: '24%', size: 4, duration: '2.5s', delay: '-0.3s', driftX: '16px', driftY: '-75px', color: '#FACC15', glow: 'none' },
  { left: '62%', top: '86%', size: 4, duration: '2.8s', delay: '-1.6s', driftX: '14px', driftY: '-130px', color: '#EAD628', glow: 'none' },
];

export const CardAuraEffect: React.FC<CardAuraEffectProps> = ({
  cardId,
  isHovered = false,
  isPlayed = false,
  isPlayable = true,
  layer = 'back',
}) => {
  const isRendraDevil = cardId === 'TEK_38';
  const isBhumiAdapt = cardId === 'TEK_36';
  const isMahikaRevival = cardId === 'TEK_37';
  const isFabianHustle = cardId === 'TEK_23';
  const isSenjaNegative = typeof cardId === 'string' && cardId.startsWith('NEG_');

  // Zero DOM/GPU overhead for regular technique cards during Rumination (badges alone denote active effects)
  if (
    !isRendraDevil &&
    !isBhumiAdapt &&
    !isMahikaRevival &&
    !isFabianHustle &&
    !isSenjaNegative
  ) {
    return null;
  }

  const isIntensified = isHovered || isPlayed;
  const playableDim = !isPlayable ? 'opacity-40' : '';

  // ==========================================================
  // 1. LAYER BACK: BEHIND-THE-CARD BALANCED OUTWARD EMANATION
  // ==========================================================
  if (layer === 'back') {
    // A. RENDRA (TEK_38): High-Density Ash & Ember Motes + Demonic Backlight
    if (isRendraDevil) {
      return (
        <div
          className={`pointer-events-none absolute -inset-6 z-0 overflow-visible transition-all duration-300 ${playableDim}`}
          aria-hidden="true"
        >
          {/* Deep Demonic Radial Glow (Balanced 360-degree emanation) */}
          <div
            className={`demon-backlight absolute -inset-4 rounded-full transition-transform duration-300 ${
              isIntensified ? 'scale-105' : 'scale-100'
            }`}
            style={{
              backgroundColor: 'rgba(220, 38, 38, 0.48)',
              filter: 'blur(14px)',
            }}
          />

          {/* 20 Ash & Ember Motes Drifting Outwards */}
          {RENDRA_ASH_EMBERS.map((ember, i) => (
            <span
              key={`rendra-ash-${i}`}
              className="ember-radial absolute rounded-full pointer-events-none"
              style={
                {
                  left: ember.left,
                  top: ember.top,
                  width: `${ember.size}px`,
                  height: `${ember.size}px`,
                  backgroundColor: ember.color,
                  boxShadow: `0 0 ${ember.size + 4}px ${ember.glow}`,
                  '--dur': ember.duration,
                  '--delay': ember.delay,
                  '--drift-x': ember.driftX,
                  '--drift-y': ember.driftY,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      );
    }

    // B. BHUMI (TEK_36): Back Layer of Campus Leaves
    if (isBhumiAdapt) {
      return (
        <div
          className={`pointer-events-none absolute -inset-6 z-0 overflow-visible transition-all duration-300 ${playableDim}`}
          aria-hidden="true"
        >
          {/* Emerald Backlight */}
          <div
            className="emerald-backlight absolute -inset-4 rounded-full"
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.42)',
              filter: 'blur(14px)',
            }}
          />

          {/* 4 Leaves floating out from behind the card */}
          <i
            className="campus-leaf-shape opacity-80"
            style={
              {
                width: '16px',
                height: '24px',
                left: '12%',
                top: '18%',
                background: '#84CC16',
                '--leaf-dur': '4.5s',
                '--leaf-delay': '-0.5s',
                '--leaf-x': '-55px',
                '--leaf-y': '140px',
                '--rot-start': '20deg',
                '--rot-end': '220deg',
              } as React.CSSProperties
            }
          />
          <i
            className="campus-leaf-shape opacity-80"
            style={
              {
                width: '14px',
                height: '22px',
                left: '85%',
                top: '22%',
                background: '#22C55E',
                '--leaf-dur': '5.0s',
                '--leaf-delay': '-1.8s',
                '--leaf-x': '55px',
                '--leaf-y': '160px',
                '--rot-start': '-30deg',
                '--rot-end': '180deg',
              } as React.CSSProperties
            }
          />
          <i
            className="campus-leaf-shape opacity-75"
            style={
              {
                width: '18px',
                height: '26px',
                left: '8%',
                top: '50%',
                background: '#EAB308',
                '--leaf-dur': '4.8s',
                '--leaf-delay': '-2.6s',
                '--leaf-x': '-60px',
                '--leaf-y': '130px',
                '--rot-start': '45deg',
                '--rot-end': '260deg',
              } as React.CSSProperties
            }
          />
          <i
            className="campus-leaf-shape opacity-80"
            style={
              {
                width: '15px',
                height: '23px',
                left: '90%',
                top: '55%',
                background: '#10B981',
                '--leaf-dur': '4.2s',
                '--leaf-delay': '-0.9s',
                '--leaf-x': '45px',
                '--leaf-y': '150px',
                '--rot-start': '-15deg',
                '--rot-end': '195deg',
              } as React.CSSProperties
            }
          />
        </div>
      );
    }

    // C. MAHIKA (TEK_37): Soft Cyan Ambient Backlight
    if (isMahikaRevival) {
      return (
        <div
          className={`pointer-events-none absolute -inset-6 z-0 overflow-visible transition-all duration-300 ${playableDim}`}
          aria-hidden="true"
        >
          <div
            className="absolute -inset-4 rounded-full transition-transform duration-300"
            style={{
              backgroundColor: 'rgba(6, 182, 212, 0.38)',
              filter: 'blur(14px)',
            }}
          />
        </div>
      );
    }

    // D. FABIAN (TEK_23): Soft Gold Ambient Backlight
    if (isFabianHustle) {
      return (
        <div
          className={`pointer-events-none absolute -inset-6 z-0 overflow-visible transition-all duration-300 ${playableDim}`}
          aria-hidden="true"
        >
          <div
            className="gold-backlight absolute -inset-4 rounded-full transition-transform duration-300"
            style={{
              backgroundColor: 'rgba(245, 158, 11, 0.42)',
              filter: 'blur(14px)',
            }}
          />
        </div>
      );
    }

    // E. SENJA NEGATIVE THOUGHTS (NEG_01..NEG_05): Lightweight Darkroom Rim Aura + 8 Motes (Zero Blur)
    if (isSenjaNegative) {
      return (
        <div
          className="pointer-events-none absolute -inset-4 z-0 overflow-visible transition-transform duration-300"
          aria-hidden="true"
        >
          <div
            className={`senja-gloom-backlight absolute inset-1.5 rounded-3xl border-2 border-[#EAD628]/45 bg-[#09090B]/55 transition-transform duration-300 ${
              isIntensified ? 'scale-103' : 'scale-100'
            }`}
          />
          {SENJA_GLOOM_MOTES.map((mote, i) => (
            <span
              key={`senja-gloom-${i}`}
              className="ember-radial absolute rounded-full pointer-events-none"
              style={
                {
                  left: mote.left,
                  top: mote.top,
                  width: `${mote.size}px`,
                  height: `${mote.size}px`,
                  backgroundColor: mote.color,
                  '--dur': mote.duration,
                  '--delay': mote.delay,
                  '--drift-x': mote.driftX,
                  '--drift-y': mote.driftY,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      );
    }

    return null;
  }

  // ==========================================================
  // 2. LAYER FRONT: FRONT SURFACE SHIMMER, STARS, & LEAVES
  // ==========================================================
  if (layer === 'front') {
    // A. BHUMI (TEK_36): Front Layer of Campus Leaves Drifting across Front of Card
    if (isBhumiAdapt) {
      return (
        <div
          className={`pointer-events-none absolute inset-0 z-30 overflow-visible ${playableDim}`}
          aria-hidden="true"
        >
          <i
            className="campus-leaf-shape shadow-md"
            style={
              {
                width: '17px',
                height: '25px',
                left: '28%',
                top: '15%',
                background: '#84CC16',
                '--leaf-dur': '4.4s',
                '--leaf-delay': '-1.0s',
                '--leaf-x': '-35px',
                '--leaf-y': '180px',
                '--rot-start': '30deg',
                '--rot-end': '240deg',
              } as React.CSSProperties
            }
          />
          <i
            className="campus-leaf-shape shadow-md"
            style={
              {
                width: '15px',
                height: '22px',
                left: '62%',
                top: '25%',
                background: '#EAB308',
                '--leaf-dur': '4.9s',
                '--leaf-delay': '-2.2s',
                '--leaf-x': '30px',
                '--leaf-y': '170px',
                '--rot-start': '-20deg',
                '--rot-end': '210deg',
              } as React.CSSProperties
            }
          />
          <i
            className="campus-leaf-shape shadow-md"
            style={
              {
                width: '18px',
                height: '26px',
                left: '40%',
                top: '45%',
                background: '#22C55E',
                '--leaf-dur': '4.6s',
                '--leaf-delay': '-0.2s',
                '--leaf-x': '-25px',
                '--leaf-y': '160px',
                '--rot-start': '45deg',
                '--rot-end': '270deg',
              } as React.CSSProperties
            }
          />
          <i
            className="campus-leaf-shape shadow-md"
            style={
              {
                width: '14px',
                height: '21px',
                left: '70%',
                top: '55%',
                background: '#F59E0B',
                '--leaf-dur': '5.2s',
                '--leaf-delay': '-3.0s',
                '--leaf-x': '40px',
                '--leaf-y': '150px',
                '--rot-start': '-35deg',
                '--rot-end': '170deg',
              } as React.CSSProperties
            }
          />
        </div>
      );
    }

    // B. MAHIKA (TEK_37): Front Surface Cyan-White Diamond Shimmer & Stars
    if (isMahikaRevival) {
      return (
        <div
          className={`pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl ${playableDim}`}
          aria-hidden="true"
        >
          {/* Diagonal Diamond Sheen Sweep */}
          <div className="cyan-sheen absolute -inset-full" style={{ mixBlendMode: 'overlay' }}>
            <div
              className="w-1/4 mx-auto h-full -skew-x-25"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.35)',
              }}
            />
          </div>

          {/* Twinkling Cyan-White Diamond Sparkles */}
          <div
            className="cyan-twinkle absolute text-cyan-200"
            style={
              {
                top: '22%',
                left: '20%',
                fontSize: '18px',
                filter: 'drop-shadow(0 0 6px #67E8F9)',
                '--twinkle-dur': '2.2s',
                '--twinkle-delay': '-0.4s',
              } as React.CSSProperties
            }
          >
            ✦
          </div>
          <div
            className="cyan-twinkle absolute text-white"
            style={
              {
                top: '42%',
                right: '22%',
                fontSize: '22px',
                filter: 'drop-shadow(0 0 8px #A5F3FC)',
                '--twinkle-dur': '2.6s',
                '--twinkle-delay': '-1.2s',
              } as React.CSSProperties
            }
          >
            ✦
          </div>
          <div
            className="cyan-twinkle absolute text-cyan-300"
            style={
              {
                top: '65%',
                left: '30%',
                fontSize: '16px',
                filter: 'drop-shadow(0 0 6px #38BDF8)',
                '--twinkle-dur': '2.0s',
                '--twinkle-delay': '-1.7s',
              } as React.CSSProperties
            }
          >
            ✦
          </div>
          <div
            className="cyan-twinkle absolute text-white"
            style={
              {
                top: '75%',
                right: '28%',
                fontSize: '18px',
                filter: 'drop-shadow(0 0 6px #E0F2FE)',
                '--twinkle-dur': '2.4s',
                '--twinkle-delay': '-0.8s',
              } as React.CSSProperties
            }
          >
            ✦
          </div>
        </div>
      );
    }

    // C. FABIAN (TEK_23): Front Surface True Metallic Gold Luster & Stars
    if (isFabianHustle) {
      return (
        <div
          className={`pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl ${playableDim}`}
          aria-hidden="true"
        >
          {/* Luxurious Metallic Gold Sheen Sweep */}
          <div className="gold-sheen absolute -inset-full" style={{ mixBlendMode: 'color-dodge' }}>
            <div
              className="w-1/4 mx-auto h-full -skew-x-25"
              style={{
                backgroundColor: 'rgba(253, 224, 71, 0.42)',
              }}
            />
          </div>

          {/* Twinkling 4-Point Gold Stars (Beneran EMAS) */}
          <div
            className="gold-twinkle absolute text-yellow-300"
            style={
              {
                top: '25%',
                left: '22%',
                fontSize: '20px',
                filter: 'drop-shadow(0 0 8px #FDE047)',
                '--gold-star-dur': '2.0s',
                '--gold-star-delay': '-0.3s',
              } as React.CSSProperties
            }
          >
            ★
          </div>
          <div
            className="gold-twinkle absolute text-amber-200"
            style={
              {
                top: '40%',
                right: '20%',
                fontSize: '24px',
                filter: 'drop-shadow(0 0 10px #F59E0B)',
                '--gold-star-dur': '2.5s',
                '--gold-star-delay': '-1.1s',
              } as React.CSSProperties
            }
          >
            ★
          </div>
          <div
            className="gold-twinkle absolute text-yellow-100"
            style={
              {
                top: '62%',
                left: '28%',
                fontSize: '18px',
                filter: 'drop-shadow(0 0 8px #FEF08A)',
                '--gold-star-dur': '2.1s',
                '--gold-star-delay': '-1.6s',
              } as React.CSSProperties
            }
          >
            ★
          </div>
          <div
            className="gold-twinkle absolute text-amber-300"
            style={
              {
                top: '78%',
                right: '26%',
                fontSize: '20px',
                filter: 'drop-shadow(0 0 8px #F59E0B)',
                '--gold-star-dur': '2.7s',
                '--gold-star-delay': '-0.7s',
              } as React.CSSProperties
            }
          >
            ★
          </div>
        </div>
      );
    }

    // D. SENJA NEGATIVE THOUGHTS (NEG_01..NEG_05): Lightweight Monochrome Bling-Bling (Zero drop-shadow / mix-blend)
    if (isSenjaNegative) {
      const blings = [
        { top: '20%', left: '18%', size: 19, dark: false, dur: '2.0s', delay: '-0.2s' },
        { top: '30%', left: '78%', size: 22, dark: true, dur: '2.4s', delay: '-1.1s' },
        { top: '54%', left: '24%', size: 18, dark: true, dur: '2.2s', delay: '-0.7s' },
        { top: '74%', left: '72%', size: 20, dark: false, dur: '2.3s', delay: '-1.6s' },
      ];
      return (
        <div
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl"
          aria-hidden="true"
        >
          <div className="cyan-sheen absolute -inset-full">
            <div
              className="w-1/4 mx-auto h-full -skew-x-25"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.14)',
              }}
            />
          </div>
          {blings.map((b, idx) => (
            <div
              key={`senja-bling-${idx}`}
              className={`${b.dark ? 'senja-bling-dark text-[#09090B]' : 'senja-bling-light text-white'} absolute font-black`}
              style={
                {
                  top: b.top,
                  left: b.left,
                  fontSize: `${b.size}px`,
                  '--bling-dur': b.dur,
                  '--bling-delay': b.delay,
                } as React.CSSProperties
              }
            >
              ✦
            </div>
          ))}
        </div>
      );
    }

    return null;
  }

  return null;
};
