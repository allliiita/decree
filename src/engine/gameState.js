// 核心游戏引擎：状态管理、数值平衡、世界记忆、懿旨演戏结算、黎明结算、存档与前世记忆

import { PRINCES, COURT_FIGURES, canTargetFulfillDecree, getPrinceById } from '../data/princes';
import { buildShuffledDecreeDeck, DECREE_TYPES } from '../data/decrees';
import { DAYTIME_EVENTS } from '../data/events';
import { evaluateSeventhNightEnding, STAT_COLLAPSE_REASONS } from '../data/endings';
import { rollDecreeOutcome } from '../data/decreeScenes';

export const SAVE_KEY = 'decree_banquet_save_v1';
export const META_KEY = 'decree_banquet_meta_v1';
export const VIEW_MODE_KEY = 'decree_banquet_view_mode_v1';

export const STAT_META = [
  { key: 'trust', label: '太后信任', short: '太后' },
  { key: 'dread', label: '朝臣忌惮', short: '朝臣' },
  { key: 'eyes', label: '宫人耳目', short: '耳目' },
  { key: 'silver', label: '私库银两', short: '私库' },
];

export function loadViewMode() {
  try {
    const val = localStorage.getItem(VIEW_MODE_KEY);
    return val === 'text' ? 'text' : 'visual';
  } catch {
    return 'visual';
  }
}

export function saveViewMode(mode) {
  localStorage.setItem(VIEW_MODE_KEY, mode === 'text' ? 'text' : 'visual');
}

export function loadMeta() {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return { unlockedEndings: [], runCount: 0, selectedPastLife: null };
    const parsed = JSON.parse(raw);
    return {
      unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
      runCount: parsed.runCount || 0,
      selectedPastLife: parsed.selectedPastLife || null,
    };
  } catch {
    return { unlockedEndings: [], runCount: 0, selectedPastLife: null };
  }
}

export function saveMeta(meta) {
  localStorage.setItem(META_KEY, JSON.stringify(meta));
}

