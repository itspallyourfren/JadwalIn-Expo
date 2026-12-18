// src/data/senjaCards.ts - 5 Kartu Pikiran Negatif & Metadata Gelar Senja (CHR-14 Memoire)
import type { RealWorldTechnique, SenjaNegativeThoughtId, SenjaTitleKey, TechniqueData, TechniqueId } from './types'
import type { LocaleId } from './locales/types'

export const SENJA_NEGATIVE_THOUGHT_CARDS: readonly TechniqueData[] = [
  {
    id: 'NEG_01',
    name: 'Memorabilia',
    timeRequirement: 'Bebas',
    rarity: 'Sedang',
    understanding: 0,
    progress: 0,
    energy: 0,
    joy: 0,
    stress: 0,
    isPlayable: false,
    description:
      'Kenangan lama di foto itu terasa jauh lebih hangat daripada menghadapi tugas hari ini.',
    specialEffect:
      'Tidak dapat dimainkan dan tidak dapat dibuang.\n\nEfek Normal (20% peluang): Joy berkurang -3 dan seluruh kartu teknik di tangan saat ini dikunci serta ditarik ulang selama 2 babak ke depan (efek prioritas).\n\nPenguatan Ruminasi: Seluruh kartu belajar Senja ditandai "Memori" selama masa Ruminasi. Semua kartu mendapat pengali 3x efek! Jika Stres <= Biaya Energi kartu, kartu menjadi Memori Positif (3x); jika Stres > Biaya Energi kartu, kartu menjadi Memori Terkutuk (tetap 3x efek namun langsung Exhaust permanen saat dimainkan).',
  },
  {
    id: 'NEG_02',
    name: 'Claustrophobia',
    timeRequirement: 'Bebas',
    rarity: 'Sedang',
    understanding: 0,
    progress: 0,
    energy: 0,
    joy: 0,
    stress: 0,
    isPlayable: false,
    description:
      'Tumpukan gulungan film dan rak kamar terasa kian merapat hingga napasku sesak.',
    specialEffect:
      'Tidak dapat dimainkan dan tidak dapat dibuang.\n\nEfek Normal (20% peluang): Pada babak berikutnya, Senja hanya menarik 1 kartu teknik pasti (tanpa kartu Kesesatan Logika maupun Pikiran Negatif).\n\nPenguatan Ruminasi: Seluruh kartu di tangan ditandai "Claustrum". Apa pun tindakan Senja pada babak ini, seluruh kartu di tangan tersebut (termasuk Kesesatan Logika, selain kartu Pikiran Negatif) langsung berstatus Exhaust permanen seketika.',
  },
  {
    id: 'NEG_03',
    name: 'Learned Helplessness',
    timeRequirement: 'Bebas',
    rarity: 'Sedang',
    understanding: 0,
    progress: 0,
    energy: 0,
    joy: 0,
    stress: 0,
    isPlayable: false,
    description:
      'Seberapa keras pun aku berusaha menyusun jadwal, rasanya semua tetap akan berantakan.',
    specialEffect:
      'Tidak dapat dimainkan dan tidak dapat dibuang.\n\nEfek Normal (20% peluang): Energi dikunci tetap di angka 3 selama 2 babak ke depan (tidak bertambah maupun berkurang; hanya kartu berbiaya <= 3 yang bisa dimainkan).\n\nPenguatan Ruminasi: Energi babak berikutnya dikunci penuh di angka 10, namun sistem memilih 1 kartu wajib secara acak di tangan. Jika Senja melawan dengan memainkan kartu lain (Fight-Back), Energi babak berikutnya lagi anjlok menjadi 0.',
  },
  {
    id: 'NEG_04',
    name: 'Avoidant',
    timeRequirement: 'Bebas',
    rarity: 'Sedang',
    understanding: 0,
    progress: 0,
    energy: 0,
    joy: 0,
    stress: 0,
    isPlayable: false,
    description:
      'Lebih baik menutup mata dari daftar tugas yang menumpuk sebelum kepalaku pecah.',
    specialEffect:
      'Tidak dapat dimainkan dan tidak dapat dibuang.\n\nEfek Normal (20% peluang): Babak berikutnya Senja tidak menarik kartu teknik sama sekali (hanya berpeluang menarik Kesesatan Logika atau Pikiran Negatif).\n\nPenguatan Ruminasi: Apa pun tindakan Senja pada babak ini, seluruh tugas di meja dikembalikan ke laci, Stres +2, dan hingga 2 tugas biasa aktif kehilangan -20 Progres (tidak menyentuh Tugas Akhir & tanpa menghapus tugas).',
  },
  {
    id: 'NEG_05',
    name: 'Titled',
    timeRequirement: 'Bebas',
    rarity: 'Sedang',
    understanding: 0,
    progress: 0,
    energy: 0,
    joy: 0,
    stress: 0,
    isPlayable: false,
    description:
      'Stempel dan bisikan label buruk dari sekeliling terus terngiang di kepalaku.',
    specialEffect:
      'Tidak dapat dimainkan dan tidak dapat dibuang.\n\nEfek Normal (20% peluang): Selama 2 babak ke depan, seluruh efek khusus kartu teknik dinonaktifkan dan hanya memberi nilai dasar stat.\n\nPenguatan Ruminasi: Senja memperoleh 1 Stempel Gelar Negatif permanen akumulatif (Anak Nakal: -3 Pemahaman; Anak Jelek: -1 Joy istirahat; Anak Kotor: -1 Energi istirahat; Anak Tidak Berguna: -5 Progres; Anak Bodoh: Beban Mental minimal terkunci di 6).',
  },
] as const

