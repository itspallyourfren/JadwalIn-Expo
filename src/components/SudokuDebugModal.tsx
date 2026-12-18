// game/src/components/SudokuDebugModal.tsx
// Millimeter Graph Paper 4x4 Sudoku Debugger for Rasheed's AI Co-Pilot Malfunction
import React, { useState, useMemo, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Terminal, Cpu, AlertTriangle, HelpCircle, Check } from 'lucide-react'
import { soundManager } from './AudioPlayer'
import { ModalBackdrop } from './ModalBackdrop'
import type { ActiveRunState } from '../data/types'
import { RASHEED_SUDOKU_MAX_HINTS } from '../data/constants'
import { generateSudoku4x4, validateSudoku4x4, getSudoku4x4Hint } from '../engine/expertMechanics'
import { createRng } from '../engine/rng'
import { useGameStore } from '../store/useGameStore'
import { useSettingsStore } from '../store/useSettingsStore'

export interface SudokuDebugModalProps {
  isOpen: boolean
  run: ActiveRunState
  onClose?: () => void
  onResolve?: (solved: boolean) => void
}

export const SudokuDebugModal: React.FC<SudokuDebugModalProps> = ({
  isOpen,
  run,
  onResolve,
}) => {
  const locale = useSettingsStore((s) => s.locale)
  // Deterministic 4x4 Puzzle Generation from Run Seed & Cycle
  const { puzzle, solution, blankCount } = useMemo(() => {
    const rng = createRng(run.seed + run.cycle * 137 + (run.aiDriftRisk ?? 0) * 19 + 42)
    return generateSudoku4x4(rng)
  }, [run.seed, run.cycle, run.aiDriftRisk])

  // Initial clue mask: cells pre-filled by the puzzle generator
  const clueMask = useMemo(() => {
    return puzzle.map((row) => row.map((val) => val !== 0))
  }, [puzzle])

  // Interactive Board State
  const [board, setBoard] = useState<number[][]>(() => puzzle.map((row) => [...row]))
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number } | null>(null)
  const [hintsUsed, setHintsUsed] = useState<number>(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSuccess, setIsSuccess] = useState<boolean>(false)

  // Reset board if puzzle seed changes
  useEffect(() => {
    setBoard(puzzle.map((row) => [...row]))
    setHintsUsed(0)
    setSelectedCell(null)
    setErrorMessage(null)
    setIsSuccess(false)
  }, [puzzle])

  // Cell Edit Handler
  const handleSetCellValue = useCallback(
    (val: number) => {
      if (!selectedCell) return
      const { r, c } = selectedCell
      if (clueMask[r][c]) return // locked clue cell

      soundManager.playSfx('click')
      setBoard((prev) => {
        const next = prev.map((row) => [...row])
        next[r][c] = val
        return next
      })
      setErrorMessage(null)
    },
    [selectedCell, clueMask]
  )

  // Keyboard Navigation & Input (1..4)
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault()
        handleSetCellValue(parseInt(e.key, 10))
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault()
        handleSetCellValue(0)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedCell((prev) => ({ r: Math.max(0, (prev?.r ?? 1) - 1), c: prev?.c ?? 0 }))
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedCell((prev) => ({ r: Math.min(3, (prev?.r ?? -1) + 1), c: prev?.c ?? 0 }))
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setSelectedCell((prev) => ({ r: prev?.r ?? 0, c: Math.max(0, (prev?.c ?? 1) - 1) }))
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        setSelectedCell((prev) => ({ r: prev?.r ?? 0, c: Math.min(3, (prev?.c ?? -1) + 1) }))
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, handleSetCellValue])

  if (!isOpen) return null

  // Debugger Hint Handler
  const handleRequestHint = () => {
    if (hintsUsed >= RASHEED_SUDOKU_MAX_HINTS) return
    const res = getSudoku4x4Hint(board, solution, hintsUsed)
    if (res.success) {
      soundManager.playSfx('stamp_high')
      setBoard(res.puzzle)
      setHintsUsed(res.hintsUsed)
      setErrorMessage(null)
    }
  }

  // Compile / Debug Validation Handler
  const handleCompile = () => {
    const valid = validateSudoku4x4(board)
    if (valid) {
      soundManager.playSfx('success')
      setIsSuccess(true)
      setTimeout(() => {
        if (onResolve) onResolve(true)
        else useGameStore.getState().resolveSudokuSolution(true)
      }, 700)
    } else {
      soundManager.playSfx('penalty')
      setErrorMessage(
        locale === 'zh'
          ? '验证失败！在行、列或2×2子网格中检测到重复数字。'
          : locale === 'ja'
          ? '検証エラー！行、列、または2×2ブロックに重複した数字があります。'
          : locale === 'es-MX'
          ? '¡Validación fallida! Se detectaron números duplicados en fila, columna o cuadrícula 2×2.'
          : locale === 'en' || locale === 'en-slang'
          ? 'Validation Failed! Duplicate numbers detected in row, column, or 2×2 sub-grid.'
          : 'Validasi Gagal! Angka duplikat terdeteksi pada baris, kolom, atau sub-kotak 2×2.'
      )
    }
  }

  return (
    <ModalBackdrop zIndex="z-[140]">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.94 }}
        transition={{ duration: 0.2 }}
        className="w-[840px] max-w-[95%] bg-[#FAF6EE] border-4 border-[#362217] rounded-2xl shadow-2xl p-6 relative select-none text-[#241711] overflow-hidden"
      >
        {/* Solid Millimeter Graph Paper Background Pattern */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none opacity-15"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="millimeter-grid-4x4" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#D4C3A3" strokeWidth="0.75" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#millimeter-grid-4x4)" />
        </svg>

        {/* Header Bar */}
        <div className="relative z-10 flex items-center justify-between border-b-2 border-[#362217] pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl border-2 flex items-center justify-center bg-rose-100 border-rose-600 text-rose-800">
              <Cpu size={26} />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="text-xs font-black tracking-widest uppercase px-2 py-0.5 rounded border text-rose-800 bg-rose-100 border-rose-400 animate-pulse">
                  {locale === 'zh'
                    ? 'AI副驾驶故障 · 修复模型权重'
                    : locale === 'ja'
                    ? 'AIコパイロットエラー · 重み修復'
                    : locale === 'es-MX'
                    ? 'ERROR DE CO-PILOTO IA · REPARAR PESOS'
                    : locale === 'en' || locale === 'en-slang'
                    ? 'AI CO-PILOT ERROR · REPAIR MODEL WEIGHTS'
                    : 'AI CO-PILOT ERROR · REPARASI BOBOT MODEL'}
                </span>
                <span className="text-xs font-black tracking-wider text-rose-800 uppercase bg-rose-50 px-2 py-0.5 rounded border border-rose-300 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-ping" />
                  {locale === 'zh'
                    ? `${run.aiDriftRisk ?? 0}% 漂移 (${blankCount} 空格)`
                    : locale === 'ja'
                    ? `${run.aiDriftRisk ?? 0}% ドリフト (${blankCount} 空白マス)`
                    : locale === 'es-MX'
                    ? `${run.aiDriftRisk ?? 0}% DESVIACIÓN (${blankCount} CASILLAS VACÍAS)`
                    : locale === 'en' || locale === 'en-slang'
                    ? `${run.aiDriftRisk ?? 0}% DRIFT (${blankCount} EMPTY CELLS)`
                    : `${run.aiDriftRisk ?? 0}% DRIFT (${blankCount} KOTAK KOSONG)`}
                </span>
                <span className="text-xs font-bold text-[#6b5446]">
                  {locale === 'zh'
                    ? `第 ${run.cycle} 日 · 机器人与AI实验室`
                    : locale === 'ja'
                    ? `第 ${run.cycle} 日 · ロボティクス＆AI研究室`
                    : locale === 'es-MX'
                    ? `Día ${run.cycle} · Lab de Robótica e IA`
                    : locale === 'en' || locale === 'en-slang'
                    ? `Cycle ${run.cycle} · Robotics & AI Lab`
                    : `Cycle ${run.cycle} · Lab Robotika & AI`}
                </span>
              </div>
              <h2 className="text-2xl font-black text-[#241711] tracking-tight">
                {locale === 'zh'
                  ? '4×4数独修复终端'
                  : locale === 'ja'
                  ? '4×4数独修復ターミナル'
                  : locale === 'es-MX'
                  ? 'Terminal de Reparación Sudoku 4×4'
                  : locale === 'en' || locale === 'en-slang'
                  ? 'Sudoku 4×4 Debug Terminal'
                  : 'Terminal Perbaikan Sudoku 4×4'}
              </h2>
            </div>
          </div>

          <div
            className="px-3 py-1.5 rounded-lg border-2 border-rose-500 bg-rose-100 text-rose-900 text-xs font-black uppercase tracking-wider"
            title={
              locale === 'zh'
                ? '必须在实验室完成修复'
                : locale === 'ja'
                ? '研究室で修復を完了してください'
                : locale === 'es-MX'
                ? 'La reparación debe completarse en el laboratorio'
                : locale === 'en' || locale === 'en-slang'
                ? 'Repair must be completed in lab'
                : 'Reparasi wajib diselesaikan di lab'
            }
          >
            {locale === 'zh'
              ? '已锁定 · 必须修复'
              : locale === 'ja'
              ? 'ロック中 · 修復必須'
              : locale === 'es-MX'
              ? 'BLOQUEADO · REPARACIÓN OBLIGATORIA'
              : locale === 'en' || locale === 'en-slang'
              ? 'LOCKED · REPAIR REQUIRED'
              : 'LOCKED · WAJIB REPARASI'}
          </div>
        </div>

        {/* Informative Guidance Banner */}
        <div className="relative z-10 bg-[#FAF4EB] border-l-4 border-[#3D2614] p-3 rounded-r-lg mb-4 flex items-start gap-3 shadow-xs">
          <AlertTriangle size={20} className="text-[#8B5235] shrink-0 mt-0.5" />
          <div className="text-sm text-[#241711] leading-relaxed">
            <strong className="text-[#3D2614]">
              {locale === 'zh'
                ? 'AI修复指南：'
                : locale === 'ja'
                ? 'AI修復ガイド：'
                : locale === 'es-MX'
                ? 'Guía de Reparación de IA:'
                : locale === 'en' || locale === 'en-slang'
                ? 'AI Repair Guide:'
                : 'Panduan Reparasi AI:'}
            </strong>{' '}
            {locale === 'zh'
              ? 'AI助手服务器失步。在每行、每列及2×2子网格填入数字1到4。'
              : locale === 'ja'
              ? 'AIアシスタントの同期がずれました。各行・列・2×2ブロックに1〜4の数字を埋めてください。'
              : locale === 'es-MX'
              ? 'El asistente de IA se desincronizó. Completa los números del 1 al 4 en cada fila, columna y cuadrícula de 2×2.'
              : locale === 'en' || locale === 'en-slang'
              ? 'The AI assistant has drifted out of sync. Fill numbers 1 through 4 across each row, column, and 2×2 grid.'
              : 'Server asisten AI mengalami desinkronisasi. Lengkapi angka 1 sampai 4 pada setiap baris, kolom, dan sub-kotak 2×2.'}
            <div className="mt-1 text-xs text-[#6b5446] font-semibold">
              {locale === 'zh' ? (
                <>
                  *修复将消耗实验室的 <strong>2 个学习阶段</strong>（压力 -2，喜悦 +1，理解度 +15，漂移降低 50%–100%）。
                  <strong className="text-rose-700 ml-1">注意：若跳过的时段有排课，将自动记为旷课！</strong>
                </>
              ) : locale === 'ja' ? (
                <>
                  *修復には研究室で <strong>2フェーズ</strong> 消費します（ストレス -2、喜び +1、理解度 +15、ドリフト50%〜100%減少）。
                  <strong className="text-rose-700 ml-1">注意：スキップした時間に講義がある場合、欠席扱いになります！</strong>
                </>
              ) : locale === 'es-MX' ? (
                <>
                  *La reparación toma <strong>2 Fases de estudio</strong> en el laboratorio (Estrés -2, Alegría +1, Comprensión +15, Desviación -50% a 100%).
                  <strong className="text-rose-700 ml-1">¡Atención: Si hay clase programada en el horario saltado, cuenta como falta!</strong>
                </>
              ) : locale === 'en' || locale === 'en-slang' ? (
                <>
                  *Repair takes <strong>2 Study Phases</strong> in the lab (Stress -2, Joy +1, Understanding +15, Drift drops 50%–100%).
                  <strong className="text-rose-700 ml-1">Warning: If a scheduled lecture falls in the skipped time, it counts as an Absence!</strong>
                </>
              ) : (
                <>
                  *Reparasi memakan waktu <strong>2 Babak belajar</strong> di lab (Stres -2, Joy +1, Pemahaman +15, Drift berkurang 50%–100%).
                  <strong className="text-rose-700 ml-1">Perhatian: Jika ada jadwal kuliah di jam yang dilewati, otomatis dihitung Bolos!</strong>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Main Content Layout: 4x4 Grid (Left) + Controls & Keypad (Right) */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Left Column: 4x4 Millimeter Sudoku Grid */}
          <div className="md:col-span-7 flex flex-col items-center">
            <div className="bg-[#FAF6EE] border-4 border-[#362217] rounded-xl p-2 shadow-md">
              <div className="grid grid-cols-4 border-collapse">
                {board.map((row, rIdx) =>
                  row.map((val, cIdx) => {
                    const isClue = clueMask[rIdx][cIdx]
                    const isSelected = selectedCell?.r === rIdx && selectedCell?.c === cIdx
                    const isInCrosshair = (selectedCell?.r === rIdx || selectedCell?.c === cIdx) && !isSelected
                    // Sub-grid dividers for 2x2 blocks
                    const isSubgridRight = cIdx === 1
                    const isSubgridBottom = rIdx === 1

                    return (
                      <button
                        key={`${rIdx}-${cIdx}`}
                        type="button"
                        onClick={() => setSelectedCell({ r: rIdx, c: cIdx })}
                        className={`w-16 h-16 md:w-20 md:h-20 flex items-center justify-center font-black text-3xl transition-all duration-100 relative
                          ${isSubgridRight ? 'border-r-4 border-r-[#362217]' : 'border-r border-r-[#D4C3A3]'}
                          ${isSubgridBottom ? 'border-b-4 border-b-[#362217]' : 'border-b border-b-[#D4C3A3]'}
                          ${cIdx === 3 ? 'border-r-0' : ''}
                          ${rIdx === 3 ? 'border-b-0' : ''}
                          ${isClue ? 'bg-[#EDE2D1] text-[#241711] cursor-default' : isInCrosshair ? 'bg-[#F5EDE0] text-[#1E3A8A] hover:bg-[#EDE2D1] cursor-pointer' : 'bg-[#FCF8F0] text-[#1E3A8A] hover:bg-[#F5EDE0] cursor-pointer'}
                          ${isSelected ? 'ring-4 ring-inset ring-[#C97D26] bg-[#EDE2D1]' : ''}
                        `}
                      >
                        {val !== 0 ? val : ''}
                        {isClue && (
                          <div className="absolute top-1.5 left-1.5 w-2 h-2 rounded-full bg-[#8B5235]/40" />
                        )}
                      </button>
                    )
                  })
                )}
              </div>
            </div>
            <span className="text-xs font-bold text-[#6b5446] mt-2.5 tracking-wide">
              {locale === 'zh'
                ? '*规则：每行、每列以及2×2子网格必须分别包含数字1至4'
                : locale === 'ja'
                ? '*ルール：各行・各列・各2×2枠に1〜4の数字が1つずつ入ります'
                : locale === 'es-MX'
                ? '*Guía: Cada fila, columna y recuadro 2×2 debe contener los números del 1 al 4'
                : locale === 'en' || locale === 'en-slang'
                ? '*Guide: Each Row, Column, and 2×2 Sub-grid must contain numbers 1 to 4'
                : '*Panduan: Baris, Kolom, dan Kotak 2×2 masing-masing memuat angka 1 s.d. 4'}
            </span>
          </div>

          {/* Right Column: Keypad & Action Panel */}
          <div className="md:col-span-5 flex flex-col gap-3.5">
            {/* Debugger Hint Card */}
            <div className="bg-[#F5EDE0] border border-[#D4C3A3] rounded-xl p-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-[#6b5446]">
                  {locale === 'zh'
                    ? '调试提示'
                    : locale === 'ja'
                    ? 'デバッグヒント'
                    : locale === 'es-MX'
                    ? 'Pistas de Depuración'
                    : locale === 'en' || locale === 'en-slang'
                    ? 'Debugger Hints'
                    : 'Bantuan Debugger'}
                </span>
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className={`w-3.5 h-3.5 rounded-full border border-[#362217] ${
                        idx < hintsUsed ? 'bg-[#D4C3A3]' : 'bg-[#16A34A]'
                      }`}
                    />
                  ))}
                  <span className="text-xs font-bold text-[#241711] ml-1">
                    {locale === 'zh'
                      ? `剩余 ${RASHEED_SUDOKU_MAX_HINTS - hintsUsed} 次`
                      : locale === 'ja'
                      ? `残り ${RASHEED_SUDOKU_MAX_HINTS - hintsUsed} 回`
                      : locale === 'es-MX'
                      ? `${RASHEED_SUDOKU_MAX_HINTS - hintsUsed} restantes`
                      : locale === 'en' || locale === 'en-slang'
                      ? `${RASHEED_SUDOKU_MAX_HINTS - hintsUsed} left`
                      : `${RASHEED_SUDOKU_MAX_HINTS - hintsUsed} tersisa`}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={hintsUsed >= RASHEED_SUDOKU_MAX_HINTS}
                onClick={handleRequestHint}
                className={`w-full py-2 px-3 rounded-lg border flex items-center justify-center gap-2 font-black text-xs uppercase tracking-wide transition-colors cursor-pointer ${
                  hintsUsed >= RASHEED_SUDOKU_MAX_HINTS
                    ? 'border-[#D4C3A3] bg-[#EDE2D1] text-[#9e8778] cursor-not-allowed'
                    : 'border-[#16A34A] bg-[#16A34A]/15 text-[#16A34A] hover:bg-[#16A34A]/25'
                }`}
              >
                <HelpCircle size={16} />
                {locale === 'zh'
                  ? `请求调试提示 (${RASHEED_SUDOKU_MAX_HINTS - hintsUsed}/3)`
                  : locale === 'ja'
                  ? `デバッグヒントを使う (${RASHEED_SUDOKU_MAX_HINTS - hintsUsed}/3)`
                  : locale === 'es-MX'
                  ? `Pedir Pista (${RASHEED_SUDOKU_MAX_HINTS - hintsUsed}/3)`
                  : locale === 'en' || locale === 'en-slang'
                  ? `Request Debugger Hint (${RASHEED_SUDOKU_MAX_HINTS - hintsUsed}/3)`
                  : `Minta Bantuan Debugger (${RASHEED_SUDOKU_MAX_HINTS - hintsUsed}/3)`}
              </button>
            </div>

            {/* Virtual Keypad 1-4 */}
            <div className="bg-[#F5EDE0] border border-[#D4C3A3] rounded-xl p-3.5 flex flex-col gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-[#6b5446]">
                {locale === 'zh'
                  ? '输入数字 (1-4)'
                  : locale === 'ja'
                  ? '数字入力 (1-4)'
                  : locale === 'es-MX'
                  ? 'Ingresar Número (1-4)'
                  : locale === 'en' || locale === 'en-slang'
                  ? 'Enter Number (1-4)'
                  : 'Input Angka (1-4)'}
              </span>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleSetCellValue(num)}
                    disabled={!selectedCell || clueMask[selectedCell.r][selectedCell.c]}
                    className="h-12 rounded-lg border-2 border-[#362217] bg-[#FAF6EE] hover:bg-[#EDE2D1] active:translate-y-0.5 font-black text-2xl text-[#241711] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                  >
                    {num}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => handleSetCellValue(0)}
                disabled={!selectedCell || clueMask[selectedCell.r][selectedCell.c]}
                className="w-full py-2 rounded-lg border border-[#362217] bg-[#FAF6EE] hover:bg-[#EDE2D1] font-bold text-xs text-rose-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {locale === 'zh'
                  ? '清除单元格 [Backspace]'
                  : locale === 'ja'
                  ? 'マスを消去 [Backspace]'
                  : locale === 'es-MX'
                  ? 'Borrar Celda [Backspace]'
                  : locale === 'en' || locale === 'en-slang'
                  ? 'Clear Cell [Backspace]'
                  : 'Hapus Angka [Backspace]'}
              </button>
            </div>

            {/* Error Message Toast */}
            {errorMessage && (
              <div className="bg-rose-50 border border-rose-300 rounded-lg p-2.5 text-xs text-rose-700 font-bold flex items-center gap-2">
                <AlertTriangle size={16} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Compile & Recover Button */}
            <button
              type="button"
              disabled={isSuccess}
              onClick={handleCompile}
              className={`w-full py-3.5 px-4 rounded-xl border-2 font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md flat-sheen cursor-pointer ${
                isSuccess
                  ? 'border-[#16A34A] bg-[#16A34A] text-white'
                  : 'border-[#362217] bg-[#3D2614] text-[#FAF6EE] hover:bg-[#241711] active:scale-[0.99]'
              }`}
            >
              {isSuccess ? (
                <>
                  <Check size={18} />{' '}
                  {locale === 'zh'
                    ? 'AI内核已修复！'
                    : locale === 'ja'
                    ? 'AIカーネル復旧！'
                    : locale === 'es-MX'
                    ? '¡Kernel de IA Restaurado!'
                    : locale === 'en' || locale === 'en-slang'
                    ? 'AI Kernel Restored!'
                    : 'Kernel AI Pulih!'}
                </>
              ) : (
                <>
                  <Terminal size={18} />{' '}
                  {locale === 'zh'
                    ? '编译并修复AI（消耗2阶段）'
                    : locale === 'ja'
                    ? 'コンパイル＆AI修復（2フェーズ）'
                    : locale === 'es-MX'
                    ? 'Compilar y Reparar IA (2 Fases)'
                    : locale === 'en' || locale === 'en-slang'
                    ? 'Compile & Repair AI (2 Phases)'
                    : 'Kompilasi & Reparasi AI (2 Babak)'}
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </ModalBackdrop>
  )
}
