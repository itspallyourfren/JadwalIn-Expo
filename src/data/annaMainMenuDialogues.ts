// game/src/data/annaMainMenuDialogues.ts
// Anna Mascot Dialogues on Main Menu Screen with Full Multi-Language and Cultural Variety
import type { LocaleId } from './locales/types';
import type { AnnaPose } from './annaSprites';

export interface MascotDialogue {
  id: string;
  text: string;
  translation?: string;
  pose: AnnaPose;
}

export interface MascotLine {
  text: string;
  translation?: string;
  pose: AnnaPose;
}

export function getAnnaDialogues(locale: LocaleId): MascotDialogue[] {
  switch (locale) {
    case 'en':
      return [
        { id: 'en-1', text: "Hi there! Welcome to campus! I'm Anna, ready to guide your semester journey.", pose: 'menyapa' },
        { id: 'en-2', text: "Don't stare at massive projects all at once; chunk them down so you don't panic!", pose: 'berpikir' },
        { id: 'en-3', text: 'Stay chill! The secret to a top GPA is steadily building course understanding each phase.', pose: 'percaya_diri' },
        { id: 'en-4', text: "Hehehe, fun fact: submitting an essay 1 hour before deadline isn't diligence, it's extreme adrenaline testing!", pose: 'ketawa' },
        { id: 'en-5', text: "Hmph! Procrastinating is like racking up loan interest! When deadlines hit, you'll be scrambling!", pose: 'marah' },
        { id: 'en-6', text: 'U-um... thank you for visiting so often. Remember to stay healthy during exam week...', pose: 'malu' },
        { id: 'en-7', text: 'Yaaawn... if your eyes are stinging, grab a 15-minute power nap instead of forcing research papers.', pose: 'ngantuk' },
        { id: 'en-8', text: "Wait, you're starting right now?! Whoa, your study drive today is totally contagious!", pose: 'kaget_lucu' },
        { id: 'en-9', text: 'This semester spans 16 days. Each day is split into 4 phases: Morning, Noon, Afternoon, and Night.', pose: 'menjelaskan' },
        { id: 'en-gday', text: "G'day mate! Welcome to university! Keep your chin up and smash through today's classes!", translation: "Australian greeting: Welcome to uni! Have a great day with classes!", pose: 'menyapa' },
        { id: 'en-cheers', text: 'Cheers! Welcome to campus! Best of luck with your lectures and study modules today!', translation: 'British greeting: Good luck with your lectures today!', pose: 'default' },
        { id: 'en-su', text: 'Wilujeng sumping! (Sundanese) Welcome to campus! May your semester run smooth and easy!', translation: 'Sundanese greeting: Welcome to campus! Best of luck today!', pose: 'menyapa' },
        { id: 'en-ja', text: "Konnichiwa! (こんにちは!) Welcome to campus. Let's make this study session amazing!", translation: 'Japanese greeting: Hello! Welcome to campus!', pose: 'menyapa' },
        { id: 'en-es', text: "¡Bienvenidos al campus! Ready to conquer this semester together? You've got this!", translation: 'Spanish greeting: Welcome to campus! You can do this!', pose: 'semangat' },
        { id: 'en-trailer', text: 'Psst! Exciting news: 6 new transfer students are arriving soon! Check out the trailer on the bulletin board!', pose: 'semangat' },
        { id: 'en-poke', text: "Huh?! What's up? Want to start a new semester with me right now? Hit Start!", pose: 'kaget' },
      ];

    case 'en-slang':
      return [
        { id: 'slang-1', text: "Yo what's good! Welcome to campus! I'm Anna, your semester co-pilot.", pose: 'menyapa' },
        { id: 'slang-2', text: "Don't let huge projects psych you out; chop 'em into bite-sized tasks so you don't tweak!", pose: 'berpikir' },
        { id: 'slang-3', text: 'Stay locked in! Key to a cracked GPA is chipping away at understanding every single phase.', pose: 'percaya_diri' },
        { id: 'slang-4', text: "Lmao, truth bomb: crunching assignments 1 hour before deadline isn't hustle, it's pure adrenaline chaos!", pose: 'ketawa' },
        { id: 'slang-5', text: "Bruh! Procrastinating is just stacking debt! When deadline day hits, you're gonna be cooked!", pose: 'marah' },
        { id: 'slang-6', text: "U-uh... thanks for pulling up so often. Don't forget to take care of yourself during finals season...", pose: 'malu' },
        { id: 'slang-7', text: 'Yaaawn... if your eyes are burning, go take a 15-min nap instead of doom-reading textbooks.', pose: 'ngantuk' },
        { id: 'slang-8', text: "Wait, you're locking in right now?! Sheesh, your hype is straight-up contagious!", pose: 'kaget_lucu' },
        { id: 'slang-9', text: '16 study cycles on the board. 4 phases every day: Morning, Noon, Afternoon, and Night.', pose: 'menjelaskan' },
        { id: 'slang-hustle', text: "Yo what's up fam! Ready to speedrun this semester together? You got this in the bag!", pose: 'semangat' },
        { id: 'slang-su', text: 'Wilujeng sumping! (Sundanese) Big campus vibes! Let\'s get that degree without crashing out!', translation: 'Sundanese greeting: Big campus vibes! Let\'s get that degree!', pose: 'menyapa' },
        { id: 'slang-ja', text: "Konnichiwa! (こんにちは!) Welcome to the grind! Let's cook up some top grades today!", translation: 'Japanese greeting: Hello! Let\'s get top grades today!', pose: 'menyapa' },
        { id: 'slang-es', text: '¡Qué onda! Ready to run it up this semester? Let\'s get it!', translation: 'Spanish slang: What\'s up! Let\'s get it!', pose: 'semangat' },
        { id: 'slang-trailer', text: 'Psst! Massive tea: 6 new students are dropping into campus real soon! Peep the bulletin board trailer!', pose: 'semangat' },
        { id: 'slang-poke', text: "Huh?! What's the play? You ready to jump into the semester with me? Tap Start!", pose: 'kaget' },
      ];

    case 'ja':
      return [
        { id: 'ja-1', text: 'こんにちは！大学へようこそ！アンナだよ、今学期もよろしくね！', pose: 'menyapa' },
        { id: 'ja-2', text: '大きな課題は丸ごと抱え込まず、小さく分けて着実に進めるとパニックにならないよ！', pose: 'berpikir' },
        { id: 'ja-3', text: '大丈夫！高いGPAの秘訣は、毎回の講義でコツコツ理解度を稼ぐことだよ。', pose: 'percaya_diri' },
        { id: 'ja-4', text: 'ふふっ、知ってる？締め切り1時間前の徹夜提出って、勤勉じゃなくて命がけのチキンレースだからね！', pose: 'ketawa' },
        { id: 'ja-5', text: 'もうっ！先延ばしは借金の利息を増やすようなものだよ！直前になって泣きを見ることになるんだから！', pose: 'marah' },
        { id: 'ja-6', text: 'あ、あの…いつも会いに来てくれてありがと。試験期間中も体調には気をつけてね…', pose: 'malu' },
        { id: 'ja-7', text: 'ふわぁ…目がしょぼしょぼしてきたら、無理して論文読むより15分仮眠を取ろ？', pose: 'ngantuk' },
        { id: 'ja-8', text: 'えっ、今から始めるの？！わぁ、今日のやる気が私にもビシビシ伝わってくるよ！', pose: 'kaget_lucu' },
        { id: 'ja-9', text: '今学期は16日間の講義日程があるよ。1日は朝・昼・夕・夜の4フェーズに分かれてるの。', pose: 'menjelaskan' },
        { id: 'ja-kansai', text: 'まいど！大学へようこそ！今日の講義も気張っていこか！', translation: '関西弁の挨拶：大学へようこそ！今日の講義も気合入れて頑張ろう！', pose: 'menyapa' },
        { id: 'ja-kyoto', text: 'おいでやす！大学へようこそ。今日の講義と課題、順調に進みますように。', translation: '京都弁の挨拶：ようこそ！課題が順調に進みますように。', pose: 'default' },
        { id: 'ja-su', text: 'Wilujeng sumping! (スンダ語) キャンパスへようこそ！素晴らしい学期になりますように！', translation: 'インドネシア・スンダ語の挨拶：キャンパスへようこそ！', pose: 'menyapa' },
        { id: 'ja-en', text: 'Welcome to campus! 今学期も一緒に駆け抜けようね！あなたなら絶対できるよ！', translation: '英語の挨拶：キャンパスへようこそ！一緒に頑張ろう！', pose: 'semangat' },
        { id: 'ja-trailer', text: 'ねぇねぇ！特ダネだよ、もうすぐ新しい学生が6人キャンパスにやってくるよ！掲示板のPVを見てみてね！', pose: 'semangat' },
        { id: 'ja-poke', text: 'えっ？！どうしたの？私と一緒に新学期をスタートする？すぐ「開始」をクリックしてね！', pose: 'kaget' },
      ];

    case 'zh':
      return [
        { id: 'zh-1', text: '哈喽！欢迎来到大学！我是安娜，这学期就由我来陪你并肩作战啦。', pose: 'menyapa' },
        { id: 'zh-2', text: '大作业千万别一口气全咽下去，拆解成几个小部分来推进才不会慌神！', pose: 'berpikir' },
        { id: 'zh-3', text: '放轻松！刷出高绩点的秘诀就是每个阶段稳扎稳打把课程理解度吃透。', pose: 'percaya_diri' },
        { id: 'zh-4', text: '嘿嘿，你知道吗？赶在DDL前一小时交作业可不是勤奋，那纯粹是在狂飙肾上腺素！', pose: 'ketawa' },
        { id: 'zh-5', text: '哼！拖延作业就跟利滚利借贷一样！等到截止日期临头有你哭的！', pose: 'marah' },
        { id: 'zh-6', text: '那、那个…谢谢你经常来看我。考试周快到了，千万注意照顾好身体呀…', pose: 'malu' },
        { id: 'zh-7', text: '哈欠…要是眼睛实在酸涩犯困，先小憩15分钟，别死撑着硬啃文献啦。', pose: 'ngantuk' },
        { id: 'zh-8', text: '咦，真的现在就要开学打卡吗？！哇，你今天的学习劲头把我也彻底点燃了！', pose: 'kaget_lucu' },
        { id: 'zh-9', text: '这学期一共有16个上课日。每天划分为清晨、正午、午后与夜晚四个时段。', pose: 'menjelaskan' },
        { id: 'zh-north', text: '今儿个来得挺早呀！大学欢迎你，新学期打起精神往前冲！', translation: '北方问候：欢迎来到大学，新学期打起精神往前冲！', pose: 'menyapa' },
        { id: 'zh-canton', text: '欢迎光临！祝你今个学期顺风顺水，逢考必过！', translation: '粤式问候：祝你本学期顺顺利利，门门拿高分！', pose: 'default' },
        { id: 'zh-su', text: 'Wilujeng sumping! (巽他语) 欢迎来到大学！祝你新学期万事顺心！', translation: '印尼巽他语问候：欢迎来到大学！', pose: 'menyapa' },
        { id: 'zh-en', text: 'Welcome to campus! 准备好一起搞定这学期了吗？冲冲冲！', translation: '英语问候：欢迎来到大学！一起加油！', pose: 'semangat' },
        { id: 'zh-trailer', text: '嘘！告诉你个大好消息，很快会有6位新生转入我们大学哦！快去公告栏看看宣传片吧！', pose: 'semangat' },
        { id: 'zh-poke', text: '诶？！怎么啦？准备好现在就跟我一起开始新学期了吗？快点击开始吧！', pose: 'kaget' },
      ];

    case 'es-MX':
      return [
        { id: 'es-1', text: '¡Hola! ¡Te doy la bienvenida al campus! Soy Anna, lista para acompañarte este semestre.', pose: 'menyapa' },
        { id: 'es-2', text: 'No te comas los proyectos grandes de golpe; pártelos en cachitos para no entrar en pánico.', pose: 'berpikir' },
        { id: 'es-3', text: '¡Tú tranqui! El secreto de un promedio de diez es avanzar la comprensión en cada fase sin aflojar.', pose: 'percaya_diri' },
        { id: 'es-4', text: 'Jejeje, ¿sabías que entregar la tarea una hora antes de la fecha límite no es ser aplicado, sino probar adrenalina extrema?', pose: 'ketawa' },
        { id: 'es-5', text: '¡Hmph! Dejar las cosas para después es como acumular intereses. ¡Al rato con las entregas vas a andar que no te calienta ni el sol!', pose: 'marah' },
        { id: 'es-6', text: 'E-este... muchas gracias por visitarme tan seguido. Acuérdate de cuidar tu salud durante los exámenes...', pose: 'malu' },
        { id: 'es-7', text: 'Bostezo... si los ojos te arden cañón, mejor échate una pestañita de 15 minutos en vez de forzarte a leer artículos.', pose: 'ngantuk' },
        { id: 'es-8', text: '¿A poco ya vas a empezar ahorita mismo? ¡Guau, tus ganas de estudiar de hoy se me están contagiando bien bonito!', pose: 'kaget_lucu' },
        { id: 'es-9', text: 'En este semestre hay 16 días de clases. Cada día se divide en 4 fases: Mañana, Mediodía, Tarde y Noche.', pose: 'menjelaskan' },
        { id: 'es-mx1', text: '¡Qué onda, compa! ¡Bienvenido a la universidad! Échale todas las ganas a las clases de hoy.', translation: 'Saludo mexicano: ¡Bienvenido a la uni! ¡Mucho éxito hoy!', pose: 'menyapa' },
        { id: 'es-mx2', text: '¡Quiúbole! Bienvenido al campus. Que todo te salga a pedir de boca este semestre.', translation: 'Saludo estudiantil: ¡Bienvenido! Que todo te salga de maravilla.', pose: 'default' },
        { id: 'es-su', text: 'Wilujeng sumping! (Sundanés) ¡Bienvenido al campus! ¡Que este semestre fluya de lo mejor!', translation: 'Saludo sundanés: ¡Bienvenido al campus!', pose: 'menyapa' },
        { id: 'es-en', text: 'Welcome to campus! Ready to conquer this semester together? You can do this!', translation: 'Saludo en inglés: ¡Bienvenido al campus! ¡Tú puedes lograrlo!', pose: 'semangat' },
        { id: 'es-trailer', text: '¡Oye! Hay un notición: ¡6 nuevos estudiantes van a llegar al campus muy pronto! ¡Checa el avance en el pizarrón de avisos!', pose: 'semangat' },
        { id: 'es-poke', text: '¿Eh? ¿Qué onda? ¿Quieres arrancar el nuevo semestre conmigo ahorita? ¡Dale clic en Iniciar ya!', pose: 'kaget' },
      ];

    case 'id':
    default:
      return [
        { id: 'salam-id-1', text: 'Halo! Selamat datang di kampus! Aku Anna, siap nemenin semestermu.', pose: 'menyapa' },
        { id: 'tips-chunking', text: 'Tugas besar jangan dilihat utuh ya, potong kecil-kecil biar nggak bikin panik!', pose: 'berpikir' },
        { id: 'tips-pede', text: 'Tenang aja! Kunci IPK tinggi itu konsisten cicil pemahaman materi tiap babak kuliah.', pose: 'percaya_diri' },
        { id: 'relate-mahasiswa', text: 'Hehehe, tahu nggak? Ngerjain tugas H-1 jam itu bukan rajin, tapi uji nyali adrenalin!', pose: 'ketawa' },
        { id: 'tips-prokrastinasi', text: 'Hmph! Menunda tugas itu kayak numpuk bunga utang! Nanti pas batas akhir baru kelabakan!', pose: 'marah' },
        { id: 'apresiasi-pemain', text: 'E-eh... makasih ya udah rajin mampir. Jangan lupa jaga kesehatan selama ujian nanti...', pose: 'malu' },
        { id: 'tips-istirahat', text: 'Hoaaam... kalau mata udah sepet, mending rehat sejenak 15 menit daripada maksain baca jurnal.', pose: 'ngantuk' },
        { id: 'kaget-semangat', text: 'Lho, beneran mau mulai sekarang?! Wah, semangat belajarmu hari ini nular banget ke aku!', pose: 'kaget_lucu' },
        { id: 'ingatkan-jadwal', text: 'Di semester ini ada 16 hari kuliah. Setiap hari dibagi 4 waktu: Pagi, Siang, Sore, dan Malam.', pose: 'menjelaskan' },
        { id: 'salam-su', text: 'Wilujeng sumping di kampus! Semangat kuliahna dinten ieu, sing lancar sagala urusan nya!', translation: 'Selamat datang di kampus! Semangat kuliahnya hari ini, semoga lancar segalanya ya!', pose: 'menyapa' },
        { id: 'salam-jv', text: 'Sugeng rawuh ing kampus! Mugi lancar sedaya kuliah lan tugase dinten niki nggih.', translation: 'Selamat datang di kampus! Semoga lancar semua kuliah dan tugasnya hari ini ya.', pose: 'default' },
        { id: 'salam-en', text: 'Welcome to campus! Ready to conquer this semester together? You can do this!', translation: 'Selamat datang di kampus! Siap menaklukkan semester ini bersama? Kamu pasti bisa!', pose: 'semangat' },
        { id: 'salam-ja', text: 'Konnichiwa! (こんにちは!) Selamat datang di kampus. Semangat belajarnya hari ini ya!', translation: 'Halo! Selamat datang di kampus. Semangat belajarnya hari ini ya!', pose: 'menyapa' },
        { id: 'salam-ko', text: 'Annyeonghaseyo! (안녕하세요!) Jangan lupa minum air dan tetap fokus kuliah ya, semangat!', translation: 'Halo! Jangan lupa minum air dan tetap fokus kuliah ya, semangat!', pose: 'semangat' },
        { id: 'teaser-trailer', text: 'Psst! Ada kabar seru, 6 mahasiswa baru bakal segera datang ke kampus! Tonton cuplikannya di papan mading itu ya!', pose: 'semangat' },
        { id: 'colek-gemas', text: 'Eh?! Ada apa? Mau mulai semester baru bareng aku sekarang? Yuk langsung klik Mulai!', pose: 'kaget' },
      ];
  }
}

