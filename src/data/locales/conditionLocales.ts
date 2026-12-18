// src/data/locales/conditionLocales.ts - Complete 6-locale dictionary for ConditionTray & Status Effects
import type { LocaleId } from '../../engine/i18n';

export type ConditionText = { title: string; desc: string };
type NonIdLocale = Exclude<LocaleId, 'id'>;

export const CONDITION_TYPE_BADGE_LABELS: Record<LocaleId, { BUFF: string; SPECIAL: string; DEBUFF: string }> = {
  id: { BUFF: 'POSITIF', SPECIAL: 'KHUSUS', DEBUFF: 'NEGATIF' },
  en: { BUFF: 'POSITIVE', SPECIAL: 'SPECIAL', DEBUFF: 'NEGATIVE' },
  'en-slang': { BUFF: 'BUFF', SPECIAL: 'SPECIAL', DEBUFF: 'DEBUFF' },
  zh: { BUFF: '增益', SPECIAL: '特殊', DEBUFF: '减益' },
  ja: { BUFF: 'ポジティブ', SPECIAL: '特殊', DEBUFF: 'ネガティブ' },
  'es-MX': { BUFF: 'POSITIVO', SPECIAL: 'ESPECIAL', DEBUFF: 'NEGATIVO' },
};

export const CAMPUS_EVENT_PREFIX: Record<LocaleId, string> = {
  id: 'Efek Kejadian Kampus',
  en: 'Campus Event',
  'en-slang': 'Campus Event',
  zh: '校园事件',
  ja: 'キャンパスイベント',
  'es-MX': 'Evento del Campus',
};

