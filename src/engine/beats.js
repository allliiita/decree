// 单一剧情文本 -> 画面模式「节拍」切分器
// 保证同一份文本在画面模式下每拍 <= ~40 字，台词带说话人名牌，旁白无名牌

const MAX_BEAT_LEN = 42;

function splitChunkByLength(text, maxLen = MAX_BEAT_LEN) {
  const clean = (text || '').trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  // 先按句末标点切分
  const sentences = clean.match(/[^。！？…]+[。！？…]*」?/g) || [clean];
  const result = [];

  for (const rawSent of sentences) {
    const sent = rawSent.trim();
    if (!sent) continue;
    if (sent.length <= maxLen) {
      // 如果可以和上一拍合并且不超过上限，则合并减少碎拍
      if (result.length > 0 && result[result.length - 1].length + sent.length <= maxLen) {
        result[result.length - 1] += sent;
      } else {
        result.push(sent);
      }
      continue;
    }

    // 超长句按逗号/分号/破折号拆分
    const clauses = sent.match(/[^，；：—]+[，；：—]*/g) || [sent];
    let buf = '';
    for (const c of clauses) {
      if (buf.length + c.length <= maxLen) {
        buf += c;
      } else {
        if (buf) result.push(buf.trim());
        buf = c;
      }
    }
    if (buf.trim()) result.push(buf.trim());
  }

  return result;
}

/**
 * 将一段包含旁白与「台词」的文本切成节拍数组
 * @param {string} text 原始文本
 * @param {object} opts { defaultSpeaker, charId, expression, sceneId }
 * @returns {Array<{ text: string, speaker: string|null, charId: string|null, expression: string, sceneId: string }>}
 */
export function textToBeats(text, opts = {}) {
  const {
    defaultSpeaker = null,
    charId = null,
    expression = 'calm',
    sceneId = 'corridor',
  } = opts;

  const raw = (text || '').trim();
  if (!raw) return [];

  // 如果整段就是引语（如太后懿旨）
  if (raw.startsWith('「') && raw.endsWith('」') && raw.indexOf('」') === raw.length - 1) {
    return splitChunkByLength(raw).map((chunk) => ({
      text: chunk,
      speaker: defaultSpeaker,
      charId,
      expression,
      sceneId,
    }));
  }

  // 按「...」切分旁白与角色台词，避免句末标点掉到下一拍开头
  const parts = raw.split(/(「[^」]+」[。！？…，；]*)/g).filter((p) => p && p.trim());
  const beats = [];

  for (const part of parts) {
    const trimmed = part.trim().replace(/^[。，、；：]+/, '');
    if (!trimmed) continue;
    const isQuote = trimmed.startsWith('「');
    const chunks = splitChunkByLength(trimmed);
    for (const chunk of chunks) {
      beats.push({
        text: chunk,
        speaker: isQuote ? defaultSpeaker : null,
        charId,
        expression,
        sceneId,
      });
    }
  }

  return beats;
}

// 根据台词/数值倾向推断角色表情（calm 平静 / angry 动怒 / tender 动情）
export function inferExpression(deltas = {}, hitSoftSpot = false) {
  if (hitSoftSpot) return 'angry';
  const fav = deltas.favor || 0;
  const amb = deltas.ambition || 0;
  if (fav <= -6 || amb <= -8) return 'angry';
  if (fav >= 8) return 'tender';
  return 'calm';
}
