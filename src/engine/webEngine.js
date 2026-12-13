/**
 * Gangster 5-Person Ensemble Web Narrative — Pure-JS State & Rule Engine.
 *
 * Consumes the `generatedStory.json` schema without mutating input state.
 * Deterministic rules govern confrontation math, clue drops, relationship ripples,
 * secret reveals, local free-text judging, chapter progression, and Banquet Mode.
 */

// ---------------------------------------------------------------------------
// Constants & Storage Keys
// ---------------------------------------------------------------------------

export const WEB_SAVE_KEY = 'decree_ensemble_web_save_v1';
export const WEB_META_KEY = 'decree_ensemble_web_meta_v1';

/** Ordered 5-step attitude ladder from hostile to devoted. */
export const ATTITUDES = Object.freeze(['恨', '怨', '疏', '亲', '倾心']);

/** Starting confrontation progress mapped from each attitude rung. */
export const ATTITUDE_START_PROGRESS = Object.freeze({
  恨: -20,
  怨: -10,
  疏: 0,
  亲: 10,
  倾心: 20,
});

export const MAX_CONFRONTATION_MOVES = 4;
export const MAX_CHARACTER_MEMORIES = 8;
export const MAX_PENALTIES = 3;

export const SAFE_MOVE_DELTA = 24;
export const TUTORIAL_SAFE_MOVE_DELTA = 28;
export const RISKY_SUCCESS_DELTA = 55;
export const RISKY_FAIL_DELTA = -10;
export const RISKY_SUCCESS_CHANCE = 0.6;
export const DEFAULT_CLUE_BOOST = 48;
export const WRONG_CLUE_PENALTY = -15;

const MIN_PROGRESS = -40;
const MAX_PROGRESS = 100;

// ---------------------------------------------------------------------------
// Internal Helpers
// ---------------------------------------------------------------------------

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, Math.round(Number(val) || 0)));
}

/**
 * Normalizes `story.characters` into an array regardless of whether the JSON
 * stores characters as an Array or an id-keyed Object.
 * @param {object} story
 * @returns {Array<object>}
 */
export function getCharactersList(story) {
  const raw = story?.characters;
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  return Object.entries(raw).map(([id, char]) => ({ id, ...char }));
}

/**
 * Looks up a character's static metadata from `story`.
 * @param {object} story
 * @param {string} charId
 * @returns {object|null}
 */
export function getCharacterMeta(story, charId) {
  if (!charId) return null;
  return getCharactersList(story).find((c) => c.id === charId) || null;
}

/**
 * Looks up a clue's static metadata from `story.clues` (Array or Object).
 * @param {object} story
 * @param {string} clueId
 * @returns {object|null}
 */
export function getClueById(story, clueId) {
  if (!story?.clues || !clueId) return null;
  if (Array.isArray(story.clues)) {
    return story.clues.find((c) => c.id === clueId) || null;
  }
  const entry = story.clues[clueId];
  return entry ? { id: clueId, ...entry } : null;
}

/**
 * Returns the active plot chapter object for the current `state.chapterIndex`.
 * @param {object} state
 * @param {object} story
 * @returns {object|null}
 */
export function getCurrentChapter(state, story) {
  const chapters = story?.chapters;
  if (!Array.isArray(chapters) || chapters.length === 0) return null;
  const idx = clamp(state?.chapterIndex ?? 0, 0, chapters.length - 1);
  return chapters[idx] || null;
}

/**
 * Returns true if the player is currently in the Chapter 1 tutorial.
 * @param {object} state
 * @param {object} story
 * @returns {boolean}
 */
export function isTutorialChapter(state, story) {
  if (state?.mode === 'banquet') return false;
  const chapter = getCurrentChapter(state, story);
  if (chapter && typeof chapter.isTutorial === 'boolean') {
    return chapter.isTutorial;
  }
  return (state?.chapterIndex ?? 0) === 0;
}

/**
 * Appends a memory line to a character's memory ledger, capped at 8 entries.
 * @param {Array<string>} memories
 * @param {string} note
 * @returns {Array<string>}
 */
export function appendMemory(memories, note) {
  const list = Array.isArray(memories) ? [...memories] : [];
  const text = String(note || '').trim();
  if (!text) return list.slice(-MAX_CHARACTER_MEMORIES);
  if (list[list.length - 1] !== text) {
    list.push(text);
  }
  return list.slice(-MAX_CHARACTER_MEMORIES);
}

/**
 * Determines whether a card/decree represents `'harm'` or `'favor'`.
 * @param {object|null} card
 * @returns {'harm'|'favor'}
 */
export function getCardActionKind(card) {
  const raw = String(card?.actionKind || card?.kind || card?.type || '').toLowerCase();
  if (
    raw === 'favor' ||
    raw === 'pamper' ||
    raw === 'protect' ||
    raw === 'reward' ||
    raw === 'help' ||
    raw.includes('恩') ||
    raw.includes('护') ||
    raw.includes('赏') ||
    raw.includes('宠')
  ) {
    return 'favor';
  }
  return 'harm';
}

function normalizeRelation(rel, idx) {
  const from = rel?.from || rel?.source || rel?.a || '';
  const to = rel?.to || rel?.target || rel?.b || '';
  const id = rel?.id || `${from}_${to}_${idx}`;
  const rawType = String(rel?.type || rel?.kind || rel?.relation || '').toLowerCase();
  const label = rel?.label || rel?.title || rel?.name || rel?.type || '隐秘关系';
  return {
    ...rel,
    id,
    from,
    to,
    rawType,
    label,
    secret: Boolean(rel?.secret),
  };
}

function classifyRelation(rel) {
  const haystack = `${rel.rawType} ${rel.label} ${rel.description || ''}`.toLowerCase();
  const isEnemy =
    /enemy|rival|nemesis|hate|vendetta|hostile|feud|betray/.test(haystack) ||
    /仇|敌|恨|对头|死对头|宿敌|情敌|竞争|反目/.test(haystack);
  const isLover =
    /lover|romance|crush|affair|jealous|obsess|spouse|partner|ex_lover/.test(haystack) ||
    /恋|情|爱|旧情|暗恋|情人|白月光|占有|私情|暧昧/.test(haystack);
  const isAlly =
    /ally|family|sibling|brother|sister|parent|child|mentor|protege|friend|confidant|protector|blood|loyal|trust/.test(
      haystack
    ) ||
    /亲|兄|弟|姐|妹|父|母|子|女|家|盟|死党|心腹|挚友|庇护|恩人|旧部|护/.test(haystack);

  return { isEnemy, isLover, isAlly };
}

function resolveClueReaction(clueReactions, clueId) {
  if (!clueReactions || !clueId) return null;
  if (Array.isArray(clueReactions)) {
    return clueReactions.find((r) => r.clueId === clueId || r.id === clueId) || null;
  }
  return clueReactions[clueId] || null;
}

