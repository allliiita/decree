// 画面模式资源清单（支持 .webp 与 .png 自动探测，所有图片均为 2:3 竖版 1024x1536）

export const SCENE_BACKGROUNDS = {
  cover: {
    id: 'cover',
    label: '大胤夜宫',
    baseName: 'cover',
    gradient:
      'radial-gradient(ellipse 80% 45% at 50% 18%, rgba(168, 56, 43, 0.22), transparent 65%), radial-gradient(circle at 20% 80%, rgba(73, 88, 103, 0.24), transparent 55%), linear-gradient(180deg, #161210 0%, #0d0b0a 100%)',
  },
  cining: {
    id: 'cining',
    label: '慈宁宫佛堂',
    baseName: 'bg_cining',
    gradient:
      'radial-gradient(ellipse 75% 40% at 50% 12%, rgba(178, 134, 76, 0.16), transparent 65%), linear-gradient(180deg, #1b1512 0%, #100d0b 100%)',
  },
  xiyuan: {
    id: 'xiyuan',
    label: '西苑暖阁',
    baseName: 'bg_xiyuan',
    gradient:
      'radial-gradient(circle at 72% 24%, rgba(143, 74, 60, 0.26), transparent 58%), linear-gradient(180deg, #191311 0%, #0f0c0b 100%)',
  },
  hubu: {
    id: 'hubu',
    label: '户部值房',
    baseName: 'bg_hubu',
    gradient:
      'radial-gradient(circle at 65% 20%, rgba(154, 115, 64, 0.22), transparent 58%), linear-gradient(180deg, #191611 0%, #0f0d0a 100%)',
  },
  garden: {
    id: 'garden',
    label: '御花园',
    baseName: 'bg_garden',
    gradient:
      'radial-gradient(circle at 40% 20%, rgba(122, 92, 115, 0.25), transparent 60%), linear-gradient(180deg, #181317 0%, #0e0b0d 100%)',
  },
  road: {
    id: 'road',
    label: '宫道夜色',
    baseName: 'bg_road',
    gradient:
      'radial-gradient(circle at 50% 15%, rgba(83, 102, 119, 0.24), transparent 62%), linear-gradient(180deg, #131518 0%, #0b0c0e 100%)',
  },
  camp: {
    id: 'camp',
    label: '北境军帐',
    baseName: 'bg_camp',
    gradient:
      'radial-gradient(circle at 50% 18%, rgba(178, 60, 46, 0.28), transparent 60%), linear-gradient(180deg, #1d1210 0%, #0e0a09 100%)',
  },
  shanggong: {
    id: 'shanggong',
    label: '尚宫局居所',
    baseName: 'bg_shanggong',
    gradient:
      'radial-gradient(circle at 50% 22%, rgba(93, 122, 111, 0.22), transparent 60%), linear-gradient(180deg, #141716 0%, #0c0e0d 100%)',
  },
  qianqing: {
    id: 'qianqing',
    label: '乾清宫前',
    baseName: 'bg_qianqing',
    gradient:
      'radial-gradient(circle at 50% 16%, rgba(120, 96, 82, 0.24), transparent 60%), linear-gradient(180deg, #171414 0%, #0b0a0a 100%)',
  },
  // 黑帮世界 5 处场景（缺图时使用对应港风暗夜氛围渐变）
  scene_club: {
    id: 'scene_club',
    label: '夜总会包厢',
    baseName: 'bg_club',
    gradient:
      'radial-gradient(ellipse 75% 45% at 50% 18%, rgba(168, 46, 54, 0.28), transparent 65%), linear-gradient(180deg, #1a1012 0%, #0b090a 100%)',
  },
  scene_dock: {
    id: 'scene_dock',
    label: '旧码头',
    baseName: 'bg_dock',
    gradient:
      'radial-gradient(circle at 35% 22%, rgba(62, 92, 114, 0.3), transparent 60%), linear-gradient(180deg, #0f161c 0%, #090c0f 100%)',
  },
  scene_mansion: {
    id: 'scene_mansion',
    label: '老宅佛堂',
    baseName: 'bg_mansion',
    gradient:
      'radial-gradient(ellipse 70% 42% at 50% 16%, rgba(166, 124, 70, 0.22), transparent 65%), linear-gradient(180deg, #1a1510 0%, #0d0b09 100%)',
  },
  scene_car: {
    id: 'scene_car',
    label: '雨夜车内',
    baseName: 'bg_car',
    gradient:
      'radial-gradient(circle at 68% 24%, rgba(76, 98, 120, 0.26), transparent 58%), linear-gradient(180deg, #111418 0%, #090b0d 100%)',
  },
  scene_alley: {
    id: 'scene_alley',
    label: '霓虹后巷',
    baseName: 'bg_alley',
    gradient:
      'radial-gradient(circle at 30% 20%, rgba(154, 52, 68, 0.28), transparent 55%), radial-gradient(circle at 80% 75%, rgba(56, 96, 112, 0.22), transparent 55%), linear-gradient(180deg, #151014 0%, #0a090b 100%)',
  },
};

