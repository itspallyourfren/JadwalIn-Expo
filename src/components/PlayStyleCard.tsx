// src/components/PlayStyleCard.tsx - Physical Memo Card displaying Play Style Profile
import React from 'react';
import { Compass, Sparkles, Activity, Clock, Target, ShieldCheck } from 'lucide-react';
import type { PlayStyleProfile } from '../engine/playStyle';
import { useSettingsStore } from '../store/useSettingsStore';
import { t, tPlayStyleCategory } from '../engine/i18n';

interface PlayStyleCardProps {
  profile: PlayStyleProfile;
}

export const PlayStyleCard: React.FC<PlayStyleCardProps> = ({ profile }) => {
  const locale = useSettingsStore((s) => s.locale);
  const getDimensionIcon = (key: string) => {
    switch (key) {
      case 'tempo':
        return <Activity size={18} className="text-emerald-700" />;
      case 'timing':
        return <Clock size={18} className="text-indigo-700" />;
      case 'decision':
        return <Compass size={18} className="text-amber-700" />;
      case 'focus':
        return <Target size={18} className="text-rose-700" />;
      default:
        return <Sparkles size={18} className="text-amber-700" />;
    }
  };

  return (
    <div className="w-full p-5 rounded-2xl bg-[#FAF6EE] border-2 border-[#D4C3A3] shadow-md text-[#3D2614] select-none">
      {/* Header Banner */}
      <div className="flex items-start justify-between pb-3 border-b border-[#D4C3A3]/60 mb-3.5 gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-[#EADBCE] border border-[#CBB59D] text-xs font-black uppercase tracking-wider text-[#5C3D24] flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-emerald-700" />
              <span>{t('playStyle.reportTitle', undefined, locale)}</span>
            </span>
            <span className={`px-2.5 py-0.5 rounded-full border text-xs font-black uppercase tracking-wider ${profile.badgeColor}`}>
              {tPlayStyleCategory(profile.dominantCategory, locale)}
            </span>
          </div>
          <h3 className="text-2xl font-black text-[#3D2614] leading-tight">
            {profile.title}
          </h3>
          <p className="text-sm font-bold text-[#8C6D53] mt-0.5">
            {profile.tagline}
          </p>
        </div>
      </div>

      {/* Main Narrative Description */}
      <p className="text-sm font-medium text-[#5C3D24] leading-relaxed bg-[#F5EFE6] p-3 rounded-xl border border-[#D4C3A3]/50 mb-3.5">
        {profile.description}
      </p>

      {/* MBTI Mirror Strip */}
      {profile.mbtiMirror && (
        <div className="mb-3.5 p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-black text-[#3D2614]">
              <span className="text-[#7A583A] uppercase tracking-wider">{t('playStyle.mbtiCharLabel', undefined, locale)}:</span>
              <span className="px-2 py-0.5 rounded bg-[#3D2614] text-[#FAF6EE] tracking-wider">{profile.mbtiMirror.characterMbti}</span>
              <span className="text-[#8C6D53]">vs</span>
              <span className="text-[#7A583A] uppercase tracking-wider">{t('playStyle.mbtiRunLabel', undefined, locale)}:</span>
              <span className="px-2 py-0.5 rounded bg-[#B45309] text-white tracking-wider">{profile.mbtiMirror.playerRunMbti}</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] text-xs font-black">
              {t('playStyle.mbtiSyncLabel', { percent: profile.mbtiMirror.syncPercent }, locale)}
            </span>
          </div>
          <p className="text-xs font-semibold text-[#78350F] leading-snug">
            {profile.mbtiMirror.mirrorNote}
          </p>
        </div>
      )}

      {/* 4 Dimension Meters Grid */}
      <div className="grid grid-cols-2 gap-3">
        {profile.dimensions.map((dim) => (
          <div
            key={dim.key}
            className="p-3 rounded-xl bg-[#FAF6EE] border border-[#D4C3A3]/70 flex flex-col justify-between shadow-2xs"
          >
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="text-xs font-black uppercase tracking-wider text-[#8C6D53] flex items-center gap-1.5">
                  {getDimensionIcon(dim.key)}
                  <span>{dim.label}</span>
                </span>
                <span className="text-xs font-black text-[#3D2614]">
                  {dim.value}
                </span>
              </div>
              <p className="text-xs font-medium text-[#7A583A] leading-tight mb-2">
                {dim.description}
              </p>
            </div>

            {/* Gauge Bar */}
            <div className="w-full h-2 bg-[#EADBCE] rounded-full overflow-hidden border border-[#D4C3A3]/50">
              <div
                className="h-full bg-[#8C6D53] rounded-full transition-all duration-300"
                style={{ width: `${Math.max(8, dim.score)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