export function getAnnaAnnoyedLines(locale: LocaleId): MascotLine[] {
  switch (locale) {
    case 'en':
      return [
        { text: 'O-ouch, that tickles! Stop poking me non-stop!', pose: 'kaget_lucu' },
        { text: "E-eh?! I'm the Campus Ambassador, not a plushie doll!", pose: 'malu' },
        { text: "Waaa! You're gonna make me drop all these lecture schedule notes!", pose: 'kaget' },
        { text: "Hey, stop it! I'm genuinely getting annoyed! Hands off!", pose: 'marah' },
        { text: "I told you to stop! Quit goofing off and let's focus on classes!", pose: 'marah' },
        { text: "Heeey! My hands are actually shaking because you won't stop poking!", pose: 'kaget' },
        { text: "That's it, I'm officially on strike until you keep your hands to yourself!", pose: 'marah_serius' },
      ];

    case 'en-slang':
      return [
        { text: 'A-ay, that tickles! Quit poking me every two seconds!', pose: 'kaget_lucu' },
        { text: "Bruh?! I'm the Campus Ambassador, not your desk toy!", pose: 'malu' },
        { text: "Waaa! You're gonna send all my lecture schedule notes flying!", pose: 'kaget' },
        { text: "Deadass, stop it! I'm actually tweaking out! Quit poking me!", pose: 'marah' },
        { text: "I said cut it out! Stop trolling and lock in for classes!", pose: 'marah' },
        { text: "Broooo! My hands are literally shaking from you spam-clicking me!", pose: 'kaget' },
        { text: "Aight that's it, I'm going AFK until you stop trolling!", pose: 'marah_serius' },
      ];

    case 'ja':
      return [
        { text: 'ひゃっ、くすぐったいよ！何回もつんつんしないで！', pose: 'kaget_lucu' },
        { text: 'ちょ、ちょっと？！私、大学のアンバサダーだよ？置物じゃないんだから！', pose: 'malu' },
        { text: 'わぁぁ！持ってる時間割のメモがバラバラになっちゃう！', pose: 'kaget' },
        { text: 'ちょっと、やめてってば！本当に困ってるんだから！つんつん禁止！', pose: 'marah' },
        { text: 'やめてって言ったでしょ！いたずらしてないで講義に集中して！', pose: 'marah' },
        { text: 'もーーっ！つんつんされすぎて手がつりそうだよ！', pose: 'kaget' },
        { text: 'もう知らない！いたずらやめるまで、一言も口きいてあげないんだから！', pose: 'marah_serius' },
      ];

    case 'zh':
      return [
        { text: '哎呀，好痒！别老是戳我啦！', pose: 'kaget_lucu' },
        { text: '诶诶？！我可是大学形象大使，不是用来戳着玩的公仔！', pose: 'malu' },
        { text: '哇啊！你再戳，我怀里的课程表都要被你弄掉地上了！', pose: 'kaget' },
        { text: '喂，快住手！我真的要生气了！别再戳我了！', pose: 'marah' },
        { text: '都说了叫你住手！别闹了，快收收心专心上课！', pose: 'marah' },
        { text: '啊啊啊！被你一直戳，我的手都快要抽筋了！', pose: 'kaget' },
        { text: '我宣布正式绝交罢工，直到你把手乖乖放好为止！', pose: 'marah_serius' },
      ];

    case 'es-MX':
      return [
        { text: '¡A-ay, me da cosquillas! ¡No me estés picando a cada ratito!', pose: 'kaget_lucu' },
        { text: '¡¿E-eh?! ¡Soy la Embajadora del Campus, no un muñeco de adorno!', pose: 'malu' },
        { text: '¡Waaa! ¡Vas a hacer que se me caigan todos los apuntes del horario de clases!', pose: 'kaget' },
        { text: '¡Oye, ya párale! ¡Me estás molestando de verdad! ¡Manos quietas!', pose: 'marah' },
        { text: '¡Te dije que le pares! ¡Deja de vacilar y ponte a estudiar!', pose: 'marah' },
        { text: '¡Oyyye! ¡Ya hasta me tiembla la mano de tanta carrilla que me estás tirando!', pose: 'kaget' },
        { text: '¡Me declaro formalmente en huelga hasta que dejes de picarme!', pose: 'marah_serius' },
      ];

    case 'id':
    default:
      return [
        { text: 'A-aduh, geli tahu! Jangan dicolek terus-terusan dong!', pose: 'kaget_lucu' },
        { text: 'E-eh?! Aku ini Duta Kampus lho, bukan boneka pajangan!', pose: 'malu' },
        { text: 'Waaa! Nanti catatan jadwal kuliah yang kubawa bisa berceceran!', pose: 'kaget' },
        { text: 'Hei, berhenti! Aku beneran keganggu tahu! Berhenti colek-colek!', pose: 'marah' },
        { text: 'Dibilangin berhenti juga! Jangan jahil deh, ayo fokus kuliah!', pose: 'marah' },
        { text: 'Heeey! Tanganku sampai tremor nih gara-gara kamu usilin terus!', pose: 'kaget' },
        { text: 'Pokoknya aku mogok ngomong hal lain sebelum kamu berhenti colek!', pose: 'marah_serius' },
      ];
  }
}

