// 大胤五皇子与宫廷人物设定

export const GRADE_ORDER = {
  copper: 1,
  silver: 2,
  gold: 3,
};

export const GRADE_LABELS = {
  copper: '铜',
  silver: '银',
  gold: '金',
};

export const PRINCES = [
  {
    id: 'xiao_lin',
    name: '萧凛',
    rank: '大皇子',
    title: '镇北王 · 嫡长失势',
    grade: 'gold',
    imageKey: 'xiao_lin',
    accent: '#8f4a3c',
    initialFavor: 36,
    initialAmbition: 46,
    attitude: '冷淡戒备，言语间常带着边关风沙般的生硬',
    identity: '先皇后嫡长子，曾随圣上亲征北境。三年前因「纵兵劫粮」案被削去兵权，幽居西苑。',
    objectDetail: '右手无名指戴一枚磨平棱角的铁扳指，袖口总有一股洗不掉的松烟与旧铁锈味。',
    softSpot: '三年前那场败仗，他亲手烧了断后三百亲兵的名册——不是为了贪功，是为了替太后娘家监军的侄儿遮丑。他最怕旧部遗孤知道真相。',
    softSpotShort: '三百亲兵名册',
    softSpotKeywords: ['名册', '亲兵', '三百', '西苑', '监军', '遗孤', '败仗', '劫粮', '烧', '铁扳指'],
    ambition: '要回兵符，让满朝文武重新记住「军功」二字怎么写。',
    secret: '西苑马厩地下埋着半块重铸的假虎符，真符早被老皇帝收回乾清宫。',
    rivals: ['xiao_heng'],
    waryOf: ['xiao_che', 'xiao_yan'],
    alliesHint: '与二皇子萧珩水火不容（当年正是萧珩亲手递了参他的折子）。',
    conflictMap: {
      xiao_heng: { favor: -8, ambition: -4, rumor: '听闻你往西苑走动颇勤，二皇子指节叩了三下茶盏，冷笑说「武将最不识礼法」。' },
      xiao_yan: { favor: -4, ambition: -2, rumor: '五皇子听说你替大哥说话，攥紧了颈间的红绳玉佛，一夜没合眼。' },
    },
  },
  {
    id: 'xiao_heng',
    name: '萧珩',
    rank: '二皇子',
    title: '礼部领衔 · 清流之首',
    grade: 'gold',
    imageKey: 'xiao_heng',
    accent: '#4e677a',
    initialFavor: 44,
    initialAmbition: 54,
    attitude: '温润客套，滴水不漏，句句都在替你算利害',
    identity: '崔贵妃所出，母族盘踞御史台与翰林院，朝中清流门生半数出其门下。',
    objectDetail: '随身一把湘妃竹折扇，扇骨暗藏半寸薄如蝉翼的银簪；动杀心前会用指节轻叩茶盏三下。',
    softSpot: '他并非崔贵妃亲生，而是早逝浣衣局宫女的遗腹子，崔家抱养他只为借腹生子。若血脉曝光，清流一夜倒戈。',
    softSpotShort: '浣衣局身世',
    softSpotKeywords: ['浣衣局', '身世', '生母', '抱养', '崔贵妃', '血脉', '宫女', '参汤', '太医院', '银簪'],
    ambition: '以正统礼法平稳登基，随即架空太后、清算外戚。',
    secret: '买通太医院煎药童子，往老皇帝参汤里加了半钱延命猛药，只为拖到江南盐税折子进京。',
    rivals: ['xiao_lin', 'xiao_jue'],
    waryOf: ['xiao_che'],
    alliesHint: '视大皇子为眼中钉，也极厌恶三皇子的商贾铜臭。',
    conflictMap: {
      xiao_lin: { favor: -9, ambition: -4, rumor: '大皇子得知你替二皇子站台，把铁扳指磕在案上，骂了句「文人笔杆子最毒」。' },
      xiao_jue: { favor: -6, ambition: -3, rumor: '三皇子拨了两下算珠，笑道：「二哥既得了女官垂青，户部的银子可别再来问我要了。」' },
    },
  },
  {
    id: 'xiao_jue',
    name: '萧珏',
    rank: '三皇子',
    title: '掌户部度支 · 笑面财神',
    grade: 'gold',
    imageKey: 'xiao_jue',
    accent: '#9a7340',
    initialFavor: 54,
    initialAmbition: 42,
    attitude: '热络圆滑，凡事明码标价，却总留三分人情债',
    identity: '德妃之子，母家原是江南盐商。人人都笑他浑身铜臭，却没人离得开他批的银子。',
    objectDetail: '腰间挂一串沉香木算盘珠，指腹有常年拨珠的薄茧；送人的点心匣底，常压着没盖印的银票。',
    softSpot: '亲妹九公主患有心疾，养在城外温泉别庄，每月需内务府独有的「雪参丸」续命。那是他唯一不算账的软肋。',
    softSpotShort: '九公主雪参丸',
    softSpotKeywords: ['九公主', '妹妹', '心疾', '雪参丸', '别庄', '温泉', '账册', '佛塔', '八万两', '算盘'],
    ambition: '不一定非要坐龙椅，但谁坐龙椅，都得欠他一笔还不清的债；若没人靠得住，他自己坐也无妨。',
    secret: '去年北境军饷亏空八万两，实为太后挪修慈宁宫佛塔，他替太后背了黑锅，手里留着一本双面账册。',
    rivals: ['xiao_heng'],
    waryOf: ['xiao_lin', 'xiao_yan'],
    alliesHint: '与二皇子理念水火不容；暗中拿捏着五皇子的开销与把柄。',
    conflictMap: {
      xiao_heng: { favor: -8, ambition: -3, rumor: '二皇子听说你替三皇子周旋，清流门生立刻传出闲话，疑你收了江南盐商的银子。' },
      xiao_lin: { favor: -5, ambition: -2, rumor: '大皇子闻讯冷哼：「军饷亏空的账还没算清，宫里倒先替财神爷说话了。」' },
    },
  },
  {
    id: 'xiao_che',
    name: '萧澈',
    rank: '四皇子',
    title: '南书房病公子 · 诗画闲王',
    grade: 'gold',
    imageKey: 'xiao_che',
    accent: '#5d7a6f',
    initialFavor: 48,
    initialAmbition: 34,
    attitude: '疏离温和，说话像隔着一层轻雾，总在替你补半句话',
    identity: '贤妃所出，自幼体弱咳血，长年居南书房抄经画梅，朝臣皆叹「天不假年」。',
    objectDetail: '常披月白狐裘，袖中揣紫铜手炉；咳完折起的手帕上，偶尔沾着朱砂而非血渍。',
    softSpot: '病体七分是装的，但三年前为逼真真喝过半碗慢毒，如今每逢阴雨夜右眼会短暂失明——他极怕在人前暴露盲态。',
    softSpotShort: '阴雨夜右眼失明',
    softSpotKeywords: ['失明', '右眼', '瞎', '装病', '朱砂', '慢毒', '阴雨', '童谣', '教坊司', '手炉'],
    ambition: '把所有曾把他当棋子、当笑话看的人，一个个请进自己画好的局里。',
    secret: '宫中流传讥讽太后干政的匿名童谣，词是他写的，曲是他托教坊司小乐妓唱出去的。',
    rivals: ['xiao_heng'],
    waryOf: ['xiao_lin', 'xiao_jue'],
    alliesHint: '暗中推波助澜让二皇子与大皇子互耗；对五皇子怀有一丝畸形怜悯。',
    conflictMap: {
      xiao_heng: { favor: -6, ambition: -4, rumor: '二皇子听说你常去南书房，轻声提醒门人：「那个病秧子，手里可不干净。」' },
      xiao_jue: { favor: -5, ambition: -2, rumor: '三皇子听说你帮了四皇子，眯眼笑道：「给个将死之人下注，女官这笔买卖亏了。」' },
    },
  },
  {
    id: 'xiao_yan',
    name: '萧晏',
    rank: '五皇子',
    title: '慈宁宫膝下 · 少年储备',
    grade: 'gold',
    imageKey: 'xiao_yan',
    accent: '#7a5c73',
    initialFavor: 64,
    initialAmbition: 38,
    attitude: '依赖亲近却敏感易碎，总想在你面前证明自己已长大',
    identity: '年方十七，生母早亡，六岁起养在太后膝下。朝中无根基，却最得太后偏爱。',
    objectDetail: '颈间系着太后求的红绳玉佛，指甲缝常有修剪花枝的草汁；紧张时会把玉佛攥出红痕。',
    softSpot: '打心底怕太后，又离不开太后。最恨别人叫他「小殿下」或拿他与四位皇兄比较。',
    softSpotShort: '傀儡恐惧与残诏',
    softSpotKeywords: ['傀儡', '小殿下', '怕太后', '玉佛', '残诏', '遗诏', '凛', '乾清宫', '长大', '棋子'],
    ambition: '最初只想保住母后留下的小院；若被逼急或点醒，会生出最决绝的挣脱之心。',
    secret: '每晚偷去乾清宫窗外听老皇帝咳嗽，昏迷前老皇帝塞给他半片撕下的遗诏，上头只有一个「凛」字，藏在玉佛夹层里。',
    rivals: ['xiao_lin', 'xiao_heng'],
    waryOf: ['xiao_jue'],
    alliesHint: '他的受宠本身就刺痛大皇子与二皇子；三皇子一直想把他握在手里当傀儡。',
    conflictMap: {
      xiao_lin: { favor: -7, ambition: -3, rumor: '大皇子听说太后又托你照拂五皇子，冷笑道：「慈宁宫养大的鸟，能飞多高？」' },
      xiao_heng: { favor: -7, ambition: -3, rumor: '二皇子得知你偏帮五皇子，淡淡道：「太后垂帘之意，女官替她传得倒是勤快。」' },
    },
  },
];

