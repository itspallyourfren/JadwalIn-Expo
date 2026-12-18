// src/components/PrivacyLegalTabContent.tsx - PG-09 Settings: Privacy Policy, Data Governance & Legal Disclaimers
import React from 'react';
import { ShieldCheck, HardDrive, AlertTriangle, Scale, Lock, RefreshCw } from 'lucide-react';
import { t, type LocaleId } from '../engine/i18n';
import { soundManager } from './AudioPlayer';

interface PrivacyLegalTabContentProps {
  locale: LocaleId;
  anonymousUserId: string;
  researchConsent: 'GRANTED' | 'DECLINED' | 'UNSET';
  onResetAnonymousUserId: () => void;
  onDeclineResearchConsent: () => void;
  onOpenResearchModal: () => void;
}

export const PrivacyLegalTabContent: React.FC<PrivacyLegalTabContentProps> = ({
  locale,
  anonymousUserId,
  researchConsent,
  onResetAnonymousUserId,
  onDeclineResearchConsent,
  onOpenResearchModal,
}) => {
  return (
    <div className="space-y-5">
      {/* KARTU 1: KEBIJAKAN PRIVASI & BEBAS COOKIE */}
      <div className="p-5 rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] space-y-3.5">
        <div className="flex items-center gap-2.5 border-b border-[#D4C3A3]/80 pb-2.5">
          <Lock size={20} className="text-[#15803D]" />
          <span className="text-base font-black text-[#3D2614] uppercase tracking-wide">
            {t('privacyLegal.privacyTitle', undefined, locale)}
          </span>
        </div>

        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#D4C3A3] space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A] shrink-0" />
              <span className="text-sm font-black text-[#3D2614] uppercase">
                {t('privacyLegal.privacyCookieZero', undefined, locale)}
              </span>
            </div>
            <p className="text-base font-medium text-[#4A2E18] leading-relaxed">
              {t('privacyLegal.privacyCookieZeroDesc', undefined, locale)}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#D4C3A3] space-y-1.5">
            <div className="flex items-center gap-2">
              <HardDrive size={16} className="text-[#8C6D53] shrink-0" />
              <span className="text-sm font-black text-[#3D2614] uppercase">
                {t('privacyLegal.privacyLocalStorage', undefined, locale)}
              </span>
            </div>
            <p className="text-base font-medium text-[#4A2E18] leading-relaxed">
              {t('privacyLegal.privacyLocalStorageDesc', undefined, locale)}
            </p>
          </div>
        </div>
      </div>

      {/* KARTU 2: PARTISIPASI DATA RISET AKADEMIK & KONTROL PEMAIN */}
      <div className="p-5 rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] space-y-3.5">
        <div className="flex items-center justify-between gap-2 border-b border-[#D4C3A3]/80 pb-2.5 flex-wrap">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={20} className="text-[#16A34A]" />
            <span className="text-base font-black text-[#3D2614] uppercase tracking-wide">
              {t('privacyLegal.researchTitle', undefined, locale)}
            </span>
          </div>

          <span
            className={`px-3 py-1 rounded-lg text-xs font-black border ${
              researchConsent === 'GRANTED'
                ? 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]'
                : 'bg-[#FAF6EE] text-[#7A583A] border-[#D4C3A3]'
            }`}
          >
            {researchConsent === 'GRANTED'
              ? t('researchConsent.settingsStatusGranted', undefined, locale)
              : researchConsent === 'DECLINED'
                ? t('researchConsent.settingsStatusDeclined', undefined, locale)
                : t('researchConsent.settingsStatusUnset', undefined, locale)}
          </span>
        </div>

        <p className="text-base font-medium text-[#4A2E18] leading-relaxed">
          {t('privacyLegal.researchDesc', undefined, locale)}
        </p>

        <div className="flex items-center justify-between gap-3 text-sm font-bold text-[#3D2614] bg-[#FAF6EE] px-4 py-2.5 rounded-xl border border-[#D4C3A3] flex-wrap">
          <span>
            {t('researchConsent.settingsIdLabel', undefined, locale)}{' '}
            <span className="font-black text-[#3D2614] tabular-nums">{anonymousUserId}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              soundManager.playCue('select');
              onResetAnonymousUserId();
            }}
            className="text-sm font-black text-[#7A583A] hover:text-[#3D2614] underline cursor-pointer inline-flex items-center gap-1.5"
          >
            <RefreshCw size={14} />
            <span>{t('researchConsent.settingsBtnResetId', undefined, locale)}</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          {researchConsent === 'GRANTED' && (
            <button
              type="button"
              onClick={() => {
                soundManager.playCue('undo');
                onDeclineResearchConsent();
              }}
              className="px-4 py-2.5 rounded-xl border-2 border-[#EF4444] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] text-sm font-black cursor-pointer transition-colors"
            >
              {t('researchConsent.settingsBtnStop', undefined, locale)}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundManager.playCue('select');
              onOpenResearchModal();
            }}
            className="px-4 py-2.5 rounded-xl border-2 border-[#3D2614] bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] text-sm font-black cursor-pointer transition-colors"
          >
            {t('researchConsent.settingsBtnJoin', undefined, locale)}
          </button>
        </div>
      </div>

      {/* KARTU 3: PENAFIAN MEDIS & KESEHATAN MENTAL */}
      <div className="p-5 rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] space-y-3.5">
        <div className="flex items-center gap-2.5 border-b border-[#D4C3A3]/80 pb-2.5">
          <AlertTriangle size={20} className="text-[#B45309]" />
          <span className="text-base font-black text-[#3D2614] uppercase tracking-wide">
            {t('privacyLegal.medicalDisclaimerTitle', undefined, locale)}
          </span>
        </div>

        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#D4C3A3] space-y-1.5">
            <span className="text-sm font-black text-[#B45309] uppercase block">
              {t('privacyLegal.medicalDisclaimerNotMedical', undefined, locale)}
            </span>
            <p className="text-base font-medium text-[#4A2E18] leading-relaxed">
              {t('privacyLegal.medicalDisclaimerNotMedicalDesc', undefined, locale)}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#D4C3A3] space-y-1.5">
            <span className="text-sm font-black text-[#3D2614] uppercase block">
              {t('privacyLegal.medicalDisclaimerAsIs', undefined, locale)}
            </span>
            <p className="text-base font-medium text-[#4A2E18] leading-relaxed">
              {t('privacyLegal.medicalDisclaimerAsIsDesc', undefined, locale)}
            </p>
          </div>
        </div>
      </div>

      {/* KARTU 4: MEREK DAGANG & PENGGUNAAN WAJAR */}
      <div className="p-5 rounded-2xl bg-[#F5EFE6] border-2 border-[#D4C3A3] space-y-3">
        <div className="flex items-center gap-2.5 border-b border-[#D4C3A3]/80 pb-2.5">
          <Scale size={20} className="text-[#8C6D53]" />
          <span className="text-base font-black text-[#3D2614] uppercase tracking-wide">
            {t('privacyLegal.trademarkTitle', undefined, locale)}
          </span>
        </div>

        <p className="text-base font-medium text-[#4A2E18] leading-relaxed p-1">
          {t('privacyLegal.trademarkDesc', undefined, locale)}
        </p>
      </div>
    </div>
  );
};