export function getAnnaInitialGreeting(
  locale: LocaleId,
  hasActiveRun: boolean,
  cycle: number,
  hour: number
): MascotLine | null {
  if (hasActiveRun) {
    switch (locale) {
      case 'en':
        return { text: `Your semester notes on Day ${cycle} are still waiting for you on your study desk!`, pose: 'percaya_diri' };
      case 'en-slang':
        return { text: `Your Day ${cycle} semester run is still waiting on your desk! Let's get it!`, pose: 'percaya_diri' };
      case 'zh':
        return { text: `你在第 ${cycle} 天的学期记录还在书桌上等着你呢！`, pose: 'percaya_diri' };
      case 'ja':
        return { text: `第 ${cycle} 日の勉強記録が机の上で待ってるよ！`, pose: 'percaya_diri' };
      case 'es-MX':
        return { text: `¡Tus apuntes del Día ${cycle} todavía te esperan en tu mesa de estudio!`, pose: 'percaya_diri' };
      case 'id':
      default:
        return { text: `Catatan semestermu di Hari ke-${cycle} masih menunggumu di meja belajar lho!`, pose: 'percaya_diri' };
    }
  }

  if (hour >= 22 || hour < 5) {
    switch (locale) {
      case 'en':
        return { text: "Yaaawn... It's really late. Don't push yourself too hard, get enough rest to avoid sleep debt!", pose: 'ngantuk' };
      case 'en-slang':
        return { text: "Yaaawn... Super late right now. Don't over-grind, get some rest so you don't catch crazy sleep debt!", pose: 'ngantuk' };
      case 'zh':
        return { text: '哈欠…夜已经深啦。别硬撑着学习哦，早点休息免得欠下沉重的睡眠债！', pose: 'ngantuk' };
      case 'ja':
        return { text: 'ふわぁ…もう夜遅いよ。無理しすぎず、睡眠負債をためないようぐっすり休んでね！', pose: 'ngantuk' };
      case 'es-MX':
        return { text: 'Bostezo... Ya es bien noche. No te fuerces de más, descansa para no acumular deuda de sueño.', pose: 'ngantuk' };
      case 'id':
      default:
        return { text: 'Hoaaam... Udah larut malam nih. Jangan forsir belajarmu ya, istirahat cukup biar nggak kena Utang Tidur!', pose: 'ngantuk' };
    }
  }

  if (hour >= 5 && hour < 11) {
    switch (locale) {
      case 'en':
        return { text: "Good morning! Had breakfast yet? Let's check today's lecture schedule together!", pose: 'semangat' };
      case 'en-slang':
        return { text: "Good morning! Grabbed breakfast yet? Let's peep today's class schedule together!", pose: 'semangat' };
      case 'zh':
        return { text: '早上好！吃过早饭了吗？快来一起查看今天的课程表吧！', pose: 'semangat' };
      case 'ja':
        return { text: 'おはよう！朝ごはんは食べた？今日の講義スケジュールを一緒に確認しよ！', pose: 'semangat' };
      case 'es-MX':
        return { text: '¡Buenos días! ¿Ya desayunaste? ¡Ven a checar el horario de clases de hoy conmigo!', pose: 'semangat' };
      case 'id':
      default:
        return { text: 'Selamat pagi! Udah sarapan belum? Yuk kita cek jadwal kuliah hari ini bareng-bareng!', pose: 'semangat' };
    }
  }

  return null;
}