// 五位皇子夜宴与专属场景映射到 8 张场景图
export const PRINCE_SCENE_MAP = {
  xiao_lin: 'xiyuan',     // 西苑暖阁
  xiao_heng: 'road',      // 宫道夜色 / 礼部清谈
  xiao_jue: 'hubu',       // 户部值房
  xiao_che: 'garden',     // 御花园 / 残梅冷夜
  xiao_yan: 'garden',     // 御花园 / 海棠偏院
};

// 白昼事件映射到 8 张场景图
export const EVENT_SCENE_MAP = {
  evt_jue_ledger: 'hubu',
  evt_lin_roster: 'xiyuan',
  evt_heng_washing: 'road',
  evt_che_cinnabar: 'garden',
  evt_yan_will: 'qianqing',
  evt_palace_rhyme: 'road',
  evt_empress_tea: 'cining',
  evt_pawn_jade: 'shanggong',
  evt_emperor_soup: 'qianqing',
  evt_final_eve: 'qianqing',
};

// 角色 ID -> 文件名前缀映射（同时支持宫廷与黑帮两套世界）
export const CHARACTER_FILE_PREFIX = {
  xiao_lin: 'p1_xiaolin',
  xiao_heng: 'p2_xiaoheng',
  xiao_jue: 'p3_xiaojue',
  xiao_che: 'p4_xiaoche',
  xiao_yan: 'p5_xiaoyan',
  empress: 'taihou',
  char_1: 'g1_heir',
  char_2: 'g2_ex',
  char_3: 'g3_driver',
  char_4: 'g4_henchman',
  char_5: 'g5_mother',
};

export const CHARACTER_LABELS = {
  xiao_lin: '大皇子 · 萧凛',
  xiao_heng: '二皇子 · 萧珩',
  xiao_jue: '三皇子 · 萧珏',
  xiao_che: '四皇子 · 萧澈',
  xiao_yan: '五皇子 · 萧晏',
  empress: '太后',
};

export const EXPRESSION_LABELS = {
  calm: '平静',
  angry: '动怒',
  tender: '动情',
};

export function getSceneBg(sceneId) {
  return SCENE_BACKGROUNDS[sceneId] || SCENE_BACKGROUNDS.scene_alley || SCENE_BACKGROUNDS.road;
}

// 场景/卡面图片候选路径（同时支持 .webp 和 .png）
export function getImageCandidates(baseName) {
  if (!baseName) return [];
  return [`/images/${baseName}.webp`, `/images/${baseName}.png`];
}

// 角色立绘候选路径：先尝试表情图 (.webp/.png)，缺失时自动退回平静图 (.webp/.png)
export function getPortraitCandidates(charId, expression = 'calm') {
  const prefix = CHARACTER_FILE_PREFIX[charId] || charId;
  if (!prefix) return [];

  const expr = expression === 'moved' ? 'tender' : expression;
  const suffix = expr === 'angry' ? '_angry' : expr === 'tender' ? '_tender' : '';

  const list = [];
  if (suffix) {
    list.push(`/images/${prefix}${suffix}.webp`, `/images/${prefix}${suffix}.png`);
  }
  list.push(`/images/${prefix}.webp`, `/images/${prefix}.png`);
  return list;
}
