// src/components/ResearchConsentModal.tsx - Open Research Informed Consent (2-Step + Demographics + Digital Signature Canvas + Dual Confirmation)
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Globe,
  AlertTriangle,
  UserCheck,
} from 'lucide-react';
import { ModalBackdrop } from './ModalBackdrop';
import { modalVariants } from './motion';
import { soundManager } from './AudioPlayer';
import { LOCALE_OPTIONS, type LocaleId } from '../data/locales/types';
import { t, preloadLocaleBundle } from '../engine/i18n';
import {
  useSettingsStore,
  resolveAgeGroup,
  type ActivityStatus,
  type ResearchGender,
  type ResearchDemographics,
} from '../store/useSettingsStore';

interface ResearchConsentModalProps {
  onComplete: () => void;
  initialStep?: 'STEP1' | 'STEP2';
}

type ModalStage = 'STEP1' | 'STEP2' | 'CONFIRM_DECLINE' | 'CONFIRM_GRANT';

const MIN_SIGNATURE_PATH_PX = 18;
const CANVAS_WIDTH = 340;
const CANVAS_HEIGHT = 180;
const EXPORT_WIDTH = 200;
const EXPORT_HEIGHT = 70;
const QUICK_AGE_PRESETS = [15, 17, 18, 19, 20, 21, 22, 24, 27] as const;