function findInvestigationTopic(state, story, charId, topicId) {
  const chapter = getCurrentChapter(state, story);
  const candidates = [];

  if (chapter?.investigations?.[charId]?.topics && Array.isArray(chapter.investigations[charId].topics)) {
    candidates.push(...chapter.investigations[charId].topics);
  }
  if (chapter?.investigation) {
    if (Array.isArray(chapter.investigation)) {
      candidates.push(...chapter.investigation);
    } else if (Array.isArray(chapter.investigation[charId])) {
      candidates.push(...chapter.investigation[charId]);
    }
  }
  if (Array.isArray(chapter?.investigationTopics)) {
    candidates.push(...chapter.investigationTopics);
  }
  if (chapter?.topics) {
    if (Array.isArray(chapter.topics)) {
      candidates.push(...chapter.topics);
    } else if (Array.isArray(chapter.topics[charId])) {
      candidates.push(...chapter.topics[charId]);
    }
  }

  const charMeta = getCharacterMeta(story, charId);
  if (Array.isArray(charMeta?.topics)) {
    candidates.push(...charMeta.topics);
  }

  const exact = candidates.find(
    (t) =>
      (t.id === topicId || t.topicId === topicId) &&
      (!t.charId || t.charId === charId)
  );
  if (exact) return exact;

  return candidates.find((t) => t.id === topicId || t.topicId === topicId) || null;
}

function getConfrontationConfig(state, story, targetId) {
  if (state?.mode === 'banquet') {
    const card = state.currentCard || {};
    const byTarget = card.confrontations?.[targetId] || story?.banquetPool?.confrontations?.[targetId];
    const genericRounds = story?.banquetPool?.genericRounds?.[targetId] || [];
    return {
      ...(byTarget || card.confrontation || card || {}),
      rounds: (byTarget?.rounds?.length ? byTarget.rounds : genericRounds),
    };
  }
  const chapter = getCurrentChapter(state, story);
  if (!chapter) return {};
  if (chapter.confrontations && chapter.confrontations[targetId]) {
    return chapter.confrontations[targetId];
  }
  return chapter.confrontation || {};
}

function pushEventLog(eventLog, entry) {
  const next = Array.isArray(eventLog) ? [...eventLog] : [];
  next.push({
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ...entry,
  });
  return next.slice(-60);
}

// ---------------------------------------------------------------------------
// 1. Attitude Ladder Helpers
// ---------------------------------------------------------------------------

/**
 * Returns the 0-based index of an attitude in `ATTITUDES` (defaults to 2: `'疏'`).
 * @param {string} attitude
 * @returns {number}
 */
export function getAttitudeIndex(attitude) {
  const idx = ATTITUDES.indexOf(attitude);
  return idx === -1 ? 2 : idx;
}

/**
 * Shifts an attitude by `delta` steps along `['恨', '怨', '疏', '亲', '倾心']`, clamped.
 * @param {string} attitude
 * @param {number} delta
 * @returns {string}
 */
export function shiftAttitude(attitude, delta) {
  const nextIdx = clamp(getAttitudeIndex(attitude) + (Number(delta) || 0), 0, ATTITUDES.length - 1);
  return ATTITUDES[nextIdx];
}

/**
 * Returns the starting confrontation progress (`-20 | -10 | 0 | +10 | +20`) for an attitude.
 * @param {string} attitude
 * @returns {number}
 */
export function getStartingProgress(attitude) {
  const normalized = ATTITUDES[getAttitudeIndex(attitude)];
  return ATTITUDE_START_PROGRESS[normalized] ?? 0;
}

// ---------------------------------------------------------------------------
// 2. 5-Person Relationship Web & Ripple Engine
// ---------------------------------------------------------------------------

/**
 * Propagates relationship ripples across all 5 characters when `actorTargetId` is
 * harmed (`'harm'`) or favored (`'favor'`).
 *
 * - `'harm'`: close allies / family / lovers shift attitude DOWN (`-1`); enemies shift UP (`+1`).
 * - `'favor'`: enemies and jealous lovers shift attitude DOWN (`-1`).
 * - Secret Relationship Reveal: whenever a ripple traverses a relation with `secret: true`
 *   not yet in `state.revealedSecrets`, adds it to `state.revealedSecrets` and formats a
 *   dramatic `【秘密曝光】...` redHint on the reacting character.
 *
 * @param {object} state
 * @param {object} story
 * @param {string} actorTargetId
 * @param {'harm'|'favor'} actionKind
 * @returns {object} New state with updated `characters`, `revealedSecrets`, `lastRipples`, and `eventLog`.
 */
export function applyRipple(state, story, actorTargetId, actionKind = 'harm') {
  if (!state || !actorTargetId) return state;

  const relations = Array.isArray(story?.relations) ? story.relations : [];
  const targetMeta = getCharacterMeta(story, actorTargetId);
  const targetName = targetMeta?.name || actorTargetId;
  const kind = actionKind === 'favor' ? 'favor' : 'harm';

  const nextCharacters = { ...state.characters };
  const revealedSet = new Set(Array.isArray(state.revealedSecrets) ? state.revealedSecrets : []);
  const ripples = [];
  let nextEventLog = state.eventLog;

  relations.forEach((rawRel, idx) => {
    const rel = normalizeRelation(rawRel, idx);
    if (rel.from !== actorTargetId && rel.to !== actorTargetId) return;
    if (rel.oneWay && rel.to !== actorTargetId) return;

    const otherId = rel.from === actorTargetId ? rel.to : rel.from;
    const otherState = nextCharacters[otherId];
    if (!otherState) return;

    const otherMeta = getCharacterMeta(story, otherId);
    const otherName = otherMeta?.name || otherId;
    const { isEnemy, isLover, isAlly } = classifyRelation(rel);

    let delta = 0;
    let reason = '';

    if (kind === 'harm') {
      if (isEnemy && !isAlly && !isLover) {
        delta = 1;
        reason = `见你压制死对头${targetName}，暗自称快`;
      } else if (isAlly || isLover) {
        delta = -1;
        reason = `因你动了${targetName}，眼底杀意渐起`;
      }
    } else {
      // kind === 'favor'
      if (isLover) {
        delta = -1;
        reason = `见你偏袒${targetName}，妒火暗烧`;
      } else if (isEnemy) {
        delta = -1;
        reason = `见你扶持${targetName}，对你生出戒心`;
      }
    }

    if (delta === 0) return;

    const attitudeBefore = otherState.attitude;
    const attitudeAfter = shiftAttitude(attitudeBefore, delta);
    const isNewSecretReveal = rel.secret && !revealedSet.has(rel.id);

    if (isNewSecretReveal) {
      revealedSet.add(rel.id);
    }

    let redHint;
    if (isNewSecretReveal) {
      const revealBody =
        rel.revealText ||
        rel.secretText ||
        `${otherName}与${targetName}竟暗藏「${rel.label}」羁绊——${reason}（${attitudeBefore}→${attitudeAfter}）`;
      redHint = revealBody.startsWith('【秘密曝光】') ? revealBody : `【秘密曝光】${revealBody}`;
    } else {
      const customLine = kind === 'harm' ? rel.harmRippleText : rel.favorRippleText;
      redHint =
        customLine ||
        `【波纹】${otherName}${reason}（态度 ${attitudeBefore}→${attitudeAfter}）`;
    }

    nextCharacters[otherId] = {
      ...otherState,
      attitude: attitudeAfter,
      redHint,
      memories: appendMemory(otherState.memories, redHint),
    };

    const rippleRecord = {
      charId: otherId,
      charName: otherName,
      targetId: actorTargetId,
      targetName,
      relationId: rel.id,
      relationLabel: rel.label,
      actionKind: kind,
      secretRevealed: isNewSecretReveal,
      attitudeBefore,
      attitudeAfter,
      delta,
      redHint,
    };

    ripples.push(rippleRecord);
    nextEventLog = pushEventLog(nextEventLog, {
      type: isNewSecretReveal ? 'secret_reveal' : 'ripple',
      charId: otherId,
      text: redHint,
    });
  });

  return {
    ...state,
    characters: nextCharacters,
    revealedSecrets: Array.from(revealedSet),
    lastRipples: ripples,
    eventLog: nextEventLog,
  };
}