export const isSenjaNegativeThoughtCard = (
  cardId: TechniqueId | string | null | undefined
): cardId is SenjaNegativeThoughtId => {
  if (!cardId) return false
  return cardId.startsWith('NEG_')
}

export const getSenjaNegativeThoughtCard = (
  cardId: TechniqueId | string | null | undefined
): TechniqueData | undefined => {
  if (!cardId) return undefined
  return SENJA_NEGATIVE_THOUGHT_CARDS.find((c) => c.id === cardId)
}

export const SENJA_TITLES_META: Record<
  SenjaTitleKey,
  { name: string; effectDesc: string }
> = {
  anak_nakal: {
    name: 'Anak Nakal',
    effectDesc: 'Perolehan Pemahaman dari kartu teknik apa pun dipotong -3.',
  },
  anak_jelek: {
    name: 'Anak Jelek',
    effectDesc: 'Perolehan Joy dari aksi Istirahat dipotong -1.',
  },
  anak_kotor: {
    name: 'Anak Kotor',
    effectDesc: 'Perolehan Energi dari aksi Istirahat dipotong -1.',
  },
  anak_tidak_berguna: {
    name: 'Anak Tidak Berguna',
    effectDesc: 'Perolehan Progres dari kartu teknik apa pun dipotong -5.',
  },
  anak_bodoh: {
    name: 'Anak Bodoh',
    effectDesc: 'Beban Mental dasar terkunci minimal di 6 hingga akhir semester.',
  },
}

