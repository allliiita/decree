// 10 个结局、图鉴提示与可带入下一局的「前世记忆」

export const ENDINGS = [
  {
    id: 'end_iron_throne',
    title: '铁血新朝',
    category: '登基结局',
    seal: '铁',
    accent: '#8f4a3c',
    hint: '令嫡长失势的镇北王重掌大局，且令他视你为心腹。',
    epilogue:
      '第七夜五更，玄武门铁甲如潮。大皇子萧凛提刀入乾清宫，接过了老皇帝最后一口气。登基大典次日，他将那枚磨平棱角的铁扳指换作玉玺，却把尚宫局的赤金印信亲手递到你掌心：「满朝文武皆可换，唯独你，欠我的与我欠你的，得用一辈子算。」',
    quote: '「松烟铁锈散尽时，宫墙内外的规矩，由你我重写。」',
    pastLife: {
      id: 'pl_iron_ring',
      name: '西苑铁扳指',
      desc: '开局即知晓大皇子萧凛的软肋，且初始私库银两 +8。',
    },
  },
  {
    id: 'end_scholar_curtain',
    title: '清流垂帘',
    category: '登基结局',
    seal: '礼',
    accent: '#4e677a',
    hint: '扶礼部清流之首登上大宝，并与他维持微妙而牢固的同盟。',
    epilogue:
      '礼乐齐鸣，二皇子萧珩以最合乎祖制的仪轨即位。太后被尊为太皇太后，体面地挪去了西郊行宫。而你留在了紫宸殿屏风后。他仍爱用指节轻叩茶盏，只是每叩两下便会停住，隔着纱帘对你微笑：「女官，今夜这道折子，你我谁先落笔？」',
    quote: '「手里各自攥着对方的命门，才是最长久的体面。」',
    pastLife: {
      id: 'pl_bamboo_fan',
      name: '湘妃折扇影',
      desc: '开局即知晓二皇子萧珩的软肋，初始朝臣忌惮更趋平稳。',
    },
  },
  {
    id: 'end_golden_ledger',
    title: '金玉满堂',
    category: '登基结局',
    seal: '账',
    accent: '#9a7340',
    hint: '助笑面财神以算盘定江山，并赢得他超越银两的信任。',
    epilogue:
      '朝臣们笑了一辈子的盐商之子，终究买下了整座大胤江山。三皇子萧珏登基那夜，户部灯火通明。他将一串沉香木算盘珠挂上你的案头，笑道：「天下是一本大账，九妹的药方、太后的佛塔、还有你这七夜的人情，我都记在头一页。」',
    quote: '「银子能买来半壁江山，买不来七夜不拆台的默契。」',
    pastLife: {
      id: 'pl_double_ledger',
      name: '双面盐税册',
      desc: '开局即知晓三皇子萧珏的软肋，办理「恩旨」花费银两减半。',
    },
  },
  {
    id: 'end_plum_gambit',
    title: '梅影入局',
    category: '登基结局',
    seal: '梅',
    accent: '#5d7a6f',
    hint: '让南书房那位「病弱闲王」走到最后，并成为他画中唯一的同行者。',
    epilogue:
      '所有人都以为四皇子萧澈活不过今冬，直到第七夜钟响，满朝文武才惊觉自己早已坐在他画了十年的棋盘里。新帝御极，仍是那袭月白狐裘。阴雨夜里他不再掩饰右眼的微盲，只自然地牵住你的袖口：「这江山太暗，劳烦女官替我掌灯。」',
    quote: '「众生皆在画中，唯有掌灯人立于局外。」',
    pastLife: {
      id: 'pl_bronze_warmer',
      name: '紫铜手炉灰',
      desc: '开局即知晓四皇子萧澈的软肋，夜宴每次对峙好感增益额外 +2。',
    },
  },
  {
    id: 'end_young_phoenix',
    title: '雏凤清声',
    category: '登基结局',
    seal: '雏',
    accent: '#7a5c73',
    hint: '护持太后膝下的少年皇子登顶，同时赢得他的真心依赖。',
    epilogue:
      '十七岁的萧晏穿着宽大的龙袍走上丹陛，却在百官朝拜前，亲手解下颈间那枚勒出红痕的玉佛，放到你掌心。他再也不是慈宁宫听话的影子，声音清亮得让满殿安静：「皇兄们争了一辈子，太后算了一辈子。往后这宫里，我只信姐姐一人。」',
    quote: '「他终于剪断红绳，却把另一头系在了你手里。」',
    pastLife: {
      id: 'pl_torn_edict',
      name: '残诏半片纸',
      desc: '开局即知晓五皇子萧晏的软肋，初始太后信任 +6。',
    },
  },
  {
    id: 'end_shadow_chancellor',
    title: '深宫女相',
    category: '隐藏秘结局',
    seal: '相',
    accent: '#b88b4a',
    hint: '七夜终了时诸王势均力敌、无人独大，且你在太后与朝臣间稳守中衡。',
    epilogue:
      '老皇帝宾天那夜，五位皇子彼此牵制，竟无一人敢贸然称尊。太后顺势临朝称制，暂立幼宗为储。世人皆以为太后赢了全局，唯有每天清晨替她研墨的你知道——案头每一道盖上凤印的朱批，落笔前都先经由你的指尖。大胤真正的无冕女相，隐在暗香灯影里。',
    quote: '「五龙争珠两败俱伤，渔翁提灯立于珠帘之后。」',
    pastLife: {
      id: 'pl_vermilion_brush',
      name: '朱笔暗香',
      desc: '每局额外获得 1 次「回溯到当夜黄昏」机会（共 3 次）。',
    },
  },
  {
    id: 'end_bitter_wine',
    title: '兔死狗烹',
    category: '唏嘘结局',
    seal: '鸩',
    accent: '#7c3f38',
    hint: '熬过七夜却未赢得新帝真心（登基皇子好感不足 45）。',
    epilogue:
      '第七夜钟声落地，新帝顺利即位。你原以为七夜操劳总能换来半生富贵，直到庆功宴散，内侍捧来一盏温热的梅子酒。新帝没有露面，只托人带了一句话：「女官手腕太高，知道的事也太多了。朕睡不安稳。」灯影摇晃，酒香冷得刺骨。',
    quote: '「你能扶人上青云，却忘了留一扇让自己退场的门。」',
    pastLife: {
      id: 'pl_cold_wine',
      name: '鸩酒冷香',
      desc: '每局所有皇子的初始好感额外 +6，更容易赢得信任。',
    },
  },
  {
    id: 'end_three_disappointments',
    title: '慈宁冷落',
    category: '失宠出局',
    seal: '失',
    accent: '#6e5249',
    hint: '累计三道太后懿旨过期未办，被收回宫牌。',
    epilogue:
      '第三道过期懿旨退回慈宁宫那晚，太后没有发怒，甚至没有抬眼看你。她只轻轻合上佛经，命人摘下你腰间的象牙宫牌。「哀家原以为你是个利落人，」她语气平淡得像在说天气，「既办不成事，便去冷宫替先帝抄经罢。」宫门在你身后缓缓合拢。',
    quote: '「在慈宁宫，失宠比获罪更冷。」',
    pastLife: {
      id: 'pl_ivory_token',
      name: '象牙宫牌',
      desc: '每局首次懿旨过期不记「失望」，仅扣太后信任 10 点。',
    },
  },
  {
    id: 'end_collapse_zero',
    title: '倾覆之夜',
    category: '失衡崩盘',
    seal: '覆',
    accent: '#594a4e',
    hint: '太后信任、朝臣忌惮、宫人耳目或私库银两任意一项跌至 0。',
    epilogue:
      '宫墙太高，灯油太浅。你终究没能撑到第七夜的晨钟——失了倚仗的棋子，连被摆上棋盘的资格都没有。那夜风雪吹灭了暖阁最后一盏宫灯，次日天明，宫中少了一名女官，就像池里少了一片落叶。',
    quote: '「深宫容不下彻底露底的人。」',
    pastLife: {
      id: 'pl_lamp_oil',
      name: '宫灯残油',
      desc: '开局四维底线更稳，不会低于 45，更不易跌落谷底。',
    },
  },
  {
    id: 'end_collapse_hundred',
    title: '盛极必折',
    category: '反噬崩盘',
    seal: '折',
    accent: '#913b2d',
    hint: '太后信任、朝臣忌惮、宫人耳目或私库银两任意一项触及 100。',
    epilogue:
      '月满则亏，水满则溢。你在最风光、最无所不知、或最令人忌惮的那一夜，成了前朝后宫共同的靶子。有人弹劾你专权，有人忌惮你知密太多，太后为保体面，亲手挥泪斩了你这枚最锋利的棋子。',
    quote: '「走得太高，连灯影都替你招风。」',
    pastLife: {
      id: 'pl_step_back',
      name: '退一步海阔',
      desc: '每当任意数值逼近极值（≤15 或 ≥85）时，自动向中庸缓和 3 点。',
    },
  },
];