// ---------------------------------------------------------------------------
// 3. Local Rule Judge for Optional 1-Line Free-Text Input
// ---------------------------------------------------------------------------

/**
 * Evaluates a player's optional 1-line free-text input during investigation or
 * confrontation using deterministic local keyword & relationship rules.
 *
 * Detects:
 * - Character soft-spot keywords
 * - Mentions of other characters' names / titles (including secret relations)
 * - Threats, bribes/deals, empathy, bluffs/evidence, and flattery
 *
 * @param {string} input
 * @param {object} charMeta
 * @param {object} story
 * @returns {{
 *   intentLabel: string,
 *   reply: string,
 *   attitudeShift: number,
 *   progressDelta: number,
 *   expression: string,
 *   hitSoftSpot: boolean,
 *   mentionedCharId: string|null,
 *   revealedSecretId: string|null
 * }}
 */
export function evaluateFreeTextLocal(input, charMeta, story) {
  const text = String(input || '').trim();
  const charName = charMeta?.name || '对方';

  if (!text) {
    return {
      intentLabel: '沉默试探',
      reply: `${charName}眯起眼打量你片刻，指尖轻敲桌面，没有接话。`,
      attitudeShift: 0,
      progressDelta: 0,
      expression: 'neutral',
      hitSoftSpot: false,
      mentionedCharId: null,
      revealedSecretId: null,
    };
  }

  // 1. Soft-spot keyword detection
  const rawKeywords = [
    ...(Array.isArray(charMeta?.softSpotKeywords) ? charMeta.softSpotKeywords : []),
    ...(Array.isArray(charMeta?.weaknessKeywords) ? charMeta.weaknessKeywords : []),
    ...(Array.isArray(charMeta?.triggers) ? charMeta.triggers : []),
  ].filter(Boolean);

  const hitKeyword = rawKeywords.find((kw) => text.includes(String(kw)));
  if (hitKeyword) {
    const customReply =
      charMeta?.softSpotReply ||
      `「${hitKeyword}」刚一出口，${charName}瞳孔骤缩，手中动作猛然停住。「……你从哪儿挖出来的？今晚这笔账，算你狠。」`;
    return {
      intentLabel: `直戳软肋（${hitKeyword}）`,
      reply: customReply,
      attitudeShift: -1,
      progressDelta: 36,
      expression: 'shocked',
      hitSoftSpot: true,
      mentionedCharId: null,
      revealedSecretId: null,
    };
  }

  // 2. Mentions of other characters in the 5-person web
  const allChars = getCharactersList(story);
  const mentioned = allChars.find((c) => {
    if (!c || c.id === charMeta?.id) return false;
    const aliases = [c.name, c.nickname, c.title, c.alias, ...(Array.isArray(c.aliases) ? c.aliases : [])].filter(
      (s) => typeof s === 'string' && s.length >= 2
    );
    return aliases.some((a) => text.includes(a));
  });

  if (mentioned) {
    const relations = Array.isArray(story?.relations) ? story.relations : [];
    const matchedRel = relations
      .map((r, idx) => normalizeRelation(r, idx))
      .find(
        (r) =>
          (r.from === charMeta?.id && r.to === mentioned.id) ||
          (r.to === charMeta?.id && r.from === mentioned.id)
      );

    if (matchedRel) {
      const { isEnemy, isLover, isAlly } = classifyRelation(matchedRel);
      if (matchedRel.secret) {
        return {
          intentLabel: `牵出隐秘（提及${mentioned.name}）`,
          reply: `听你突然提起${mentioned.name}，${charName}脸色瞬间一僵，强压着声线冷道：「少拿外人来套我的话——你到底知道多少？」`,
          attitudeShift: -1,
          progressDelta: 30,
          expression: 'shocked',
          hitSoftSpot: false,
          mentionedCharId: mentioned.id,
          revealedSecretId: matchedRel.id,
        };
      }
      if (isEnemy) {
        return {
          intentLabel: `借刀挑拨（提及${mentioned.name}）`,
          reply: `提到${mentioned.name}，${charName}嗤笑一声，指节摩挲着杯沿：「怎么，你想拿他当投名状？那得看你给不给得起价。」`,
          attitudeShift: 1,
          progressDelta: 22,
          expression: 'smirk',
          hitSoftSpot: false,
          mentionedCharId: mentioned.id,
          revealedSecretId: null,
        };
      }
      if (isAlly || isLover) {
        return {
          intentLabel: `拿捏牵挂（提及${mentioned.name}）`,
          reply: `${charName}听见${mentioned.name}的名字，眉峰骤然压低：「有什么冲我来，别把${mentioned.name}扯进这趟浑水！」`,
          attitudeShift: -1,
          progressDelta: 26,
          expression: 'angry',
          hitSoftSpot: false,
          mentionedCharId: mentioned.id,
          revealedSecretId: null,
        };
      }
    }

    return {
      intentLabel: `旁敲侧击（提及${mentioned.name}）`,
      reply: `${charName}听你扯上${mentioned.name}，似笑非笑地撇了撇嘴：「堂口里风声多，你别什么话都往我这儿试。」`,
      attitudeShift: 0,
      progressDelta: 14,
      expression: 'guarded',
      hitSoftSpot: false,
      mentionedCharId: mentioned.id,
      revealedSecretId: null,
    };
  }

  // 3. Intent pattern classification
  const intentRules = [
    {
      label: '强硬威慑',
      keywords: ['杀', '死', '枪', '刀', '掀桌', '砸', '灭口', '血', '老大', '规矩', '家法', '活埋', '沉江', '威胁', '滚', '跪', '废了'],
      attitudeShift: -1,
      progressDelta: 20,
      expression: 'angry',
      reply: `${charName}盯着你半晌，缓缓靠回椅背，眼底寒光一闪：「好大的口气。敢在堂口里这么压我，你最好真有兜底的本事。」`,
    },
    {
      label: '诈唬施压',
      keywords: ['证据', '账本', '看见', '证人', '查清', '别装', '坦白', '瞒不住', '底牌', '昨晚', '暗门', '照片', '信', '指纹', '监控', '破绽'],
      attitudeShift: -1,
      progressDelta: 24,
      expression: 'guarded',
      reply: `${charName}指尖微不可察地顿了一下，旋即冷笑：「空口无凭就想诈我？有本事把实锤拍在桌上。」`,
    },
    {
      label: '利益交易',
      keywords: ['钱', '银', '账', '分红', '地盘', '码头', '生意', '交易', '条件', '筹码', '利益', '平分', '好处', '合作', '联手'],
      attitudeShift: 0,
      progressDelta: 22,
      expression: 'calculating',
      reply: `${charName}听见谈条件，神色松动半分，慢条斯理地转着酒杯：「识时务的人最好说话。开个让我动心的数。」`,
    },
    {
      label: '攻心共情',
      keywords: ['懂你', '委屈', '苦衷', '不容易', '保你', '护你', '帮', '信我', '别怕', '一起', '对不起', '心疼', '体谅', '站你这边', '留条后路'],
      attitudeShift: 1,
      progressDelta: 18,
      expression: 'soft',
      reply: `${charName}沉默了两秒，绷紧的肩线稍稍松下些许，低声道：「这地方人人都算计，你这话……倒让我分不清是真是假。」`,
    },
    {
      label: '圆滑斡旋',
      keywords: ['佩服', '敬你', '面子', '喝一杯', '高抬贵手', '误会', '消消气', '留一线', '体面'],
      attitudeShift: 1,
      progressDelta: 12,
      expression: 'neutral',
      reply: `${charName}轻哼一声，端起酒杯抿了一口：「嘴皮子倒是利索。看在体面的份上，我就再听你一句。」`,
    },
  ];

  for (const rule of intentRules) {
    if (rule.keywords.some((kw) => text.includes(kw))) {
      return {
        intentLabel: rule.label,
        reply: rule.reply,
        attitudeShift: clamp(rule.attitudeShift, -1, 1),
        progressDelta: clamp(rule.progressDelta, -15, 40),
        expression: rule.expression,
        hitSoftSpot: false,
        mentionedCharId: null,
        revealedSecretId: null,
      };
    }
  }

  return {
    intentLabel: '试探周旋',
    reply: `${charName}听完只是淡淡一笑，烟雾后眼神晦暗不明：「兜这么大圈子，不如把你想说的话直接摆上台面。」`,
    attitudeShift: 0,
    progressDelta: 10,
    expression: 'neutral',
    hitSoftSpot: false,
    mentionedCharId: null,
    revealedSecretId: null,
  };
}

