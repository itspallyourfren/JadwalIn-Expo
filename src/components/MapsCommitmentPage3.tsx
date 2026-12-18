// src/components/MapsCommitmentPage3.tsx - Page 3 of MAPS-15 Notebook: Commitment Plan (Run 1) & Comparison (Run 2)
import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, CheckCircle2, XCircle, CloudUpload, RefreshCw } from 'lucide-react';
import { soundManager } from './AudioPlayer';
import { FigmaCardView } from '../prototype/card_lab/FigmaCardView';
import { buildResearchPayload, sendResearchDataToWebhook } from '../engine/researchSync';
import teknikJson from '../data/teknik.json';
import type {
  ActiveRunState, Maps15DimensionKey, Maps15Evaluation, RunCommitmentPlan, TechniqueData, TechniqueId, TrainingRunBackup,
} from '../data/types';
import { decodeRun1BackupCode, encodeRun1BackupCode } from '../engine/trainingCode';
import { useGameStore } from '../store/useGameStore';

const IF_OPTIONS: Record<Maps15DimensionKey, string[]> = {
  initiation: [
    'Tugas baru diterima dari dosen', 'Ada tugas yang masih 0% saat pagi hari', 'Merasa ragu atau berat memulai tugas besar',
  ],
  timeManagement: [
    'Beban pikiran mendekati batas aman (>= 6)', 'Memasuki babak Malam dengan lebih dari 2 tugas di meja', 'Tenggat waktu tugas tersisa kurang dari 6 babak',
  ],
  focusPersistence: [
    'Muncul ajakan nongkrong atau dilema kampus mendadak', 'Tergoda berpindah ke tugas lain sebelum tugas saat ini beres', 'Stres naik tinggi saat mengerjakan tugas beruntun',
  ],
};

const THEN_OPTIONS: Record<Maps15DimensionKey, string[]> = {
  initiation: [
    'Langsung kerjakan minimal 1 babak di hari yang sama', 'Gunakan kartu pemicu langkah pertama (5-Second / 10-Minute Rule)', 'Taruh di meja dan cicil bagian paling mudah dulu',
  ],
  timeManagement: [
    'Pecah tugas dengan Task Chunking atau susun prioritas', 'Ambil Istirahat Sejenak sebelum lanjut ke babak Malam', 'Kumpulkan tugas yang sudah 100% sebelum mengambil tugas baru',
  ],
  focusPersistence: [
    'Pasang kartu komitmen/perisai fokus dan tolak jalan pintas merugikan', 'Tuntaskan satu tugas di meja sampai selesai baru ganti target', 'Jaga ritme dengan Pomodoro agar progres stabil tanpa pindah fokus',
  ],
};

const CURATED_COMMITMENT_CARDS: Array<{ id: TechniqueId; tag: string; dim: Maps15DimensionKey }> = [
  { id: 'TEK_31', tag: 'Inisiasi Cepat', dim: 'initiation' },
  { id: 'TEK_08', tag: 'Mulai 10 Menit', dim: 'initiation' },
  { id: 'TEK_09', tag: 'Tugas Terberat Dulu', dim: 'initiation' },
  { id: 'TEK_04', tag: 'Efek Zeigarnik', dim: 'initiation' },
  { id: 'TEK_02', tag: 'Pecah Tugas', dim: 'timeManagement' },
  { id: 'TEK_25', tag: 'Prioritas Penting', dim: 'timeManagement' },
  { id: 'TEK_12', tag: 'Blok Jadwal', dim: 'timeManagement' },
  { id: 'TEK_28', tag: 'Target Harian', dim: 'timeManagement' },
  { id: 'TEK_01', tag: 'Fokus Terukur', dim: 'focusPersistence' },
  { id: 'TEK_07', tag: 'Pakta Komitmen', dim: 'focusPersistence' },
  { id: 'TEK_13', tag: 'Antisipasi Hambatan', dim: 'focusPersistence' },
  { id: 'TEK_05', tag: 'Rantai Konsistensi', dim: 'focusPersistence' },
];

