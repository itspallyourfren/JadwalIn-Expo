// src/data/fallacyCards.ts - 5 Kartu Logical Fallacy (Kesesatan Logika Mahasiswa)
import type { RealWorldTechnique, TechniqueData, TechniqueId } from './types'

export const FALLACY_CARDS: readonly TechniqueData[] = [
  {
    id: 'FAL_01',
    name: 'Ad Hominem',
    timeRequirement: 'Bebas',
    rarity: 'Sedang',
    understanding: 0,
    progress: 0,
    energy: 0,
    joy: 0,
    stress: 0,
    isPlayable: false,
    fallacyType: 'AD_HOMINEM',
    description:
      'Dosennya emang sentimen dan nggak adil ke aku, jadi ngapain capek-capek ngerjain tugasnya dengan serius!',
    specialEffect:
      'Tidak dapat dimainkan. Selama kartu ini ada di tangan: Di babak ini, setiap kali kamu mengeksekusi kartu teknik belajar apa pun, penambahan Stres membengkak sebesar +2.\n\nCatatan Psikologis: Mengabaikan materi hanya karena jengkel pada pengajarnya tidak menyelesaikan masalah, melainkan hanya menumpuk tugas dan membuat sarafmu makin tegang.',
  },
  {
    id: 'FAL_02',
    name: 'Straw Man',
    timeRequirement: 'Bebas',
    rarity: 'Sedang',
    understanding: 0,
    progress: 0,
    energy: 0,
    joy: 0,
    stress: 0,
    isPlayable: false,
    fallacyType: 'STRAW_MAN',
    description:
      'Tugas makalah tebal ini cuma akal-akalan dosen biar kita nggak bisa tidur, jadi bikin asal jadi aja lah!',
    specialEffect:
      'Tidak dapat dimainkan. Selama kartu ini ada di tangan: Di babak ini, seluruh perolehan Poin Pemahaman dari kartu teknik yang kamu mainkan menjadi 0.\n\nCatatan Psikologis: Memelintir tujuan tugas menjadi skenario konyol agar punya pembenaran untuk asal-asalan membuat lembar tugasmu terisi, tapi tidak ada ilmu yang terserap di kepala.',
  },
  {
    id: 'FAL_03',
    name: 'Survivorship Bias',
    timeRequirement: 'Bebas',
    rarity: 'Sedang',
    understanding: 0,
    progress: 0,
    energy: 0,
    joy: 0,
    stress: 0,
    isPlayable: false,
    fallacyType: 'SURVIVORSHIP_BIAS',
    description:
      'Banyak kok tokoh sukses yang DO kuliah atau temen yang baru ngerjain mepet tenggat tapi tetep aman!',
    specialEffect:
      'Tidak dapat dimainkan. Selama kartu ini ada di tangan: Di babak ini, seluruh perolehan Progres tugas dari kartu teknik yang kamu mainkan dipotong sebesar 50%.\n\nCatatan Psikologis: Hanya meniru segelintir orang yang beruntung dan menutup mata dari ribuan mahasiswa yang gagal akibat menunda membuat hasil kerjamu jauh di bawah standar.',
  },
  {
    id: 'FAL_04',
    name: 'Appeal to Authority',
    timeRequirement: 'Bebas',
    rarity: 'Sedang',
    understanding: 0,
    progress: 0,
    energy: 0,
    joy: 0,
    stress: 0,
    isPlayable: false,
    fallacyType: 'APPEAL_TO_AUTHORITY',
    description:
      'Kata kating tahun lalu materi ini nggak bakal ditanya, ikutin template lama aja nggak usah dipikirin!',
    specialEffect:
      'Tidak dapat dimainkan. Selama kartu ini ada di tangan: Di babak ini, biaya Energi seluruh kartu teknik lain di tangan membengkak sebesar +2 Energi.\n\nCatatan Psikologis: Mengikuti jalan pintas pihak lain tanpa menyaring relevansinya dengan tugas aktifmu membuat otak harus bekerja dua kali lebih boros saat menemui jalan buntu.',
  },
  {
    id: 'FAL_05',
    name: 'False Dilemma',
    timeRequirement: 'Bebas',
    rarity: 'Sedang',
    understanding: 0,
    progress: 0,
    energy: 0,
    joy: 0,
    stress: 0,
    isPlayable: false,
    fallacyType: 'FALSE_DILEMMA',
    description:
      'Pilihanku cuma dua: tugas ini dapet nilai sempurna hari ini, atau masa depan kuliahku hancur berantakan!',
    specialEffect:
      'Tidak dapat dimainkan. Selama kartu ini ada di tangan: Di babak ini, jika kamu mengeksekusi kartu teknik belajar, Joy seketika anjlok sebesar -2.\n\nCatatan Psikologis: Membatasi realitas hanya pada dua kutub ekstrem tanpa ruang untuk proses bertahap seketika melenyapkan rasa senang dan menyiksamu saat belajar.',
  },
] as const