// ---------------------------------------------------------------------------
// 4. Core State Creation & Progression API
// ---------------------------------------------------------------------------

/**
 * Creates the initial game state for either `'plot'` (Chapters 1→2→3) or `'banquet'` mode.
 * @param {object} story - Parsed `generatedStory.json` object.
 * @param {'plot'|'banquet'} [mode='plot']
 * @returns {object} Initial web engine state.
 */
export function createInitialWebState(story, mode = 'plot') {
  const normalizedMode = mode === 'banquet' ? 'banquet' : 'plot';
  const charsList = getCharactersList(story);
  const characters = {};

  for (const char of charsList) {
    const initialAtt = ATTITUDES.includes(char.initialAttitude)
      ? char.initialAttitude
      : ATTITUDES.includes(char.attitude)
        ? char.attitude
        : '疏';
    characters[char.id] = {
      id: char.id,
      attitude: initialAtt,
      memories: Array.isArray(char.initialMemories)
        ? char.initialMemories.slice(-MAX_CHARACTER_MEMORIES)
        : [],
      redHint: char.initialRedHint || null,
      broken: false,
      investigatedTopics: [],
    };
  }

  const meta = loadWebMeta();
  const chapter0 = Array.isArray(story?.chapters) ? story.chapters[0] : null;
  const initialCard =
    normalizedMode === 'banquet'
      ? null
      : chapter0?.forcedCard || chapter0?.card || chapter0?.decree || null;

  const baseState = {
    version: 1,
    mode: normalizedMode,
    phase: normalizedMode === 'banquet' ? 'banquet_select' : 'assign_card',
    chapterIndex: 0,
    round: 1,
    penalties: 0,
    maxPenalties: MAX_PENALTIES,
    currentCard: initialCard,
    targetId: chapter0?.fixedTargetId || chapter0?.forcedTargetId || null,
    dayActionsLeft: chapter0?.dayActions ?? chapter0?.investigationActions ?? 2,
    characters,
    clues: [],
    revealedSecrets: [],
    confrontation: null,
    breakRitual: null,
    lastInvestigationResult: null,
    lastRipples: [],
    lastConfrontationWon: null,
    lastNotice: null,
    completedChapters: [],
    banquetUnlocked: Boolean(meta.banquetUnlocked),
    banquetHistory: [],
    endingId: null,
    eventLog: [],
  };

  if (normalizedMode === 'banquet') {
    return startBanquetRound(baseState, story);
  }

  return baseState;
}

/**
 * Assigns the current forced Boss card (or Banquet card) to a chosen target character.
 *
 * - In `'plot'` mode: locks `targetId`, sets `dayActionsLeft`, and transitions to `'investigation'`
 *   (or directly to `'confrontation'` if the chapter skips investigation).
 * - In `'banquet'` mode: locks `targetId` and immediately enters `'confrontation'`.
 *
 * @param {object} state
 * @param {object} story
 * @param {string} targetId
 * @returns {object}
 */
export function assignForcedCard(state, story, targetId) {
  if (!state?.characters?.[targetId]) {
    return { ...state, lastNotice: '未找到指定目标人物。' };
  }

  const targetMeta = getCharacterMeta(story, targetId);
  const targetName = targetMeta?.name || targetId;
  const cardTitle = state.currentCard?.title || state.currentCard?.name || '老大死令';
  const chapter = getCurrentChapter(state, story);

  const nextCharacters = {
    ...state.characters,
    [targetId]: {
      ...state.characters[targetId],
      memories: appendMemory(
        state.characters[targetId].memories,
        `被指定为「${cardTitle}」的目标对象。`
      ),
    },
  };

  const assignedState = {
    ...state,
    targetId,
    characters: nextCharacters,
    lastNotice: null,
    lastInvestigationResult: null,
    lastRipples: [],
    eventLog: pushEventLog(state.eventLog, {
      type: 'assign_card',
      targetId,
      text: `你将「${cardTitle}」压向了${targetName}。`,
    }),
  };

  if (state.mode === 'banquet' || chapter?.skipInvestigation) {
    return startConfrontation(assignedState, story);
  }

  const dayActions = chapter?.dayActions ?? chapter?.investigationActions ?? 2;
  return {
    ...assignedState,
    phase: 'investigation',
    dayActionsLeft: dayActions,
  };
}

/**
 * Runs a deterministic daytime investigation topic with `charId`.
 *
 * - Awards `dropClueId` (or `clueId`) deterministically from `generatedStory.json` — never AI-decided.
 * - Updates the character's memory ledger (capped at 8) and red rumor hint (`redHint`).
 * - Decrements `dayActionsLeft` by 1.
 *
 * @param {object} state
 * @param {object} story
 * @param {string} charId
 * @param {string} topicId
 * @returns {object}
 */