type MapsCommitmentPage3Props = {
  currentRun: ActiveRunState;
  evaluation: Maps15Evaluation;
  runNumber: 1 | 2;
  effectiveGroupCode: string;
  groupCode: string;
  onChangeGroupCode: (val: string) => void;
  run1Baseline?: TrainingRunBackup;
  existingPlan?: RunCommitmentPlan;
  telemetryCode: string;
};

export const MapsCommitmentPage3: React.FC<MapsCommitmentPage3Props> = ({
  currentRun,
  evaluation,
  runNumber,
  effectiveGroupCode,
  groupCode,
  onChangeGroupCode,
  run1Baseline,
  existingPlan,
  telemetryCode,
}) => {
  const allTeknik = teknikJson as TechniqueData[];
  const saveRunCommitmentPlan = useGameStore((s) => s.saveRunCommitmentPlan);
  const restoreRun1Backup = useGameStore((s) => s.restoreRun1Backup);
  const session = currentRun.trainingSession?.isAdmin ? null : currentRun.trainingSession;

  const weakestDimension: Maps15DimensionKey = useMemo(() => {
    const dims: Array<{ k: Maps15DimensionKey; s: number }> = [
      { k: 'initiation', s: evaluation.initiation.score },
      { k: 'timeManagement', s: evaluation.timeManagement.score },
      { k: 'focusPersistence', s: evaluation.focusPersistence.score },
    ];
    dims.sort((a, b) => a.s - b.s);
    return dims[0].k;
  }, [evaluation]);

  const [focusDim, setFocusDim] = useState<Maps15DimensionKey>(existingPlan?.focusDimension ?? weakestDimension);
  const [ifCond, setIfCond] = useState<string>(existingPlan?.ifCondition ?? IF_OPTIONS[weakestDimension][0]);
  const [thenAct, setThenAct] = useState<string>(existingPlan?.thenAction ?? THEN_OPTIONS[weakestDimension][0]);
  const [committedCards, setCommittedCards] = useState<TechniqueId[]>(
    existingPlan?.committedCardIds ?? ['TEK_31', 'TEK_02', 'TEK_01']
  );
  const [hoveredCommitmentCardId, setHoveredCommitmentCardId] = useState<TechniqueId | null>(null);
  const [copiedTelemetry, setCopiedTelemetry] = useState(false);
  const [copiedRun1Backup, setCopiedRun1Backup] = useState(false);
  const [inlineRestoreCode, setInlineRestoreCode] = useState('');
  const [inlineRestoreErr, setInlineRestoreErr] = useState('');
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'failed'>('idle');

  // Otomatis kirim data evaluasi penelitian ke Google Apps Script Webhook
  useEffect(() => {
    let isMounted = true;
    const triggerSync = async () => {
      setCloudSyncStatus('syncing');
      const payload = buildResearchPayload(currentRun, evaluation, telemetryCode, run1Baseline);
      const res = await sendResearchDataToWebhook(payload);
      if (isMounted) {
        setCloudSyncStatus(res.success ? 'success' : 'failed');
      }
    };
    triggerSync();
    return () => {
      isMounted = false;
    };
  }, [currentRun, evaluation, telemetryCode, run1Baseline]);

  useEffect(() => {
    if (runNumber === 1) {
      saveRunCommitmentPlan(effectiveGroupCode, {
        focusDimension: focusDim,
        ifCondition: ifCond,
        thenAction: thenAct,
        committedCardIds: committedCards,
      });
    }
  }, [runNumber, focusDim, ifCond, thenAct, committedCards, effectiveGroupCode, saveRunCommitmentPlan]);

  const handleSelectFocusDim = (dim: Maps15DimensionKey) => {
    soundManager.playSfx('click');
    setFocusDim(dim);
    setIfCond(IF_OPTIONS[dim][0]);
    setThenAct(THEN_OPTIONS[dim][0]);
  };

  const handleToggleCommitCard = (cardId: TechniqueId) => {
    soundManager.playSfx('click');
    setCommittedCards((prev) => {
      if (prev.includes(cardId)) return prev.filter((id) => id !== cardId);
      if (prev.length >= 3) return [...prev.slice(1), cardId];
      return [...prev, cardId];
    });
  };

  const playedCardCountsMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of currentRun.actionHistory ?? []) {
      if (e.type === 'CARD' && e.techniqueId) {
        map[e.techniqueId] = (map[e.techniqueId] ?? 0) + 1;
      }
    }
    return map;
  }, [currentRun.actionHistory]);

  const run1BackupString = useMemo(() => {
    const currentCompletedTasks = (currentRun.activeTasks ?? []).filter((t) => t.status === 'COMPLETED').length;
    return encodeRun1BackupCode({
      groupCode: effectiveGroupCode,
      characterId: currentRun.characterId,
      endingId: currentRun.finalEndingId ?? 'END_06',
      finalGpa: currentRun.finalGpa ?? 0,
      finalScore: currentRun.finalScore ?? 0,
      finalStress: currentRun.stats.stress,
      completedTasksCount: currentCompletedTasks,
      initiationScore: evaluation.initiation.score,
      timeScore: evaluation.timeManagement.score,
      focusScore: evaluation.focusPersistence.score,
      overallScore: evaluation.overallSelfRegulation,
      archetypeShortCode: evaluation.archetype.shortCode,
      indicators: evaluation.indicators,
      plan: {
        focusDimension: focusDim,
        ifCondition: ifCond,
        thenAction: thenAct,
        committedCardIds: committedCards,
      },
    });
  }, [currentRun, effectiveGroupCode, evaluation, focusDim, ifCond, thenAct, committedCards]);

  const copyTextToClipboard = (text: string, onSuccess: () => void) => {
    soundManager.playSfx('click');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(onSuccess).catch(() => fallback());
      return;
    }
    fallback();
    function fallback() {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        onSuccess();
      } catch {
        // ignore
      }
    }
  };

  if (runNumber === 1) {
    return (
      <div className="grid grid-cols-12 gap-6 flex-1 min-h-0 items-stretch">
        {/* RUN 1 KIRI (6 Cols): Pilih Fokus + Formulasi Jika-Maka */}
        <div className="col-span-6 bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col justify-between shadow-md overflow-y-auto custom-scrollbar">
          <div className="space-y-3.5">
            <div className="border-b-2 border-[#EADBCE] pb-2.5">
              <span className="text-xs font-black uppercase tracking-widest text-[#B45309] bg-[#FEF3C7] px-2.5 py-0.5 rounded border border-[#FDE68A]">
                KOMITMEN REGULASI BELAJAR (SEMESTER BARU)
              </span>
              <h4 className="font-black text-base tracking-wide text-[#3D2614] uppercase mt-1.5">
                1. PILIH FOKUS PERBAIKAN &amp; RENCANA JIKA–MAKA
              </h4>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-black text-[#5C3D28] uppercase tracking-wider block">
                Pilih 1 Fokus Regulasi untuk Run #2:
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { k: 'initiation' as const, label: 'Inisiasi Tugas', score: evaluation.initiation.score },
                  { k: 'timeManagement' as const, label: 'Manajemen Waktu', score: evaluation.timeManagement.score },
                  { k: 'focusPersistence' as const, label: 'Ketahanan Fokus', score: evaluation.focusPersistence.score },
                ].map((d) => {
                  const isSelected = focusDim === d.k;
                  const isRecommended = weakestDimension === d.k;
                  return (
                    <button
                      key={d.k}
                      type="button"
                      onClick={() => handleSelectFocusDim(d.k)}
                      className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#3D2614] text-[#FAF6EE] border-[#3D2614]'
                          : 'bg-[#F5EFE6] text-[#3D2614] border-[#D4C3A3] hover:border-[#8C6D53]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-black">
                        <span>SKOR {d.score}</span>
                        {isRecommended && (
                          <span className="px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E]">SARAN</span>
                        )}
                      </div>
                      <div className="text-sm font-black mt-1.5">{d.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-black text-[#5C3D28] uppercase tracking-wider block">
                JIKA di Run #2 situasi ini terjadi:
              </span>
              <div className="space-y-2">
                {IF_OPTIONS[focusDim].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('click');
                      setIfCond(opt);
                    }}
                    className={`w-full p-3 rounded-xl border text-left text-sm font-bold cursor-pointer transition-colors ${
                      ifCond === opt
                        ? 'bg-[#FEF3C7] border-[#B45309] text-[#3D2614] font-black'
                        : 'bg-[#F5EFE6] border-[#D4C3A3] text-[#5C3D28] hover:bg-[#EADBCE]'
                    }`}
                  >
                    &ldquo;Jika {opt}...&rdquo;
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-black text-[#5C3D28] uppercase tracking-wider block">
                MAKA kelompok kami berkomitmen akan:
              </span>
              <div className="space-y-2">
                {THEN_OPTIONS[focusDim].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('click');
                      setThenAct(opt);
                    }}
                    className={`w-full p-3 rounded-xl border text-left text-sm font-bold cursor-pointer transition-colors ${
                      thenAct === opt
                        ? 'bg-[#E8F5E9] border-[#2D6A4F] text-[#1B4332] font-black'
                        : 'bg-[#F5EFE6] border-[#D4C3A3] text-[#5C3D28] hover:bg-[#EADBCE]'
                    }`}
                  >
                    &ldquo;Maka {opt}!&rdquo;
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RUN 1 KANAN (6 Cols): Pilih 3 Kartu Komitmen + Preview Detail & Kartu Terpilih */}
        <div className="col-span-6 bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col justify-between shadow-md overflow-y-auto custom-scrollbar">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b-2 border-[#EADBCE] pb-2.5">
              <div>
                <h4 className="font-black text-base tracking-wide text-[#3D2614] uppercase">
                  2. PILIH 3 KARTU KOMITMEN STRATEGI RUN #2
                </h4>
                <p className="text-sm text-[#5C3D28] font-bold mt-0.5">
                  Pilih 3 kartu teknik yang berjanji akan kalian utamakan saat bermain Run #2
                </p>
              </div>
              <span className="px-3 py-1.5 rounded-lg bg-[#3D2614] text-[#FAF6EE] text-xs font-black">
                {committedCards.length} / 3 Terpilih
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {CURATED_COMMITMENT_CARDS.map((item) => {
                const card = allTeknik.find((t) => t.id === item.id);
                const isPicked = committedCards.includes(item.id);
                const isHovered = (hoveredCommitmentCardId ?? committedCards[0]) === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setHoveredCommitmentCardId(item.id)}
                    onMouseLeave={() => setHoveredCommitmentCardId(null)}
                    onClick={() => handleToggleCommitCard(item.id)}
                    className={`p-2 rounded-xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isPicked
                        ? 'bg-[#FEF3C7] border-[#B45309] shadow-xs'
                        : isHovered
                        ? 'bg-[#FAF6EE] border-[#3D2614]'
                        : 'bg-[#F5EFE6] border-[#D4C3A3] hover:border-[#8C6D53]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-black uppercase text-[#7A583A]">
                      <span>{item.tag}</span>
                      {isPicked && <Check size={13} className="text-[#B45309]" />}
                    </div>
                    <div className="text-xs font-black text-[#3D2614] line-clamp-2 mt-1">
                      {card?.name ?? item.id}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 3 Kartu Komitmen Terpilih (Detail Strategi Terbuka) */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-[#5C3D28] tracking-wider">
                  3 KARTU KOMITMEN STRATEGI TERPILIH ({committedCards.length}/3):
                </span>
                <span className="text-xs font-bold text-[#8C6D53]">
                  {committedCards.length === 3 ? '✓ Kuota 3 kartu lengkap' : `Pilih ${3 - committedCards.length} kartu lagi`}
                </span>
              </div>

              <div className="space-y-2">
                {[0, 1, 2].map((idx) => {
                  const cid = committedCards[idx];
                  const isHoverSlot =
                    !cid &&
                    hoveredCommitmentCardId &&
                    !committedCards.includes(hoveredCommitmentCardId) &&
                    idx === committedCards.length;
                  const displayId = cid || (isHoverSlot ? hoveredCommitmentCardId : null);
                  const card = displayId ? allTeknik.find((t) => t.id === displayId) : null;
                  const tag = displayId
                    ? CURATED_COMMITMENT_CARDS.find((c) => c.id === displayId)?.tag ?? 'Teknik'
                    : '';

                  if (card && displayId) {
                    const isPreview = !cid;
                    return (
                      <div
                        key={displayId + idx}
                        className={`p-2.5 rounded-xl border-2 flex items-center gap-3 transition-all ${
                          isPreview
                            ? 'bg-[#FEF3C7]/60 border-dashed border-[#B45309]'
                            : 'bg-[#F5EFE6] border-[#D4C3A3] shadow-2xs'
                        }`}
                      >
                        <div className="w-14 aspect-[3/4] rounded-lg overflow-hidden border border-[#D4C3A3] bg-[#FAF6EE] shrink-0 shadow-2xs flex items-center justify-center pointer-events-none">
                          <FigmaCardView
                            card={card}
                            width={56}
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="px-1.5 py-0.5 rounded bg-[#3D2614] text-[#FAF6EE] text-xs font-black">
                                #{idx + 1}
                              </span>
                              <h5 className="font-black text-sm text-[#3D2614] truncate">
                                {card.name}
                              </h5>
                              <span className="text-xs font-black text-[#5C3D28] bg-[#EADBCE] px-2 py-0.5 rounded border border-[#D4C3A3]">
                                {tag}
                              </span>
                            </div>
                            {isPreview ? (
                              <span className="text-xs font-black text-[#B45309] bg-[#FEF3C7] px-2 py-0.5 rounded border border-[#FDE68A]">
                                Klik untuk Memilih
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleToggleCommitCard(card.id)}
                                className="text-xs font-black text-[#B91C1C] hover:text-[#7F1D1D] bg-[#FEE2E2] hover:bg-[#FCA5A5] px-2 py-0.5 rounded border border-[#FCA5A5] cursor-pointer transition-colors"
                              >
                                ✕ Batal
                              </button>
                            )}
                          </div>
                          <p className="text-xs text-[#2B180D] font-bold line-clamp-2 leading-snug">
                            {card.specialEffect || card.description}
                          </p>
                          <div className="flex items-center gap-2.5 text-xs font-black text-[#6F5643]">
                            <span>⚡ Energi: {card.energy}</span>
                            <span>💥 Stres: {card.stress > 0 ? `+${card.stress}` : card.stress}</span>
                            <span>📈 Progres: +{card.progress}</span>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border-2 border-dashed border-[#D4C3A3] bg-[#FAF6EE]/50 flex items-center justify-between text-xs text-[#8C6D53] font-bold"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#EADBCE] text-[#6F5643] text-xs font-black flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span>Slot Komitmen #{idx + 1}: Belum dipilih</span>
                      </div>
                      <span className="text-xs font-bold text-[#A38262]">
                        Klik salah satu kartu di atas
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t-2 border-[#EADBCE] space-y-2.5">
            <div className="p-3 rounded-xl bg-[#E8F5E9] border border-[#81C784] text-xs text-[#1B4332] font-bold">
              ✓ Data Baseline Run 1 &amp; Rencana Komitmen otomatis tersimpan di perangkat ini untuk Kelompok {effectiveGroupCode}.
            </div>

            <div className="flex items-center justify-between text-xs font-black">
              <span className="text-[#3D2614] uppercase">Sinkronisasi Lembar Riset:</span>
              {cloudSyncStatus === 'syncing' && (
                <span className="text-[#B45309] flex items-center gap-1">
                  <RefreshCw size={12} className="animate-spin" /> Mengirim data...
                </span>
              )}
              {cloudSyncStatus === 'success' && (
                <span className="text-[#166534] flex items-center gap-1">
                  <CheckCircle2 size={13} /> Data Tersimpan Otomatis di Spreadsheet
                </span>
              )}
              {cloudSyncStatus === 'failed' && (
                <span className="text-[#B91C1C] flex items-center gap-1">
                  <CloudUpload size={13} /> Gunakan salin kode manual di bawah
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!session && (
                <div className="flex items-center gap-1.5 bg-[#EADBCE] border border-[#D4C3A3] rounded-xl px-3 py-2 shrink-0">
                  <span className="text-xs font-black text-[#6F5643]">KEL:</span>
                  <input
                    type="text"
                    value={groupCode}
                    onChange={(e) => onChangeGroupCode(e.target.value)}
                    maxLength={4}
                    className="w-8 bg-transparent text-xs font-black text-[#3D2614] outline-none text-center border-b border-[#8C6D53]"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={() =>
                  copyTextToClipboard(run1BackupString, () => {
                    setCopiedRun1Backup(true);
                    setTimeout(() => setCopiedRun1Backup(false), 2500);
                  })
                }
                className="flat-sheen flex-1 px-4 py-3 rounded-xl bg-[#3D2614] hover:bg-[#5C3D28] text-[#FAF6EE] font-black text-xs md:text-sm tracking-wider flex items-center justify-center gap-2 cursor-pointer border border-[#8C6D53]"
              >
                {copiedRun1Backup ? <Check size={16} /> : <Copy size={16} />}
                <span>
                  {copiedRun1Backup ? 'KODE CADANGAN RUN 1 TERSALIN!' : 'SALIN KODE HASIL RUN 1 (CADANGAN)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-12 gap-6 flex-1 min-h-0 items-stretch">
      {/* RUN 2 KIRI (6 Cols): Komparasi Otomatis Run 1 vs Run 2 */}
      <div className="col-span-6 bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col justify-between shadow-md overflow-y-auto custom-scrollbar">
        <div className="space-y-3.5">
          <div className="border-b-2 border-[#EADBCE] pb-2.5">
            <span className="text-xs font-black uppercase tracking-widest text-[#166534] bg-[#DCFCE7] px-2.5 py-0.5 rounded border border-[#86EFAC]">
              EVALUASI PERKEMBANGAN BELAJAR (HASIL DUA SEMESTER)
            </span>
            <h4 className="font-black text-base tracking-wide text-[#3D2614] uppercase mt-1.5">
              PERBANDINGAN OTOMATIS RUN #1 VS RUN #2
            </h4>
          </div>

          {run1Baseline ? (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3.5 rounded-xl bg-[#F5EFE6] border border-[#D4C3A3]">
                  <span className="text-xs font-black text-[#6F5643] block uppercase">
                    PERUBAHAN IPK (&Delta;IPK)
                  </span>
                  <span className="text-xl font-black text-[#2D6A4F] block mt-1">
                    {run1Baseline.finalGpa.toFixed(2)} &rarr; {currentRun.finalGpa.toFixed(2)}
                  </span>
                  <span className="text-xs font-black text-[#3D2614]">
                    ({currentRun.finalGpa - run1Baseline.finalGpa >= 0 ? '+' : ''}
                    {(currentRun.finalGpa - run1Baseline.finalGpa).toFixed(2)})
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F5EFE6] border border-[#D4C3A3]">
                  <span className="text-xs font-black text-[#6F5643] block uppercase">SKOR REGULASI DIRI</span>
                  <span className="text-xl font-black text-[#B45309] block mt-1">
                    {run1Baseline.overallScore} &rarr; {evaluation.overallSelfRegulation}
                  </span>
                  <span className="text-xs font-black text-[#3D2614]">
                    ({evaluation.overallSelfRegulation - run1Baseline.overallScore >= 0 ? '+' : ''}
                    {evaluation.overallSelfRegulation - run1Baseline.overallScore} pt)
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F5EFE6] border border-[#D4C3A3]">
                  <span className="text-xs font-black text-[#6F5643] block uppercase">STRES AKHIR SEMESTER</span>
                  <span className="text-xl font-black text-[#3D2614] block mt-1">
                    {run1Baseline.finalStress}/10 &rarr; {currentRun.stats.stress}/10
                  </span>
                  <span className="text-xs font-black text-[#2D6A4F]">
                    {currentRun.stats.stress <= run1Baseline.finalStress ? 'Stres Terkendali' : 'Stres Meningkat'}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F5EFE6] border border-[#D4C3A3] space-y-2.5 text-sm">
                <span className="font-black text-[#3D2614] uppercase block">
                  Perbandingan Skor per Dimensi MAPS-15:
                </span>
                {[
                  { label: '1. Inisiasi Tugas', r1: run1Baseline.initiationScore, r2: evaluation.initiation.score },
                  { label: '2. Manajemen Waktu & Beban', r1: run1Baseline.timeScore, r2: evaluation.timeManagement.score },
                  { label: '3. Ketahanan Fokus', r1: run1Baseline.focusScore, r2: evaluation.focusPersistence.score },
                ].map((row) => {
                  const delta = row.r2 - row.r1;
                  return (
                    <div
                      key={row.label}
                      className="flex items-center justify-between bg-[#FAF6EE] px-3.5 py-2.5 rounded-xl border border-[#D4C3A3]"
                    >
                      <span className="font-bold text-[#3D2614]">{row.label}</span>
                      <span className="font-black text-[#3D2614]">
                        Run 1: {row.r1} &rarr; Run 2: {row.r2}{' '}
                        <strong className={delta >= 0 ? 'text-[#2D6A4F]' : 'text-[#B91C1C]'}>
                          ({delta >= 0 ? `+${delta}` : delta})
                        </strong>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-sm text-[#92400E] font-bold space-y-3">
              <p>
                Run #2 dimainkan tanpa data baseline Run #1 di perangkat ini. Punya{' '}
                <strong>Kode Hasil Run 1</strong> (`JI-R1|...`)? Tempel di bawah ini untuk memunculkan perbandingan otomatis:
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={inlineRestoreCode}
                  onChange={(e) => {
                    setInlineRestoreCode(e.target.value);
                    setInlineRestoreErr('');
                  }}
                  placeholder="JI-R1|K:03|G:3.12|..."
                  className="flex-1 px-3 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#CBB59D] text-xs md:text-sm font-bold text-[#3D2614] outline-none focus:border-[#3D2614]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const decoded = decodeRun1BackupCode(inlineRestoreCode);
                    if (!decoded) {
                      setInlineRestoreErr('Kode Run 1 tidak valid.');
                      return;
                    }
                    soundManager.playSfx('success');
                    restoreRun1Backup({ ...decoded, groupCode: effectiveGroupCode });
                    setInlineRestoreCode('');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#3D2614] hover:bg-[#5C3D28] text-[#FAF6EE] text-xs md:text-sm font-black tracking-wider cursor-pointer shrink-0"
                >
                  Pulihkan Run 1
                </button>
              </div>
              {inlineRestoreErr && <p className="text-[#B91C1C] font-black">{inlineRestoreErr}</p>}
            </div>
          )}
        </div>
      </div>

      {/* RUN 2 KANAN (6 Cols): Evaluasi Pelaksanaan Komitmen + Salin Kode Telemetri ke Google Form */}
      <div className="col-span-6 bg-[#FAF6EE] border-2 border-[#D4C3A3] rounded-2xl p-5 flex flex-col justify-between shadow-md overflow-y-auto custom-scrollbar">
        <div className="space-y-3.5">
          <div className="border-b-2 border-[#EADBCE] pb-2.5">
            <h4 className="font-black text-base tracking-wide text-[#3D2614] uppercase">
              CEK PELAKSANAAN RENCANA KOMITMEN RUN #1
            </h4>
            <p className="text-sm text-[#5C3D28] font-bold mt-0.5">
              Apakah kartu yang kalian rencanakan di akhir Run #1 benar-benar dimainkan?
            </p>
          </div>

          {run1Baseline?.plan ? (
            <div className="space-y-3 text-sm">
              <div className="p-3.5 rounded-xl bg-[#F5EFE6] border border-[#D4C3A3] space-y-1.5">
                <span className="text-xs font-black uppercase text-[#8C6D53]">
                  Komitmen Jika–Maka Kelompok:
                </span>
                <p className="font-bold text-[#3D2614] text-sm leading-relaxed">
                  &ldquo;Jika {run1Baseline.plan.ifCondition}, maka {run1Baseline.plan.thenAction}.&rdquo;
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {run1Baseline.plan.committedCardIds.map((cid) => {
                  const card = allTeknik.find((t) => t.id === cid);
                  const usedCount = playedCardCountsMap[cid] ?? 0;
                  const isFulfilled = usedCount > 0;
                  return (
                    <div
                      key={cid}
                      className={`p-3 rounded-xl border-2 flex flex-col justify-between ${
                        isFulfilled
                          ? 'bg-[#E8F5E9] border-[#81C784] text-[#1B4332]'
                          : 'bg-[#FEE2E2] border-[#FCA5A5] text-[#7F1D1D]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-black uppercase">
                        <span>{isFulfilled ? 'TERLAKSANA' : 'TERLEWAT'}</span>
                        {isFulfilled ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                      </div>
                      <div className="font-black text-xs md:text-sm mt-1.5 line-clamp-1">{card?.name ?? cid}</div>
                      <div className="text-xs font-bold mt-0.5">Dimainkan {usedCount}x di Run #2</div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-[#F5EFE6] border border-[#D4C3A3] text-sm text-[#6F5643] font-semibold">
              Daftar 3 kartu terfavorit yang kalian mainkan di Run #2 telah dirangkum otomatis ke dalam Kode Hasil Game di bawah ini.
            </div>
          )}
        </div>

        <div className="pt-3 border-t-2 border-[#EADBCE] space-y-2.5">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="text-[#3D2614] uppercase">Sinkronisasi Lembar Riset:</span>
            {cloudSyncStatus === 'syncing' && (
              <span className="text-[#B45309] flex items-center gap-1">
                <RefreshCw size={12} className="animate-spin" /> Mengirim data...
              </span>
            )}
            {cloudSyncStatus === 'success' && (
              <span className="text-[#166534] flex items-center gap-1">
                <CheckCircle2 size={13} /> Data Tersimpan Otomatis di Spreadsheet
              </span>
            )}
            {cloudSyncStatus === 'failed' && (
              <span className="text-[#B91C1C] flex items-center gap-1">
                <CloudUpload size={13} /> Gunakan salin kode manual di bawah
              </span>
            )}
          </div>

          <span className="text-xs font-black text-[#3D2614] uppercase block">
            Tempelkan kode ini ke Google Form Pasca-Pelatihan di HP:
          </span>
          <div className="bg-[#F5EFE6] border border-[#D4C3A3] rounded-xl px-3.5 py-2.5 overflow-hidden">
            <p className="text-xs md:text-sm font-bold text-[#5C3D28] truncate select-all" title={telemetryCode}>
              {telemetryCode}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              copyTextToClipboard(telemetryCode, () => {
                setCopiedTelemetry(true);
                setTimeout(() => setCopiedTelemetry(false), 2500);
              })
            }
            className="flat-sheen w-full px-4 py-3 rounded-xl bg-[#3D2614] hover:bg-[#5C3D28] text-[#FAF6EE] font-black text-xs md:text-sm tracking-wider flex items-center justify-center gap-2 cursor-pointer border border-[#8C6D53]"
          >
            {copiedTelemetry ? <Check size={16} /> : <Copy size={16} />}
            <span>
              {copiedTelemetry
                ? 'KODE TELEMETRI TERSALIN! TEMPEL DI GOOGLE FORM'
                : 'SALIN KODE LENGKAP TELEMETRI (UNTUK GOOGLE FORM)'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
