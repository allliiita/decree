// 办懿旨 2~3 拍交互短场景：选人后必须演一场戏，带选择、不确定成败与当场代价

import { getPrinceById, COURT_FIGURES, GRADE_ORDER } from './princes';
import { DECREE_TYPES } from './decrees';
import { PRINCE_SCENE_MAP } from './visualAssets';

export function buildDecreeScene(decree, targetId, state) {
  const prince = getPrinceById(targetId);
  const court = COURT_FIGURES.find((c) => c.id === targetId);
  const targetName = prince ? `${prince.rank}${prince.name}` : `${court.rank}${court.name}`;
  const sceneId = prince ? PRINCE_SCENE_MAP[prince.id] || 'road' : 'road';
  const typeMeta = DECREE_TYPES[decree.type];

  const openings = {
    en: prince
      ? `你捧着太后「${decree.title}」的礼匣踏入${targetName}门前。内侍垂首通报，廊下已有两双暗处眼睛盯着你袖口的封蜡。`
      : `你将太后「${decree.title}」的赏赐送到${targetName}案前。对方诚惶诚恐接过，却不住拿余光打量你身后的宫人。`,
    chong: prince
      ? `暮色微沉，你持太后「${decree.title}」密谕召见${targetName}。暖阁门扉半掩，烛火把两道影子拉得很长。`
      : `你以「${decree.title}」名义将${targetName}请进偏阁问话。窗外宫道静得反常，连风声都像藏着耳朵。`,
    fa: prince
      ? `你捧着太后「${decree.title}」朱批步入正厅，${targetName}脸色骤沉。周围侍从屏息噤声，气氛一触即发。`
      : `你当众宣读太后「${decree.title}」，${targetName}双膝一软跪在青砖上，满厅官员齐刷刷垂下眼睑。`,
    qian: prince
      ? `你携「${decree.title}」驿马令箭来到${targetName}面前，命其连夜离京。对方盯着令箭冷笑一声，并未立刻接旨。`
      : `你传太后「${decree.title}」命${targetName}即刻离京办差。对方神色仓皇，急着想在临行前递出一封信。`,
  };

  const approaches = [
    {
      id: 'formal',
      label: '按宫规仪仗正大光明地办',
      hint: '成功率稳妥，但动静大，极易被政敌府上的人看见。',
      successMod: +12,
      spotMod: +22,
    },
    {
      id: 'covert',
      label: '撤退左右，压低声势暗中办妥',
      hint: '不易走漏风声，但若对方好感不足或耳目过低，容易被拒而办砸。',
      successMod: -6,
      spotMod: -22,
    },
    {
      id: 'pressure',
      label: '借太后威仪施压，再顺手加一分私话',
      hint: '高收益高风险：信任高时极易压服，否则反噬更重。',
      successMod: state.stats.trust >= 55 ? +16 : -14,
      spotMod: +8,
    },
  ];

  return {
    decreeUid: decree.uid,
    decree,
    targetId,
    targetName,
    isPrince: Boolean(prince),
    charId: prince ? prince.id : 'empress',
    sceneId,
    title: `${typeMeta.fullName} · ${decree.title}`,
    openingText: openings[decree.type] || openings.en,
    approaches,
    resolved: null, // { outcomeType: 'success'|'spotted'|'failed', narrative, witnessNote }
  };
}

// 判定办旨成败（受对象品级、好感、玩家四维、与所选手法共同影响）
export function rollDecreeOutcome(decree, targetId, approachId, state) {
  const prince = getPrinceById(targetId);
  const court = COURT_FIGURES.find((c) => c.id === targetId);
  const targetGrade = prince ? prince.grade : court?.grade || 'copper';
  const gradeDiff = (GRADE_ORDER[targetGrade] || 1) - (GRADE_ORDER[decree.grade] || 1);
  const favor = prince ? state.princes[targetId]?.favor ?? 50 : 60;

  // 基础成功率：铜/银对象较稳，金品皇子难度更高；好感高、信任高加分
  let successChance = 68 + gradeDiff * 10 + (favor - 45) * 0.45 + (state.stats.trust - 50) * 0.35;
  if (decree.type === 'fa' || decree.type === 'qian') {
    successChance += (state.stats.dread - 45) * 0.4;
  }
  if (decree.type === 'en' && state.stats.silver < (decree.silverCost || 10)) {
    successChance -= 25;
  }

  let spotChance = 32 + (state.stats.eyes - 45) * 0.65;
  if (prince) spotChance += 12;

  if (approachId === 'formal') {
    successChance += 14;
    spotChance += 24;
  } else if (approachId === 'covert') {
    successChance -= 8;
    spotChance -= 24;
  } else if (approachId === 'pressure') {
    successChance += state.stats.trust >= 55 ? 16 : -14;
    spotChance += 10;
  }

  const roll = Math.random() * 100;
  const clampedSuccess = Math.max(22, Math.min(94, successChance));

  if (roll > clampedSuccess) {
    return 'failed';
  }

  const spotRoll = Math.random() * 100;
  const clampedSpot = Math.max(10, Math.min(85, spotChance));
  if (spotRoll < clampedSpot) {
    return 'spotted';
  }
  return 'success';
}