export function getEndingById(id) {
  return ENDINGS.find((e) => e.id === id) || ENDINGS[0];
}

// 根据第七夜终局状态判定结局
export function evaluateSeventhNightEnding(state) {
  const princes = Object.values(state.princes);
  const sorted = [...princes].sort((a, b) => b.ambition - a.ambition);
  const top = sorted[0];
  const second = sorted[1];

  // 隐藏秘结局：仅「掌印」难度可触发，诸王势均力敌且太后信任与朝臣忌惮稳守中衡
  const balancedCourt =
    state.stats.trust >= 48 &&
    state.stats.trust <= 82 &&
    state.stats.dread >= 48 &&
    state.stats.dread <= 82;
  if (
    state.difficulty === 'seal' &&
    top.ambition - second.ambition <= 5 &&
    top.ambition <= 68 &&
    balancedCourt
  ) {
    return { endingId: 'end_shadow_chancellor', winnerPrinceId: null };
  }

  // 若登基皇子好感不足 45 -> 兔死狗烹
  if (top.favor < 45) {
    return { endingId: 'end_bitter_wine', winnerPrinceId: top.id };
  }

  const princeEndingMap = {
    xiao_lin: 'end_iron_throne',
    xiao_heng: 'end_scholar_curtain',
    xiao_jue: 'end_golden_ledger',
    xiao_che: 'end_plum_gambit',
    xiao_yan: 'end_young_phoenix',
  };

  return {
    endingId: princeEndingMap[top.id] || 'end_iron_throne',
    winnerPrinceId: top.id,
  };
}

export const STAT_COLLAPSE_REASONS = {
  trust_0: '太后对你彻底失了信任，一道密旨送你进了冷宫。',
  trust_100: '太后见你知晓了慈宁宫所有暗账与秘辛，生怕日后反噬，赐下了一杯「同寿茶」。',
  dread_0: '满朝文武视你如无物，御史台顺手拿你当了替罪羊。',
  dread_100: '朝臣忌惮你权势熏天，百官跪请「清君侧」，太后只得弃车保帅。',
  eyes_0: '宫中耳目尽断，你在全然不知情时饮下了混毒的晚茶。',
  eyes_100: '你的一举一动传遍六宫，流言如刀，将你凌迟于众口之下。',
  silver_0: '私库空空如也，连贴身宫人都反水卖了你的行踪。',
  silver_100: '匹夫无罪，怀璧其罪。你私库堆金的消息走漏，引来抄家灭口之祸。',
};
