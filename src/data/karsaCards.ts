// src/data/karsaCards.ts - 7 Deadly Sins Mask Catalog, Icons, & Psychology Lore for Karsa (CHR-15)
import type { KarsaSinId, RealWorldTechnique, TechniqueData, TechniqueId } from './types'

export type KarsaSinMeta = {
  sin: KarsaSinId
  cardId: TechniqueId
  label: string
  animalLabel: string
  accentHex: string
  paperTintHex: string
  borderHex: string
  iconPath: string
  galleryArtPath: string
  frameTemplatePath: string
  buffSummary: string
  debuffSummary: string
  triggerHint: string
}

export const KARSA_SINS_META: Record<KarsaSinId, KarsaSinMeta> = {
  wrath: {
    sin: 'wrath',
    cardId: 'SIN_01',
    label: 'Wrath',
    animalLabel: 'Beruang Merah',
    accentHex: '#B91C1C',
    paperTintHex: '#FEF2F2',
    borderHex: '#DC2626',
    iconPath: '/assets/cards/masks/mask_icon_wrath.webp',
    galleryArtPath: '/assets/cards/illustrations/karsa_mask_wrath.webp',
    frameTemplatePath: '/assets/cards/templates/frame_karsa_wrath.webp',
    buffSummary: '+100% Progres tugas (2×) & +25% Pemahaman',
    debuffSummary: 'Seluruh kenaikan Stres menjadi 2× lipat & biaya Energi kartu +2',
    triggerHint: 'Lebih sering muncul saat Stres mencapai 10',
  },
  pride: {
    sin: 'pride',
    cardId: 'SIN_02',
    label: 'Pride',
    animalLabel: 'Singa Emas',
    accentHex: '#1E3A8A',
    paperTintHex: '#EFF6FF',
    borderHex: '#3B82F6',
    iconPath: '/assets/cards/masks/mask_icon_pride.webp',
    galleryArtPath: '/assets/cards/illustrations/karsa_mask_pride.webp',
    frameTemplatePath: '/assets/cards/templates/frame_karsa_pride.webp',
    buffSummary: 'Jika tepat 1 tugas di meja: +25 Progres, +25 Pemahaman & +20% ciprat ke tugas laci',
    debuffSummary: 'Dilarang Cari Ide Lain (kecuali tangan buntu), istirahat selalu negatif, & >1 tugas di meja +3 Stres',
    triggerHint: 'Lebih sering muncul setelah mengumpulkan tugas',
  },
  greed: {
    sin: 'greed',
    cardId: 'SIN_03',
    label: 'Greed',
    animalLabel: 'Kucing Zamrud',
    accentHex: '#CA8A04',
    paperTintHex: '#FEFCE8',
    borderHex: '#EAB308',
    iconPath: '/assets/cards/masks/mask_icon_greed.webp',
    galleryArtPath: '/assets/cards/illustrations/karsa_mask_greed.webp',
    frameTemplatePath: '/assets/cards/templates/frame_karsa_greed.webp',
    buffSummary: 'Tangan melebar 5 kartu, Pemahaman 2×, serta +1 Joy & −1 Stres tiap main kartu',
    debuffSummary: 'Energi terkunci tetap di 4; dilarang Istirahat/Cari Ide Lain (kecuali tangan buntu atau Stres≥8 / Joy≤2)',
    triggerHint: 'Lebih sering muncul saat Joy tinggi (≥ 8)',
  },
  sloth: {
    sin: 'sloth',
    cardId: 'SIN_04',
    label: 'Sloth',
    animalLabel: 'Rusa Sian',
    accentHex: '#475569',
    paperTintHex: '#F8FAFC',
    borderHex: '#94A3B8',
    iconPath: '/assets/cards/masks/mask_icon_sloth.webp',
    galleryArtPath: '/assets/cards/illustrations/karsa_mask_sloth.webp',
    frameTemplatePath: '/assets/cards/templates/frame_karsa_sloth.webp',
    buffSummary: 'Biaya Energi kartu jadi 0 (prioritas), -1 Stres tiap main kartu, & pemulihan Istirahat 2×',
    debuffSummary: 'Seluruh perolehan Progres terpotong -45%',
    triggerHint: 'Lebih sering muncul saat Energi rendah (≤ 3)',
  },
  gluttony: {
    sin: 'gluttony',
    cardId: 'SIN_05',
    label: 'Gluttony',
    animalLabel: 'Anjing Hitam',
    accentHex: '#C2410C',
    paperTintHex: '#FFF7ED',
    borderHex: '#F97316',
    iconPath: '/assets/cards/masks/mask_icon_gluttony.webp',
    galleryArtPath: '/assets/cards/illustrations/karsa_mask_gluttony.webp',
    frameTemplatePath: '/assets/cards/templates/frame_karsa_gluttony.webp',
    buffSummary: 'Memainkan 1 kartu langsung mengaktifkan efek hingga 3 kartu di tangan sekaligus',
    debuffSummary: 'Biaya Energi, Joy terburuk, & Stres tertinggi dari tangan ikut terpakai',
    triggerHint: 'Lebih sering muncul saat melakukan Cari Ide Lain (reroll)',
  },
  envy: {
    sin: 'envy',
    cardId: 'SIN_06',
    label: 'Envy',
    animalLabel: 'Rubah Oranye',
    accentHex: '#15803D',
    paperTintHex: '#F0FDF4',
    borderHex: '#22C55E',
    iconPath: '/assets/cards/masks/mask_icon_envy.webp',
    galleryArtPath: '/assets/cards/illustrations/karsa_mask_envy.webp',
    frameTemplatePath: '/assets/cards/templates/frame_karsa_envy.webp',
    buffSummary: 'Progres 2,2× (0–25%), 1,6× (26–50%), & +10 Pemahaman saat ≤50%',
    debuffSummary: 'Progres turun jadi 0,6× saat tugas 51–75% & 0,2× saat >75%',
    triggerHint: 'Lebih sering muncul saat ada tugas aktif berprogres 0%',
  },
  lust: {
    sin: 'lust',
    cardId: 'SIN_07',
    label: 'Lust',
    animalLabel: 'Merpati Pink',
    accentHex: '#BE185D',
    paperTintHex: '#FDF2F8',
    borderHex: '#EC4899',
    iconPath: '/assets/cards/masks/mask_icon_lust.webp',
    galleryArtPath: '/assets/cards/illustrations/karsa_mask_lust.webp',
    frameTemplatePath: '/assets/cards/templates/frame_karsa_lust.webp',
    buffSummary: 'Tiap poin Joy memberi +25% Progres & +25% Pemahaman, plus +1 Joy tiap main kartu',
    debuffSummary: 'Setelah memainkan kartu, seluruh sisa Energi langsung terkuras ke 0',
    triggerHint: 'Lebih sering muncul saat seluruh tugas aktif terpasang di meja',
  },
}