export function runInvestigationTopic(state, story, charId, topicId) {
  if (!state?.characters?.[charId]) {
    return { ...state, lastNotice: '调查目标不存在。' };
  }
  if ((state.dayActionsLeft ?? 0) <= 0) {
    return { ...state, lastNotice: '今日调查行动力已耗尽，请进入夜宴对峙。' };
  }

  const topic = findInvestigationTopic(state, story, charId, topicId);
  if (!topic) {
    return { ...state, lastNotice: '未找到对应的调查话题。' };
  }

  const charState = state.characters[charId];
  const charMeta = getCharacterMeta(story, charId);
  const charName = charMeta?.name || charId;

  // Deterministic clue drop from JSON
  const droppedClueId = topic.dropClueId || topic.clueId || null;
  const nextClues = Array.isArray(state.clues) ? [...state.clues] : [];
  let isNewClue = false;
  if (droppedClueId && !nextClues.includes(droppedClueId)) {
    nextClues.push(droppedClueId);
    isNewClue = true;
  }

  // Optional secret reveal from investigation
  const nextRevealed = Array.isArray(state.revealedSecrets) ? [...state.revealedSecrets] : [];
  const revealSecretId = topic.revealSecretId || topic.secretId || null;
  if (revealSecretId && !nextRevealed.includes(revealSecretId)) {
    nextRevealed.push(revealSecretId);
  }

  // Optional bounded attitude shift
  const attDelta = clamp(topic.attitudeShift ?? 0, -1, 1);
  const nextAttitude = attDelta !== 0 ? shiftAttitude(charState.attitude, attDelta) : charState.attitude;

  const rumorRedHint = topic.rumorRedHint || topic.redHint || topic.rumor || null;
  const memoryLine =
    topic.memoryNote ||
    topic.summary ||
    `就「${topic.title || topic.label || topicId}」与你交谈${isNewClue ? '，无意间露出了关键线索' : ''}。`;

  const nextInvestigatedTopics = Array.isArray(charState.investigatedTopics)
    ? [...charState.investigatedTopics]
    : [];
  if (!nextInvestigatedTopics.includes(topicId)) {
    nextInvestigatedTopics.push(topicId);
  }

  const nextCharacters = {
    ...state.characters,
    [charId]: {
      ...charState,
      attitude: nextAttitude,
      redHint: rumorRedHint || charState.redHint,
      memories: appendMemory(charState.memories, memoryLine),
      investigatedTopics: nextInvestigatedTopics,
    },
  };

  // If the topic whispers a rumor about another character, also stamp that character's redHint
  const rumorTargetId = topic.rumorTo?.charId || topic.rumorTargetId || null;
  const effectiveRumor = topic.rumorTo?.text || rumorRedHint;
  if (rumorTargetId && effectiveRumor && nextCharacters[rumorTargetId] && rumorTargetId !== charId) {
    nextCharacters[rumorTargetId] = {
      ...nextCharacters[rumorTargetId],
      redHint: effectiveRumor,
      memories: appendMemory(nextCharacters[rumorTargetId].memories, effectiveRumor),
    };
  }

  const clueMeta = droppedClueId ? getClueById(story, droppedClueId) : null;

  return {
    ...state,
    dayActionsLeft: Math.max(0, (state.dayActionsLeft ?? 1) - 1),
    clues: nextClues,
    revealedSecrets: nextRevealed,
    characters: nextCharacters,
    lastNotice: null,
    lastInvestigationResult: {
      charId,
      charName,
      topicId,
      title: topic.title || topic.label || topicId,
      reply: topic.reply || topic.dialogue || topic.text || `${charName}压低声音，向你透露了一段内情。`,
      droppedClueId,
      droppedClueName: clueMeta?.name || clueMeta?.title || droppedClueId,
      isNewClue,
      redHint: effectiveRumor,
      attitudeShift: attDelta,
    },
    eventLog: pushEventLog(state.eventLog, {
      type: 'investigation',
      charId,
      topicId,
      text: `调查${charName}（${topic.title || topicId}）${isNewClue ? `，获得证物「${clueMeta?.name || droppedClueId}」` : ''}。`,
    }),
  };
}

/**
 * Initializes the 4-move confrontation against `state.targetId`.
 * Starting progress is derived from the target's current attitude rung:
 * `恨 -20 | 怨 -10 | 疏 0 | 亲 +10 | 倾心 +20`.
 *
 * @param {object} state
 * @param {object} story
 * @returns {object}
 */
export function startConfrontation(state, story) {
  const chapter = getCurrentChapter(state, story);
  const charsList = getCharactersList(story);
  const targetId =
    state.targetId ||
    chapter?.fixedTargetId ||
    chapter?.forcedTargetId ||
    charsList[0]?.id ||
    null;

  if (!targetId || !state.characters?.[targetId]) {
    return { ...state, lastNotice: '请先选择对峙目标。' };
  }

  const targetState = state.characters[targetId];
  const targetMeta = getCharacterMeta(story, targetId);
  const targetName = targetMeta?.name || targetId;
  const config = getConfrontationConfig(state, story, targetId);
  const tutorial = isTutorialChapter(state, story);
  const startProgress = getStartingProgress(targetState.attitude);
  const rounds =
    Array.isArray(config.rounds) && config.rounds.length
      ? config.rounds
      : story?.banquetPool?.genericRounds?.[targetId] || [];
  const maxMoves = config.maxMoves || MAX_CONFRONTATION_MOVES;
  const openingLine =
    config.openingBeats?.[0]?.text ||
    config.openingLine ||
    config.opening ||
    `说吧，老大派你来，是打算怎么收场？`;

  return {
    ...state,
    phase: 'confrontation',
    targetId,
    lastNotice: null,
    confrontation: {
      targetId,
      targetName,
      sceneId: config.sceneId || chapter?.sceneId || 'scene_club',
      rounds,
      roundIndex: 0,
      startAttitude: targetState.attitude,
      startProgress,
      progress: startProgress,
      movesLeft: maxMoves,
      maxMoves,
      isTutorial: tutorial,
      clueFlashed: false,
      flashedClueId: null,
      clueReactions: config.clueReactions || {},
      wrongClueReply:
        config.wrongClueReply ||
        `拿这种东西糊弄我？看来你手里根本没牌。`,
      moves: config.moves || null,
      breakLine:
        config.winLine ||
        config.breakLine ||
        config.victoryLine ||
        `……行，算你赢了。`,
      failLine:
        config.loseLine ||
        config.failLine ||
        config.defeatLine ||
        `就这点本事，也敢替老大传话？`,
      expression: 'calm',
      status: 'active',
      finished: false,
      outcome: null,
      log: [
        {
          id: 'open_0',
          speaker: config.openingBeats?.[0]?.speaker ?? targetName,
          type: 'opening',
          text: openingLine,
          progressAfter: startProgress,
        },
      ],
    },
  };
}

/**
 * Flashes a clue during an active confrontation ("OBJECTION / 亮出证物").
 *
 * - Free tactical trump card: consumes **0 moves**, usable **once per confrontation**.
 * - Correct clue (`clueReactions[clueId].correct === true`):
 *   boosts progress by `progressBoost || 48`, triggers any secret relationship reveal
 *   in `state.revealedSecrets`, and stamps ripple red text on the target.
 * - Wrong clue:
 *   progress `-15%`, exposes your hand (`wrongClueReply`), and lowers target attitude by 1 step.
 *
 * Supports both `flashClue(state, clueId)` and `flashClue(state, story, clueId)`.
 *
 * @param {object} state
 * @param {object|string} storyOrClueId
 * @param {string} [maybeClueId]
 * @returns {object}
 */