export const ResearchConsentModal: React.FC<ResearchConsentModalProps> = ({
  onComplete,
  initialStep = 'STEP1',
}) => {
  const locale = useSettingsStore((s) => s.locale);
  const setLocale = useSettingsStore((s) => s.setLocale);
  const anonymousUserId = useSettingsStore((s) => s.anonymousUserId);
  const existingDemographics = useSettingsStore((s) => s.researchDemographics);
  const grantResearchConsent = useSettingsStore((s) => s.grantResearchConsent);
  const declineResearchConsent = useSettingsStore((s) => s.declineResearchConsent);

  const [stage, setStage] = useState<ModalStage>(initialStep);
  const [previousStage, setPreviousStage] = useState<'STEP1' | 'STEP2'>(initialStep);

  // Form states
  const [ageInput, setAgeInput] = useState<string>(
    existingDemographics?.age ? String(existingDemographics.age) : ''
  );
  const [activityStatus, setActivityStatus] = useState<ActivityStatus | null>(
    existingDemographics?.activityStatus ?? null
  );
  const [gender, setGender] = useState<ResearchGender>(
    existingDemographics?.gender ?? 'Tidak Menyebutkan'
  );
  const [formError, setFormError] = useState<string | null>(null);

  // Signature canvas refs & state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [strokeCount, setStrokeCount] = useState(0);
  const [pathLength, setPathLength] = useState(0);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string>('');

  const initCanvasContext = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.strokeStyle = '#1E1B18';
    ctx.fillStyle = '#1E1B18';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    return ctx;
  }, []);

  useEffect(() => {
    if (stage !== 'STEP2') return;
    initCanvasContext();
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Prevent mobile Safari/Chrome from hijacking touch gestures inside the scaled 16:9 stage
    const blockTouchScroll = (ev: TouchEvent) => {
      if (ev.cancelable) ev.preventDefault();
      ev.stopPropagation();
    };
    canvas.addEventListener('touchstart', blockTouchScroll, { passive: false });
    canvas.addEventListener('touchmove', blockTouchScroll, { passive: false });
    return () => {
      canvas.removeEventListener('touchstart', blockTouchScroll);
      canvas.removeEventListener('touchmove', blockTouchScroll);
    };
  }, [stage, initCanvasContext]);

  const getPointerCoords = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: Math.max(0, Math.min(canvas.width, (e.clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(canvas.height, (e.clientY - rect.top) * scaleY)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    const ctx = initCanvasContext();
    if (!ctx || !canvasRef.current) return;
    try {
      canvasRef.current.setPointerCapture(e.pointerId);
    } catch {
      // Ignore on mobile WebViews where pointer capture is unsupported
    }
    const pt = getPointerCoords(e);
    isDrawingRef.current = true;
    lastPointRef.current = pt;

    // Draw an immediate visible anchor dot so taps/short strokes register cleanly on mobile
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);

    setStrokeCount((c) => c + 1);
    setPathLength((len) => len + 8);
    setFormError(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPointRef.current) return;
    e.stopPropagation();
    const ctx = initCanvasContext();
    if (!ctx) return;
    const pt = getPointerCoords(e);
    const dx = pt.x - lastPointRef.current.x;
    const dy = pt.y - lastPointRef.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.5) return;

    const midX = (lastPointRef.current.x + pt.x) / 2;
    const midY = (lastPointRef.current.y + pt.y) / 2;
    ctx.quadraticCurveTo(lastPointRef.current.x, lastPointRef.current.y, midX, midY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(midX, midY);

    lastPointRef.current = pt;
    setPathLength((len) => len + dist);
  };

  const handlePointerUp = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    if (e && canvasRef.current) {
      try {
        if (canvasRef.current.hasPointerCapture(e.pointerId)) {
          canvasRef.current.releasePointerCapture(e.pointerId);
        }
      } catch {}
    }
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleAdjustAge = (delta: number) => {
    soundManager.playSfx('click');
    const current = parseInt(ageInput.trim(), 10);
    const base = Number.isFinite(current) ? current : 20;
    const next = Math.max(10, Math.min(80, base + delta));
    setAgeInput(String(next));
    setFormError(null);
  };

  const handleClearSignature = () => {
    soundManager.playSfx('click');
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setStrokeCount(0);
    setPathLength(0);
    setSignatureDataUrl('');
  };

  const exportCompactSignature = (): string => {
    const src = canvasRef.current;
    if (!src) return '';
    const offscreen = document.createElement('canvas');
    offscreen.width = EXPORT_WIDTH;
    offscreen.height = EXPORT_HEIGHT;
    const octx = offscreen.getContext('2d');
    if (!octx) return '';
    octx.fillStyle = '#FFFFFF';
    octx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
    octx.drawImage(src, 0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);
    return offscreen.toDataURL('image/png');
  };

  const getActivityLabel = (status: ActivityStatus): string => {
    const map: Record<ActivityStatus, string> = {
      SMP: t('researchConsent.actSmp', undefined, locale),
      SMA: t('researchConsent.actSma', undefined, locale),
      MAHASISWA: t('researchConsent.actMahasiswa', undefined, locale),
      BEKERJA: t('researchConsent.actBekerja', undefined, locale),
      NON_AKTIF: t('researchConsent.actNonAktif', undefined, locale),
    };
    return map[status];
  };

  const handleRequestDecline = (from: 'STEP1' | 'STEP2') => {
    soundManager.playSfx('click');
    setPreviousStage(from);
    setStage('CONFIRM_DECLINE');
  };

  const handleValidateAndConfirmGrant = () => {
    soundManager.playSfx('click');
    const parsedAge = parseInt(ageInput.trim(), 10);
    if (!Number.isFinite(parsedAge) || parsedAge < 10 || parsedAge > 80) {
      setFormError(t('researchConsent.ageWarning', undefined, locale));
      return;
    }
    if (!activityStatus) {
      setFormError(t('researchConsent.activityWarning', undefined, locale));
      return;
    }
    if (strokeCount < 1 || pathLength < MIN_SIGNATURE_PATH_PX) {
      setFormError(t('researchConsent.sigStrokeWarning', undefined, locale));
      return;
    }

    const exported = exportCompactSignature();
    setSignatureDataUrl(exported);
    setFormError(null);
    setStage('CONFIRM_GRANT');
  };

  const handleFinalDecline = () => {
    soundManager.playSfx('click');
    declineResearchConsent();
    onComplete();
  };

  const handleFinalGrant = () => {
    soundManager.playSfx('click');
    const parsedAge = parseInt(ageInput.trim(), 10);
    if (!activityStatus || !Number.isFinite(parsedAge)) return;

    const demographics: ResearchDemographics = {
      age: parsedAge,
      ageGroup: resolveAgeGroup(parsedAge),
      activityStatus,
      gender,
      signatureDataUrl,
      signatureMeta: `strokes:${strokeCount}|len:${Math.round(pathLength)}|ts:${new Date().toISOString()}`,
      consentedAt: new Date().toISOString(),
    };
    grantResearchConsent(demographics);
    onComplete();
  };

  const activityOptions: { value: ActivityStatus; label: string }[] = [
    { value: 'SMP', label: t('researchConsent.actSmp', undefined, locale) },
    { value: 'SMA', label: t('researchConsent.actSma', undefined, locale) },
    { value: 'MAHASISWA', label: t('researchConsent.actMahasiswa', undefined, locale) },
    { value: 'BEKERJA', label: t('researchConsent.actBekerja', undefined, locale) },
    { value: 'NON_AKTIF', label: t('researchConsent.actNonAktif', undefined, locale) },
  ];

  const genderOptions: { value: ResearchGender; label: string }[] = [
    { value: 'Perempuan', label: t('researchConsent.genderFemale', undefined, locale) },
    { value: 'Laki-laki', label: t('researchConsent.genderMale', undefined, locale) },
    { value: 'Tidak Menyebutkan', label: t('researchConsent.genderPreferNot', undefined, locale) },
  ];

  return (
    <ModalBackdrop zIndex="z-[110]" className="p-4">
      <motion.div
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="w-full max-w-[980px] max-h-[940px] flex flex-col bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl shadow-2xl overflow-hidden text-[#3D2614]"
      >
        {/* Header Bar + Quick 5-Language Switcher (excluding casual slang for formal consent) */}
        <div className="bg-[#3D2614] text-[#FAF6EE] px-6 py-4 flex items-center justify-between gap-4 border-b-2 border-[#5C3D24] shrink-0">
          <h2 className="text-xl font-black tracking-wide leading-tight">
            {stage === 'STEP1' && t('researchConsent.step1Title', undefined, locale)}
            {stage === 'STEP2' && t('researchConsent.step2Title', undefined, locale)}
            {stage === 'CONFIRM_DECLINE' && t('researchConsent.confirmDeclineTitle', undefined, locale)}
            {stage === 'CONFIRM_GRANT' && t('researchConsent.confirmGrantTitle', undefined, locale)}
          </h2>

          {/* 5-Locale Quick Switcher */}
          <div className="flex items-center gap-1.5 bg-[#241711] px-2.5 py-1.5 rounded-xl border border-[#5C3D24] shrink-0">
            <Globe size={15} className="text-[#D4C3A3] mr-1" />
            {LOCALE_OPTIONS.filter((opt) => opt.id !== 'en-slang').map((opt) => {
              const isSelected = locale === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={async () => {
                    soundManager.playSfx('click');
                    const targetLoc = opt.id as LocaleId;
                    await preloadLocaleBundle(targetLoc);
                    setLocale(targetLoc);
                  }}
                  title={opt.nativeLabel}
                  className={`min-w-[32px] min-h-[32px] px-2.5 py-1.5 rounded-lg text-xs font-black transition-colors cursor-pointer flex items-center justify-center ${
                    isSelected
                      ? 'bg-[#FAF6EE] text-[#3D2614]'
                      : 'text-[#D4C3A3] hover:bg-[#5C3D24] hover:text-[#FAF6EE]'
                  }`}
                >
                  {opt.id.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5 bg-[#FAF6EE]">
          {stage === 'STEP1' && (
            <div className="space-y-4">
              <div className="bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-xl p-4">
                <p className="text-lg font-black text-[#3D2614] mb-1">
                  {t('researchConsent.step1Greeting', undefined, locale)}
                </p>
                <p className="text-base font-medium text-[#5C3D24] leading-relaxed">
                  {t('researchConsent.step1Intro', undefined, locale)}
                </p>
              </div>

              <div className="space-y-3">
                <div className="bg-[#FFFFFF] border border-[#D4C3A3] rounded-xl p-4">
                  <p className="text-base font-black text-[#3D2614] mb-1">
                    1. {t('researchConsent.step1Point1Title', undefined, locale)}
                  </p>
                  <p className="text-base font-medium text-[#5C3D24] leading-relaxed">
                    {t('researchConsent.step1Point1Desc', undefined, locale)}
                  </p>
                </div>

                <div className="bg-[#FFFFFF] border border-[#D4C3A3] rounded-xl p-4">
                  <p className="text-base font-black text-[#3D2614] mb-1">
                    2. {t('researchConsent.step1Point2Title', undefined, locale)}
                  </p>
                  <p className="text-base font-medium text-[#5C3D24] leading-relaxed">
                    {t('researchConsent.step1Point2Desc', { id: anonymousUserId }, locale)}
                  </p>
                </div>

                <div className="bg-[#FFFFFF] border border-[#D4C3A3] rounded-xl p-4">
                  <p className="text-base font-black text-[#3D2614] mb-1">
                    3. {t('researchConsent.step1Point3Title', undefined, locale)}
                  </p>
                  <p className="text-base font-medium text-[#5C3D24] leading-relaxed">
                    {t('researchConsent.step1Point3Desc', undefined, locale)}
                  </p>
                </div>
              </div>

              <p className="text-base font-black text-center text-[#3D2614] pt-1">
                {t('researchConsent.step1Question', undefined, locale)}
              </p>
            </div>
          )}

          {stage === 'STEP2' && (
            <div className="space-y-3.5">
              <p className="text-sm font-bold text-[#5C3D24] leading-snug bg-[#F5EFE6] border border-[#D4C3A3] rounded-xl px-4 py-2.5">
                {t('researchConsent.step2Intro', undefined, locale)}
              </p>

              <div className="grid grid-cols-12 gap-4 items-stretch">
                {/* Left Column: Age (Touch Steppers + Quick Chips), Gender, & Activity Status */}
                <div className="col-span-7 flex flex-col gap-3">
                  {/* 1. Age — Touch-Friendly Steppers + Quick Presets + Numeric Input */}
                  <div className="bg-[#FFFFFF] border border-[#D4C3A3] rounded-xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-sm font-black text-[#3D2614]">
                        {t('researchConsent.ageLabel', undefined, locale)}
                      </label>
                      <span className="text-xs font-bold text-[#7A583A]">
                        {t('researchConsent.ageHint', undefined, locale)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleAdjustAge(-5)}
                        className="px-3 py-2 rounded-xl border-2 border-[#D4C3A3] bg-[#F5EFE6] hover:bg-[#EADBCE] active:scale-95 text-sm font-black text-[#3D2614] cursor-pointer select-none"
                      >
                        -5
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdjustAge(-1)}
                        className="px-3.5 py-2 rounded-xl border-2 border-[#D4C3A3] bg-[#F5EFE6] hover:bg-[#EADBCE] active:scale-95 text-base font-black text-[#3D2614] cursor-pointer select-none"
                      >
                        -1
                      </button>

                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={2}
                        value={ageInput}
                        onChange={(e) => {
                          const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
                          setAgeInput(digitsOnly);
                          setFormError(null);
                        }}
                        placeholder={t('researchConsent.agePlaceholder', undefined, locale)}
                        className="w-24 text-center px-3 py-1.5 rounded-xl border-2 border-[#8C6D53] bg-[#FAF6EE] text-xl font-black text-[#3D2614] focus:outline-none focus:border-[#3D2614]"
                      />

                      <button
                        type="button"
                        onClick={() => handleAdjustAge(1)}
                        className="px-3.5 py-2 rounded-xl border-2 border-[#D4C3A3] bg-[#F5EFE6] hover:bg-[#EADBCE] active:scale-95 text-base font-black text-[#3D2614] cursor-pointer select-none"
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdjustAge(5)}
                        className="px-3 py-2 rounded-xl border-2 border-[#D4C3A3] bg-[#F5EFE6] hover:bg-[#EADBCE] active:scale-95 text-sm font-black text-[#3D2614] cursor-pointer select-none"
                      >
                        +5
                      </button>
                    </div>

                    {/* 1-Tap Quick Age Chips for Mobile & Tablet */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {QUICK_AGE_PRESETS.map((presetAge) => {
                        const isSelected = ageInput.trim() === String(presetAge);
                        return (
                          <button
                            key={presetAge}
                            type="button"
                            onClick={() => {
                              soundManager.playSfx('click');
                              setAgeInput(String(presetAge));
                              setFormError(null);
                            }}
                            className={`px-2.5 py-1 rounded-lg border text-xs font-black transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614]'
                                : 'bg-[#FAF6EE] text-[#5C3D24] border-[#D4C3A3] hover:bg-[#F5EFE6]'
                            }`}
                          >
                            {presetAge}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Gender */}
                  <div className="bg-[#FFFFFF] border border-[#D4C3A3] rounded-xl p-3.5">
                    <p className="text-sm font-black text-[#3D2614] mb-2">
                      {t('researchConsent.genderLabel', undefined, locale)}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {genderOptions.map((opt) => {
                        const selected = gender === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              soundManager.playSfx('click');
                              setGender(opt.value);
                            }}
                            className={`px-3 py-2 rounded-xl border-2 text-xs font-black transition-colors cursor-pointer text-center ${
                              selected
                                ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614]'
                                : 'bg-[#FAF6EE] text-[#3D2614] border-[#D4C3A3] hover:bg-[#F5EFE6]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. Activity Status (Compact 2-Column Grid) */}
                  <div className="bg-[#FFFFFF] border border-[#D4C3A3] rounded-xl p-3.5 flex-1">
                    <p className="text-sm font-black text-[#3D2614] mb-2">
                      {t('researchConsent.activityLabel', undefined, locale)}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {activityOptions.map((opt, idx) => {
                        const selected = activityStatus === opt.value;
                        const isLastOdd = idx === activityOptions.length - 1 && activityOptions.length % 2 === 1;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              soundManager.playSfx('click');
                              setActivityStatus(opt.value);
                              setFormError(null);
                            }}
                            className={`${isLastOdd ? 'col-span-2' : ''} text-left px-3.5 py-2 rounded-xl border-2 text-xs font-black transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                              selected
                                ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614]'
                                : 'bg-[#FAF6EE] text-[#3D2614] border-[#D4C3A3] hover:bg-[#F5EFE6]'
                            }`}
                          >
                            <span className="leading-snug">{opt.label}</span>
                            {selected && <CheckCircle2 size={16} className="text-[#86EFAC] shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Column: Dedicated Digital Signature Pad (Zero Scroll Conflict) */}
                <div className="col-span-5 bg-[#FFFFFF] border-2 border-[#CBB59D] rounded-xl p-4 flex flex-col justify-between gap-2.5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-black text-[#3D2614]">
                        {t('researchConsent.sigLabel', undefined, locale)}
                      </p>
                      <button
                        type="button"
                        onClick={handleClearSignature}
                        className="px-3 py-1.5 rounded-lg border border-[#D4C3A3] bg-[#F5EFE6] hover:bg-[#EADBCE] active:scale-95 text-xs font-black text-[#3D2614] flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw size={13} />
                        <span>{t('researchConsent.sigClear', undefined, locale)}</span>
                      </button>
                    </div>

                    <p className="text-xs font-bold text-[#5C3D24] leading-relaxed">
                      {t('researchConsent.sigDeclaration', undefined, locale)}
                    </p>
                  </div>

                  <div
                    className="relative flex-1 min-h-[180px] rounded-xl border-2 border-dashed border-[#8C6D53] bg-[#FAF6EE] overflow-hidden select-none"
                    style={{ touchAction: 'none' }}
                  >
                    {strokeCount === 0 && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none px-4 text-center">
                        <span className="text-sm font-bold text-[#A38262]">
                          {t('researchConsent.sigPlaceholder', undefined, locale)}
                        </span>
                      </div>
                    )}
                    <canvas
                      ref={canvasRef}
                      width={CANVAS_WIDTH}
                      height={CANVAS_HEIGHT}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      style={{ touchAction: 'none' }}
                      className="w-full h-full min-h-[180px] cursor-crosshair block select-none"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs font-bold text-[#7A583A]">
                    <span>{anonymousUserId}</span>
                    <span className={strokeCount > 0 && pathLength >= MIN_SIGNATURE_PATH_PX ? 'text-[#15803D] font-black' : ''}>
                      {strokeCount > 0 && pathLength >= MIN_SIGNATURE_PATH_PX
                        ? '✓ OK'
                        : t('researchConsent.sigPlaceholder', undefined, locale)}
                    </span>
                  </div>
                </div>
              </div>

              {formError && (
                <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#FEF2F2] border-2 border-[#EF4444] text-[#991B1B]">
                  <AlertTriangle size={18} className="shrink-0" />
                  <span className="text-sm font-black">{formError}</span>
                </div>
              )}
            </div>
          )}

          {stage === 'CONFIRM_DECLINE' && (
            <div className="bg-[#F5EFE6] border-2 border-[#D4C3A3] rounded-xl p-6 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#FEF2F2] border-2 border-[#EF4444] flex items-center justify-center">
                <XCircle size={28} className="text-[#DC2626]" />
              </div>
              <p className="text-base font-bold text-[#3D2614] leading-relaxed max-w-lg mx-auto">
                {t('researchConsent.confirmDeclineDesc', undefined, locale)}
              </p>
            </div>
          )}

          {stage === 'CONFIRM_GRANT' && activityStatus && (
            <div className="bg-[#F5EFE6] border-2 border-[#16A34A] rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#DCFCE7] border-2 border-[#16A34A] flex items-center justify-center shrink-0">
                  <UserCheck size={24} className="text-[#15803D]" />
                </div>
                <p className="text-base font-bold text-[#3D2614] leading-relaxed">
                  {t(
                    'researchConsent.confirmGrantDesc',
                    {
                      age: ageInput.trim(),
                      activity: getActivityLabel(activityStatus),
                    },
                    locale
                  )}
                </p>
              </div>
              {signatureDataUrl && (
                <div className="bg-[#FFFFFF] border border-[#D4C3A3] rounded-xl p-3 flex flex-col items-center">
                  <img
                    src={signatureDataUrl}
                    alt="Digital Signature Preview"
                    className="h-14 object-contain"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="px-6 py-4 bg-[#F5EFE6] border-t-2 border-[#D4C3A3] flex items-center justify-between gap-4 shrink-0">
          {stage === 'STEP1' && (
            <>
              <button
                type="button"
                onClick={() => handleRequestDecline('STEP1')}
                className="flex-1 py-3 px-4 rounded-xl border-2 border-[#CBB59D] bg-[#FAF6EE] hover:bg-[#EADBCE] text-[#5C3D24] text-base font-black cursor-pointer transition-colors"
              >
                {t('researchConsent.btnDecline', undefined, locale)}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  setStage('STEP2');
                }}
                className="flat-sheen flex-1 py-3 px-4 rounded-xl border-2 border-[#16A34A] bg-[#16A34A] hover:bg-[#15803D] text-[#FFFFFF] text-base font-black cursor-pointer transition-colors"
              >
                {t('researchConsent.btnAgree', undefined, locale)}
              </button>
            </>
          )}

          {stage === 'STEP2' && (
            <>
              <button
                type="button"
                onClick={() => handleRequestDecline('STEP2')}
                className="py-3 px-5 rounded-xl border-2 border-[#CBB59D] bg-[#FAF6EE] hover:bg-[#EADBCE] text-[#5C3D24] text-base font-black cursor-pointer transition-colors"
              >
                {t('researchConsent.btnCancelStep2', undefined, locale)}
              </button>
              <button
                type="button"
                onClick={handleValidateAndConfirmGrant}
                className="flat-sheen flex-1 py-3 px-5 rounded-xl border-2 border-[#16A34A] bg-[#16A34A] hover:bg-[#15803D] text-[#FFFFFF] text-base font-black cursor-pointer transition-colors"
              >
                {t('researchConsent.btnSubmitStep2', undefined, locale)}
              </button>
            </>
          )}

          {stage === 'CONFIRM_DECLINE' && (
            <>
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  setStage(previousStage);
                }}
                className="flex-1 py-3 px-4 rounded-xl border-2 border-[#CBB59D] bg-[#FAF6EE] hover:bg-[#EADBCE] text-[#3D2614] text-base font-black cursor-pointer transition-colors"
              >
                {t('researchConsent.confirmDeclineBack', undefined, locale)}
              </button>
              <button
                type="button"
                onClick={handleFinalDecline}
                className="flex-1 py-3 px-4 rounded-xl border-2 border-[#DC2626] bg-[#DC2626] hover:bg-[#B91C1C] text-[#FFFFFF] text-base font-black cursor-pointer transition-colors"
              >
                {t('researchConsent.confirmDeclineOk', undefined, locale)}
              </button>
            </>
          )}

          {stage === 'CONFIRM_GRANT' && (
            <>
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  setStage('STEP2');
                }}
                className="flex-1 py-3 px-4 rounded-xl border-2 border-[#CBB59D] bg-[#FAF6EE] hover:bg-[#EADBCE] text-[#3D2614] text-base font-black cursor-pointer transition-colors"
              >
                {t('researchConsent.confirmGrantBack', undefined, locale)}
              </button>
              <button
                type="button"
                onClick={handleFinalGrant}
                className="flat-sheen flex-1 py-3 px-4 rounded-xl border-2 border-[#16A34A] bg-[#16A34A] hover:bg-[#15803D] text-[#FFFFFF] text-base font-black cursor-pointer transition-colors"
              >
                {t('researchConsent.confirmGrantOk', undefined, locale)}
              </button>
            </>
          )}
        </div>
      </motion.div>
    </ModalBackdrop>
  );
};