export const STATIC_CONDITION_LOCALES: Record<NonIdLocale, Record<string, ConditionText>> = {
  en: {
    theZone: {
      title: 'The Zone',
      desc: 'Calm peak focus (Joy >= 7, Stress <= 4): Every study card grants +5 Progress and saves 1 Energy for 2 turns (3 for Sheva; ends if Joy < 7 or Stress > 4).',
    },
    adrenalineRush: {
      title: 'Adrenaline Rush',
      desc: 'Late-night crunch: Task progress is doubled and no sleepiness tonight, but tomorrow Morning Stress +4 and Energy drops to 1.',
    },
    calmNoon: {
      title: 'Calm Noon',
      desc: 'Restorative afternoon break (-3 Stress): At Night, every study action adds +4 Progress to 2 random active tasks (1-day cooldown).',
    },
    buff_calm_noon: {
      title: 'Calm Noon',
      desc: 'Restorative afternoon break (-3 Stress): At Night, every study action adds +4 Progress to 2 random active tasks (1-day cooldown).',
    },
    calm_noon_cooldown: {
      title: 'Calm Noon (Cooldown)',
      desc: 'Calm Noon is temporarily resting and can trigger again after a full 1-day cooldown.',
    },
    chronicBurnout: {
      title: 'Chronic Burnout',
      desc: 'Mind and energy drained by extreme stress. Persisting for 3 phases causes collapse and drop out.',
    },
    sleepDebt: {
      title: 'Sleep Debt',
      desc: 'All-nighters 3 nights in a row: You automatically oversleep and skip 1 Morning phase.',
    },
    competition_fail_stress: {
      title: 'Post-Competition Stress',
      desc: 'Competition target missed: Temporary +1 Stress for 2 cycles (zero GPA penalty).',
    },
    taskFreeze: {
      title: 'Task Freeze',
      desc: 'Overwhelmed mind (Joy 0 or >3 urgent tasks): Joy recovery from Rest becomes 75% (min +2) until Joy reaches 2.',
    },
    overCapMastery: {
      title: 'Deep Course Mastery',
      desc: 'Course understanding reached 101%–120%: Guarantees an A- or A grade (guaranteed A at 120%).',
    },
    in_a_mood: {
      title: 'In A Mood',
      desc: 'Right headspace (Nirmala): +15% Progress and +15% Understanding this phase.',
    },
    debuff_doomscrolling: {
      title: 'Doomscrolling',
      desc: 'Distracted by social feeds: Understanding gain while studying is reduced by 20%.',
    },
    debuff_late_hangout: {
      title: 'Late Hangout Fatigue',
      desc: 'Lack of sleep from hanging out late: Study cards consume 2x Energy.',
    },
    debuff_binge_watch: {
      title: 'Binge-Watch Fatigue',
      desc: 'Tired eyes from marathoning shows: Every study card costs +1 extra Energy.',
    },
    debuff_food_coma: {
      title: 'Food Coma',
      desc: 'Heavy drowsiness after a big meal: Task progress gain is reduced by 10%.',
    },
    buff_conscious: {
      title: 'Conscious Focus',
      desc: 'Directed focus (Stress < 3): Understanding gain increases by +15% until end of day.',
    },
    buff_subconscious: {
      title: 'Subconscious Flow',
      desc: 'Total mental clarity (Stress = 0): All Progress and Understanding gains increase by +20% until end of day.',
    },
    buff_temptation_bundling: {
      title: 'Temptation Bundling',
      desc: 'Studying with a favorite treat: Your Joy will not drop when playing study cards that normally drain Joy.',
    },
    buff_135_rule: {
      title: '1-3-5 Rule (2x Rest)',
      desc: 'Well-structured schedule: Your next Quick Rest restores 2x Energy (normal Joy and Stress).',
    },
    buff_time_blocking: {
      title: 'Time Blocking',
      desc: 'Locked focus blocks: Task progress +25% and -1 Energy cost per card, but Quick Rest recovery is reduced by 25%.',
    },
    buff_woop: {
      title: 'WOOP Mental Shield',
      desc: 'Self-control active: Reduces Stress gain by 50% (max +1 Stress per action) until end of day.',
    },
    buff_premortem: {
      title: 'Pre-Mortem Simulation',
      desc: 'Worst-case anticipated: Progress and Understanding gains increase by 1.75x (+75%), while Stress is locked safely at 9 (immune to Burnout).',
    },
    buff_feynman: {
      title: 'Feynman Technique',
      desc: 'Explaining concepts in plain language: Understanding gains from study cards increase by +25%.',
    },
    buff_leitner: {
      title: 'Leitner Box System',
      desc: 'Structured flashcard recall: Understanding gains from study cards increase by +15%.',
    },
    buff_blurting: {
      title: 'Blurting Method',
      desc: 'Brain-dumping onto paper: Whenever a study card yields Understanding, all other active tasks receive splash Progress equal to 4x that Understanding.',
    },
    buff_interleaving: {
      title: 'Interleaving Rotation',
      desc: 'Cross-subject switching: Each time you switch to a task from a different course, gain +15 Understanding and +10 Progress (+5 more per subsequent switch).',
    },
    buff_mind_mapping: {
      title: 'Mind Mapping',
      desc: 'Concepts interconnected: All study cards that generate task progress gain an additional +33% Progress.',
    },
    buff_side_hustle: {
      title: 'Side Hustle Management',
      desc: 'Adept at balancing side projects: Active task mental load on your desk is reduced by 1 (-1 Mental Burden) while active.',
    },
    buff_eisenhower: {
      title: 'Eisenhower Matrix',
      desc: 'Urgent-important priorities sorted: Every study card that adds task progress receives an extra +8 Progress.',
    },
    buff_ivy_lee: {
      title: 'Ivy Lee Method (Morning Priority)',
      desc: 'Tomorrow’s priorities prepared tonight: Next Morning, study cards or attending lecture save 1 Energy (-1⚡) and gain +6 Progress.',
    },
    buff_flow_state: {
      title: 'Flow State (Deep Focus)',
      desc: 'Completely in the zone: For the next 2 phases, all Stress gains from study cards and campus events are completely negated (0 added Stress).',
    },
    buff_deep_sleep: {
      title: 'Restorative Deep Sleep',
      desc: 'Peak overnight recovery: Whenever taking a Quick Rest, Energy recovery and Stress relief are increased by 1.5x.',
    },
    buff_sleep_clarity: {
      title: 'Clear Mind (Sleep Consolidation)',
      desc: 'Brain refreshed by restorative sleep: Total Mental Burden is locked at 1, and all Understanding & Progress gains increase by +25%.',
    },
    buff_prime_focus: {
      title: 'Prime Focus (Biological Peak)',
      desc: 'Circadian rhythm at morning peak: All Understanding & Progress gains increase by +35% for the next 2 phases.',
    },
    buff_novel_reading: {
      title: 'Refreshed Mind (Novel Reading)',
      desc: 'Imagination and focus rejuvenated: Understanding gains from study cards increase by +10%.',
    },
    code_blue: {
      title: 'Medical Emergency: CODE BLUE',
      desc: 'Clinical collapse! Energy and Joy locked at 1, Stress +1 per phase. Play Revival immediately.',
    },
    overwhelmed: {
      title: 'Overwhelmed',
      desc: 'Adaptation jammed: Adapt cards locked, Energy Reserve lost, Progress gain reduced by 50%.',
    },
    sleep_inertia: {
      title: 'Sleep Inertia',
      desc: 'Abrupt awakening: Task study focus is reduced by 30% (Progress ×0.7) for this phase.',
    },
    nsdr_alertness: {
      title: 'NSDR Alertness',
      desc: 'Deep focus following Non-Sleep Deep Rest: Understanding and Progress gains increase by +25% this phase.',
    },
    exercise_snack_focus: {
      title: 'Exercise Snack Focus',
      desc: 'Fresh oxygen and blood flow to the brain: All study cards cost 1 less Energy and gain +15% Progress.',
    },
    tahu_celah: {
      title: 'Academic Insight',
      desc: 'Understanding lecturer expectations: Study cards adding task progress gain a +20% Progress bonus on active tasks.',
    },
    meja_bersih: {
      title: 'Clean Study Desk',
      desc: 'Tidy, distraction-free desk: Reduces Mental Burden by 1 and grants +2 Progress to every played card.',
    },
    jam_terbang: {
      title: 'Semester Experience',
      desc: 'Veteran campus rhythm: All study card Understanding & Progress gains increase by +15% for the rest of the semester.',
    },
  },
  'en-slang': {
    theZone: {
      title: 'The Zone',
      desc: 'Locked-in chill focus (Joy >= 7, Panic <= 4): Study cards hit +5 Progress and save 1 Stamina for 2 turns (3 for Sheva; drops if Joy < 7 or Panic > 4).',
    },
    adrenalineRush: {
      title: 'Adrenaline Rush',
      desc: 'Late-night clutch mode: 2x Progress and no sleepiness tonight, but tomorrow Morning Panic +4 and Stamina 1.',
    },
    calmNoon: {
      title: 'Calm Noon',
      desc: 'Chill afternoon reset (-3 Panic): At Night, every study move splashes +4 Progress onto 2 random active tasks (1-day cooldown).',
    },
    buff_calm_noon: {
      title: 'Calm Noon',
      desc: 'Chill afternoon reset (-3 Panic): At Night, every study move splashes +4 Progress onto 2 random active tasks (1-day cooldown).',
    },
    calm_noon_cooldown: {
      title: 'Calm Noon (On Cooldown)',
      desc: 'Calm Noon is on a 1-day breather before it can proc again.',
    },
    chronicBurnout: {
      title: 'Chronic Burnout',
      desc: 'Brain totally fried from max Panic. Lasts 3 phases = instant drop out.',
    },
    sleepDebt: {
      title: 'Sleep Debt',
      desc: 'Pulled 3 all-nighters straight: You sleep through and skip 1 Morning phase.',
    },
    competition_fail_stress: {
      title: 'Post-Tourney Tension',
      desc: 'Missed the bracket deadline: +1 Stress vibe for 2 cycles (zero GPA hit).',
    },
    taskFreeze: {
      title: 'Task Freeze',
      desc: 'Zero vibes or >3 urgent tasks: Rest Vibes recovery drops to 75% (min +2) until Vibes hit 2.',
    },
    overCapMastery: {
      title: 'Over-Cap Mastery',
      desc: 'Brain Juice at 101%–120%: Locks in A- or A grade (guaranteed A at 120%).',
    },
    in_a_mood: {
      title: 'In A Mood',
      desc: 'Locked-in vibe (Nirmala): +15% Progress and +15% Brain Juice this phase.',
    },
    debuff_doomscrolling: {
      title: 'Doomscrolling',
      desc: 'Stuck on reels: Brain Juice gain drops by 20% while studying.',
    },
    debuff_late_hangout: {
      title: 'Late Hangout Fatigue',
      desc: 'Out too late: Study cards burn 2x Stamina.',
    },
    debuff_binge_watch: {
      title: 'Binge-Watch Fatigue',
      desc: 'Episode marathon hangover: Every study card costs +1 extra Stamina.',
    },
    debuff_food_coma: {
      title: 'Food Coma',
      desc: 'Too full to think: Task progress drops by 10%.',
    },
    buff_conscious: {
      title: 'Conscious Focus',
      desc: 'Locked in (Panic < 3): Brain Juice gain +15% until end of day.',
    },
    buff_subconscious: {
      title: 'Subconscious Flow',
      desc: 'Zero Panic zen: All Progress and Brain Juice gains +20% until end of day.',
    },
    buff_temptation_bundling: {
      title: 'Temptation Bundling',
      desc: 'Snacks + study: Your Vibes won’t drop from cards that normally drain Vibes.',
    },
    buff_135_rule: {
      title: '1-3-5 Rule (2x Rest)',
      desc: 'Clean schedule: Next Chill Out restores 2x Stamina (normal Vibes & Panic).',
    },
    buff_time_blocking: {
      title: 'Time Blocking',
      desc: 'Focus blocks locked: +25% Progress and -1 Stamina cost per card, but Chill Out heals 25% less.',
    },
    buff_woop: {
      title: 'WOOP Mental Shield',
      desc: 'Anti-tilt shield: Cuts Panic gain by 50% (max +1 Panic per move) until end of day.',
    },
    buff_premortem: {
      title: 'Pre-Mortem Simulation',
      desc: 'Worst-case planned: Progress and Brain Juice gain 1.75x (+75%), while Panic is locked safely at 9 (immune to Burnout).',
    },
    buff_feynman: {
      title: 'Feynman Technique',
      desc: 'Teaching it like I’m five: Brain Juice gains from study cards jump +25%.',
    },
    buff_leitner: {
      title: 'Leitner Box System',
      desc: 'Structured flashcards: Brain Juice gains from study cards increase by +15%.',
    },
    buff_blurting: {
      title: 'Blurting Method',
      desc: 'Brain dump: When a study card gives Brain Juice, all other active tasks get splash Progress equal to 4x that Brain Juice.',
    },
    buff_interleaving: {
      title: 'Interleaving Rotation',
      desc: 'Subject hopping: Switching to a different course task gives +15 Brain Juice and +10 Progress (+5 more each subsequent switch).',
    },
    buff_mind_mapping: {
      title: 'Mind Mapping',
      desc: 'Big brain visual map: All study cards that grant task progress get a sweet +33% Progress boost.',
    },
    buff_side_hustle: {
      title: 'Side Hustle Management',
      desc: 'Side hustle pro: Active task load on your desk is reduced by 1 (-1 Mental Burden) while active.',
    },
    buff_eisenhower: {
      title: 'Eisenhower Matrix',
      desc: 'Priorities on lock: Every study card adding task progress gets an extra +8 Progress.',
    },
    buff_ivy_lee: {
      title: 'Ivy Lee Method (Morning Priority)',
      desc: 'Priorities prepped tonight: Next Morning, study cards or lecture save 1 Stamina (-1⚡) and gain +6 Progress.',
    },
    buff_flow_state: {
      title: 'Flow State (Deep Focus)',
      desc: 'Pure flow: For the next 2 phases, all Panic from study cards and campus events is completely nullified (0 added Panic).',
    },
    buff_deep_sleep: {
      title: 'Restorative Deep Sleep',
      desc: 'Godly sleep recovery: Taking a Quick Rest boosts Stamina recovery and Panic reduction by 1.5x.',
    },
    buff_sleep_clarity: {
      title: 'Clear Mind (Sleep Consolidation)',
      desc: 'Brain refreshed from sleep: Total Mental Burden is locked at 1 and all Brain Juice & Grind Meter gains get +25%.',
    },
    buff_prime_focus: {
      title: 'Prime Focus (Peak Rhythm)',
      desc: 'Body clock locked in: All Brain Juice & Grind Meter gains get +35% for the next 2 phases.',
    },
    buff_novel_reading: {
      title: 'Refreshed Mind (Novel Reading)',
      desc: 'Imagination refreshed: Brain Juice gains from study cards increase by +10%.',
    },
    code_blue: {
      title: 'Medical Emergency: CODE BLUE',
      desc: 'Clinical crash! Stamina & Vibes locked at 1, Panic +1 per phase. Play Revival ASAP.',
    },
    overwhelmed: {
      title: 'Overwhelmed',
      desc: 'System overloaded: Adapt cards locked, Energy Reserve wiped, Progress -50%.',
    },
    sleep_inertia: {
      title: 'Sleep Inertia',
      desc: 'Woke up groggy: Task grind efficiency drops 30% (Progress ×0.7) this phase.',
    },
    nsdr_alertness: {
      title: 'NSDR Alertness',
      desc: 'NSDR recharge: Brain Juice and Progress gains boost by +25% this phase.',
    },
    exercise_snack_focus: {
      title: 'Exercise Snack Focus',
      desc: 'Quick workout boost: All study cards save 1 Stamina and get +15% Progress.',
    },
    tahu_celah: {
      title: 'Academic Insight',
      desc: 'Know the rubric: Study cards adding task progress gain a +20% Progress boost on active tasks.',
    },
    meja_bersih: {
      title: 'Clean Desk Vibes',
      desc: 'Aesthetic workspace: Reduces Mental Burden by 1 and adds +2 Progress to every card played.',
    },
    jam_terbang: {
      title: 'Campus Veteran',
      desc: 'Seasoned student: All study cards gain +15% Brain Juice & Grind Meter for the rest of the semester.',
    },
  },
  zh: {
    theZone: {
      title: '心流状态 (The Zone)',
      desc: '冷静专注（愉悦 >= 7 且压力 <= 4）：学习卡额外 +5 进度并省 1 体力，持续 2 回合（Sheva 3 回合；愉悦 < 7 或压力 > 4 解除）。',
    },
    adrenalineRush: {
      title: '肾上腺素飙升',
      desc: '深夜赶工：今晚进度翻倍且不犯困，但明早压力 +4 且体力仅剩 1。',
    },
    calmNoon: {
      title: '宁静午后',
      desc: '午后舒缓小憩（-3 压力）：进入夜晚阶段后，每次学习行动自动为 2 个随机进行中任务 +4 进度（冷却 1 天）。',
    },
    buff_calm_noon: {
      title: '宁静午后',
      desc: '午后舒缓小憩（-3 压力）：进入夜晚阶段后，每次学习行动自动为 2 个随机进行中任务 +4 进度（冷却 1 天）。',
    },
    calm_noon_cooldown: {
      title: '宁静午后（冷却中）',
      desc: '宁静午后正在短暂冷却，需经过完整 1 天间隔后才能再次触发。',
    },
    chronicBurnout: {
      title: '深度倦怠',
      desc: '长期高压导致身心透支。连续持续 3 个阶段将彻底崩溃退学。',
    },
    sleepDebt: {
      title: '睡眠债',
      desc: '连续熬夜 3 晚：自动睡过头并跳过 1 个早晨阶段。',
    },
    competition_fail_stress: {
      title: '赛后压力余波',
      desc: '竞赛未按期完成：持续 2 天的 +1 临时压力状态（不影响绩点）。',
    },
    taskFreeze: {
      title: '任务僵局',
      desc: '愉悦归零或积压过多：休息恢复愉悦降至 75%（最少 +2），直到愉悦回到 2。',
    },
    overCapMastery: {
      title: '超纲精通',
      desc: '课程理解度突破 101%–120%：保底 A- 或 A（120% 必得 A）。',
    },
    in_a_mood: {
      title: '状态极佳',
      desc: '灵感在线（Nirmala）：本阶段进度 +15%，理解度 +15%。',
    },
    debuff_doomscrolling: {
      title: '刷屏分心',
      desc: '被短视频/动态分散注意力：学习时理解度获取降低 20%。',
    },
    debuff_late_hangout: {
      title: '熬夜聚会疲劳',
      desc: '晚归缺觉：学习卡消耗的体力翻倍。',
    },
    debuff_binge_watch: {
      title: '追剧疲劳',
      desc: '连夜追剧用眼过度：每张学习卡额外消耗 1 体力。',
    },
    debuff_food_coma: {
      title: '饭气攻心',
      desc: '吃太饱犯困：任务进度获取降低 10%。',
    },
    buff_conscious: {
      title: '清醒专注',
      desc: '定向专注（压力 < 3）：今日结束前学习理解度提升 +15%。',
    },
    buff_subconscious: {
      title: '潜意识心流',
      desc: '零压澄明（压力 = 0）：今日结束前所有进度与理解度获取 +20%。',
    },
    buff_temptation_bundling: {
      title: '诱惑捆绑',
      desc: '边享乐边学习：打出消耗愉悦的学习卡时，愉悦不会下降。',
    },
    buff_135_rule: {
      title: '1-3-5 法则（休息翻倍）',
      desc: '日程井然有序：下次快速休息恢复 2 倍体力（愉悦与压力不变）。',
    },
    buff_time_blocking: {
      title: '时间块锁定',
      desc: '专注时段锁定：进度 +25% 且每卡省 1 体力，但休息恢复量减少 25%。',
    },
    buff_woop: {
      title: 'WOOP 心理护盾',
      desc: '自我调节生效：今日结束前压力增幅减半（每次行动最多 +1 压力）。',
    },
    buff_premortem: {
      title: '事前验尸预演',
      desc: '最坏预案已备：进度与理解度获得提升 1.75 倍（+75%），同时压力锁定在 9 绝不会触发倦怠崩溃。',
    },
    buff_feynman: {
      title: '费曼学习法',
      desc: '用大白话复述概念：学习卡获得的理解度提升 +25%。',
    },
    buff_leitner: {
      title: '莱特纳箱记忆',
      desc: '结构化抽认卡复习：学习卡获得的理解度提升 +15%。',
    },
    buff_blurting: {
      title: '默写回忆法',
      desc: '将记忆倾倒于纸面：学习卡获得理解度时，其他所有进行中任务均获得该理解度 4 倍的进度飞溅。',
    },
    buff_interleaving: {
      title: '交错学习轮换',
      desc: '跨学科穿插学习：每次切换至不同课程任务时，获得 +15 理解度与 +10 进度（后续每次切换加成递增 +5）。',
    },
    buff_mind_mapping: {
      title: '思维导图',
      desc: '概念网络清晰互联：所有产出任务进度的学习卡额外获得 +33% 进度加成。',
    },
    buff_side_hustle: {
      title: '副业统筹管理',
      desc: '熟练调配多重项目：书桌上进行中任务造成的心理负荷减少 1 点（-1 心理负荷）。',
    },
    buff_eisenhower: {
      title: '艾森豪威尔法则',
      desc: '轻重缓急井然有序：每张增加任务进度的学习卡额外获得 +8 进度。',
    },
    buff_ivy_lee: {
      title: '艾维·李法则（晨间优先）',
      desc: '今晚已拟定明日要事：次日早晨，使用学习卡或上课节省 1 点体力（-1⚡）并额外获得 +6 进度。',
    },
    buff_flow_state: {
      title: '心流状态（深度专注）',
      desc: '身心全然沉浸：未来 2 个阶段内，学习卡与校园事件带来的所有压力增幅完全归零（+0 额外压力）。',
    },
    buff_deep_sleep: {
      title: '高质量深度睡眠',
      desc: '身心彻底休养生息：每次进行小憩时，体力恢复与压力缓解效果提升至 1.5 倍。',
    },
    buff_sleep_clarity: {
      title: '头脑清晰（睡眠巩固）',
      desc: '深度睡眠后的清醒头脑：心理负荷总数锁定为 1，且所有理解度与进度获取提升 +25%。',
    },
    buff_prime_focus: {
      title: '巅峰专注（生物节律）',
      desc: '处于晨间生理巅峰：接下来 2 个时段的所有理解度与进度获取提升 +35%。',
    },
    buff_novel_reading: {
      title: '精神愉悦（小说阅毕）',
      desc: '想象力与专注度重焕生机：学习卡获得的理解度提升 +10%。',
    },
    code_blue: {
      title: '医疗急救：CODE BLUE',
      desc: '临床崩溃警报！体力与愉悦锁定为 1，每阶段压力 +1。请立即打出 Revival！',
    },
    overwhelmed: {
      title: '过载崩溃 (Overwhelmed)',
      desc: '适应系统卡死：Adapt 卡牌锁定，储备能量清零，进度获取减半。',
    },
    sleep_inertia: {
      title: '睡眠惯性（昏睡乏力）',
      desc: '骤然醒来头脑昏沉：本阶段任务学习进度效率降低 30%（进度 ×0.7）。',
    },
    nsdr_alertness: {
      title: '非睡眠深度休息警醒',
      desc: 'NSDR 深度休憩后的清醒专注：本阶段理解度与进度获得提升 +25%。',
    },
    exercise_snack_focus: {
      title: '微运动赋能专注',
      desc: '大脑血液循环与氧气充沛：所有学习卡节省 1 点体力消耗并提升 +15% 进度。',
    },
    tahu_celah: {
      title: '应试窍门洞察',
      desc: '深谙讲师评分偏好：增加任务进度的学习卡额外获得 +20% 进度加成。',
    },
    meja_bersih: {
      title: '整洁的书桌',
      desc: '书桌整洁一尘不染：心理负荷减少 1 点，且打出的每张卡牌额外获得 +2 进度。',
    },
    jam_terbang: {
      title: '资深老生历练',
      desc: '对大学节奏驾轻就熟：本学期剩余时间内，学习卡理解度与进度获取提升 +15%。',
    },
  },
  ja: {
    theZone: {
      title: 'ザ・ゾーン',
      desc: '落ち着いた集中（メンタル >= 7・ストレス <= 4）：2ターン（Shevaは3ターン）学習ごとに進捗 +5 ＆ 体力 -1（条件崩れで解除）。',
    },
    adrenalineRush: {
      title: 'アドレナリン・ラッシュ',
      desc: '深夜の追い込み：今夜は課題進捗 2 倍＆眠気無効。ただし翌朝ストレス +4、体力は 1 になる。',
    },
    calmNoon: {
      title: '穏やかな午後',
      desc: '昼下がりの小休止（ストレス -3）：夜フェーズで学習するたびに進行中課題 2 つへ進捗 +4（クールダウン 1日）。',
    },
    buff_calm_noon: {
      title: '穏やかな午後',
      desc: '昼下がりの小休止（ストレス -3）：夜フェーズで学習するたびに進行中課題 2 つへ進捗 +4（クールダウン 1日）。',
    },
    calm_noon_cooldown: {
      title: '穏やかな午後（待機中）',
      desc: '穏やかな午後は一時休止中です。丸1日経過すると再び発動できるようになります。',
    },
    chronicBurnout: {
      title: '慢性バーンアウト',
      desc: '過度なストレスで心身が限界。3 フェーズ連続で放置すると燃え尽きて中退になる。',
    },
    sleepDebt: {
      title: '睡眠負債',
      desc: '3 夜連続の徹夜：寝過ごしてしまい、朝フェーズを 1 回スキップする。',
    },
    competition_fail_stress: {
      title: '大会後の疲労ストレス',
      desc: '大会課題が期限切れ：2サイクルの間、一時的なストレス+1状態（GPAペナルティなし）。',
    },
    taskFreeze: {
      title: 'タスク・フリーズ',
      desc: 'メンタル枯渇や課題過多：メンタルが 2 に戻るまで、休憩でのメンタル回復が 75%（最低 +2）になります。',
    },
    overCapMastery: {
      title: '発展的完全習得',
      desc: '講義の理解度が 101%–120% に到達：A- 以上の成績が確定（120% で A 確定）。',
    },
    in_a_mood: {
      title: 'イン・ア・ムード',
      desc: '抜群の集中状態（Nirmala）：このフェーズの進捗 +15%、理解度 +15%。',
    },
    debuff_doomscrolling: {
      title: 'ドゥームスクロール',
      desc: 'SNS が気になって集中できない：学習時の理解度獲得が 20% 減少。',
    },
    debuff_late_hangout: {
      title: '夜更かし疲れ',
      desc: '遅くまでの遊びで寝不足：学習カードの体力消費が 2 倍になる。',
    },
    debuff_binge_watch: {
      title: '一気見疲れ',
      desc: '動画イッキ見で目が重い：すべての学習カードの体力消費 +1。',
    },
    debuff_food_coma: {
      title: '満腹眠気',
      desc: '食べ過ぎによる強い眠気：課題進捗の獲得が 10% 減少。',
    },
    buff_conscious: {
      title: 'コンシャス集中',
      desc: '落ち着いた集中（ストレス < 3）：今日終了まで理解度獲得 +15%。',
    },
    buff_subconscious: {
      title: 'サブコンシャス・フロー',
      desc: '完全な明晰状態（ストレス = 0）：今日終了まで進捗・理解度の獲得が +20%。',
    },
    buff_temptation_bundling: {
      title: 'テンプテーション・バンドリング',
      desc: 'お楽しみとセット学習：メンタルを消費する学習カードを使ってもメンタルが減らない。',
    },
    buff_135_rule: {
      title: '1-3-5 の法則（休息2倍）',
      desc: '整ったスケジュール：次の小休止で体力が 2 倍回復（メンタル・ストレスは通常通り）。',
    },
    buff_time_blocking: {
      title: 'タイムブロッキング',
      desc: '集中ブロック固定：進捗 +25%＆カードの体力消費 -1。ただし小休止の回復量が 25% 減少。',
    },
    buff_woop: {
      title: 'WOOP メンタルシールド',
      desc: '自己制御が発動：今日終了までストレス増加を 50% 軽減（1 行動あたり最大 +1）。',
    },
    buff_premortem: {
      title: 'プレモータム・シミュレーション',
      desc: '最悪シナリオ対策済み：進捗と理解度の獲得が 1.75 倍（+75%）に増加し、ストレスは 9 に安全ロック（バーンアウト無効）。',
    },
    buff_feynman: {
      title: 'ファインマン・テクニック',
      desc: '平易な言葉で説明：学習カードからの理解度獲得量が +25% 増加。',
    },
    buff_leitner: {
      title: 'ライトナー・システム',
      desc: '体系的なフラッシュカード学習：学習カードからの理解度獲得量が +15% 増加。',
    },
    buff_blurting: {
      title: 'ブラーティング法',
      desc: '記憶を紙に吐き出す：学習カードで理解度を得るたび、他のすべての有効課題にもその 4 倍の進捗スプラッシュが付与されます。',
    },
    buff_interleaving: {
      title: 'インターリービング（交差学習）',
      desc: '科目間のローテーション学習：別科目的課題に切り替えるたびに理解度 +15 と進捗 +10 を獲得（切り替えるごとに +5 ずつ増加）。',
    },
    buff_mind_mapping: {
      title: 'マインドマッピング',
      desc: '概念マップが整理整頓：課題進捗を生み出す全学習カードに進捗 +33% の追加ボーナス。',
    },
    buff_side_hustle: {
      title: 'サイドハッスル管理',
      desc: 'マルチタスクの熟練：効果中、机上の課題による頭脳負担が 1 軽減（-1 頭脳負担）。',
    },
    buff_eisenhower: {
      title: 'アイゼンハワー・マトリクス',
      desc: '重要度と緊急度を整理：課題進捗を進める全学習カードに追加で進捗 +8。',
    },
    buff_ivy_lee: {
      title: 'アイビー・リー・メソッド（朝の優先度）',
      desc: '今夜のうちに優先順位を整理：翌朝フェーズで学習カード使用または講義出席の体力消費が 1 軽減（-1⚡）し、進捗 +6 を獲得。',
    },
    buff_flow_state: {
      title: 'フロー状態（極限集中）',
      desc: '課題に完全没頭：今後 2 フェーズの間、学習カードやイベントによるすべてのストレス増加を完全に無効化（追加ストレス 0）。',
    },
    buff_deep_sleep: {
      title: '良質な熟睡',
      desc: '睡眠による完全回復：小休止を取るたびに、体力の回復量とストレス解消効果が 1.5 倍に上昇。',
    },
    buff_sleep_clarity: {
      title: '冴えわたる頭脳（睡眠定着）',
      desc: '熟睡によるリフレッシュ：頭脳負担が 1 に固定され、すべての理解度と進捗獲得が +25% 上昇します。',
    },
    buff_prime_focus: {
      title: 'プライムフォーカス（生体リズム）',
      desc: '朝の生体リズムが最高潮：次の2フェーズの間、理解度と進捗の獲得量が +35% 上昇します。',
    },
    buff_novel_reading: {
      title: '気分爽快（読書リラックス）',
      desc: '想像力と集中力が回復：学習カードからの理解度獲得量が +10% 増加。',
    },
    code_blue: {
      title: '緊急事態：CODE BLUE',
      desc: '臨床的限界！体力とメンタルが 1 に固定され、毎フェーズストレス +1。すぐに Revival を使用せよ。',
    },
    overwhelmed: {
      title: '過負荷 (Overwhelmed)',
      desc: '適応システム停止：Adapt カードがロックされ、予備エネルギー消滅、進捗獲得 -50%。',
    },
    sleep_inertia: {
      title: '睡眠慣性（寝起きの気だるさ）',
      desc: '急な目覚めで頭がぼんやり：このフェーズの間、課題の進捗効率が 30% 低下（進捗 ×0.7）。',
    },
    nsdr_alertness: {
      title: 'NSDR 覚醒（非睡眠熟休）',
      desc: 'NSDR 後の極限集中：このフェーズの間、理解度と進捗の獲得量が +25% 増加。',
    },
    exercise_snack_focus: {
      title: 'スナック運動の集中力',
      desc: '脳への酸素供給と血流改善：すべての学習カードの体力消費が 1 軽減し、進捗 +15%。',
    },
    tahu_celah: {
      title: '要領の良さ（採点勘）',
      desc: '教授の採点ツボを熟知：課題進捗を進める学習カードの進捗獲得量が +20% 増加。',
    },
    meja_bersih: {
      title: '整理された勉強机',
      desc: '机の上がすっきり清潔：頭脳負担が 1 軽減され、使用する全カードに進捗 +2 を付与。',
    },
    jam_terbang: {
      title: '歴戦の学生経験',
      desc: 'キャンパスのリズムを熟知：学期終了まで学習カードの理解度と進捗獲得が +15% 上昇。',
    },
  },
  'es-MX': {
    theZone: {
      title: 'En la Zona',
      desc: 'Enfoque sereno (Alegría >= 7, Estrés <= 4): Da +5 Avance y ahorra 1 Energía por 2 turnos (3 para Sheva; termina si cambia).',
    },
    adrenalineRush: {
      title: 'Subidón de Adrenalina',
      desc: 'Maratón nocturno: Doble Progreso sin sueño esta noche, pero mañana en la Mañana Estrés +4 y Energía en 1.',
    },
    calmNoon: {
      title: 'Tarde Tranquila',
      desc: 'Descanso reparador (-3 Estrés): En la Noche, cada estudio suma +4 Avance a 2 tareas activas al azar (enfriamiento de 1 día).',
    },
    buff_calm_noon: {
      title: 'Tarde Tranquila',
      desc: 'Descanso reparador (-3 Estrés): En la Noche, cada estudio suma +4 Avance a 2 tareas activas al azar (enfriamiento de 1 día).',
    },
    calm_noon_cooldown: {
      title: 'Tarde Tranquila (En Pausa)',
      desc: 'Tarde Tranquila está en pausa temporal y podrá activarse de nuevo tras 1 día completo.',
    },
    chronicBurnout: {
      title: 'Burnout Crónico',
      desc: 'Mente y energía agotadas por estrés extremo. Si dura 3 fases seguidas, colapsas y repruebas.',
    },
    sleepDebt: {
      title: 'Deuda de Sueño',
      desc: '3 desveladas seguidas: Te quedas dormido y pierdes 1 fase de Mañana.',
    },
    competition_fail_stress: {
      title: 'Tensión Post-Competencia',
      desc: 'No se completó la competencia a tiempo: +1 Estrés temporal por 2 ciclos (sin afectar tu promedio).',
    },
    taskFreeze: {
      title: 'Bloqueo de Tareas',
      desc: 'Mente saturada: La recuperación de Ánimo al descansar baja al 75% (mín. +2) hasta llegar a 2.',
    },
    overCapMastery: {
      title: 'Dominio Profundo',
      desc: 'Comprensión al 101%–120%: Garantiza calificación A- o A (A segura en 120%).',
    },
    in_a_mood: {
      title: 'Con Todo el Flow',
      desc: 'Inspiración activa (Nirmala): +15% Progreso y +15% Comprensión en esta fase.',
    },
    debuff_doomscrolling: {
      title: 'Doomscrolling',
      desc: 'Distraído en redes: La ganancia de Comprensión al estudiar baja un 20%.',
    },
    debuff_late_hangout: {
      title: 'Cruda de Desvelo',
      desc: 'Falta de sueño por salir tarde: Las cartas de estudio gastan el doble de Energía.',
    },
    debuff_binge_watch: {
      title: 'Fatiga de Maratón',
      desc: 'Ojos cansados por maratonear series: Cada carta de estudio cuesta +1 Energía extra.',
    },
    debuff_food_coma: {
      title: 'Mal del Puerco',
      desc: 'Sueño pesado tras comer mucho: El avance de tareas baja un 10%.',
    },
    buff_conscious: {
      title: 'Enfoque Consciente',
      desc: 'Enfoque dirigido (Estrés < 3): La Comprensión sube +15% hasta fin del día.',
    },
    buff_subconscious: {
      title: 'Flujo Subconsciente',
      desc: 'Claridad total (Estrés = 0): Todo el Progreso y Comprensión suben +20% hasta fin del día.',
    },
    buff_temptation_bundling: {
      title: 'Empaquetado de Gustos',
      desc: 'Estudiando con gusto: Tu Alegría no bajará al usar cartas que normalmente la consumen.',
    },
    buff_135_rule: {
      title: 'Regla 1-3-5 (Descanso 2x)',
      desc: 'Horario ordenado: Tu próximo Descanso Rápido recupera 2x Energía.',
    },
    buff_time_blocking: {
      title: 'Bloques de Tiempo',
      desc: 'Bloques fijos: +25% Progreso y -1 costo de Energía por carta, pero Descanso Rápido cura 25% menos.',
    },
    buff_woop: {
      title: 'Escudo Mental WOOP',
      desc: 'Autocontrol activo: Reduce la subida de Estrés a la mitad (máx. +1 por acción) hasta fin del día.',
    },
    buff_premortem: {
      title: 'Simulación Pre-Mortem',
      desc: 'Peor escenario previsto: El Progreso y la Comprensión aumentan 1.75x (+75%), con el Estrés bloqueado en 9 (inmune a Burnout).',
    },
    buff_feynman: {
      title: 'Técnica Feynman',
      desc: 'Explicar con palabras sencillas: La Comprensión ganada con cartas de estudio aumenta un +25%.',
    },
    buff_leitner: {
      title: 'Sistema Leitner',
      desc: 'Tarjetas de memoria estructuradas: La Comprensión ganada con cartas de estudio aumenta un +15%.',
    },
    buff_blurting: {
      title: 'Método Blurting',
      desc: 'Descarga mental en papel: Cuando una carta de estudio da Comprensión, todas las demás tareas activas reciben Progreso salpicado igual a 4x esa Comprensión.',
    },
    buff_interleaving: {
      title: 'Rotación Interleaving',
      desc: 'Alternar materias: Cada vez que cambias a una tarea de otra materia, ganas +15 Comprensión y +10 Progreso (+5 en cada cambio sucesivo).',
    },
    buff_mind_mapping: {
      title: 'Mind Mapping',
      desc: 'Mapa mental conectado: Todas las cartas de estudio que dan progreso ganan un +33% de Progreso extra.',
    },
    buff_side_hustle: {
      title: 'Gestión de Side Hustle',
      desc: 'Experto en balancear proyectos: La Carga Mental de las tareas activas se reduce en 1 (-1 Carga Mental).',
    },
    buff_eisenhower: {
      title: 'Matriz de Eisenhower',
      desc: 'Prioridades claras: Cada carta de estudio que sume progreso de tarea recibe +8 de Progreso extra.',
    },
    buff_ivy_lee: {
      title: 'Método Ivy Lee (Prioridad Matutina)',
      desc: 'Prioridades listas desde anoche: Mañana, las cartas de estudio o asistir a clase ahorran 1 de Energía (-1⚡) y dan +6 Progreso.',
    },
    buff_flow_state: {
      title: 'Estado de Flow (Enfoque Total)',
      desc: 'Inmersión mental absoluta: Durante las siguientes 2 fases, todo el Estrés generado por cartas o eventos queda anulado (0 Estrés extra).',
    },
    buff_deep_sleep: {
      title: 'Sueño Profundo Reparador',
      desc: 'Recuperación nocturna óptima: Al tomar un Descanso Rápido, la recuperación de Energía y el alivio de Estrés aumentan 1.5x.',
    },
    buff_sleep_clarity: {
      title: 'Mente Despejada (Consolidación)',
      desc: 'Cerebro fresco tras descansar bien: La Carga Mental se fija en 1 y todo Entendimiento y Avance sube +25%.',
    },
    buff_prime_focus: {
      title: 'Enfoque Óptimo (Ritmo Biológico)',
      desc: 'Ritmo circadiano al máximo: Todo Entendimiento y Avance sube +35% durante las próximas 2 fases.',
    },
    buff_novel_reading: {
      title: 'Mente Fresca (Lectura de Novela)',
      desc: 'Imaginación y enfoque relajados: La Comprensión ganada con cartas de estudio aumenta un +10%.',
    },
    code_blue: {
      title: 'Emergencia Médica: CODE BLUE',
      desc: '¡Colapso clínico! Energía y Alegría fijas en 1, Estrés +1 por fase. Juega Revival ya.',
    },
    overwhelmed: {
      title: 'Saturado (Overwhelmed)',
      desc: 'Adaptación trabada: Cartas Adapt bloqueadas, Reserva perdida, Progreso -50%.',
    },
    sleep_inertia: {
      title: 'Inercia del Sueño',
      desc: 'Despertar abrupto: El enfoque en el estudio se reduce un 30% (Progreso ×0.7) durante esta fase.',
    },
    nsdr_alertness: {
      title: 'Alerta NSDR',
      desc: 'Enfoque profundo tras descanso reparador: La Comprensión y el Progreso aumentan un +25% esta fase.',
    },
    exercise_snack_focus: {
      title: 'Enfoque de Microejercicio',
      desc: 'Oxígeno fresco al cerebro: Todas las cartas de estudio ahorran 1 de Energía y ganan +15% de Progreso.',
    },
    tahu_celah: {
      title: 'Astucia Académica',
      desc: 'Conoces los criterios del profesor: Las cartas de estudio que dan progreso reciben un bono de +20% de Progreso.',
    },
    meja_bersih: {
      title: 'Escritorio Limpio',
      desc: 'Espacio ordenado sin distracciones: Reduce la Carga Mental en 1 y da +2 de Progreso a cada carta.',
    },
    jam_terbang: {
      title: 'Experiencia Veterana',
      desc: 'Ritmo universitario dominado: Todas las cartas de estudio ganan +15% de Entendimiento y Avance por el resto del semestre.',
    },
  },
};