export function flashClue(state, storyOrClueId, maybeClueId) {
  const story = typeof storyOrClueId === 'object' && storyOrClueId !== null ? storyOrClueId : null;
  const clueId = typeof maybeClueId === 'string' ? maybeClueId : String(storyOrClueId || '');

  const conf = state?.confrontation;
  if (!conf || conf.finished) {
    return { ...state, lastNotice: '当前没有进行中的对峙。' };
  }
  if (conf.clueFlashed) {
    return { ...state, lastNotice: '本场对峙已经亮过一次证物了。' };
  }
  if (!clueId) {
    return { ...state, lastNotice: '请选择要亮出的证物。' };
  }
  if (Array.isArray(state.clues) && !state.clues.includes(clueId)) {
    return { ...state, lastNotice: '你尚未掌握该证物。' };
  }

  const targetId = conf.targetId;
  const targetState = state.characters[targetId];
  const targetName = conf.targetName || getCharacterMeta(story, targetId)?.name || targetId;
  const clueMeta = story ? getClueById(story, clueId) : null;
  const clueName = clueMeta?.name || clueMeta?.title || clueId;
  const reaction = resolveClueReaction(conf.clueReactions, clueId);
  const isCorrect = Boolean(reaction && reaction.correct);

  const nextRevealed = Array.isArray(state.revealedSecrets) ? [...state.revealedSecrets] : [];
  const nextCharacters = { ...state.characters };
  let nextEventLog = state.eventLog;

  let progressDelta;
  let replyText;
  let expression;
  let redHintText;

  if (isCorrect) {
    progressDelta = Number(reaction.progressBoost) || DEFAULT_CLUE_BOOST;
    replyText =
      reaction.reply ||
      `你猛地拍出「${clueName}」！${targetName}脸色骤变，声音发紧：「这东西怎么会在你手里？！」`;
    expression = reaction.expression || 'shocked';

    // Trigger secret reveal from reaction or matching secret relation in story
    const explicitSecretId = reaction.revealSecretId || reaction.secretId || reaction.relationId || null;
    let revealedSecretId = null;

    if (explicitSecretId && !nextRevealed.includes(explicitSecretId)) {
      nextRevealed.push(explicitSecretId);
      revealedSecretId = explicitSecretId;
    } else if (story?.relations) {
      const matchingRel = story.relations
        .map((r, idx) => normalizeRelation(r, idx))
        .find(
          (r) =>
            r.secret &&
            !nextRevealed.includes(r.id) &&
            (r.clueId === clueId ||
              (r.from === targetId || r.to === targetId) && reaction.revealSecret)
        );
      if (matchingRel) {
        nextRevealed.push(matchingRel.id);
        revealedSecretId = matchingRel.id;
      }
    }

    redHintText =
      reaction.redHint ||
      (revealedSecretId
        ? `【秘密曝光】你当场亮出「${clueName}」，撕开了${targetName}最隐秘的防线！`
        : `【证物击穿】「${clueName}」直中要害，${targetName}彻底乱了阵脚。`);

    nextCharacters[targetId] = {
      ...targetState,
      redHint: redHintText,
      memories: appendMemory(targetState.memories, redHintText),
    };

    nextEventLog = pushEventLog(nextEventLog, {
      type: revealedSecretId ? 'secret_reveal' : 'clue_hit',
      charId: targetId,
      clueId,
      text: redHintText,
    });
  } else {
    progressDelta = WRONG_CLUE_PENALTY;
    replyText = reaction?.reply || conf.wrongClueReply;
    expression = 'smirk';
    const nextAttitude = shiftAttitude(targetState.attitude, -1);
    redHintText = `【亮证失误】你亮出的「${clueName}」暴露了底牌，${targetName}态度转冷（${targetState.attitude}→${nextAttitude}）。`;

    nextCharacters[targetId] = {
      ...targetState,
      attitude: nextAttitude,
      redHint: redHintText,
      memories: appendMemory(targetState.memories, redHintText),
    };

    nextEventLog = pushEventLog(nextEventLog, {
      type: 'clue_miss',
      charId: targetId,
      clueId,
      text: redHintText,
    });
  }

  const nextProgress = clamp(conf.progress + progressDelta, MIN_PROGRESS, MAX_PROGRESS);
  const won = nextProgress >= MAX_PROGRESS;

  const nextLog = [
    ...conf.log,
    {
      id: `clue_${Date.now()}`,
      speaker: targetName,
      type: isCorrect ? 'clue_correct' : 'clue_wrong',
      moveType: 'clue',
      clueId,
      clueName,
      delta: progressDelta,
      text: replyText,
      redHint: redHintText,
      progressAfter: nextProgress,
    },
  ];

  return {
    ...state,
    characters: nextCharacters,
    revealedSecrets: nextRevealed,
    lastNotice: null,
    eventLog: nextEventLog,
    confrontation: {
      ...conf,
      progress: nextProgress,
      clueFlashed: true,
      flashedClueId: clueId,
      expression,
      status: won ? 'won' : conf.status,
      finished: won,
      outcome: won ? 'won' : conf.outcome,
      log: nextLog,
    },
  };
}

/**
 * Executes a confrontation move: `'safe' | 'risky' | 'clue' | 'free'`.
 *
 * - `'safe'`: `+24%` (`+28%` in Chapter 1 tutorial), consumes 1 move.
 * - `'risky'`: 60% chance `+55%`, 40% chance `-10%` (100% success in Chapter 1 tutorial), consumes 1 move.
 * - `'clue'`: delegates to `flashClue` (0 moves consumed, once per confrontation).
 * - `'free'`: evaluates 1-line free text via `evaluateFreeTextLocal` (or uses `payload.evaluation`), consumes 1 move.
 *
 * @param {object} state
 * @param {object} story
 * @param {'safe'|'risky'|'clue'|'free'} moveType
 * @param {object|string} [payload={}]
 * @returns {object}
 */
export function playConfrontationMove(state, story, moveType, payload = {}) {
  const conf = state?.confrontation;
  if (!conf || conf.finished) {
    return { ...state, lastNotice: '当前对峙已结束。' };
  }

  if (moveType === 'clue') {
    const clueId = typeof payload === 'string' ? payload : payload?.clueId;
    return flashClue(state, story, clueId);
  }

  if ((conf.movesLeft ?? 0) <= 0) {
    return { ...state, lastNotice: '已无剩余回合。' };
  }

  const targetId = conf.targetId;
  const targetState = state.characters[targetId];
  const targetMeta = getCharacterMeta(story, targetId);
  const targetName = conf.targetName || targetMeta?.name || targetId;

  let progressDelta = 0;
  let attitudeDelta = 0;
  let replyText = '';
  let expression = 'guarded';
  let label = '';
  let extraRevealedSecretId = null;

  const curRound = conf.rounds?.[Math.min(conf.roundIndex || 0, Math.max(0, (conf.rounds?.length || 1) - 1))];

  if (moveType === 'safe') {
    progressDelta = conf.isTutorial ? TUTORIAL_SAFE_MOVE_DELTA : SAFE_MOVE_DELTA;
    label = curRound?.safe?.label || conf.moves?.safe?.label || '稳扎稳打';
    replyText =
      curRound?.safe?.reply ||
      conf.moves?.safe?.reply ||
      `你步步为营、拿规矩压阵。${targetName}神色微沉，防线松动了一截。`;
    expression = curRound?.safe?.expression || 'calm';
  } else if (moveType === 'risky') {
    const roll = typeof payload?.roll === 'number' ? payload.roll : Math.random();
    const succeeded = conf.isTutorial ? true : roll < RISKY_SUCCESS_CHANCE;
    progressDelta = succeeded ? RISKY_SUCCESS_DELTA : RISKY_FAIL_DELTA;
    label = curRound?.risky?.label || conf.moves?.risky?.label || (succeeded ? '险招压境（得手）' : '险招压境（反噬）');
    replyText = succeeded
      ? curRound?.risky?.successReply ||
        conf.moves?.risky?.successReply ||
        `你孤注一掷直逼要害！${targetName}猝不及防，呼吸骤乱，防线瞬间撕开大口！`
      : curRound?.risky?.failReply ||
        conf.moves?.risky?.failReply ||
        `你出招过猛露出破绽，${targetName}反手扣住你的话柄，局势倒退一分！`;
    expression = succeeded ? 'angry' : 'calm';
  } else if (moveType === 'free') {
    const inputText = typeof payload === 'string' ? payload : payload?.text || '';
    const judged = payload?.evaluation || evaluateFreeTextLocal(inputText, targetMeta, story);
    progressDelta = clamp(judged.progressDelta, -15, 40);
    attitudeDelta = clamp(judged.attitudeShift, -1, 1);
    label = `自由发言 · ${judged.intentLabel}`;
    replyText = judged.reply;
    expression = judged.expression || 'calm';
    extraRevealedSecretId = judged.revealedSecretId || null;
  } else {
    return { ...state, lastNotice: `未知的对峙行动类型：${moveType}` };
  }

  const nextMovesLeft = Math.max(0, conf.movesLeft - 1);
  const nextRoundIndex = (conf.roundIndex || 0) + 1;
  const nextProgress = clamp(conf.progress + progressDelta, MIN_PROGRESS, MAX_PROGRESS);
  const won = nextProgress >= MAX_PROGRESS;
  const lost = !won && nextMovesLeft <= 0;

  const nextCharacters = { ...state.characters };
  if (attitudeDelta !== 0 && targetState) {
    const nextAtt = shiftAttitude(targetState.attitude, attitudeDelta);
    nextCharacters[targetId] = {
      ...targetState,
      attitude: nextAtt,
      memories: appendMemory(
        targetState.memories,
        `对峙中你的发言令其态度变化（${targetState.attitude}→${nextAtt}）。`
      ),
    };
  }

  const nextRevealed = Array.isArray(state.revealedSecrets) ? [...state.revealedSecrets] : [];
  if (extraRevealedSecretId && !nextRevealed.includes(extraRevealedSecretId)) {
    nextRevealed.push(extraRevealedSecretId);
  }

  const nextLog = [
    ...conf.log,
    {
      id: `move_${Date.now()}_${nextMovesLeft}`,
      speaker: targetName,
      type: moveType,
      label,
      delta: progressDelta,
      attitudeDelta,
      text: replyText,
      progressAfter: nextProgress,
    },
  ];

  if (won) {
    nextLog.push({
      id: `win_${Date.now()}`,
      speaker: targetName,
      type: 'outcome_won',
      text: conf.breakLine,
      progressAfter: nextProgress,
    });
  } else if (lost) {
    nextLog.push({
      id: `lose_${Date.now()}`,
      speaker: targetName,
      type: 'outcome_lost',
      text: conf.failLine,
      progressAfter: nextProgress,
    });
  }

  return {
    ...state,
    characters: nextCharacters,
    revealedSecrets: nextRevealed,
    lastNotice: null,
    confrontation: {
      ...conf,
      roundIndex: nextRoundIndex,
      progress: nextProgress,
      movesLeft: nextMovesLeft,
      expression: won ? 'angry' : lost ? 'calm' : expression,
      status: won ? 'won' : lost ? 'lost' : 'active',
      finished: won || lost,
      outcome: won ? 'won' : lost ? 'lost' : null,
      log: nextLog,
    },
  };
}