export const KARSA_SIN_CARD_IDS: readonly TechniqueId[] = [
  'SIN_01',
  'SIN_02',
  'SIN_03',
  'SIN_04',
  'SIN_05',
  'SIN_06',
  'SIN_07',
] as const

export const KARSA_SEVEN_SINS_CARDS: readonly TechniqueData[] = [
  {
    id: 'SIN_01',
    name: 'Mask of Wrath',
    timeRequirement: 'Bebas',
    rarity: 'Sangat Rendah',
    understanding: 0,
    progress: 24,
    energy: -2,
    joy: 0,
    stress: 2,
    isPlayable: false,
    description: 'Amarah mentah di panggung diubah menjadi tenaga ledak untuk mendobrak pekerjaan yang macet.',
    specialEffect:
      'Topeng Persona eksklusif Karsa. Kekuatan: Progres tugas menjadi 2x lipat (+100%) dan Pemahaman +25%. Beban: Kenaikan Stres berlipat 2x dan biaya Energi kartu bertambah +2. Peluang muncul meningkat saat Stres mencapai 10.',
  },
  {
    id: 'SIN_02',
    name: 'Mask of Pride',
    timeRequirement: 'Bebas',
    rarity: 'Sangat Rendah',
    understanding: 25,
    progress: 25,
    energy: 0,
    joy: 1,
    stress: 3,
    isPlayable: false,
    description: 'Kebanggaan sorot lampu tunggal menuntut fokus mutlak tanpa ada tugas lain yang boleh mencuri panggung.',
    specialEffect:
      'Topeng Persona eksklusif Karsa. Kekuatan: Jika tepat 1 tugas aktif di meja, dapat +25 Progres, +25 Pemahaman, dan memercikkan 20% progres ke tugas di laci. Beban: Dilarang Cari Ide Lain (kecuali tangan buntu), istirahat selalu memicu hasil negatif, dan >1 tugas di meja menambah +3 Stres.',
  },
  {
    id: 'SIN_03',
    name: 'Mask of Greed',
    timeRequirement: 'Bebas',
    rarity: 'Sangat Rendah',
    understanding: 25,
    progress: 0,
    energy: 4,
    joy: 0,
    stress: 1,
    isPlayable: false,
    description: 'Hasrat menguasai seluruh naskah membuat tangan selalu penuh naskah meski tubuh terikat di satu titik.',
    specialEffect:
      'Topeng Persona eksklusif Karsa. Kekuatan: Ukuran tangan menjadi 5 kartu, perolehan Pemahaman menjadi 2x lipat, serta +1 Joy dan -1 Stres setiap memainkan kartu. Beban: Energi terkunci tetap di angka 4 (kartu berbiaya >4 Energi tidak dapat dimainkan), dilarang Istirahat maupun Cari Ide Lain (kecuali tangan buntu atau Stres >= 8 / Joy <= 2).',
  },
  {
    id: 'SIN_04',
    name: 'Mask of Sloth',
    timeRequirement: 'Bebas',
    rarity: 'Sangat Rendah',
    understanding: 0,
    progress: -45,
    energy: 0,
    joy: 2,
    stress: -2,
    isPlayable: false,
    description: 'Langkah lambat tanpa beban biaya memberi napas panjang untuk memulihkan raga yang kehabisan tenaga.',
    specialEffect:
      'Topeng Persona eksklusif Karsa. Kekuatan: Biaya Energi semua kartu menjadi 0 (prioritas), -1 Stres setiap main kartu, dan pemulihan Energi maupun Joy saat Istirahat menjadi 2x lipat. Beban: Perolehan Progres terpotong -45%.',
  },
  {
    id: 'SIN_05',
    name: 'Mask of Gluttony',
    timeRequirement: 'Bebas',
    rarity: 'Sangat Rendah',
    understanding: 18,
    progress: 18,
    energy: -3,
    joy: -1,
    stress: 2,
    isPlayable: false,
    description: 'Kerakusan panggung melahap tiga adegan sekaligus dalam satu hentakan sebelum pemain sempat menoleh.',
    specialEffect:
      'Topeng Persona eksklusif Karsa. Kekuatan: Memainkan 1 kartu langsung mengeksekusi efek hingga 3 kartu di tangan sekaligus, dan hanya kartu yang dipilih yang masuk tumpukan buang. Beban: Biaya Energi tertinggi, Joy terburuk, serta Stres tertinggi di tangan ikut diberlakukan.',
  },
  {
    id: 'SIN_06',
    name: 'Mask of Envy',
    timeRequirement: 'Bebas',
    rarity: 'Sangat Rendah',
    understanding: 10,
    progress: 24,
    energy: 0,
    joy: 0,
    stress: 1,
    isPlayable: false,
    description: 'Rasa lapar mengejar ketertinggalan membakar semangat di awal naskah lalu meredup saat garis akhir mendekat.',
    specialEffect:
      'Topeng Persona eksklusif Karsa. Kekuatan: Progres menjadi 2.2x saat tugas masih 0-25%, 1.6x pada 26-50%, serta +10 Pemahaman saat <=50%. Beban: Merosot menjadi 0.6x pada 51-75% dan 0.2x saat progres >75%.',
  },
  {
    id: 'SIN_07',
    name: 'Mask of Lust',
    timeRequirement: 'Bebas',
    rarity: 'Sangat Rendah',
    understanding: 25,
    progress: 25,
    energy: -10,
    joy: 2,
    stress: 1,
    isPlayable: false,
    description: 'Euforia tepuk tangan menyalurkan seluruh gairah seni menjadi pencapaian besar hingga tenaga tersedot habis.',
    specialEffect:
      'Topeng Persona eksklusif Karsa. Kekuatan: Setiap poin Joy saat ini memberi +25% Progres dan +25% Pemahaman, serta +1 Joy setiap memainkan kartu. Beban: Setelah memainkan kartu, seluruh sisa Energi langsung terkuras habis menjadi 0.',
  },
] as const