export const SENJA_REAL_WORLD_ENTRIES: readonly RealWorldTechnique[] = [
  {
    id: 'NEG_01',
    name: 'Memorabilia',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Ruminasi Nostalgia & Rosy Retrospection',
    originYear: 'Psikologi Kognitif Modern',
    sourceBookOrPaper: 'Nostalgia & Time-Perspective Coping Studies (Routledge / APA)',
    realDefinition:
      'Kecenderungan psikologis memandang kenangan masa lalu secara jauh lebih hangat atau aman dibandingkan realitas masa kini sebagai pelarian dari tekanan tugas.',
    cognitiveMechanism:
      'Saat stres memuncak, memori positif dapat menjadi bahan bakar motivasi (Memori Positif) atau justru memicu penyesalan dan kelumpuhan kognitif bila kecemasan melebihi kapasitas energi saat ini.',
    practicalApplication:
      'Jadikan pengalaman baik masa lalu sebagai bukti bahwa kamu pernah berhasil melewati masa sulit, bukan alasan untuk berhenti melangkah di hari ini.',
    gameplayContext:
      'Kartu Pikiran Negatif eksklusif Senja. Dalam kondisi normal memotong Joy -3 dan mengunci tangan 2 babak; saat Ruminasi menandai kartu sebagai Memori (semua efek x3, sekaligus langsung Exhaust bila Stres > Biaya Energi).',
  },
  {
    id: 'NEG_02',
    name: 'Claustrophobia',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Cognitive Tunneling & Overwhelm',
    originYear: 'Psikologi Klinis',
    sourceBookOrPaper: 'Attentional Narrowing under Acute Academic Stress',
    realDefinition:
      'Perasaan terhimpit dan sesak secara psikologis ketika tuntutan ruang kerja, tenggat waktu, dan pikiran terasa menyempit secara bersamaan.',
    cognitiveMechanism:
      'Tekanan kronis memicu tunnel vision yang mempersempit opsi perilaku yang bisa dilihat otak hingga terasa seolah tidak ada ruang bernapas.',
    practicalApplication:
      'Saat ruang belajar terasa menyesakkan, ubah lingkungan fisik sejenak atau pecah fokus hanya pada satu langkah kecil yang paling mudah dijangkau.',
    gameplayContext:
      'Kartu Pikiran Negatif eksklusif Senja. Memangkas jumlah kartu yang ditarik menjadi 1 pada babak normal, atau langsung meng-Exhaust seluruh kartu tangan saat Ruminasi.',
  },
  {
    id: 'NEG_03',
    name: 'Learned Helplessness',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Martin E. P. Seligman',
    originYear: '1967',
    sourceBookOrPaper: 'Failure to Escape Traumatic Shock / Helplessness Theory',
    realDefinition:
      'Kondisi psikologis ketika individu berhenti mencoba mengubah situasi sulit karena meyakini bahwa usahanya tidak lagi berdampak pada hasil akhir.',
    cognitiveMechanism:
      'Kegagalan berulang membuat sistem kontrol diri belajar menjadi pasif, meski sebenarnya peluang untuk bangkit dan mengambil kendali sudah terbuka kembali.',
    practicalApplication:
      'Latih kembali sense of agency lewat target mikro berdurasi 10 menit untuk membuktikan kepada otak bahwa tindakanmu masih menghasilkan perubahan nyata.',
    gameplayContext:
      'Kartu Pikiran Negatif eksklusif Senja. Mengunci Energi di angka 3 selama 2 babak pada kondisi normal, atau memaksa pilihan 1 kartu acak di Energi 10 saat Ruminasi.',
  },
  {
    id: 'NEG_04',
    name: 'Avoidant',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Avoidance Coping & Emotional Procrastination',
    originYear: 'Sirois & Pychyl (2013)',
    sourceBookOrPaper: 'Procrastination and the Priority of Short-Term Mood Regulation',
    realDefinition:
      'Pola regulasi emosi jangka pendek yang menunda atau meninggalkan kewajiban demi meredakan kecemasan sesaat.',
    cognitiveMechanism:
      'Otak memprioritaskan perbaikan suasana hati langsung dengan menjauhi pemicu stres (tugas), yang dalam jangka panjang justru memperparah tumpukan beban.',
    practicalApplication:
      'Hadapi tugas tersulit dengan menurunkan standar kesempurnaan di menit awal agar rasa takut gagal tidak memaksamu melepaskan tugas sebelum waktunya.',
    gameplayContext:
      'Kartu Pikiran Negatif eksklusif Senja. Memblokir penarikan kartu teknik di babak berikutnya pada kondisi normal, atau mengembalikan seluruh tugas dari meja, +2 Stres, dan memangkas -20 Progres hingga 2 tugas biasa (tanpa menyentuh Tugas Akhir) saat Ruminasi.',
  },
  {
    id: 'NEG_05',
    name: 'Titled',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Self-Labeling & Internalized Stigma',
    originYear: 'Aaron T. Beck (Cognitive Distortions)',
    sourceBookOrPaper: 'Cognitive Therapy and the Emotional Disorders',
    realDefinition:
      'Distorsi kognitif berupa pemberian label negatif permanen pada diri sendiri ("aku memang bodoh", "aku tidak berguna") akibat kesalahan situasional.',
    cognitiveMechanism:
      'Menyamakan satu kegagalan perilaku dengan identitas diri yang cacat menurunkan efikasi diri dan menyabotase upaya pemulihan.',
    practicalApplication:
      'Pisahkan evaluasi hasil kerja dari nilai dirimu: satu nilai kurang memuaskan berarti strateginya perlu diubah, bukan dirimu yang buruk.',
    gameplayContext:
      'Kartu Pikiran Negatif eksklusif Senja. Menonaktifkan efek khusus kartu selama 2 babak pada kondisi normal, atau memberi stempel gelar negatif permanen saat Ruminasi.',
  },
] as const