export function saveGameState(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function loadGameState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.prologueDone === undefined) {
      parsed.prologueDone = parsed.night > 1 || parsed.phase !== 'dusk';
    }
    if (parsed && !parsed.difficulty) {
      parsed.difficulty = 'story';
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearGameState() {
  localStorage.removeItem(SAVE_KEY);
}

function randRange(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function clampStat(val) {
  return Math.max(0, Math.min(100, Math.round(val)));
}

function clampPrinceVal(val) {
  return Math.max(0, Math.min(100, Math.round(val)));
}

// 对比前后状态，生成用于浮字提示与顶部数值条跳动的差异列表
export function computeDeltaBadges(before, after) {
  if (!before || !after) return [];
  const badges = [];
  for (const s of STAT_META) {
    const diff = (after.stats?.[s.key] ?? 0) - (before.stats?.[s.key] ?? 0);
    if (diff !== 0) {
      badges.push({
        id: `${s.key}_${Date.now()}_${Math.random()}`,
        statKey: s.key,
        label: `${s.label} ${diff > 0 ? `+${diff}` : diff}`,
        positive: diff > 0,
      });
    }
  }
  for (const p of PRINCES) {
    const fDiff = (after.princes?.[p.id]?.favor ?? 0) - (before.princes?.[p.id]?.favor ?? 0);
    const aDiff = (after.princes?.[p.id]?.ambition ?? 0) - (before.princes?.[p.id]?.ambition ?? 0);
    if (fDiff !== 0) {
      badges.push({
        id: `${p.id}_f_${Date.now()}_${Math.random()}`,
        statKey: null,
        label: `${p.rank}好感 ${fDiff > 0 ? `+${fDiff}` : fDiff}`,
        positive: fDiff > 0,
      });
    }
    if (aDiff !== 0) {
      badges.push({
        id: `${p.id}_a_${Date.now()}_${Math.random()}`,
        statKey: null,
        label: `${p.rank}储望 ${aDiff > 0 ? `+${aDiff}` : aDiff}`,
        positive: aDiff > 0,
      });
    }
  }
  return badges.slice(0, 6);
}

// 创建全新一局（支持「听书」默认难度与「掌印」完整难度；第一夜固定教学剧本）
export function createNewGame(selectedPastLife = null, difficulty = 'story') {
  const deck = buildShuffledDecreeDeck();
  const minBase = selectedPastLife === 'pl_lamp_oil' ? 46 : 42;
  const stats = {
    trust: randRange(minBase, 56),
    dread: randRange(minBase, 54),
    eyes: randRange(minBase, 54),
    silver: randRange(minBase, 56),
  };

  if (selectedPastLife === 'pl_iron_ring') stats.silver = clampStat(stats.silver + 8);
  if (selectedPastLife === 'pl_bamboo_fan') stats.dread = 50;
  if (selectedPastLife === 'pl_torn_edict') stats.trust = clampStat(stats.trust + 6);

  const princes = {};
  PRINCES.forEach((p) => {
    const favorBoost = selectedPastLife === 'pl_cold_wine' ? 6 : 0;
    const revealedByPastLife =
      (selectedPastLife === 'pl_iron_ring' && p.id === 'xiao_lin') ||
      (selectedPastLife === 'pl_bamboo_fan' && p.id === 'xiao_heng') ||
      (selectedPastLife === 'pl_double_ledger' && p.id === 'xiao_jue') ||
      (selectedPastLife === 'pl_bronze_warmer' && p.id === 'xiao_che') ||
      (selectedPastLife === 'pl_torn_edict' && p.id === 'xiao_yan');

    princes[p.id] = {
      id: p.id,
      favor: clampPrinceVal(p.initialFavor + randRange(-3, 3) + favorBoost),
      ambition: clampPrinceVal(p.initialAmbition + randRange(-3, 3)),
      softSpotKnown: revealedByPastLife,
      awayUntilNight: 0,
    };
  });

  const initialState = {
    started: true,
    difficulty: difficulty === 'seal' ? 'seal' : 'story',
    storyRescueUsed: false, // 听书难度：首次触及 0 或 100 时给予一次挽回机会
    prologueDone: false, // 首次进入先播 6 拍倒叙开场钩子
    night: 1,
    phase: 'dusk', // 'dusk' | 'day' | 'banquet' | 'dawn' | 'ending'
    stats,
    nightStartStats: { ...stats },
    nightStartMemoryCount: 0,
    princes,
    disappointments: 0,
    ivoryUsed: false,
    deck,
    activeDecrees: [],
    completedDecrees: [],
    pendingDecree: null,
    duskUnsealed: false,
    swapLeft: 1,
    rewindsLeft: selectedPastLife === 'pl_vermilion_brush' ? 3 : 2,
    duskSnapshot: null,
    actionsLeft: 2,
    usedEventIds: [],
    nightEvents: [],
    crisisResolved: false,
    banquet: null,
    dawnSummary: null,
    memories: [],
    logs: [
      {
        night: 1,
        text: '老皇帝病重弥留，太医密报最多只剩七夜。慈宁宫灯火通明，你整理衣襟，走入这场七夜棋局。',
      },
    ],
    lastFeedback: null,
    selectedPastLife,
    ending: null,
  };

  return prepareDusk(initialState);
}

export function getMaxDisappointments(state) {
  return state?.difficulty === 'story' ? 4 : 3;
}

// 抽取今夜黄昏待拆懿旨（第一夜固定为简单铜品恩旨，不随机）
export function prepareDusk(state) {
  const next = structuredClone(state);
  next.phase = 'dusk';
  next.duskUnsealed = false;
  next.banquet = null;
  next.dawnSummary = null;
  next.actionsLeft = next.night === 1 ? 1 : 2;
  next.nightStartStats = { ...next.stats };
  next.nightStartMemoryCount = next.memories.length;

  if (next.night === 1) {
    next.pendingDecree = {
      templateId: 'en_copper_tutorial',
      uid: `tutorial_en_${Date.now()}`,
      type: 'en',
      grade: 'copper',
      title: '赏赐灯节绸缎',
      flavor: '「圣上病中，宫里莫太凄清。挑个体面人，替哀家赏两匹云锦。」',
      silverCost: 8,
      issuedNight: 1,
      dueNight: 2,
    };
  } else {
    if (!next.deck.length) {
      next.deck = buildShuffledDecreeDeck();
    }
    const drawn = next.deck.shift();
    next.pendingDecree = {
      ...drawn,
      issuedNight: next.night,
      dueNight: Math.min(7, next.night + 1),
    };
  }

  next.duskSnapshot = null;
  next.duskSnapshot = structuredClone({
    night: next.night,
    difficulty: next.difficulty,
    storyRescueUsed: next.storyRescueUsed,
    prologueDone: true,
    phase: 'dusk',
    stats: next.stats,
    nightStartStats: next.nightStartStats,
    nightStartMemoryCount: next.nightStartMemoryCount,
    princes: next.princes,
    disappointments: next.disappointments,
    ivoryUsed: next.ivoryUsed,
    deck: next.deck,
    activeDecrees: next.activeDecrees,
    completedDecrees: next.completedDecrees,
    pendingDecree: next.pendingDecree,
    duskUnsealed: false,
    swapLeft: next.swapLeft,
    actionsLeft: next.actionsLeft,
    usedEventIds: next.usedEventIds,
    nightEvents: [],
    crisisResolved: next.crisisResolved,
    memories: next.memories,
    logs: next.logs,
  });

  return next;
}

// 应用数值变化 + 听书难度首次触极值警告挽回 + 检查 0 / 100 崩盘
export function applyStatDeltas(state, deltas = {}) {
  const next = structuredClone(state);
  const stepBack = next.selectedPastLife === 'pl_step_back';

  for (const key of ['trust', 'dread', 'eyes', 'silver']) {
    if (typeof deltas[key] === 'number' && deltas[key] !== 0) {
      let val = clampStat(next.stats[key] + deltas[key]);
      if (stepBack && val > 0 && val < 100) {
        if (val <= 15) val = Math.min(50, val + 3);
        else if (val >= 85) val = Math.max(50, val - 3);
      }
      next.stats[key] = val;
    }
  }

  for (const key of ['trust', 'dread', 'eyes', 'silver']) {
    const label = STAT_META.find((s) => s.key === key)?.label || key;
    if (next.stats[key] <= 0 || next.stats[key] >= 100) {
      // 听书难度：首次触及 0 或 100 时给予一次警告和挽回机会
      if (next.difficulty === 'story' && !next.storyRescueUsed) {
        next.storyRescueUsed = true;
        const hitLow = next.stats[key] <= 0;
        next.stats[key] = hitLow ? 12 : 88;
        const rescueMsg = `⚠ 险些出事！「${label}」触及极值，幸赖你临机应变勉强拉回至 ${next.stats[key]}（听书难度仅此一次挽回机会，再触极值便会出局）。`;
        next.logs.push({ night: next.night, text: rescueMsg });
        next.lastFeedback = rescueMsg;
        continue;
      }

      const hitLow = next.stats[key] <= 0;
      next.phase = 'ending';
      next.ending = {
        endingId: hitLow ? 'end_collapse_zero' : 'end_collapse_hundred',
        reason: STAT_COLLAPSE_REASONS[`${key}_${hitLow ? '0' : '100'}`],
        winnerPrinceId: null,
      };
      return next;
    }
  }

  return next;
}

// 写入世界记忆
export function addWorldMemory(state, { targetId, summary, rumorTo, rumorText }) {
  if (!summary) return state;
  const next = structuredClone(state);
  next.memories.push({
    id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    night: next.night,
    targetId: targetId || null,
    summary,
    rumorTo: rumorTo || null,
    rumorText: rumorText || null,
  });
  return next;
}

// 黄昏：拆开懿旨并进入白昼
export function unsealPendingDecree(state) {
  let next = structuredClone(state);
  if (!next.pendingDecree) return next;

  next.duskUnsealed = true;
  let overflowMsg = null;

  if (next.activeDecrees.length >= 2) {
    const dropped = next.activeDecrees.shift();
    if (next.selectedPastLife === 'pl_ivory_token' && !next.ivoryUsed) {
      next.ivoryUsed = true;
      next = applyStatDeltas(next, { trust: -10 });
      overflowMsg = `手上已压两道懿旨，旧旨「${dropped.title}」被迫退回。幸赖前世《象牙宫牌》护持，未记失望，仅太后信任 -10。`;
    } else {
      next.disappointments += 1;
      overflowMsg = `手上最多同时压两道懿旨！旧旨「${dropped.title}」逾期退回，太后记你一道「失望」（${next.disappointments}/3）。`;
    }
    next.logs.push({ night: next.night, text: overflowMsg });
    const maxDis = getMaxDisappointments(next);
    if (next.disappointments >= maxDis) {
      next.phase = 'ending';
      next.ending = {
        endingId: 'end_three_disappointments',
        reason: `累计 ${maxDis} 道太后懿旨未办成，慈宁宫收回了你的象牙宫牌。`,
        winnerPrinceId: null,
      };
      return next;
    }
    if (next.phase === 'ending') return next;
  }

  next.activeDecrees.push(next.pendingDecree);
  next.logs.push({
    night: next.night,
    text: `第${next.night}夜黄昏，拆开太后「${DECREE_TYPES[next.pendingDecree.type].fullName}·${next.pendingDecree.title}」。`,
  });
  next.pendingDecree = null;
  next.lastFeedback = overflowMsg;

  return enterDaytime(next);
}

// 黄昏：换旨
export function swapPendingDecree(state) {
  if (state.swapLeft <= 0 || !state.pendingDecree || state.duskUnsealed) return state;
  let next = structuredClone(state);
  next.swapLeft -= 1;
  if (!next.deck.length) next.deck = buildShuffledDecreeDeck();
  const oldTitle = next.pendingDecree.title;
  const drawn = next.deck.shift();
  next.pendingDecree = {
    ...drawn,
    issuedNight: next.night,
    dueNight: Math.min(7, next.night + 1),
  };
  next = applyStatDeltas(next, { trust: -12, eyes: +8 });
  next.logs.push({
    night: next.night,
    text: `你冒死跪请太后收回「${oldTitle}」，换得新旨「${drawn.title}」（太后信任 -12，宫人耳目 +8）。`,
  });
  next.lastFeedback = `已耗尽本局「换旨」机会：新旨为「${drawn.title}」，太后对你微生不悦。`;
  return next;
}

// 回溯到当夜黄昏
export function rewindToCurrentDusk(state) {
  if (state.rewindsLeft <= 0 || !state.duskSnapshot) return state;
  const restored = structuredClone(state.duskSnapshot);
  return {
    ...restored,
    started: true,
    rewindsLeft: state.rewindsLeft - 1,
    duskSnapshot: structuredClone(state.duskSnapshot),
    selectedPastLife: state.selectedPastLife,
    banquet: null,
    dawnSummary: null,
    ending: null,
    lastFeedback: `时光倒流，你回到了第${restored.night}夜黄昏拆旨之前（剩余回溯 ${state.rewindsLeft - 1} 次）。`,
  };
}

// 进入白昼（第一夜为教学夜，不刷杂乱事件，只专注办妥第一道恩旨）
export function enterDaytime(state) {
  const next = structuredClone(state);
  next.phase = 'day';
  next.actionsLeft = next.night === 1 ? 1 : 2;

  if (next.night === 1) {
    next.nightEvents = [];
    return next;
  }

  const eligible = DAYTIME_EVENTS.filter((evt) => {
    if (next.night < evt.minNight || next.night > evt.maxNight) return false;
    if (next.usedEventIds.includes(evt.id)) return false;
    if (evt.requirePresent) {
      const pState = next.princes[evt.requirePresent];
      if (!pState || pState.awayUntilNight > next.night) return false;
    }
    return true;
  });

  const shuffled = [...eligible].sort(() => Math.random() - 0.5);
  next.nightEvents = shuffled.slice(0, 3).map((e) => e.id);
  return next;
}

// 演完办旨短场景并结算（可能：稳妥办成 / 办成但被人看见 / 办砸）
export function resolveDecreeScene(state, decreeUid, targetId, approachId) {
  let next = structuredClone(state);
  const idx = next.activeDecrees.findIndex((d) => d.uid === decreeUid);
  if (idx === -1) return { nextState: next, outcomeType: 'failed', narrative: '未找到该懿旨。', witnessNote: null };
  const decree = next.activeDecrees[idx];

  const princeMeta = getPrinceById(targetId);
  const courtMeta = COURT_FIGURES.find((c) => c.id === targetId);
  const targetMeta = princeMeta || courtMeta;
  if (!targetMeta || !canTargetFulfillDecree(targetMeta.grade, decree.grade)) {
    return { nextState: next, outcomeType: 'failed', narrative: '办理对象品级不足，无法承接此旨。', witnessNote: null };
  }

  const outcomeType = rollDecreeOutcome(decree, targetId, approachId, next);
  const targetDisplay = princeMeta ? `${princeMeta.rank}${princeMeta.name}` : `${targetMeta.rank}${targetMeta.name}`;
  next.actionsLeft = Math.max(0, next.actionsLeft - 1);

  // 情形 1：办砸了（懿旨仍在手，消耗 1 次行动并触发反噬）
  if (outcomeType === 'failed') {
    const failDeltas = { trust: -6, eyes: +6, dread: +4 };
    if (princeMeta) {
      next.princes[targetId].favor = clampPrinceVal(next.princes[targetId].favor - 6);
    }
    next = applyStatDeltas(next, failDeltas);
    const witnessNote = `办旨受挫！${targetDisplay}推托婉拒，「${decree.title}」未能办成，仍在你案头压着。`;
    const narrative = princeMeta
      ? `${targetDisplay}神色微冷，借口身子不适或公务缠身将你挡在门外。这一趟不仅白白耗去半日时辰，慈宁宫那边也已听到风声。`
      : `${targetDisplay}吓得连连告罪，推说力有不逮。你一时没压住场面，这道懿旨只得暂且带回。`;
    next.logs.push({ night: next.night, text: witnessNote });
    next.lastFeedback = witnessNote;
    return { nextState: next, outcomeType: 'failed', narrative, witnessNote };
  }

  // 情形 2 / 3：办成（success 或 spotted）
  const isHalfSilver = next.selectedPastLife === 'pl_double_ledger' && decree.type === 'en';
  const silverCost = isHalfSilver ? Math.ceil((decree.silverCost || 0) / 2) : decree.silverCost || 0;
  let statDeltas = { trust: +6, dread: 0, eyes: 0, silver: -silverCost };
  let memoryPayload = null;
  let witnessNote = null;

  if (decree.type === 'en') {
    statDeltas.eyes += 4;
    if (princeMeta) {
      next.princes[targetId].favor = clampPrinceVal(next.princes[targetId].favor + 12);
      next.princes[targetId].ambition = clampPrinceVal(next.princes[targetId].ambition + 10);
      const conflicts = princeMeta.conflictMap || {};
      const conflictIds = Object.keys(conflicts);
      conflictIds.forEach((rivalId) => {
        const c = conflicts[rivalId];
        next.princes[rivalId].favor = clampPrinceVal(next.princes[rivalId].favor + c.favor);
        next.princes[rivalId].ambition = clampPrinceVal(next.princes[rivalId].ambition + c.ambition);
      });
      const firstRival = conflictIds[0];
      memoryPayload = {
        targetId,
        summary: `你奉太后「恩旨」替${princeMeta.rank}操办了${decree.title}。`,
        rumorTo: firstRival || null,
        rumorText: firstRival ? conflicts[firstRival].rumor : null,
      };
    } else {
      statDeltas.dread -= 4;
    }
  } else if (decree.type === 'chong') {
    statDeltas.eyes += 9;
    statDeltas.trust += 4;
    if (princeMeta) {
      next.princes[targetId].favor = clampPrinceVal(next.princes[targetId].favor + 9);
      next.princes[targetId].ambition = clampPrinceVal(next.princes[targetId].ambition + 6);
      if (!next.princes[targetId].softSpotKnown) {
        next.princes[targetId].softSpotKnown = true;
      }
      const rivalId = princeMeta.rivals[0];
      if (rivalId) {
        next.princes[rivalId].favor = clampPrinceVal(next.princes[rivalId].favor - 6);
        memoryPayload = {
          targetId,
          summary: `你奉「宠旨」召${princeMeta.rank}入暖阁私谈。`,
          rumorTo: rivalId,
          rumorText: `宫人传出风声，说你深夜私召${princeMeta.rank}密谈，疑已暗定储位。`,
        };
      }
    } else {
      statDeltas.eyes += 4;
    }
  } else if (decree.type === 'fa') {
    statDeltas.dread += 10;
    statDeltas.trust += 7;
    if (princeMeta) {
      next.princes[targetId].favor = clampPrinceVal(next.princes[targetId].favor - 14);
      next.princes[targetId].ambition = clampPrinceVal(next.princes[targetId].ambition - 12);
      const rivalId = princeMeta.rivals[0];
      if (rivalId) {
        next.princes[rivalId].favor = clampPrinceVal(next.princes[rivalId].favor + 6);
        next.princes[rivalId].ambition = clampPrinceVal(next.princes[rivalId].ambition + 4);
      }
      memoryPayload = {
        targetId,
        summary: `你奉太后「罚旨」当众责罚了${princeMeta.rank}。`,
        rumorTo: targetId,
        rumorText: `${princeMeta.rank}记恨你借太后罚旨折辱于他，眼神冷若冰霜。`,
      };
    } else {
      statDeltas.dread += 4;
    }
  } else if (decree.type === 'qian') {
    statDeltas.dread += 7;
    statDeltas.trust += 5;
    if (princeMeta) {
      next.princes[targetId].awayUntilNight = next.night + 2;
      next.princes[targetId].favor = clampPrinceVal(next.princes[targetId].favor - 8);
      next.princes[targetId].ambition = clampPrinceVal(next.princes[targetId].ambition - 8);
      memoryPayload = {
        targetId,
        summary: `你奉「遣旨」将${princeMeta.rank}打发出京两夜。`,
        rumorTo: targetId,
        rumorText: `${princeMeta.rank}认定你是故意在争储关头将他支开京城。`,
      };
    }
  }

  // 若「办成了但被人看见」，当场叠加明确目击代价
  if (outcomeType === 'spotted') {
    statDeltas.eyes += 8;
    const rivalId = princeMeta?.rivals?.[0];
    const rivalMeta = rivalId ? getPrinceById(rivalId) : null;
    if (rivalMeta) {
      next.princes[rivalId].favor = clampPrinceVal(next.princes[rivalId].favor - 5);
      witnessNote = `你办成了「${decree.title}」——但${rivalMeta.rank}府上的人在宫门外看见了你的轿撵！（宫人耳目 +8，${rivalMeta.rank}好感 -5）`;
      memoryPayload = {
        targetId,
        summary: `你替${targetDisplay}办成了「${decree.title}」，行踪却在宫门外走漏。`,
        rumorTo: rivalId,
        rumorText: `${rivalMeta.rank}府上的人在宫门外撞见你去寻${targetDisplay}，已将此事记入暗账。`,
      };
    } else {
      witnessNote = `你办成了「${decree.title}」——但茶房小宫女在回廊转角瞧见了全过程，风声很快传开。（宫人耳目 +8）`;
    }
  }

  next.activeDecrees.splice(idx, 1);
  next.completedDecrees.push({ ...decree, targetId, targetDisplay, completedNight: next.night });

  if (memoryPayload) {
    next = addWorldMemory(next, memoryPayload);
  }
  next = applyStatDeltas(next, statDeltas);

  const narrative =
    outcomeType === 'spotted'
      ? `${targetDisplay}最终接下了「${decree.title}」。你松了一口气走出殿门，却瞥见朱红宫墙拐角处，一道熟悉的暗影匆匆隐去。`
      : `进退有度，滴水不漏。${targetDisplay}顺顺当当接下了「${decree.title}」，慈宁宫交办的差事就此了结。`;

  const logLine = witnessNote || `已稳妥对${targetDisplay}办成「${decree.title}」。`;
  next.logs.push({ night: next.night, text: logLine });
  next.lastFeedback = logLine;

  return { nextState: next, outcomeType, narrative, witnessNote };
}

// 解决第三夜固定危机「北境告急」
export function resolveNight3Crisis(state, choice) {
  let next = structuredClone(state);
  next.crisisResolved = true;

  Object.entries(choice.princeDeltas || {}).forEach(([pid, d]) => {
    if (!next.princes[pid]) return;
    if (typeof d.favor === 'number') {
      next.princes[pid].favor = clampPrinceVal(next.princes[pid].favor + d.favor);
    }
    if (typeof d.ambition === 'number') {
      next.princes[pid].ambition = clampPrinceVal(next.princes[pid].ambition + d.ambition);
    }
    if (typeof d.awayUntilNight === 'number') {
      next.princes[pid].awayUntilNight = d.awayUntilNight;
    }
  });

  if (choice.memory) {
    next = addWorldMemory(next, choice.memory);
  }
  next = applyStatDeltas(next, choice.statDeltas || {});
  next.logs.push({ night: next.night, text: `【北境告急】${choice.outcomeText}` });
  next.lastFeedback = choice.outcomeText;
  return next;
}

// 解决白昼宫廷事件
export function resolveDaytimeEvent(state, eventId, choiceIndex) {
  let next = structuredClone(state);
  const evt = DAYTIME_EVENTS.find((e) => e.id === eventId);
  if (!evt) return next;
  const choice = evt.choices[choiceIndex];
  if (!choice) return next;

  next.usedEventIds.push(eventId);
  next.nightEvents = next.nightEvents.filter((id) => id !== eventId);
  next.actionsLeft = Math.max(0, next.actionsLeft - 1);

  Object.entries(choice.princeDeltas || {}).forEach(([pid, d]) => {
    if (!next.princes[pid]) return;
    if (typeof d.favor === 'number') {
      next.princes[pid].favor = clampPrinceVal(next.princes[pid].favor + d.favor);
    }
    if (typeof d.ambition === 'number') {
      next.princes[pid].ambition = clampPrinceVal(next.princes[pid].ambition + d.ambition);
    }
  });

  if (choice.revealSoftSpot && next.princes[choice.revealSoftSpot]) {
    next.princes[choice.revealSoftSpot].softSpotKnown = true;
  }

  if (choice.memory) {
    next = addWorldMemory(next, choice.memory);
  }
  next = applyStatDeltas(next, choice.statDeltas || {});
  next.logs.push({ night: next.night, text: `【${evt.title}】${choice.outcome}` });
  next.lastFeedback = choice.outcome;
  return next;
}

// 结束当夜夜宴 -> 结算「今夜所求」+ 过期懿旨 -> 进入「黎明结算」页（第七夜直入终局）
export function finishNightAndAdvance(state) {
  let next = structuredClone(state);

  // 1. 结算夜宴「今夜所求」成败
  let banquetGoalResult = null;
  if (next.banquet && next.banquet.goal) {
    const { princeId, goal, goalProgress = 0 } = next.banquet;
    const succeeded = goalProgress >= 100;
    const eff = succeeded ? goal.reward : goal.penalty;
    if (eff) {
      if (eff.favor && next.princes[princeId]) {
        next.princes[princeId].favor = clampPrinceVal(next.princes[princeId].favor + eff.favor);
      }
      if (eff.ambition && next.princes[princeId]) {
        next.princes[princeId].ambition = clampPrinceVal(next.princes[princeId].ambition + eff.ambition);
      }
      if (eff.revealSoftSpot && next.princes[princeId]) {
        next.princes[princeId].softSpotKnown = true;
      }
      next = applyStatDeltas(next, eff);
    }
    banquetGoalResult = {
      title: goal.title,
      succeeded,
      progress: Math.min(100, goalProgress),
    };
    next.logs.push({
      night: next.night,
      text: succeeded
        ? `【夜宴所求达成】${goal.title}。`
        : `【夜宴所求未竟】${goal.title}（进度 ${goalProgress}%）。`,
    });
    if (next.phase === 'ending') return next;
  }

  next.banquet = null;

  // 2. 结算过期懿旨
  const expired = next.activeDecrees.filter((d) => d.dueNight <= next.night);
  const remaining = next.activeDecrees.filter((d) => d.dueNight > next.night);
  next.activeDecrees = remaining;

  const expiredTitles = [];
  for (const dec of expired) {
    expiredTitles.push(`${DECREE_TYPES[dec.type].fullName}「${dec.title}」`);
    if (next.selectedPastLife === 'pl_ivory_token' && !next.ivoryUsed) {
      next.ivoryUsed = true;
      next = applyStatDeltas(next, { trust: -10 });
      next.logs.push({
        night: next.night,
        text: `懿旨「${dec.title}」过期未办，幸赖前世《象牙宫牌》免记失望（太后信任 -10）。`,
      });
      if (next.phase === 'ending') return next;
    } else {
      next.disappointments += 1;
      next.logs.push({
        night: next.night,
        text: `懿旨「${dec.title}」过期未办！太后记你一道「失望」（${next.disappointments}/3）。`,
      });
      next = applyStatDeltas(next, { trust: -6 });
      if (next.phase === 'ending') return next;
      const maxDis = getMaxDisappointments(next);
      if (next.disappointments >= maxDis) {
        next.phase = 'ending';
        next.ending = {
          endingId: 'end_three_disappointments',
          reason: `累计 ${maxDis} 道太后懿旨过期未办，慈宁宫收回了你的象牙宫牌。`,
          winnerPrinceId: null,
        };
        return next;
      }
    }
  }

  // 3. 若已过第七夜 -> 判定最终结局
  if (next.night >= 7) {
    const res = evaluateSeventhNightEnding(next);
    next.phase = 'ending';
    next.ending = {
      endingId: res.endingId,
      winnerPrinceId: res.winnerPrinceId,
      reason: '第七夜五更钟响，老皇帝驾崩，大胤新朝尘埃落定。',
    };
    return next;
  }

  // 4. 组装「黎明结算」摘要
  const completedTonight = next.completedDecrees
    .filter((d) => d.completedNight === next.night)
    .map((d) => `${DECREE_TYPES[d.type].fullName}「${d.title}」→ ${d.targetDisplay || ''}`);

  const statDiffs = {};
  for (const s of STAT_META) {
    const startVal = next.nightStartStats?.[s.key] ?? next.stats[s.key];
    statDiffs[s.key] = next.stats[s.key] - startVal;
  }

  const newRumors = next.memories
    .slice(next.nightStartMemoryCount || 0)
    .map((m) => m.rumorText || m.summary)
    .filter(Boolean);

  const cliffhanger =
    next.night === 1
      ? '五更天色微青，你推开暖阁门，发现门缝下塞着一张没有署名的素笺——上头只有一行墨迹未干的小字：「别信慈宁宫里的每一盏灯。明夜见。」'
      : null;

  next.phase = 'dawn';
  next.lastFeedback = null;
  next.dawnSummary = {
    night: next.night,
    completedTonight,
    expiredTitles,
    statDiffs,
    newRumors,
    banquetGoalResult,
    cliffhanger,
  };
  return next;
}

// 从「黎明结算」迈入下一夜黄昏
export function advanceFromDawn(state) {
  const next = structuredClone(state);
  next.night += 1;
  return prepareDusk(next);
}