export function isKarsaSinCard(cardId: TechniqueId | string | null | undefined): boolean {
  return Boolean(cardId && String(cardId).startsWith('SIN_'))
}

export function getKarsaSinCard(cardId: TechniqueId | string | null | undefined): TechniqueData | undefined {
  if (!cardId) return undefined
  return KARSA_SEVEN_SINS_CARDS.find((c) => c.id === cardId)
}

export function getKarsaSinByCardId(cardId: TechniqueId | string | null | undefined): KarsaSinId | null {
  if (!cardId) return null
  const entry = Object.values(KARSA_SINS_META).find((m) => m.cardId === cardId)
  return entry?.sin ?? null
}

export const KARSA_REAL_WORLD_ENTRIES: readonly RealWorldTechnique[] = [
  {
    id: 'SIN_01',
    name: 'Mask of Wrath',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Sigmund Freud & Lee Strasberg (Method Acting)',
    originYear: 'Psikodinamika & Seni Peran Abad XX',
    sourceBookOrPaper: 'The Ego and the Id (1923) · Affective Memory in Actor Training',
    realDefinition:
      'Penyaluran dorongan agresi atau frustrasi tinggi menjadi energi ledakan jangka pendek saat mengejar terobosan kerja yang tersendat.',
    cognitiveMechanism:
      'Amarah meningkatkan kewaspadaan simpatik dan mendorong inisiasi impulsif (dorongan Id), tetapi sekaligus mempercepat akumulasi kelelahan kortisol dan stres kognitif.',
    practicalApplication:
      'Gunakan ledakan urgensi hanya untuk menembus titik buntu awal, lalu segera beralih ke ritme kerja yang tenang sebelum beban emosional mengambil alih.',
    gameplayContext:
      'Topeng Wrath melipatgandakan progres (2×), tetapi menggandakan stres yang diterima dan menaikkan biaya energi kartu (+2). Selama Finale Performance, seluruh penalti ini hilang.',
  },
  {
    id: 'SIN_02',
    name: 'Mask of Pride',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Sigmund Freud & Albert Bandura',
    originYear: 'Psikologi Kepribadian & Efikasi Diri',
    sourceBookOrPaper: 'Self-Regulation of Motivation and Action (Academic Persistence)',
    realDefinition:
      'Harga diri dan perfeksionisme sorotan tunggal yang menghasilkan kualitas prima saat fokus pada satu target, namun mudah rapuh ketika perhatian terpecah.',
    cognitiveMechanism:
      'Komitmen tunggal memangkas biaya alih perhatian (attention residue), sedangkan multitasking melukai citra diri dan memicu kecemasan perfeksionis.',
    practicalApplication:
      'Kosongkan meja kerja agar hanya menyisakan satu prioritas utama saat memakai pendekatan fokus tunggal, dan hindari sikap menolak istirahat.',
    gameplayContext:
      'Topeng Pride memberi +20 Progres, +20 Pemahaman, dan +15% percikan ke laci jika tepat 1 tugas ada di meja, tetapi melarang Cari Ide Lain serta memicu penalti jika tugas di meja lebih dari 1.',
  },
  {
    id: 'SIN_03',
    name: 'Mask of Greed',
    category: 'Regulasi Diri & Psikologi',
    creator: 'John Sweller & Barry Schwartz',
    originYear: 'Cognitive Load Theory & Paradox of Choice',
    sourceBookOrPaper: 'The Paradox of Choice (2004) · Working Memory Capacity Studies',
    realDefinition:
      'Dorongan menimbun sebanyak mungkin opsi dan informasi sekaligus hingga kapasitas belajar dan kendali tenaga terkunci di satu titik.',
    cognitiveMechanism:
      'Memperluas pilihan di tangan meningkatkan peluang kombinasi pemahaman konsep, namun keserakahan kognitif menyumbat ruang pemulihan dan merampas fleksibilitas.',
    practicalApplication:
      'Ambil materi dan referensi dalam porsi besar hanya ketika fondasi energimu sudah siap, karena terlalu banyak opsi tanpa istirahat mempercepat kejenuhan.',
    gameplayContext:
      'Topeng Greed memperbesar tangan menjadi 6 kartu dan menggandakan Pemahaman (2×), tetapi mengunci Energi di angka 4 serta menutup akses Istirahat maupun Cari Ide Lain.',
  },
  {
    id: 'SIN_04',
    name: 'Mask of Sloth',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Roy Baumeister & Matthew Walker',
    originYear: 'Ego Depletion & Restorative Psychology',
    sourceBookOrPaper: 'Restorative Sleep, Recovery, and Self-Control Replenishment',
    realDefinition:
      'Mode hemat tenaga secara sadar maupun tidak sadar yang mengorbankan kecepatan output demi memulihkan cadangan psikofisiologis.',
    cognitiveMechanism:
      'Menurunkan tuntutan aksi dan menggandakan efektivitas pemulihan memungkinkan sistem saraf parasimpatis menurunkan ketegangan dan mengisi ulang sumber daya eksekutif.',
    practicalApplication:
      'Saat tenaga menipis, tidak memaksakan hasil besar dalam satu waktu justru menjadi strategi pemulihan tercepat sebelum kembali mengebut.',
    gameplayContext:
      'Topeng Sloth menjadikan biaya Energi kartu 0 dan menggandakan pemulihan Energi & Joy saat Istirahat (2×), dengan konsekuensi penurunan Progres sebesar 60% selama dipakai di luar Finale.',
  },
  {
    id: 'SIN_05',
    name: 'Mask of Gluttony',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Psychodynamic Impulse & Binge-Studying Research',
    originYear: 'Psikologi Klinis & Regulasi Impuls',
    sourceBookOrPaper: 'Massed Practice vs Spaced Regulation in Academic Contexts',
    realDefinition:
      'Kecenderungan melahap banyak materi sekaligus dalam satu sesi maraton tanpa memilah dampak terberat yang ikut terbawa.',
    cognitiveMechanism:
      'Eksekusi beruntun memadatkan output secara drastis dalam satu jendela waktu, tetapi beban kognitif puncak dari seluruh materi akan menagih harga secara bersamaan.',
    practicalApplication:
      'Periksa total biaya emosi dan tenaga sebelum mengeksekusi beberapa target sekaligus agar tidak terkejut oleh akumulasi kelelahan tersembunyi.',
    gameplayContext:
      'Topeng Gluttony mengeksekusi efek hingga 3 kartu di tangan sekaligus saat 1 kartu dimainkan, sementara hanya kartu yang dipilih yang masuk tumpukan buang.',
  },
  {
    id: 'SIN_06',
    name: 'Mask of Envy',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Leon Festinger & Goal-Gradient Hypothesis',
    originYear: 'Social Comparison Theory (1954)',
    sourceBookOrPaper: 'A Theory of Social Comparison Processes (Human Relations)',
    realDefinition:
      'Energi pembuktian diri yang menyala terang ketika masih tertinggal jauh, tetapi mudah padam begitu merasa posisi sudah mulai mengejar.',
    cognitiveMechanism:
      'Upward comparison memicu dorongan kompensasi besar di awal tugas (0–50%), namun kehilangan bahan bakar intrinsik ketika keunggulan tidak lagi terasa mengancam (>50%).',
    practicalApplication:
      'Manfaatkan dorongan awal untuk memecah kemacetan awal tugas, lalu tuntaskan bagian akhir menggunakan struktur kerja yang stabil alih-alih perbandingan sesaat.',
    gameplayContext:
      'Topeng Envy memberi 2× Progres di 0–25% dan +50% di 26–50%, namun melambat (0.5×) di 51–75% hingga nol di atas 75% (di luar Finale Performance).',
  },
  {
    id: 'SIN_07',
    name: 'Mask of Lust',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Mihaly Csikszentmihalyi & Edward Deci',
    originYear: 'Affective Arousal & Intrinsic Reward Studies',
    sourceBookOrPaper: 'Intrinsic Motivation, Passion, and Energy Expenditure',
    realDefinition:
      'Penyerahan total pada euforia dan gairah berkarya yang mengubah suasana hati positif menjadi lompatan performa masif hingga kehabisan tenaga.',
    cognitiveMechanism:
      'Tingginya afek positif memperluas asosiasi kreatif dan kecepatan kerja (dopaminergic drive), namun tanpa rem batas dapat langsung menguras seluruh cadangan energi fisik.',
    practicalApplication:
      'Nikmati gelombang antusiasme tinggi ketika sedang bersemangat, sambil memastikan ada rencana pemulihan setelah sesi intens tersebut usai.',
    gameplayContext:
      'Topeng Lust menambahkan +15% Progres dan +15% Pemahaman per poin Joy saat ini, namun langsung menguras Energi ke 0 sesudah memainkan kartu (kecuali saat Finale Performance).',
  },
] as const
