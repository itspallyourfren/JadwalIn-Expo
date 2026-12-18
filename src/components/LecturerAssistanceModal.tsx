// game/src/components/LecturerAssistanceModal.tsx
// Nindya (CHR-11) Architectural Drafting Sheet Asistensi Dosen Modal
// Adheres strictly to School Utility & Student Notebook design rules (No blur, no gradients, flat solid paper)
import React, { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Ruler,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  RotateCcw,
  Check,
  X,
  FileCheck,
} from 'lucide-react'
import { soundManager } from './AudioPlayer'
import { ModalBackdrop } from './ModalBackdrop'
import { NINDYA_ASSISTANCE_PROGRESS_THRESHOLD } from '../data/constants'
import type { ActiveRunState, LecturerAssistanceResult, TaskId, TaskRunState } from '../data/types'
import { calcLecturerAssistanceOdds } from '../engine/expertMechanics'
import { useGameStore } from '../store/useGameStore'
import { useSettingsStore } from '../store/useSettingsStore'
import { tCourse, tScale, localizeTask } from '../engine/i18n'

export interface LecturerAssistanceModalProps {
  isOpen: boolean
  taskId: TaskId | null
  run: ActiveRunState
  onClose: () => void
  onRequestAssistance?: (taskId: TaskId) => LecturerAssistanceResult | null
}

type ModalPhase = 'DRAFT_REVIEW' | 'STAMPING' | 'OUTCOME_RESOLVED'

