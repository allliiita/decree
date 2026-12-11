// 太后懿旨牌库与品级规则

export const DECREE_TYPES = {
  en: {
    id: 'en',
    label: '恩',
    fullName: '恩旨',
    imageKey: 'decree_en',
    color: '#6b8a7a',
    shortDesc: '替某人办一件体面事，需耗私库银两，涨其好感与储望。',
  },
  chong: {
    id: 'chong',
    label: '宠',
    fullName: '宠旨',
    imageKey: 'decree_chong',
    color: '#b88b4a',
    shortDesc: '传召某人私会夜谈，涨宫人耳目，可探深宫秘辛。',
  },
  fa: {
    id: 'fa',
    label: '罚',
    fullName: '罚旨',
    imageKey: 'decree_fa',
    color: '#a8382b',
    shortDesc: '令某人当众失势或受责，削其储望与好感，涨朝臣忌惮。',
  },
  qian: {
    id: 'qian',
    label: '遣',
    fullName: '遣旨',
    imageKey: 'decree_qian',
    color: '#495867',
    shortDesc: '命某人离京办差，短期内无法赴宴，骤改朝局平衡。',
  },
};

export const DECREE_DECK_TEMPLATES = [
  {
    templateId: 'en_copper_1',
    type: 'en',
    grade: 'copper',
    title: '赏赐灯节绸缎',
    flavor: '「圣上病中，宫里莫太凄清。挑个体面人，替哀家赏两匹云锦。」',
    silverCost: 10,
  },
  {
    templateId: 'en_silver_1',
    type: 'en',
    grade: 'silver',
    title: '特赐御膳参汤',
    flavor: '「前朝后宫都看着呢，把这盅老山参送去，显出慈宁宫的厚道。」',
    silverCost: 14,
  },
  {
    templateId: 'en_gold_1',
    type: 'en',
    grade: 'gold',
    title: '替皇子设宴压惊',
    flavor: '「哪位皇子近日受了委屈，你替哀家摆一桌体面酒，记在你私账上。」',
    silverCost: 18,
  },
  {
    templateId: 'chong_copper_1',
    type: 'chong',
    grade: 'copper',
    title: '夜召问话',
    flavor: '「挑个嘴严的，入夜请进暖阁说几句体己话，叫外头人瞧见半截灯影。」',
    silverCost: 0,
  },
  {
    templateId: 'chong_silver_1',
    type: 'chong',
    grade: 'silver',
    title: '赐座慈宁偏殿',
    flavor: '「哀家想听听外头的新鲜风声。你去约一位有分量的人，单独叙话。」',
    silverCost: 0,
  },
  {
    templateId: 'chong_gold_1',
    type: 'chong',
    grade: 'gold',
    title: '皇子密诏夜谈',
    flavor: '「五位皇子里，今夜总得有一个人觉得自己是哀家选中的。」',
    silverCost: 0,
  },
  {
    templateId: 'fa_copper_1',
    type: 'fa',
    grade: 'copper',
    title: '申饬失仪',
    flavor: '「规矩松了，人就敢起心思。挑个不长眼的，当众罚跪半个时辰。」',
    silverCost: 0,
  },
  {
    templateId: 'fa_silver_1',
    type: 'fa',
    grade: 'silver',
    title: '削俸夺印',
    flavor: '「御史台近日话太多，你寻个由头，替哀家敲打敲打有品级的人。」',
    silverCost: 0,
  },
  {
    templateId: 'fa_gold_1',
    type: 'fa',
    grade: 'gold',
    title: '当朝训诫皇子',
    flavor: '「圣上还未闭眼，就有人按捺不住了。挑一位皇子，把他的气焰按下去。」',
    silverCost: 0,
  },
  {
    templateId: 'qian_silver_1',
    type: 'qian',
    grade: 'silver',
    title: '遣赴皇陵祭扫',
    flavor: '「京城太挤，派一个银品以上的人连夜去皇陵守三日灵。」',
    silverCost: 4,
  },
  {
    templateId: 'qian_gold_1',
    type: 'qian',
    grade: 'gold',
    title: '敕令皇子出京督办',
    flavor: '「离了京城，耳目便短了半截。挑一位皇子，打发他去外头办差两夜。」',
    silverCost: 6,
  },
  {
    templateId: 'en_gold_2',
    type: 'en',
    grade: 'gold',
    title: '赐予先帝旧砚',
    flavor: '「这方端砚摆在库里落灰，你替哀家送给一位皇子，看谁敢接。」',
    silverCost: 16,
  },
  {
    templateId: 'fa_gold_2',
    type: 'fa',
    grade: 'gold',
    title: '禁足思过',
    flavor: '「风言风语传进慈宁宫了。必须有一位皇子替今夜的事担责。」',
    silverCost: 0,
  },
  {
    templateId: 'chong_gold_2',
    type: 'chong',
    grade: 'gold',
    title: '烛下赐茶',
    flavor: '「叫人把新贡的龙团茶泡上，请一位皇子来，试试他的口风。」',
    silverCost: 0,
  },
];

// 生成洗牌后的本局懿旨牌堆（保证前两夜有铜/银缓冲，中后期金旨渐多，且每局顺序随机）
export function buildShuffledDecreeDeck() {
  const earlyPool = DECREE_DECK_TEMPLATES.filter((d) => d.grade !== 'gold');
  const goldPool = DECREE_DECK_TEMPLATES.filter((d) => d.grade === 'gold');

  const shuffle = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const sEarly = shuffle(earlyPool);
  const sGold = shuffle(goldPool);

  // 第1夜固定抽铜或银，之后混合金旨，确保至少10张（含换旨余量）
  const deck = [
    sEarly[0],
    ...shuffle([sEarly[1], sEarly[2], sGold[0], sGold[1]]),
    ...shuffle([sEarly[3], sGold[2], sGold[3], sGold[4], sGold[5], ...sEarly.slice(4)]),
  ];

  return deck.map((tpl, idx) => ({
    ...tpl,
    uid: `${tpl.templateId}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
  }));
}