export const FALLACY_CARD_IDS: readonly TechniqueId[] = [
  'FAL_01',
  'FAL_02',
  'FAL_03',
  'FAL_04',
  'FAL_05',
] as const

export const isFallacyCard = (cardId: TechniqueId | string | null | undefined): boolean => {
  if (!cardId) return false
  return cardId.startsWith('FAL_')
}

export const getFallacyCard = (cardId: TechniqueId | string | null | undefined): TechniqueData | undefined => {
  if (!cardId) return undefined
  return FALLACY_CARDS.find((c) => c.id === cardId)
}

export const FALLACY_REAL_WORLD_ENTRIES: readonly RealWorldTechnique[] = [
  {
    id: 'FAL_01',
    name: 'Ad Hominem',
    category: 'Regulasi Diri & Psikologi',
    creator: 'John Locke & Tradisi Logika Klasik',
    originYear: '1690',
    sourceBookOrPaper: 'An Essay Concerning Human Understanding (Book IV, Ch. XVII)',
    realDefinition:
      'Argumentum ad hominem adalah kesesatan berpikir di mana seseorang menolak suatu argumen, tugas, atau materi bukan berdasarkan substansi isinya, melainkan dengan menyerang kepribadian, motif, atau karakter orang yang menyampaikannya.',
    cognitiveMechanism:
      'Dalam psikologi prokrastinasi akademik, mahasiswa kerap menjadikan rasa tidak suka terhadap gaya mengajar dosen sebagai pembenaran emosional (rasionalisasi defensif) untuk menghindar dari tugas yang sebenarnya menantang.',
    practicalApplication:
      'Pisahkan sosok pengajar dari nilai keterampilan mata kuliahnya. Fokuskan energimu pada penguasaan kompetensi materi demi masa depanmu sendiri, bukan demi menyenangkan hati dosen.',
    gameplayContext:
      'Di Jadwal-In!, kartu ini adalah kartu beban pikiran pasif yang tidak dapat dimainkan. Selama berada di tanganmu pada babak tersebut, setiap eksekusi kartu belajar akan membengkakkan Stres sebesar +2 hingga kamu membuangnya di sesi Rapikan Catatan Belajar.',
  },
  {
    id: 'FAL_02',
    name: 'Straw Man',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Aristoteles & Logika Informal Modern',
    originYear: '350 SM / 1950-an',
    sourceBookOrPaper: 'Sophistical Refutations (De Sophisticis Elenchis)',
    realDefinition:
      'Straw Man Fallacy (Kesesatan Orang-orangan Sawah) terjadi ketika seseorang memelintir atau menyederhanakan suatu tuntutan/argumen menjadi versi ekstrem yang konyol agar lebih mudah diserang atau diabaikan.',
    cognitiveMechanism:
      'Saat menghadapi tugas besar yang rumit, otak yang cemas cenderung membingkai ulang tugas tersebut sebagai "sekadar formalitas tak berguna" sehingga mahasiswa merasa sah untuk mengerjakannya secara asal-asalan tanpa memahami konsep.',
    practicalApplication:
      'Kenali tujuan pembelajaran asli di balik setiap rubrik tugas. Alih-alih menganggap tugas sebagai beban birokrasi semata, pecah rubriknya menjadi poin-poin konsep yang ingin kamu kuasai.',
    gameplayContext:
      'Di Jadwal-In!, selama kartu Straw Man bercokol di tanganmu pada babak tersebut, seluruh perolehan Poin Pemahaman dari kartu teknik belajar yang kamu mainkan tereduksi menjadi 0.',
  },
  {
    id: 'FAL_03',
    name: 'Survivorship Bias',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Abraham Wald',
    originYear: '1943',
    sourceBookOrPaper: 'Statistical Research Group (SRG) Columbia University Memoranda',
    realDefinition:
      'Survivorship Bias adalah kesalahan logika ketika seseorang menarik kesimpulan hanya dari segelintir kasus yang berhasil lolos ("penyintas"), sembari mengabaikan mayoritas kasus serupa yang gagal dan tidak terlihat.',
    cognitiveMechanism:
      'Mahasiswa sering menenangkan diri saat menunda tugas dengan mengingat cerita teman yang mengerjakan semalam suntuk namun tetap lulus, sambil melupakan puluhan mahasiswa lain yang gagal atau mengulang mata kuliah akibat kebiasaan yang sama.',
    practicalApplication:
      'Jangan menjadikan pengecualian langka sebagai standar perencanaan belajarmu. Lihatlah distribusi keberhasilan secara utuh: cicilan progres yang konsisten memiliki peluang keberhasilan jauh lebih tinggi.',
    gameplayContext:
      'Di Jadwal-In!, selama kartu Survivorship Bias ada di tanganmu pada babak tersebut, seluruh perolehan Progres pengerjaan tugas dari kartu teknik yang kamu mainkan terpotong sebesar 50%.',
  },
  {
    id: 'FAL_04',
    name: 'Appeal to Authority',
    category: 'Regulasi Diri & Psikologi',
    creator: 'John Locke & Richard Whately',
    originYear: '1690 / 1826',
    sourceBookOrPaper: 'Elements of Logic (Argumentum ad Verecundiam)',
    realDefinition:
      'Appeal to Authority adalah kesesatan berpikir ketika seseorang menerima suatu klaim atau metode secara membabi buta hanya karena berasal dari figur senior/otoritas semu tanpa memverifikasi relevansi dan buktinya.',
    cognitiveMechanism:
      'Ketergantungan buta pada "kata senior" atau menyalin template tahun lalu tanpa berpikir kritis membuat mahasiswa kehilangan kemandirian kognitif. Saat instruksi tugas berubah sedikit saja, mereka kebingungan dan menguras dua kali lipat energi.',
    practicalApplication:
      'Jadikan saran kakak tingkat atau referensi lama sebagai pembanding awal, namun selalu verifikasi kembali dengan silabus, rubrik dosen, dan pemahaman kritismu sendiri.',
    gameplayContext:
      'Di Jadwal-In!, selama kartu Appeal to Authority ada di tanganmu pada babak tersebut, biaya Energi seluruh kartu teknik belajar lain di tangan membengkak sebesar +2 Energi.',
  },
  {
    id: 'FAL_05',
    name: 'False Dilemma',
    category: 'Regulasi Diri & Psikologi',
    creator: 'Tradisi Logika Dikotomis & Aaron T. Beck',
    originYear: '1967',
    sourceBookOrPaper: 'Cognitive Therapy and the Emotional Disorders (All-or-Nothing Thinking)',
    realDefinition:
      'False Dilemma (atau pemikiran hitam-putih / all-or-nothing thinking) adalah kesesatan logika yang membatasi situasi kompleks hanya menjadi dua pilihan ekstrem yang saling bertolak belakang, seolah tidak ada jalan tengah.',
    cognitiveMechanism:
      'Perfeksionisme maladaptif membuat mahasiswa berpikir: "Kalau tidak bisa dikerjakan sempurna sekarang, lebih baik tidak usah dikerjakan sama sekali." Pola pikir ini memicu kecemasan akut dan merenggut kebahagiaan belajar.',
    practicalApplication:
      'Terima bahwa proses belajar bersifat bertahap. Draf kasar yang selesai 30% hari ini jauh lebih berharga daripada rencana sempurna di kepala yang tak pernah dimulai.',
    gameplayContext:
      'Di Jadwal-In!, selama kartu False Dilemma ada di tanganmu pada babak tersebut, setiap kali kamu mengeksekusi kartu teknik belajar, Joy akan langsung anjlok sebesar -2.',
  },
] as const