export const LecturerAssistanceModal: React.FC<LecturerAssistanceModalProps> = ({
  isOpen,
  taskId,
  run,
  onClose,
  onRequestAssistance,
}) => {
  const locale = useSettingsStore((s) => s.locale)
  const [modalPhase, setModalPhase] = useState<ModalPhase>('DRAFT_REVIEW')
  const [resolvedResult, setResolvedResult] = useState<LecturerAssistanceResult | null>(null)

  // Resolve target task
  const targetTask: TaskRunState | null = useMemo(() => {
    const isTaskEligibleForAssistance = (t: TaskRunState) =>
      t.status === 'ACTIVE' &&
      t.scale !== 'Kecil' &&
      !t.isAccApproved &&
      (t.progress >= Math.ceil(t.targetProgress * 0.70) ||
        (t.progress / t.targetProgress) * 100 >= NINDYA_ASSISTANCE_PROGRESS_THRESHOLD)

    if (!taskId) {
      // Fallback: pick first eligible task in pinned or active tasks
      const eligible = run.activeTasks.find(isTaskEligibleForAssistance)
      return eligible ?? run.activeTasks.find((t) => t.scale !== 'Kecil') ?? run.activeTasks[0] ?? null
    }
    const found = run.activeTasks.find((t) => t.id === taskId)
    if (found && found.scale !== 'Kecil') return found
    return run.activeTasks.find(isTaskEligibleForAssistance) ?? found ?? null
  }, [taskId, run.activeTasks])

  const courseUnderstanding = useMemo(() => {
    if (!targetTask) return 0
    return run.courseUnderstanding[targetTask.course] ?? 0
  }, [targetTask, run.courseUnderstanding])

  const progressPercent = useMemo(() => {
    if (!targetTask || targetTask.targetProgress <= 0) return 0
    if (
      targetTask.scale !== 'Kecil' &&
      !targetTask.isAccApproved &&
      targetTask.progress >= Math.ceil(targetTask.targetProgress * 0.70)
    ) {
      return 70
    }
    return Math.round((targetTask.progress / targetTask.targetProgress) * 100)
  }, [targetTask])

  const isEligible =
    Boolean(targetTask && targetTask.scale !== 'Kecil') &&
    (progressPercent >= NINDYA_ASSISTANCE_PROGRESS_THRESHOLD ||
      (targetTask ? targetTask.progress >= Math.ceil(targetTask.targetProgress * 0.70) : false)) &&
    !targetTask?.isAccApproved

  // Kalkulasi dinamis peluang ACC berdasarkan poin pemahaman matkul (maks 95%)
  const accOdds = useMemo(() => {
    return calcLecturerAssistanceOdds(courseUnderstanding)
  }, [courseUnderstanding])

  const accOddsPercent = Math.round(accOdds * 100)

  // Handle Request Submission
  const handleSubmitAssistance = () => {
    if (!targetTask || !isEligible || modalPhase === 'STAMPING') return

    soundManager.playCue('select')
    setModalPhase('STAMPING')

    setTimeout(() => {
      let res: LecturerAssistanceResult | null = null
      if (onRequestAssistance) {
        res = onRequestAssistance(targetTask.id)
      } else {
        res = useGameStore.getState().requestLecturerAssistance(targetTask.id)
      }

      setResolvedResult(res)
      if (res?.isAcc) {
        soundManager.playSfx('stamp_high')
      } else {
        soundManager.playSfx('penalty')
      }
      setModalPhase('OUTCOME_RESOLVED')
    }, 450)
  }

  const handleResetOrClose = () => {
    setModalPhase('DRAFT_REVIEW')
    setResolvedResult(null)
    onClose()
  }

  const localizedTask = targetTask ? localizeTask(targetTask, locale) : null

  if (!isOpen || !targetTask || !localizedTask) return null

  return (
    <AnimatePresence>
      <ModalBackdrop zIndex="z-[140]" onClose={handleResetOrClose}>
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="relative w-full max-w-2xl select-none pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Main Flat Tracing Paper Drafting Sheet Container */}
          <div className="w-full bg-[#FAF6EE] border-4 border-[#8C6D53] rounded-2xl shadow-2xl p-6 sm:p-7 flex flex-col gap-5 relative overflow-hidden">
            {/* Header: Architectural Drafting Sheet Identification */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b-2 border-[#D4C3A3] relative">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-xl bg-[#EADBCE] border-2 border-[#CBB59D] flex items-center justify-center shrink-0 text-[#5C3D24] shadow-xs">
                  <Ruler size={28} />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded bg-[#3D2614] text-[#FAF6EE]">
                      {locale === 'zh'
                        ? '导师辅导答疑工作室'
                        : locale === 'ja'
                        ? '教授指導スタジオ'
                        : locale === 'es-MX'
                        ? 'ESTUDIO DE ASESORÍA DOCENTE'
                        : locale === 'en' || locale === 'en-slang'
                        ? 'PROFESSOR REVIEW STUDIO'
                        : 'STUDIO ASISTENSI DOSEN'}
                    </span>
                    <span className="text-xs text-[#7A583A] font-bold">
                      {locale === 'zh'
                        ? `A0描图纸 · ${tScale(targetTask.scale, locale)}`
                        : locale === 'ja'
                        ? `A0トレーシングペーパー · ${tScale(targetTask.scale, locale)}`
                        : locale === 'es-MX'
                        ? `Plano A0 · ${tScale(targetTask.scale, locale)}`
                        : locale === 'en' || locale === 'en-slang'
                        ? `A0 Tracing Sheet · ${tScale(targetTask.scale, locale)}`
                        : `Kalkir A0 · ${tScale(targetTask.scale, locale)}`}
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-[#3D2614] tracking-wide mt-0.5">
                    {localizedTask.name}
                  </h2>
                  <span className="text-xs font-bold text-[#7A583A]">
                    {tCourse(targetTask.course, locale)} ·{' '}
                    {locale === 'zh'
                      ? `最低进度要求: ${NINDYA_ASSISTANCE_PROGRESS_THRESHOLD}%`
                      : locale === 'ja'
                      ? `必要最低進捗: ${NINDYA_ASSISTANCE_PROGRESS_THRESHOLD}%`
                      : locale === 'es-MX'
                      ? `Progreso Mínimo Requerido: ${NINDYA_ASSISTANCE_PROGRESS_THRESHOLD}%`
                      : locale === 'en' || locale === 'en-slang'
                      ? `Min Progress Required: ${NINDYA_ASSISTANCE_PROGRESS_THRESHOLD}%`
                      : `Syarat Progres Minimal: ${NINDYA_ASSISTANCE_PROGRESS_THRESHOLD}%`}
                  </span>
                </div>
              </div>

              <button
                onClick={handleResetOrClose}
                className="w-8 h-8 rounded-lg bg-[#EADBCE] hover:bg-[#D4C3A3] border border-[#CBB59D] text-[#5C3D24] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                title={
                  locale === 'zh'
                    ? '关闭辅导图纸'
                    : locale === 'ja'
                    ? '指導シートを閉じる'
                    : locale === 'es-MX'
                    ? 'Cerrar hoja de asesoría'
                    : locale === 'en' || locale === 'en-slang'
                    ? 'Close review sheet'
                    : 'Tutup lembar asistensi'
                }
              >
                <X size={18} />
              </button>
            </div>

            {/* Content Switcher based on Phase */}
            {modalPhase !== 'OUTCOME_RESOLVED' ? (
              <>
                {/* Task Progress & Readiness Bar */}
                <div className="p-4 rounded-xl bg-[#F5EFE6] border border-[#D4C3A3] space-y-2">
                  <div className="flex justify-between items-center text-xs font-black text-[#3D2614]">
                    <span>
                      {locale === 'id'
                        ? 'Progres Pengerjaan Gambar'
                        : locale === 'en-slang'
                        ? 'Drafting Progress'
                        : locale === 'zh'
                        ? '图纸绘制进度'
                        : locale === 'ja'
                        ? '製図進捗度'
                        : locale === 'es-MX'
                        ? 'Progreso del Dibujo'
                        : 'Drafting Sheet Progress'}
                    </span>
                    <span className={targetTask.isAccApproved ? 'text-emerald-700' : isEligible ? 'text-emerald-700' : 'text-rose-700'}>
                      {targetTask.progress} / {targetTask.targetProgress} ({progressPercent}%)
                      {targetTask.isAccApproved
                        ? locale === 'zh'
                          ? ' · 导师已批准(ACC)'
                          : locale === 'ja'
                          ? ' · 教授承認済み'
                          : locale === 'es-MX'
                          ? ' · APROBADO POR PROFESOR'
                          : locale === 'id'
                          ? ' · SUDAH DI-ACC DOSEN'
                          : ' · ACC APPROVED'
                        : isEligible
                        ? locale === 'zh'
                          ? ' · 符合审核条件'
                          : locale === 'ja'
                          ? ' · 指導準備完了'
                          : locale === 'es-MX'
                          ? ' · LISTO PARA REVISIÓN'
                          : locale === 'id'
                          ? ' · SYARAT TERPENUHI'
                          : ' · READY FOR REVIEW'
                        : locale === 'zh'
                        ? ' · 尚未准备好 (<70%)'
                        : locale === 'ja'
                        ? ' · 準備未完了 (<70%)'
                        : locale === 'es-MX'
                        ? ' · NO LISTO (<70%)'
                        : locale === 'id'
                        ? ' · BELUM SIAP ASISTENSI'
                        : ' · NOT READY (<70%)'}
                    </span>
                  </div>
                  <div className="w-full h-3 bg-[#EADBCE] border border-[#CBB59D] rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${
                        targetTask.isAccApproved || isEligible ? 'bg-emerald-600' : 'bg-[#FF73FE]'
                      }`}
                      style={{ width: `${Math.min(100, progressPercent)}%` }}
                    />
                  </div>
                  {!isEligible && !targetTask.isAccApproved && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700 pt-1">
                      <AlertTriangle size={14} className="shrink-0" />
                      <span>
                        {locale === 'zh'
                          ? '导师拒绝审阅进度低于70%的图纸。请先使用学习技巧卡！'
                          : locale === 'ja'
                          ? '進捗70%未満の製図は教授に見てもらえません。先に学習テクニックカードを使いましょう！'
                          : locale === 'es-MX'
                          ? 'El profesor se niega a revisar planos con menos del 70%. ¡Juega cartas de estudio primero!'
                          : locale === 'en' || locale === 'en-slang'
                          ? 'The professor refuses to critique sheets below 70% progress. Play study cards first!'
                          : 'Dosen menolak melihat gambar yang belum tuntas 70%. Kerjakan kartu teknik belajar terlebih dahulu!'}
                      </span>
                    </div>
                  )}
                  {targetTask.isAccApproved && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 pt-1">
                      <CheckCircle2 size={14} className="shrink-0" />
                      <span>
                        {locale === 'zh'
                          ? '该作业已正式获得导师批准盖章！你现在可以将其推进至100%。'
                          : locale === 'ja'
                          ? 'この課題は教授の承認スタンプを取得しました！これで100%まで進められます。'
                          : locale === 'es-MX'
                          ? '¡Esta entrega ya recibió el sello de aprobación del profesor! Ahora puedes completarla al 100%.'
                          : locale === 'en' || locale === 'en-slang'
                          ? 'This drafting assignment has received professor approval! You can now complete it to 100%.'
                          : 'Tugas ini sudah resmi mendapat stempel ACC Dosen! Kamu bisa melanjutkannya hingga 100%.'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Dynamic ACC Odds Breakdown Panel */}
                <div className="p-4 rounded-xl bg-[#FFFFFF] border-2 border-[#D4C3A3] space-y-3 shadow-xs">
                  <div className="flex justify-between items-center pb-2 border-b border-[#D4C3A3]/50">
                    <span className="text-xs font-black uppercase tracking-wider text-[#3D2614] flex items-center gap-1.5">
                      <Sparkles size={15} className="text-[#B45309]" />
                      {locale === 'zh'
                        ? '导师批准概率计算'
                        : locale === 'ja'
                        ? '教授承認確率計算'
                        : locale === 'es-MX'
                        ? 'Cálculo de Probabilidad de Aprobación'
                        : locale === 'en' || locale === 'en-slang'
                        ? 'Professor ACC Odds Calculation'
                        : 'Kalkulasi Peluang ACC Dosen'}
                    </span>
                    <span className="text-lg font-black text-emerald-800 bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 rounded-lg">
                      {accOddsPercent}%{' '}
                      {locale === 'zh'
                        ? '批准概率'
                        : locale === 'ja'
                        ? '承認確率'
                        : locale === 'es-MX'
                        ? 'Prob. de Aprobación'
                        : locale === 'en' || locale === 'en-slang'
                        ? 'ACC Odds'
                        : 'Peluang ACC'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 rounded-lg bg-[#FAF6EE] border border-[#D4C3A3]">
                      <span className="text-xs font-bold text-[#7A583A] block">
                        {locale === 'zh'
                          ? '基础概率'
                          : locale === 'ja'
                          ? '基本確率'
                          : locale === 'es-MX'
                          ? 'Probabilidad Base'
                          : locale === 'en' || locale === 'en-slang'
                          ? 'Base Odds'
                          : 'Peluang Dasar (Base Line)'}
                      </span>
                      <span className="text-sm font-black text-[#3D2614]">
                        {locale === 'zh'
                          ? '40% 固定'
                          : locale === 'ja'
                          ? '40% 固定'
                          : locale === 'es-MX'
                          ? '40% Fijo'
                          : locale === 'en' || locale === 'en-slang'
                          ? '40% Flat'
                          : '40% Pasti'}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#FAF6EE] border border-[#D4C3A3]">
                      <span className="text-xs font-bold text-[#7A583A] block">
                        {locale === 'zh'
                          ? '课程理解度加成'
                          : locale === 'ja'
                          ? '科目理解度ボーナス'
                          : locale === 'es-MX'
                          ? 'Bonificación de Comprensión'
                          : locale === 'en' || locale === 'en-slang'
                          ? 'Course Mastery Bonus'
                          : 'Bonus Pemahaman Matkul'}
                      </span>
                      <span className="text-sm font-black text-emerald-700">
                        +{(courseUnderstanding * 0.5).toFixed(1)}% ({courseUnderstanding} pt)
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-[#7A583A] font-semibold italic">
                    {locale === 'zh'
                      ? '注：批准概率随课程理解度提升（最高95%）。理解度越高，被红笔批注打回的风险越低！'
                      : locale === 'ja'
                      ? '注：承認確率は科目理解度に応じて上昇します（最大95%）。理解度が高いほど、赤ペンによる修正リスクを大幅に減らせます！'
                      : locale === 'es-MX'
                      ? 'Nota: Las probabilidades aumentan con la comprensión (hasta 95%). ¡Mayor comprensión reduce el riesgo de revisiones en tinta roja!'
                      : locale === 'en' || locale === 'en-slang'
                      ? 'Note: Approval odds scale with Course Understanding (up to 95%). Higher understanding drastically minimizes red revision ink!'
                      : 'Catatan: Peluang ACC meningkat seiring tingginya Poin Pemahaman (maksimal 95%). Semakin tinggi pemahaman mata kuliah, semakin minim risiko coret merah!'}
                  </div>
                </div>

                {/* Consequence Matrix Preview */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 flex flex-col gap-1">
                    <span className="text-xs font-black text-emerald-800 flex items-center gap-1">
                      <CheckCircle2 size={14} />
                      {locale === 'zh'
                        ? '若导师批准：'
                        : locale === 'ja'
                        ? '教授が承認した場合：'
                        : locale === 'es-MX'
                        ? 'Si es Aprobado:'
                        : locale === 'en' || locale === 'en-slang'
                        ? 'If Approved (ACC):'
                        : 'Jika ACC Dosen:'}
                    </span>
                    <span className="text-xs text-emerald-900 font-semibold leading-relaxed">
                      {locale === 'zh'
                        ? '设计通过！已突破关卡，获准继续推进至100%完成度。'
                        : locale === 'ja'
                        ? '図面合格！マイルストーンをクリアし、100%達成まで進行可能になります。'
                        : locale === 'es-MX'
                        ? '¡Diseño aprobado! Hito superado y desbloqueado para avanzar al 100%.'
                        : locale === 'en' || locale === 'en-slang'
                        ? 'Draft approved! Milestone cleared and unlocked to progress toward 100% completion.'
                        : 'Desain disetujui! Tugas dinyatakan lolos dan diizinkan dilanjutkan hingga tuntas 100%.'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 flex flex-col gap-1">
                    <span className="text-xs font-black text-rose-800 flex items-center gap-1">
                      <XCircle size={14} />
                      {locale === 'zh'
                        ? '若红笔批驳：'
                        : locale === 'ja'
                        ? '赤ペンで却下された場合：'
                        : locale === 'es-MX'
                        ? 'Si Hay Tinta Roja:'
                        : locale === 'en' || locale === 'en-slang'
                        ? 'If Red Ink Rejected:'
                        : 'Jika Coret Merah:'}
                    </span>
                    <span className="text-xs text-rose-900 font-semibold leading-relaxed">
                      {locale === 'zh' ? (
                        <>重大修改！进度扣除 <strong>-20%</strong> 且宁蒂亚承受 <strong>+2 压力</strong> 惩罚。</>
                      ) : locale === 'ja' ? (
                        <>大幅修正！進捗が <strong>-20%</strong> 減少し、ニンディヤのストレスが <strong>+2</strong> 増加します。</>
                      ) : locale === 'es-MX' ? (
                        <>¡Revisión mayor! Progreso reducido en <strong>-20%</strong> y Nindya recibe <strong>+2 Estrés</strong>.</>
                      ) : locale === 'en' || locale === 'en-slang' ? (
                        <>Major revision! Progress cut by <strong>-20%</strong> and Nindya receives <strong>+2 Stress</strong>.</>
                      ) : (
                        <>Revisi mayor! Progres dipotong <strong>-20%</strong> dan Nindya mendapat penalti <strong>+2 Stres</strong>.</>
                      )}
                    </span>
                  </div>
                </div>

                {/* Action Button */}
                <div className="pt-2 flex justify-end">
                  <motion.button
                    whileHover={isEligible && modalPhase !== 'STAMPING' ? { scale: 1.02 } : {}}
                    whileTap={isEligible && modalPhase !== 'STAMPING' ? { scale: 0.98 } : {}}
                    disabled={!isEligible || modalPhase === 'STAMPING'}
                    onClick={handleSubmitAssistance}
                    className={`w-full sm:w-auto px-7 py-3 rounded-xl text-xs sm:text-sm font-black tracking-wider uppercase flex items-center justify-center gap-2 shadow-md transition-all flat-sheen ${
                      isEligible && modalPhase !== 'STAMPING'
                        ? 'bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] cursor-pointer'
                        : 'bg-[#D4C3A3] text-[#7A583A] cursor-not-allowed opacity-75'
                    }`}
                  >
                    {modalPhase === 'STAMPING' ? (
                      <>
                        <RotateCcw size={16} className="animate-spin" />
                        <span>
                          {locale === 'zh'
                            ? '导师正在审阅图纸...'
                            : locale === 'ja'
                            ? '教授が図面を審査中...'
                            : locale === 'es-MX'
                            ? 'El profesor está revisando los planos...'
                            : locale === 'en' || locale === 'en-slang'
                            ? 'Professor is inspecting drafts...'
                            : 'Dosen Sedang Memeriksa Gambar...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <FileCheck size={16} className="stroke-[2.5]" />
                        <span>
                          {locale === 'id'
                            ? 'Ajukan Lembar Kalkir ke Meja Dosen'
                            : locale === 'en-slang'
                            ? 'Submit Drafting Sheet to Professor'
                            : locale === 'zh'
                            ? '向导师呈交描图纸'
                            : locale === 'ja'
                            ? '製図シートを教授に提出'
                            : locale === 'es-MX'
                            ? 'Entregar Plano al Profesor'
                            : 'Submit Drafting Sheet to Professor'}
                        </span>
                      </>
                    )}
                  </motion.button>
                </div>
              </>
            ) : (
              /* Phase 3: Outcome Revealed with Animated Dynamic Ink Stamp */
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col items-center text-center py-6 gap-5"
              >
                {resolvedResult?.isAcc ? (
                  /* ACC DOSEN SUCCESS */
                  <>
                    <motion.div
                      initial={{ scale: 2, rotate: -20, opacity: 0 }}
                      animate={{ scale: 1, rotate: -6, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 350, damping: 20 }}
                      className="px-8 py-3.5 border-4 border-emerald-700 bg-emerald-100 rounded-2xl shadow-lg"
                    >
                      <span className="text-2xl sm:text-3xl font-black text-emerald-800 tracking-widest uppercase">
                        {locale === 'zh'
                          ? '★ 导师批准 (ACC) ★'
                          : locale === 'ja'
                          ? '★ 教授承認 (ACC) ★'
                          : locale === 'es-MX'
                          ? '★ APROBADO (ACC) ★'
                          : locale === 'en' || locale === 'en-slang'
                          ? '★ PROFESSOR ACC ★'
                          : '★ ACC DOSEN ★'}
                      </span>
                    </motion.div>

                    <div className="max-w-md space-y-1.5">
                      <h3 className="text-lg font-black text-emerald-800">
                        {locale === 'zh'
                          ? '图纸获导师通过！'
                          : locale === 'ja'
                          ? '図面が教授に承認されました！'
                          : locale === 'es-MX'
                          ? '¡PLANO APROBADO POR EL PROFESOR!'
                          : locale === 'en' || locale === 'en-slang'
                          ? 'DRAFT APPROVED BY PROFESSOR!'
                          : 'LEMBAR GAMBAR DISETUJUI DOSEN!'}
                      </h3>
                      <p className="text-xs text-[#5C3D24] font-semibold leading-relaxed">
                        {locale === 'zh'
                          ? '体块构思与大跨度结构细部获得认可。图纸已正式获得批准，获准推进至100%！'
                          : locale === 'ja'
                          ? 'ヴォリューム検討と大スパン構造詳細が高く評価されました。正式に承認印が押され、100%完成への進行が許可されました！'
                          : locale === 'es-MX'
                          ? 'El concepto volumétrico y los detalles estructurales fueron aprobados. ¡El plano tiene estatus ACC y puede completarse al 100%!'
                          : locale === 'en' || locale === 'en-slang'
                          ? 'Massing layout and structural span details verified. Drawing sheet has officially received ACC and is approved for 100% completion!'
                          : 'Konsep gubahan massa dan detail struktur bentang lebar dinilai memuaskan. Tugas kini telah resmi berstatus ACC dan disetujui untuk diselesaikan penuh hingga 100%!'}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
                      {locale === 'zh' ? (
                        <>作业状态：<span className="underline">已批准 (ACC)</span> · 可以推进完成</>
                      ) : locale === 'ja' ? (
                        <>課題ステータス：<span className="underline">承認済み (ACC)</span> · 完成可能</>
                      ) : locale === 'es-MX' ? (
                        <>Estado de Entrega: <span className="underline">APROBADO (ACC)</span> · Listo para Finalizar</>
                      ) : locale === 'en' || locale === 'en-slang' ? (
                        <>Task Status: <span className="underline">ACC APPROVED</span> · Ready to Finalize</>
                      ) : (
                        <>Status Tugas: <span className="underline">ACC APPROVED</span> · Siap Dituntaskan</>
                      )}
                    </div>
                  </>
                ) : (
                  /* CORET MERAH REVISION REJECTED */
                  <>
                    <motion.div
                      initial={{ scale: 2, rotate: 20, opacity: 0 }}
                      animate={{ scale: 1, rotate: 6, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 350, damping: 20 }}
                      className="px-8 py-3.5 border-4 border-rose-700 bg-rose-100 rounded-2xl shadow-lg"
                    >
                      <span className="text-2xl sm:text-3xl font-black text-rose-800 tracking-widest uppercase">
                        {locale === 'zh'
                          ? '红笔批驳'
                          : locale === 'ja'
                          ? '赤ペン修正'
                          : locale === 'es-MX'
                          ? 'REVISIÓN EN TINTA ROJA'
                          : locale === 'en' || locale === 'en-slang'
                          ? 'RED INK REVISION'
                          : 'CORET MERAH'}
                      </span>
                    </motion.div>

                    <div className="max-w-md space-y-1.5">
                      <h3 className="text-lg font-black text-rose-800">
                        {locale === 'zh'
                          ? '指导老师要求重大修改！'
                          : locale === 'ja'
                          ? '指導教授からの大幅修正指示！'
                          : locale === 'es-MX'
                          ? '¡REVISIÓN MAYOR DEL PROFESOR!'
                          : locale === 'en' || locale === 'en-slang'
                          ? 'MAJOR REVISION FROM PROFESSOR!'
                          : 'REVISI MAYOR DARI DOSEN PEMBIMBING!'}
                      </h3>
                      <p className="text-xs text-[#5C3D24] font-semibold leading-relaxed">
                        {locale === 'zh'
                          ? '导师发现了总图比例与节点构造的不合理处。描图纸被画满红线，必须重新绘制。'
                          : locale === 'ja'
                          ? '敷地スケールと納まり詳細の不備を指摘されました。トレーシングペーパーに赤入れされ、描き直しが必要です。'
                          : locale === 'es-MX'
                          ? 'El profesor marcó fallas de proporción del terreno y detalles estructurales con tinta roja. Hay que rehacer los dibujos.'
                          : locale === 'en' || locale === 'en-slang'
                          ? 'The professor marked flawed site proportions and joint calculations with red ink. Must rework drawings.'
                          : 'Dosen menemukan ketidaksesuaian proporsi tapak dan sambungan detail. Gambar kalkir dicoret tinta merah dan harus diperbaiki ulang.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
                      <div className="p-2.5 rounded-xl bg-rose-100 border border-rose-300 text-center">
                        <span className="text-xs font-bold text-rose-700 block">
                          {locale === 'zh'
                            ? '进度影响'
                            : locale === 'ja'
                            ? '進捗ペナルティ'
                            : locale === 'es-MX'
                            ? 'Penalización de Progreso'
                            : locale === 'en' || locale === 'en-slang'
                            ? 'Progress Penalty'
                            : 'Dampak Progres'}
                        </span>
                        <span className="text-base font-black text-rose-800">
                          {locale === 'zh'
                            ? '-20% 进度'
                            : locale === 'ja'
                            ? '-20% 進捗'
                            : locale === 'es-MX'
                            ? '-20% Progreso'
                            : locale === 'en' || locale === 'en-slang'
                            ? '-20% Progress'
                            : '-20% Progres'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-rose-100 border border-rose-300 text-center">
                        <span className="text-xs font-bold text-rose-700 block">
                          {locale === 'zh'
                            ? '状态冲击'
                            : locale === 'ja'
                            ? '活力への影響'
                            : locale === 'es-MX'
                            ? 'Impacto en Vitalidad'
                            : locale === 'en' || locale === 'en-slang'
                            ? 'Vitality Impact'
                            : 'Dampak Vitalitas'}
                        </span>
                        <span className="text-base font-black text-rose-800">
                          {locale === 'zh'
                            ? '+2 压力'
                            : locale === 'ja'
                            ? '+2 ストレス'
                            : locale === 'es-MX'
                            ? '+2 Estrés'
                            : locale === 'en' || locale === 'en-slang'
                            ? '+2 Stress'
                            : '+2 Stres'}
                        </span>
                      </div>
                    </div>
                  </>
                )}

                <div className="pt-3 w-full flex justify-center">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleResetOrClose}
                    className="px-8 py-2.5 rounded-xl bg-[#3D2614] hover:bg-[#5C3D24] text-[#FAF6EE] text-xs font-black tracking-wider uppercase flex items-center gap-2 cursor-pointer transition-colors shadow-md flat-sheen"
                  >
                    <Check size={16} />
                    <span>
                      {locale === 'id'
                        ? 'Kembali ke Meja Gambar'
                        : locale === 'en-slang'
                        ? 'Back to Drafting Board'
                        : locale === 'zh'
                        ? '返回绘图桌'
                        : locale === 'ja'
                        ? '製図台に戻る'
                        : locale === 'es-MX'
                        ? 'Volver al Restirador'
                        : 'Back to Drafting Table'}
                    </span>
                  </motion.button>
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>
      </ModalBackdrop>
    </AnimatePresence>
  )
}
