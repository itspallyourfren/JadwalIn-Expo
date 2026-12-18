// src/data/settingsConstants.ts - Constants for Audio & Preferences Modal
import React from 'react';
import { Headphones, Coffee, CloudRain, Moon } from 'lucide-react';
import type { AmbiencePreset } from './types';

export interface AmbienceMeta {
  id: AmbiencePreset;
  channel: string;
  frequency: string;
  frequencyNum: number;
  needlePercent: number;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  accentColor: string;
}

export const AMBIENCE_LIST: AmbienceMeta[] = [
  {
    id: 'Lo-Fi Cozy Study',
    channel: '1',
    frequency: '88.5 FM',
    frequencyNum: 88.5,
    needlePercent: 12,
    title: 'Lo-Fi Cozy Study',
    subtitle: 'Beat instrumen santai & fokus belajar',
    icon: Headphones,
    accentColor: '#3B82F6',
  },
  {
    id: 'Kafe Kampus Ramai',
    channel: '2',
    frequency: '92.4 FM',
    frequencyNum: 92.4,
    needlePercent: 37,
    title: 'Kafe Kampus Ramai',
    subtitle: 'Obrolan santai kafe & gemerincing cangkir',
    icon: Coffee,
    accentColor: '#B45309',
  },
  {
    id: 'Hujan & Perpustakaan',
    channel: '3',
    frequency: '98.0 FM',
    frequencyNum: 98.0,
    needlePercent: 63,
    title: 'Hujan & Perpustakaan',
    subtitle: 'Rintik hujan di kaca & gemerisik buku',
    icon: CloudRain,
    accentColor: '#0D9488',
  },
  {
    id: 'Hening Malam Kamar Kos',
    channel: '4',
    frequency: '104.5 FM',
    frequencyNum: 104.5,
    needlePercent: 88,
    title: 'Hening Malam Kamar Kos',
    subtitle: 'Deru hening larut malam tanpa gangguan',
    icon: Moon,
    accentColor: '#6366F1',
  },
];

export const AMBIENCE_SUBTITLES: Record<AmbiencePreset, Record<string, string>> = {
  'Lo-Fi Cozy Study': {
    id: 'Beat instrumen santai & fokus belajar',
    en: 'Cozy study instrumentals & focus beats',
    'en-slang': 'Chill study beats to lock in to',
    zh: '舒适纯音乐与专注节拍',
    ja: '心地よい勉強BGMと集中ビート',
    'es-MX': 'Ritmos tranquilos para concentrarse',
  },
  'Kafe Kampus Ramai': {
    id: 'Obrolan santai kafe & gemerincing cangkir',
    en: 'Cafeteria chatter & clinking coffee cups',
    'en-slang': 'Lively cafe chatter & espresso clinks',
    zh: '热闹的校园咖啡厅环境声',
    ja: 'カフェの賑わいとカップの音',
    'es-MX': 'Pláticas de cafetería y tazas de café',
  },
  'Hujan & Perpustakaan': {
    id: 'Rintik hujan di kaca & gemerisik buku',
    en: 'Rain on the windowpane & rustling pages',
    'en-slang': 'Gentle rain on the glass & quiet pages',
    zh: '窗外细雨绵绵与翻书声',
    ja: '窓を打つ雨と本のめくる音',
    'es-MX': 'Lluvia en la ventana y hojas de libros',
  },
  'Hening Malam Kamar Kos': {
    id: 'Deru hening larut malam tanpa gangguan',
    en: 'Midnight stillness & silent dorm room',
    'en-slang': 'Late night silence with zero noise',
    zh: '深夜宿舍的静谧安宁',
    ja: '静まり返った深夜の部屋',
    'es-MX': 'Silencio total de medianoche',
  },
};

export const KEYBIND_LABELS: Record<string, Record<string, string>> = {
  selectCard1: { id: 'Pilih Kartu 1', en: 'Select Card 1', 'en-slang': 'Pick Card 1', zh: '选择卡牌 1', ja: 'カード1を選択', 'es-MX': 'Seleccionar Carta 1' },
  selectCard2: { id: 'Pilih Kartu 2', en: 'Select Card 2', 'en-slang': 'Pick Card 2', zh: '选择卡牌 2', ja: 'カード2を選択', 'es-MX': 'Seleccionar Carta 2' },
  selectCard3: { id: 'Pilih Kartu 3', en: 'Select Card 3', 'en-slang': 'Pick Card 3', zh: '选择卡牌 3', ja: 'カード3を選択', 'es-MX': 'Seleccionar Carta 3' },
  executeAction: { id: 'Eksekusi Aksi Terpilih', en: 'Execute Selected Action', 'en-slang': 'Lock In Selected Move', zh: '执行选中行动', ja: '選択アクションを実行', 'es-MX': 'Ejecutar Acción Seleccionada' },
  rerollHand: { id: 'Cari Ide Lain (Reroll)', en: 'Reroll Ideas', 'en-slang': 'Spin Reroll', zh: '刷新手牌灵感', ja: 'ひらめき再抽選', 'es-MX': 'Cambiar Ideas (Reroll)' },
  toggleRest: { id: 'Istirahat Sejenak', en: 'Take Quick Rest', 'en-slang': 'Take a Breather', zh: '稍事休息', ja: '少し休憩', 'es-MX': 'Tomar Descanso' },
  openDossier: { id: 'Buka/Tutup Laci Tugas', en: 'Toggle Task Drawer', 'en-slang': 'Open Task Stash', zh: '打开/收起任务抽屉', ja: '課題引き出しを開閉', 'es-MX': 'Abrir/Cerrar Cajón de Tareas' },
  openDeck: { id: 'Buka Ensiklopedia Deck', en: 'Open Deck Compendium', 'en-slang': 'Open Card Binder', zh: '打开卡组图鉴', ja: 'デッキ図鑑を開く', 'es-MX': 'Abrir Compendio de Mazo' },
  openLog: { id: 'Buka Log Riwayat Aksi', en: 'Open Action Log', 'en-slang': 'Open Play Log', zh: '打开行动记录', ja: '行動履歴を開く', 'es-MX': 'Abrir Registro de Acciones' },
  cancelOrPause: { id: 'Batal Pilih / Menu Jeda', en: 'Cancel / Pause Menu', 'en-slang': 'Cancel / Pause', zh: '取消选中 / 暂停菜单', ja: '選択解除 / ポーズメニュー', 'es-MX': 'Cancelar / Menú de Pausa' },
};
