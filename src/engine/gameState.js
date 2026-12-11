// 核心游戏引擎：状态管理、数值平衡、世界记忆、懿旨流转、存档与前世记忆

import { PRINCES, COURT_FIGURES, canTargetFulfillDecree, getPrinceById } from '../data/princes';
import { buildShuffledDecreeDeck, DECREE_TYPES } from '../data/decrees';
import { DAYTIME_EVENTS } from '../data/events';
import { evaluateSeventhNightEnding, STAT_COLLAPSE_REASONS } from '../data/endings';

export const SAVE_KEY = 'decree_banquet_save_v1';
export const META_KEY = 'decree_banquet_meta_v1';

export const STAT_META = [
  { key: 'trust', label: '太后信任', short: '太后' },
  { key: 'dread', label: '朝臣忌惮', short: '朝臣' },
  { key: 'eyes', label: '宫人耳目', short: '耳目' },
  { key: 'silver', label: '私库银两', short: '私库' },
];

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
    return JSON.parse(raw);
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

// 创建全新一局（随机初始数值 + 随机懿旨顺序 + 应用已选前世记忆）
export function createNewGame(selectedPastLife = null) {
  const deck = buildShuffledDecreeDeck();
  const minBase = selectedPastLife === 'pl_lamp_oil' ? 46 : 40;
  const stats = {
    trust: randRange(minBase, 58),
    dread: randRange(minBase, 56),
    eyes: randRange(minBase, 56),
    silver: randRange(minBase, 58),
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
      favor: clampPrinceVal(p.initialFavor + randRange(-4, 4) + favorBoost),
      ambition: clampPrinceVal(p.initialAmbition + randRange(-4, 4)),
      softSpotKnown: revealedByPastLife,
      awayUntilNight: 0, // > current night 则不在京城
    };
  });

  const initialState = {
    started: true,
    night: 1,
    phase: 'dusk', // 'dusk' | 'day' | 'banquet' | 'ending'
    stats,
    princes,
    disappointments: 0,
    ivoryUsed: false, // 前世记忆《象牙宫牌》是否已抵消过一次过期
    deck,
    activeDecrees: [], // 最多同时压2道
    completedDecrees: [],
    pendingDecree: null, // 黄昏刚拆开或待拆开的懿旨
    duskUnsealed: false,
    swapLeft: 1, // 每局1次换旨
    rewindsLeft: selectedPastLife === 'pl_vermilion_brush' ? 3 : 2, // 每局2次（秘结局前世3次）回溯
    duskSnapshot: null, // 当夜黄昏快照，用于回溯
    actionsLeft: 2, // 白天行动次数（永远不够用）
    usedEventIds: [],
    nightEvents: [], // 今夜白天刷出的可触发事件
    crisisResolved: false, // 第三夜「北境告急」是否已处理
    banquet: null, // 当前夜宴状态
    memories: [], // 世界记忆与传话网络
    logs: [
      {
        night: 1,
        text: '老皇帝病重弥留，太医密报最多只剩七夜。慈宁宫灯火通明，你整理衣襟，走入这场七夜棋局。',
      },
    ],
    lastFeedback: null,
    selectedPastLife,
    ending: null, // { endingId, reason, winnerPrinceId }
  };

  return prepareDusk(initialState);
}

// 抽取今夜黄昏待拆懿旨
export function prepareDusk(state) {
  const next = structuredClone(state);
  next.phase = 'dusk';
  next.duskUnsealed = false;
  next.banquet = null;
  next.actionsLeft = 2;

  // 若牌堆耗尽则补洗
  if (!next.deck.length) {
    next.deck = buildShuffledDecreeDeck();
  }
  const drawn = next.deck.shift();
  next.pendingDecree = {
    ...drawn,
    issuedNight: next.night,
    dueNight: Math.min(7, next.night + 1), // 限两夜内办成（第7夜须当夜办成）
  };

  // 保存当夜黄昏快照（供「回溯到当夜黄昏」使用）
  next.duskSnapshot = null;
  next.duskSnapshot = structuredClone({
    night: next.night,
    phase: 'dusk',
    stats: next.stats,
    princes: next.princes,
    disappointments: next.disappointments,
    ivoryUsed: next.ivoryUsed,
    deck: next.deck,
    activeDecrees: next.activeDecrees,
    completedDecrees: next.completedDecrees,
    pendingDecree: next.pendingDecree,
    duskUnsealed: false,
    swapLeft: next.swapLeft,
    actionsLeft: 2,
    usedEventIds: next.usedEventIds,
    nightEvents: [],
    crisisResolved: next.crisisResolved,
    memories: next.memories,
    logs: next.logs,
  });

  return next;
}