const SENJA_NEGATIVE_CARD_HEADER: Record<LocaleId, string> = {
  id: 'Tidak dapat dimainkan dan tidak dapat dibuang.',
  en: 'Cannot be played and cannot be discarded.',
  'en-slang': 'Unplayable and cannot be tossed.',
  zh: '无法打出，也无法弃置。',
  ja: 'プレイ不可・破棄不可。',
  'es-MX': 'No se puede jugar ni descartar.',
}

const SENJA_NEGATIVE_CONTEXTUAL_EFFECTS: Record<
  SenjaNegativeThoughtId,
  { normal: Record<LocaleId, string>; rumination: Record<LocaleId, string> }
> = {
  NEG_01: {
    normal: {
      id: 'Efek Normal (20% peluang): Joy berkurang -3 dan seluruh kartu teknik di tangan saat ini dikunci serta ditarik ulang selama 2 babak ke depan (efek prioritas).',
      en: 'Normal Effect (20% chance): Joy decreases by -3, and all technique cards currently in hand are locked and redrawn for the next 2 phases (priority effect).',
      'en-slang': 'Normal Mode (20% chance): Vibes drop -3 and your current technique cards get locked & redrawn for the next 2 phases (priority lock).',
      zh: '常规效果（20%概率）：愉悦 -3，且当前手牌中的所有学习技巧牌将在接下来2个时段被锁定并重抽（优先效果）。',
      ja: '通常効果（確率20%）：メンタルが -3 され、手札のテクニックカードが次の2フェーズ間ロックされ引き直されます（優先効果）。',
      'es-MX': 'Efecto Normal (20% prob.): Ánimo -3 y todas las cartas de estudio actuales se bloquean y vuelven a robar por 2 turnos (efecto prioritario).',
    },
    rumination: {
      id: 'Penguatan Ruminasi: Seluruh kartu belajar Senja ditandai "Memori" selama masa Ruminasi. Semua kartu mendapat pengali 3x efek! Jika Stres <= Biaya Energi kartu, kartu menjadi Memori Positif (3x); jika Stres > Biaya Energi kartu, kartu menjadi Memori Terkutuk (tetap 3x efek namun langsung Exhaust permanen saat dimainkan).',
      en: 'Rumination Surge: All of Senja’s study cards are marked "Memory" during Rumination. Every card gains a 3x multiplier! If Stress <= card Energy cost, it is Positive Memory (3x); if Stress > card Energy cost, it turns Cursed Memory (still 3x effects, then permanently Exhausts when played).',
      'en-slang': 'Rumination Surge: All study cards get tagged "Memory" during Rumination—EVERY card triples (3x)! If Panic <= Cost, clean Positive Memory; if Panic > Cost, Cursed Memory (still 3x power, then straight to Exhaust!).',
      zh: '反刍强化：反刍期间森夏的所有学习牌均标记为「记忆」，全部效果一律翻为 3 倍！若压力 <= 消耗为正向记忆（3×）；若压力 > 消耗则成为诅咒记忆（仍享 3× 效果，但打出后直接永久消耗）。',
      ja: '反芻強化：反芻期間中センジャの学習カードに「記憶」が付与され、すべて効果が3倍になります！ストレス <= 消費体力なら通常3倍、ストレス > 消費体力なら呪い状態（効果は3倍のまま、使用時に即座に永久消滅）。',
      'es-MX': 'Refuerzo de Rumiación: Todas tus cartas ganan "Memoria" en Rumiación y multiplican efectos x3. Si Estrés <= Costo, es Memoria Positiva; si Estrés > Costo, es Maldita (¡mantiene 3x pero se agota al jugarla!).',
    },
  },
  NEG_02: {
    normal: {
      id: 'Efek Normal (20% peluang): Pada babak berikutnya, Senja hanya menarik 1 kartu teknik pasti (tanpa kartu Kesesatan Logika maupun Pikiran Negatif).',
      en: 'Normal Effect (20% chance): Next phase, Senja draws only 1 guaranteed technique card (no Logical Fallacy or Negative Thought cards).',
      'en-slang': 'Normal Mode (20% chance): Next turn you only draw 1 guaranteed study card (zero Logical Fallacy or Negative Thought clutter).',
      zh: '常规效果（20%概率）：下个时段仅必定抽取 1 张学习技巧牌（不会抽到逻辑谬误或负面念头牌）。',
      ja: '通常効果（確率20%）：次のフェーズは学習カード1枚のみ確定ドローします（誤謬・ネガティブ思考カードは出ません）。',
      'es-MX': 'Efecto Normal (20% prob.): En el siguiente turno solo robas 1 carta de estudio garantizada (sin Falacias ni Pensamientos Negativos).',
    },
    rumination: {
      id: 'Penguatan Ruminasi: Seluruh kartu di tangan ditandai "Claustrum". Apa pun tindakan Senja pada babak ini, seluruh kartu di tangan tersebut (termasuk Kesesatan Logika, selain kartu Pikiran Negatif) langsung berstatus hilang (Exhaust) permanen seketika.',
      en: 'Rumination Surge: All cards in hand are marked "Claustrum". Regardless of Senja’s action this phase, all those cards in hand (including Logical Fallacies, except Negative Thought cards) are permanently removed (Exhaust) immediately.',
      'en-slang': 'Rumination Surge: Everything in your hand gets tagged "Claustrum". Whatever move you pick this turn, those cards in hand (including Fallacies, except Negative Thoughts) permanently vanish right away.',
      zh: '反刍强化：手牌中所有卡牌标记为“幽闭”。无论本时段采取何种行动，这些手牌（含逻辑谬误，负面念头除外）都会立即永久移除（消耗）。',
      ja: '反芻強化：手札すべてに「閉所」マークが付きます。このフェーズで何を選んでも、該当手札（誤謬含む・ネガティブ思考除く）が即座に永久消滅します。',
      'es-MX': 'Refuerzo de Rumiación: Toda la mano queda marcada "Claustro". Hagas lo que hagas este turno, esas cartas (incluidas Falacias, salvo Pensamientos Negativos) se agotan de forma permanente al instante.',
    },
  },
  NEG_03: {
    normal: {
      id: 'Efek Normal (20% peluang): Energi dikunci tetap di angka 3 selama 2 babak ke depan (tidak bertambah maupun berkurang; hanya kartu berbiaya <= 3 yang bisa dimainkan).',
      en: 'Normal Effect (20% chance): Energy is locked at 3 for the next 2 phases (cannot increase or decrease; only cards costing <= 3 can be played).',
      'en-slang': 'Normal Mode (20% chance): Stamina gets locked at 3 for the next 2 turns (no gain, no drain; only cards costing <= 3 work).',
      zh: '常规效果（20%概率）：接下来2个时段体力锁定为 3（不会增减；仅可打出消耗 ≤ 3 的卡牌）。',
      ja: '通常効果（確率20%）：次の2フェーズ間、体力が3に固定されます（増減せず、コスト3以下のカードのみ使用可能）。',
      'es-MX': 'Efecto Normal (20% prob.): Las Pilas quedan fijadas en 3 por 2 turnos (no suben ni bajan; solo puedes jugar cartas de costo <= 3).',
    },
    rumination: {
      id: 'Penguatan Ruminasi: Energi babak berikutnya dikunci penuh di angka 10, namun sistem memilih 1 kartu wajib secara acak di tangan. Jika Senja melawan dengan memainkan kartu lain (Fight-Back), Energi babak berikutnya lagi anjlok menjadi 0.',
      en: 'Rumination Surge: Next phase Energy is locked full at 10, but 1 random mandatory card in hand is picked for you. If Senja fights back by playing a different card, Energy drops to 0 on the phase after that.',
      'en-slang': 'Rumination Surge: Next turn Stamina locks at 10, but the game picks 1 forced card in your hand. If you rebel and play a different card (Fight-Back), your Stamina tanks to 0 the turn after.',
      zh: '反刍强化：下个时段体力锁定为满值 10，但系统会在手牌中随机指定 1 张必出牌。若森夏反抗并打出其他牌，再下个时段体力将骤降至 0。',
      ja: '反芻強化：次のフェーズは体力10固定になりますが、手札から強制カードが1枚選ばれます。別のカードを出して抵抗（Fight-Back）すると、その次のフェーズの体力が0に急落します。',
      'es-MX': 'Refuerzo de Rumiación: En el siguiente turno las Pilas se fijan en 10, pero el sistema elige 1 carta obligatoria al azar. Si te rebelas jugando otra carta (Fight-Back), tus Pilas caen a 0 al turno siguiente.',
    },
  },
  NEG_04: {
    normal: {
      id: 'Efek Normal (20% peluang): Babak berikutnya Senja tidak menarik kartu teknik sama sekali (hanya berpeluang menarik Kesesatan Logika atau Pikiran Negatif).',
      en: 'Normal Effect (20% chance): Next phase Senja draws zero technique cards (can only roll Logical Fallacy or Negative Thought cards).',
      'en-slang': 'Normal Mode (20% chance): Next turn you draw zero study cards (only Fallacies or Negative Thoughts can pop up).',
      zh: '常规效果（20%概率）：下个时段完全不会抽到学习技巧牌（仅可能抽到逻辑谬误或负面念头牌）。',
      ja: '通常効果（確率20%）：次のフェーズは学習カードを1枚も引けません（誤謬またはネガティブ思考のみ出現）。',
      'es-MX': 'Efecto Normal (20% prob.): En el próximo turno no robas ninguna carta de estudio (solo pueden salir Falacias o Pensamientos Negativos).',
    },
    rumination: {
      id: 'Penguatan Ruminasi: Apa pun tindakan Senja pada babak ini, seluruh tugas di meja dikembalikan ke laci, Stres +2, dan hingga 2 tugas biasa aktif kehilangan -20 Progres (tidak menyentuh Tugas Akhir & tanpa menghapus tugas).',
      en: 'Rumination Surge: Regardless of Senja’s action this phase, all desk tasks return to the drawer, Stress +2, and up to 2 non-Final-Project active tasks lose -20 Progress (zero tasks dropped).',
      'en-slang': 'Rumination Surge: Whatever action you pick this turn, all desk tasks bounce back to the drawer, +2 Panic, and up to 2 regular active tasks lose -20 Grind (Final Project untouched, zero dropped).',
      zh: '反刍强化：无论本时段采取何种行动，桌面上所有任务都会退回抽屉、压力 +2，且至多 2 项常规进行中任务倒退 -20 进度（不波及毕业设计，且不会删除任务）。',
      ja: '反芻強化：このフェーズで何を選んでも、デスク上の課題がすべて引き出しへ戻され、ストレス +2、通常課題最大2件の進捗が -20 減少します（卒業制作は対象外・課題破棄なし）。',
      'es-MX': 'Refuerzo de Rumiación: Hagas lo que hagas este turno, todas las tareas del escritorio vuelven al cajón, Estrés +2 y hasta 2 tareas normales activas pierden -20 de Avance (sin tocar la Tesis ni soltar tareas).',
    },
  },
  NEG_05: {
    normal: {
      id: 'Efek Normal (20% peluang): Selama 2 babak ke depan, seluruh efek khusus kartu teknik dinonaktifkan dan hanya memberi nilai dasar stat.',
      en: 'Normal Effect (20% chance): For the next 2 phases, all technique card special effects are disabled and only grant base stats.',
      'en-slang': 'Normal Mode (20% chance): For the next 2 turns, all study card special tricks are muted—only raw base stats apply.',
      zh: '常规效果（20%概率）：接下来2个时段，所有学习技巧牌的特殊效果失效，仅提供基础数值。',
      ja: '通常効果（確率20%）：次の2フェーズ間、すべての学習カードの特殊効果が無効化され基本値のみになります。',
      'es-MX': 'Efecto Normal (20% prob.): Durante los próximos 2 turnos, todos los efectos especiales de las cartas se desactivan y solo dan sus estadísticas base.',
    },
    rumination: {
      id: 'Penguatan Ruminasi: Senja memperoleh 1 Stempel Gelar Negatif permanen akumulatif (Anak Nakal: -3 Pemahaman; Anak Jelek: -1 Joy istirahat; Anak Kotor: -1 Energi istirahat; Anak Tidak Berguna: -5 Progres; Anak Bodoh: Beban Mental minimal terkunci di 6).',
      en: 'Rumination Surge: Senja gains 1 cumulative permanent Negative Title stamp (Naughty Child: -3 Understanding; Ugly Child: -1 Rest Joy; Dirty Child: -1 Rest Energy; Useless Child: -5 Progress; Stupid Child: Minimum Mental Burden locked at 6).',
      'en-slang': 'Rumination Surge: Senja catches 1 permanent stacking Negative Title stamp (Naughty: -3 Brain Juice; Ugly: -1 Rest Vibe; Dirty: -1 Rest Stamina; Useless: -5 Grind; Stupid: Min Mental Burden locked at 6).',
      zh: '反刍强化：森夏获得 1 个可叠加的永久负面标签印记（坏孩子：理解度-3；丑孩子：休息愉悦-1；脏孩子：休息体力-1；废物：进度-5；蠢孩子：心理负担下限锁定为6）。',
      ja: '反芻強化：センジャは累積する永続ネガティブ称号スタンプを1つ獲得します（悪い子：理解度-3／醜い子：休息メンタル-1／汚い子：休息体力-1／役立たず：進捗-5／愚かな子：精神的負担の下限が6に固定）。',
      'es-MX': 'Refuerzo de Rumiación: Senja recibe 1 sello permanente acumulable de Título Negativo (Mala: -3 Entendimiento; Fea: -1 Ánimo al descansar; Sucia: -1 Pilas al descansar; Inútil: -5 Avance; Tonta: Carga Mental mínima fija en 6).',
    },
  },
}

export const getSenjaNegativeThoughtSpecialEffect = (
  cardId: TechniqueId | string,
  isRumination: boolean,
  locale: LocaleId = 'id'
): string | undefined => {
  if (!isSenjaNegativeThoughtCard(cardId)) return undefined
  const entry = SENJA_NEGATIVE_CONTEXTUAL_EFFECTS[cardId]
  const header = SENJA_NEGATIVE_CARD_HEADER[locale] ?? SENJA_NEGATIVE_CARD_HEADER.id
  const body = isRumination
    ? (entry.rumination[locale] ?? entry.rumination.id)
    : (entry.normal[locale] ?? entry.normal.id)
  return `${header}\n\n${body}`
}