// 宫廷与朝堂非皇子办理对象（用于铜/银品级懿旨的策略腾挪）
export const COURT_FIGURES = [
  {
    id: 'zhou_eunuch',
    name: '周公公',
    rank: '内务府总管',
    grade: 'silver',
    desc: '掌宫中采办与雪参丸库房，消息极灵，却贪财怕死。',
  },
  {
    id: 'cui_censor',
    name: '崔大人',
    rank: '御史中丞',
    grade: 'silver',
    desc: '二皇子舅父，言官之首。动他会激怒清流，捧他会令太后猜忌。',
  },
  {
    id: 'lin_scholar',
    name: '林编修',
    rank: '翰林院编修',
    grade: 'copper',
    desc: '寒门出身，负责起草诏书底稿，胆小守礼，最适合拿来搪塞低品懿旨。',
  },
  {
    id: 'shen_musician',
    name: '沈娘子',
    rank: '教坊司乐官',
    grade: 'copper',
    desc: '通晓宫廷旧曲与暗坊闲话，曾替四皇子传唱童谣。',
  },
];

export function getPrinceById(id) {
  return PRINCES.find((p) => p.id === id) || null;
}

export function getAllTargets() {
  return [
    ...PRINCES.map((p) => ({
      id: p.id,
      name: `${p.rank} · ${p.name}`,
      shortName: p.name,
      grade: p.grade,
      isPrince: true,
      desc: p.title,
    })),
    ...COURT_FIGURES.map((c) => ({
      id: c.id,
      name: `${c.rank} · ${c.name}`,
      shortName: c.name,
      grade: c.grade,
      isPrince: false,
      desc: c.desc,
    })),
  ];
}

export function canTargetFulfillDecree(targetGrade, decreeGrade) {
  return (GRADE_ORDER[targetGrade] || 0) >= (GRADE_ORDER[decreeGrade] || 0);
}