// 应用数值变化 + 检查前世缓和 + 检查 0 / 100 崩盘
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

  // 检查是否触及 0 或 100
  for (const key of ['trust', 'dread', 'eyes', 'silver']) {
    if (next.stats[key] <= 0) {
      next.phase = 'ending';
      next.ending = {
        endingId: 'end_collapse_zero',
        reason: STAT_COLLAPSE_REASONS[`${key}_0`],
        winnerPrinceId: null,
      };
      return next;
    }
    if (next.stats[key] >= 100) {
      next.phase = 'ending';
      next.ending = {
        endingId: 'end_collapse_hundred',
        reason: STAT_COLLAPSE_REASONS[`${key}_100`],
        winnerPrinceId: null,
      };
      return next;
    }
  }

  return next;
}

// 写入世界记忆（并自动记录传话）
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

// 黄昏：拆开懿旨并进入白昼（若手上已压2道，最旧一道被迫退回计一次失望）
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
    if (next.disappointments >= 3) {
      next.phase = 'ending';
      next.ending = {
        endingId: 'end_three_disappointments',
        reason: '累计三道太后懿旨未办成，慈宁宫收回了你的象牙宫牌。',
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

// 黄昏：换旨（每局一次，有代价：太后信任 -12，宫人耳目 +8）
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

// 回溯到当夜黄昏（每局两次，保留回溯次数扣减）
export function rewindToCurrentDusk(state) {
  if (state.rewindsLeft <= 0 || !state.duskSnapshot) return state;
  const restored = structuredClone(state.duskSnapshot);
  const newState = {
    ...restored,
    started: true,
    rewindsLeft: state.rewindsLeft - 1,
    duskSnapshot: structuredClone(state.duskSnapshot),
    selectedPastLife: state.selectedPastLife,
    banquet: null,
    ending: null,
    lastFeedback: `时光倒流，你回到了第${restored.night}夜黄昏拆旨之前（剩余回溯 ${state.rewindsLeft - 1} 次）。`,
  };
  return newState;
}

// 进入白昼：抽取今夜可触发的 3 个宫廷事件
export function enterDaytime(state) {
  const next = structuredClone(state);
  next.phase = 'day';
  next.actionsLeft = 2;

  const eligible = DAYTIME_EVENTS.filter((evt) => {
    if (next.night < evt.minNight || next.night > evt.maxNight) return false;
    if (next.usedEventIds.includes(evt.id)) return false;
    if (evt.requirePresent) {
      const pState = next.princes[evt.requirePresent];
      if (!pState || pState.awayUntilNight > next.night) return false;
    }
    return true;
  });

  // 随机挑出 3 个事件（保证时间永远不够用）
  const shuffled = [...eligible].sort(() => Math.random() - 0.5);
  next.nightEvents = shuffled.slice(0, 3).map((e) => e.id);
  return next;
}

// 办理一道懿旨（消耗 1 次白昼行动）
export function fulfillDecree(state, decreeUid, targetId) {
  let next = structuredClone(state);
  const idx = next.activeDecrees.findIndex((d) => d.uid === decreeUid);
  if (idx === -1) return next;
  const decree = next.activeDecrees[idx];

  const princeMeta = getPrinceById(targetId);
  const courtMeta = COURT_FIGURES.find((c) => c.id === targetId);
  const targetMeta = princeMeta || courtMeta;
  if (!targetMeta) return next;

  if (!canTargetFulfillDecree(targetMeta.grade, decree.grade)) {
    next.lastFeedback = '办理对象品级不足，无法承接此懿旨！';
    return next;
  }

  // 若是皇子且正在离京
  if (princeMeta && next.princes[targetId].awayUntilNight > next.night) {
    next.lastFeedback = `${princeMeta.name}尚在京外，无法对其办旨。`;
    return next;
  }

  const isHalfSilver = next.selectedPastLife === 'pl_double_ledger' && decree.type === 'en';
  const silverCost = isHalfSilver ? Math.ceil((decree.silverCost || 0) / 2) : decree.silverCost || 0;

  let statDeltas = { trust: +6, dread: 0, eyes: 0, silver: -silverCost };
  let feedbackParts = [`已对${princeMeta ? princeMeta.rank + princeMeta.name : targetMeta.rank + targetMeta.name}办成「${decree.title}」`];
  let memoryPayload = null;

  if (decree.type === 'en') {
    statDeltas.eyes += 4;
    if (princeMeta) {
      next.princes[targetId].favor = clampPrinceVal(next.princes[targetId].favor + 12);
      next.princes[targetId].ambition = clampPrinceVal(next.princes[targetId].ambition + 10);
      // 帮一个皇子，必得罪其政敌！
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
      feedbackParts.push(`${princeMeta.name}好感+12、储望+10，其政敌已暗生怨怼`);
    } else {
      statDeltas.dread -= 4;
      feedbackParts.push('以朝臣搪塞恩旨，稳住了朝堂风评');
    }
  } else if (decree.type === 'chong') {
    statDeltas.eyes += 9;
    statDeltas.trust += 4;
    if (princeMeta) {
      next.princes[targetId].favor = clampPrinceVal(next.princes[targetId].favor + 9);
      next.princes[targetId].ambition = clampPrinceVal(next.princes[targetId].ambition + 6);
      // 宠旨夜谈有机会顺带套出软肋线索
      if (!next.princes[targetId].softSpotKnown) {
        next.princes[targetId].softSpotKnown = true;
        feedbackParts.push(`私会间你探得了${princeMeta.name}的软肋！`);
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
      feedbackParts.push('传召宫廷近臣问话，宫人耳目大涨');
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
      feedbackParts.push(`${princeMeta.name}好感-14、储望-12，满朝震动`);
    } else {
      statDeltas.dread += 4;
      feedbackParts.push('拿朝臣立威，未直接得罪诸位皇子');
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
      feedbackParts.push(`${princeMeta.name}已被遣离京城两夜`);
    } else {
      feedbackParts.push(`${targetMeta.name}已奉命离京办差`);
    }
  }

  next.activeDecrees.splice(idx, 1);
  next.completedDecrees.push({ ...decree, targetId, completedNight: next.night });
  next.actionsLeft = Math.max(0, next.actionsLeft - 1);

  if (memoryPayload) {
    next = addWorldMemory(next, memoryPayload);
  }
  next = applyStatDeltas(next, statDeltas);
  const summaryLine = feedbackParts.join('；') + '。';
  next.logs.push({ night: next.night, text: summaryLine });
  next.lastFeedback = summaryLine;

  return next;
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

// 解决白昼宫廷事件（消耗 1 次行动）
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

// 结束当夜夜宴，结算过期懿旨并推进到下一夜（或第七夜终局）
export function finishNightAndAdvance(state) {
  let next = structuredClone(state);
  next.banquet = null;

  // 检查今夜是否有到期未办成的懿旨
  const expired = next.activeDecrees.filter((d) => d.dueNight <= next.night);
  const remaining = next.activeDecrees.filter((d) => d.dueNight > next.night);
  next.activeDecrees = remaining;

  let expiredAlert = null;
  for (const dec of expired) {
    if (next.selectedPastLife === 'pl_ivory_token' && !next.ivoryUsed) {
      next.ivoryUsed = true;
      next = applyStatDeltas(next, { trust: -10 });
      expiredAlert = `懿旨「${dec.title}」过期未办，幸赖前世《象牙宫牌》免记失望（太后信任 -10）。`;
      next.logs.push({ night: next.night, text: expiredAlert });
      if (next.phase === 'ending') return next;
    } else {
      next.disappointments += 1;
      expiredAlert = `懿旨「${dec.title}」过期未办！太后记你一道「失望」（${next.disappointments}/3）。`;
      next.logs.push({ night: next.night, text: expiredAlert });
      next = applyStatDeltas(next, { trust: -6 });
      if (next.phase === 'ending') return next;
      if (next.disappointments >= 3) {
        next.phase = 'ending';
        next.ending = {
          endingId: 'end_three_disappointments',
          reason: '累计三道太后懿旨过期未办，慈宁宫收回了你的象牙宫牌。',
          winnerPrinceId: null,
        };
        return next;
      }
    }
  }

  // 若已过第七夜 -> 判定最终结局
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

  // 推进至下一夜黄昏
  next.night += 1;
  next = prepareDusk(next);
  if (expiredAlert) {
    next.lastFeedback = expiredAlert;
  }
  return next;
}