/**
 * Settles a finished confrontation.
 *
 * - On win (`won === true`): applies relationship web ripples (`applyRipple`), marks the
 *   target broken (for `'harm'` cards), and transitions to `'break_ritual'`.
 * - On loss (`won === false`): increments `penalties` (`0..3`), lowers target attitude by 1,
 *   and triggers bad ending `'end_punished'` if `penalties >= 3`; otherwise transitions to
 *   `'chapter_end'` (plot) or `'banquet_select'` (banquet).
 *
 * @param {object} state
 * @param {object} story
 * @param {boolean} [won]
 * @returns {object}
 */
export function completeConfrontation(state, story, won) {
  const didWin = typeof won === 'boolean' ? won : state?.confrontation?.outcome === 'won';
  const targetId = state?.confrontation?.targetId || state?.targetId;
  const targetMeta = getCharacterMeta(story, targetId);
  const targetName = targetMeta?.name || targetId || '目标';
  const actionKind = getCardActionKind(state.currentCard);

  if (didWin) {
    let nextState = {
      ...state,
      lastConfrontationWon: true,
      lastNotice: null,
    };

    if (targetId && nextState.characters[targetId]) {
      const prev = nextState.characters[targetId];
      const nextAtt = actionKind === 'favor' ? shiftAttitude(prev.attitude, 1) : shiftAttitude(prev.attitude, -1);
      const ritualNote =
        actionKind === 'favor'
          ? `你顺利对${targetName}执行了「${state.currentCard?.title || '恩赏'}」，双方关系升温。`
          : `你在对峙中击穿了${targetName}的防线，强行落下了「${state.currentCard?.title || '死令'}」。`;
      nextState = {
        ...nextState,
        characters: {
          ...nextState.characters,
          [targetId]: {
            ...prev,
            attitude: nextAtt,
            broken: actionKind === 'harm' ? true : prev.broken,
            memories: appendMemory(prev.memories, ritualNote),
          },
        },
        eventLog: pushEventLog(nextState.eventLog, {
          type: 'confrontation_win',
          targetId,
          text: ritualNote,
        }),
      };
    }

    if (targetId) {
      nextState = applyRipple(nextState, story, targetId, actionKind);
    }

    return {
      ...nextState,
      phase: 'break_ritual',
      breakRitual: {
        targetId,
        targetName,
        cardTitle: state.currentCard?.title || state.currentCard?.name || '老大死令',
        actionKind,
        ripples: nextState.lastRipples,
        line:
          state.confrontation?.breakLine ||
          `${targetName}终于低下头颅，堂口暗流因你这一步彻底翻涌。`,
      },
    };
  }

  // Confrontation lost
  const nextPenalties = Math.min(state.maxPenalties ?? MAX_PENALTIES, (state.penalties ?? 0) + 1);
  const nextCharacters = { ...state.characters };
  if (targetId && nextCharacters[targetId]) {
    const prev = nextCharacters[targetId];
    const nextAtt = shiftAttitude(prev.attitude, -1);
    const failNote = `对峙失利，${targetName}识破了你的意图，戒心大增（${prev.attitude}→${nextAtt}）。`;
    nextCharacters[targetId] = {
      ...prev,
      attitude: nextAtt,
      redHint: `【对峙失利】${failNote}`,
      memories: appendMemory(prev.memories, failNote),
    };
  }

  const punished = nextPenalties >= (state.maxPenalties ?? MAX_PENALTIES);
  const nextEventLog = pushEventLog(state.eventLog, {
    type: punished ? 'ending_punished' : 'confrontation_lose',
    targetId,
    text: punished
      ? `累计失手 ${nextPenalties} 次，老大收回令牌——你被押入暗堂处置。`
      : `对峙失利（失手计数 ${nextPenalties}/${state.maxPenalties ?? MAX_PENALTIES}）。`,
  });

  if (punished) {
    const meta = loadWebMeta();
    const unlockedEndings = meta.unlockedEndings.includes('end_punished')
      ? meta.unlockedEndings
      : [...meta.unlockedEndings, 'end_punished'];
    saveWebMeta({ ...meta, unlockedEndings });
  }

  return {
    ...state,
    penalties: nextPenalties,
    characters: nextCharacters,
    lastConfrontationWon: false,
    lastNotice: null,
    eventLog: nextEventLog,
    phase: punished ? 'ending' : state.mode === 'banquet' ? 'banquet_select' : 'chapter_end',
    endingId: punished ? 'end_punished' : state.endingId,
  };
}

/**
 * Transitions from `'break_ritual'` to `'chapter_end'` (in `'plot'` mode) or
 * records the banquet round and returns to `'banquet_select'` (in `'banquet'` mode).
 *
 * @param {object} state
 * @param {object} story
 * @returns {object}
 */
export function finishBreakRitual(state, story) {
  if (state.mode === 'banquet') {
    const historyEntry = {
      round: state.round,
      cardId: state.currentCard?.id || null,
      cardTitle: state.currentCard?.title || state.currentCard?.name || '夜宴令',
      targetId: state.targetId,
      won: Boolean(state.lastConfrontationWon),
    };
    const nextState = {
      ...state,
      breakRitual: null,
      confrontation: null,
      banquetHistory: [...(state.banquetHistory || []), historyEntry],
    };
    return startBanquetRound(nextState, story);
  }

  return {
    ...state,
    phase: 'chapter_end',
    breakRitual: null,
    confrontation: null,
  };
}

/**
 * Advances Plot Mode from Chapter 1 → Chapter 2 → Chapter 3 → Finale & Banquet Mode unlock.
 *
 * @param {object} state
 * @param {object} story
 * @returns {object}
 */
export function advanceToNextChapter(state, story) {
  const chapters = Array.isArray(story?.chapters) ? story.chapters : [];
  const totalChapters = chapters.length || 3;
  const currentIdx = state?.chapterIndex ?? 0;

  const completedChapters = Array.isArray(state.completedChapters)
    ? [...state.completedChapters]
    : [];
  if (!completedChapters.includes(currentIdx)) {
    completedChapters.push(currentIdx);
  }

  const nextIdx = currentIdx + 1;
  if (nextIdx < totalChapters) {
    const nextChapter = chapters[nextIdx] || {};
    const nextCard = nextChapter.forcedCard || nextChapter.card || nextChapter.decree || null;
    const nextDayActions = nextChapter.dayActions ?? nextChapter.investigationActions ?? 2;

    return {
      ...state,
      chapterIndex: nextIdx,
      round: (state.round ?? 1) + 1,
      phase: 'assign_card',
      currentCard: nextCard,
      targetId: nextChapter.fixedTargetId || nextChapter.forcedTargetId || null,
      dayActionsLeft: nextDayActions,
      confrontation: null,
      breakRitual: null,
      lastInvestigationResult: null,
      lastRipples: [],
      lastConfrontationWon: null,
      lastNotice: null,
      completedChapters,
      eventLog: pushEventLog(state.eventLog, {
        type: 'chapter_advance',
        chapterIndex: nextIdx,
        text: `进入第 ${nextIdx + 1} 章：${nextChapter.title || `第${nextIdx + 1}夜`}。`,
      }),
    };
  }

  // Final plot chapter completed -> unlock Banquet Mode & trigger plot ending
  const endingId = resolvePlotEndingId(state, story);
  const meta = loadWebMeta();
  const unlockedEndings = meta.unlockedEndings.includes(endingId)
    ? meta.unlockedEndings
    : [...meta.unlockedEndings, endingId];
  const mergedSecrets = Array.from(
    new Set([...(meta.revealedSecrets || []), ...(state.revealedSecrets || [])])
  );
  saveWebMeta({
    ...meta,
    banquetUnlocked: true,
    unlockedEndings,
    revealedSecrets: mergedSecrets,
    completedRuns: (meta.completedRuns || 0) + 1,
  });

  return {
    ...state,
    phase: 'ending',
    endingId,
    banquetUnlocked: true,
    completedChapters,
    confrontation: null,
    breakRitual: null,
    lastNotice: null,
    eventLog: pushEventLog(state.eventLog, {
      type: 'plot_complete',
      endingId,
      text: '三章主线完结，已解锁【无尽夜宴模式】！',
    }),
  };
}

function resolvePlotEndingId(state, story) {
  if ((state.penalties ?? 0) >= (state.maxPenalties ?? MAX_PENALTIES)) {
    return 'end_punished';
  }
  const endings = story?.endings;
  if (Array.isArray(endings) && endings.length > 0) {
    const secretsCount = state.revealedSecrets?.length || 0;
    const perfect = endings.find(
      (e) =>
        e.id !== 'end_punished' &&
        (e.id === 'end_true' || e.id === 'end_mastermind' || e.minSecrets <= secretsCount)
    );
    if (perfect) return perfect.id;
    const fallback = endings.find((e) => e.id !== 'end_punished');
    if (fallback) return fallback.id;
  }
  if (endings && typeof endings === 'object') {
    const keys = Object.keys(endings).filter((k) => k !== 'end_punished');
    if (keys.length > 0) return keys[0];
  }
  return (state.revealedSecrets?.length || 0) >= 2 ? 'end_mastermind' : 'end_survivor';
}

/**
 * Starts a new Banquet Mode round by drawing a random card from `story.banquetPool.cards`,
 * allowing the player to target any of the 5 characters directly.
 *
 * @param {object} state
 * @param {object} story
 * @returns {object}
 */
export function startBanquetRound(state, story) {
  const poolCards = Array.isArray(story?.banquetPool?.cards) ? story.banquetPool.cards : [];
  const lastCardId = state?.currentCard?.id || null;

  let drawnCard = null;
  if (poolCards.length === 1) {
    drawnCard = poolCards[0];
  } else if (poolCards.length > 1) {
    const filtered = poolCards.filter((c) => c.id !== lastCardId);
    const source = filtered.length > 0 ? filtered : poolCards;
    drawnCard = source[Math.floor(Math.random() * source.length)];
  } else {
    drawnCard = {
      id: `banquet_fallback_${Date.now()}`,
      title: '暗堂死令',
      actionKind: 'harm',
      description: '老大掷下一张无名令签，今晚你必须亲手拿捏堂口里的某位人物。',
    };
  }

  const nextRound = state?.banquetHistory?.length ? state.banquetHistory.length + 1 : state?.round || 1;

  return {
    ...state,
    mode: 'banquet',
    phase: 'banquet_select',
    round: nextRound,
    currentCard: drawnCard,
    targetId: null,
    confrontation: null,
    breakRitual: null,
    lastNotice: null,
    endingId: null,
    eventLog: pushEventLog(state?.eventLog, {
      type: 'banquet_draw',
      cardId: drawnCard.id,
      text: `夜宴第 ${nextRound} 轮：抽中「${drawnCard.title || drawnCard.name || '暗堂令'}」。`,
    }),
  };
}

// ---------------------------------------------------------------------------
// 5. localStorage Persistence Helpers
// ---------------------------------------------------------------------------

function hasLocalStorage() {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
}

/**
 * Saves the current web engine game state to `localStorage`.
 * @param {object} state
 */
export function saveWebState(state) {
  if (!hasLocalStorage()) return;
  try {
    localStorage.setItem(WEB_SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

/**
 * Loads the saved web engine game state from `localStorage`, or `null` if absent/invalid.
 * @returns {object|null}
 */
export function loadWebState() {
  if (!hasLocalStorage()) return null;
  try {
    const raw = localStorage.getItem(WEB_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Clears the active web engine save slot from `localStorage`.
 */
export function clearWebState() {
  if (!hasLocalStorage()) return;
  try {
    localStorage.removeItem(WEB_SAVE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Saves persistent cross-run metadata (Banquet unlock, endings, revealed secrets).
 * @param {object} meta
 */
export function saveWebMeta(meta) {
  if (!hasLocalStorage()) return;
  try {
    localStorage.setItem(WEB_META_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Loads persistent cross-run metadata from `localStorage`.
 * @returns {{ banquetUnlocked: boolean, unlockedEndings: string[], revealedSecrets: string[], completedRuns: number }}
 */
export function loadWebMeta() {
  const fallback = {
    banquetUnlocked: false,
    unlockedEndings: [],
    revealedSecrets: [],
    completedRuns: 0,
  };
  if (!hasLocalStorage()) return fallback;
  try {
    const raw = localStorage.getItem(WEB_META_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      banquetUnlocked: Boolean(parsed?.banquetUnlocked),
      unlockedEndings: Array.isArray(parsed?.unlockedEndings) ? parsed.unlockedEndings : [],
      revealedSecrets: Array.isArray(parsed?.revealedSecrets) ? parsed.revealedSecrets : [],
      completedRuns: Number(parsed?.completedRuns) || 0,
    };
  } catch {
    return fallback;
  }
}
