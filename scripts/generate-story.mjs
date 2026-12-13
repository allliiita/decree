#!/usr/bin/env node
/**
 * 4-Stage DeepSeek Story Pipeline for Ensemble Web Narrative Prototype
 *
 * Usage:
 *   node scripts/generate-story.mjs --world gangster
 *   node scripts/generate-story.mjs --world palace
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';
const DEEPSEEK_MODEL = 'deepseek-chat';
const VALID_EXPRESSIONS = new Set(['calm', 'angry', 'tender']);
const VALID_CARD_TYPES = {
  kill: '杀戮',
  lust: '纵欲',
  extravagance: '奢靡',
  conquer: '征服',
};

const AI_SLOP_PATTERNS = [
  /仿佛/,
  /宛如/,
  /不由自主/,
  /空气.*凝固/,
  /眼神深邃/,
  /嘴角勾起一抹/,
  /惊涛骇浪/,
  /不易察觉/,
  /空气中弥漫/,
  /深吸一口气/,
  /眸色一暗/,
  /唇角微扬/,
  /一股寒意/,
  /心中暗道/,
  /百感交集/,
];

const WORLD_PRESETS = {
  gangster: {
    id: 'gangster',
    genreLabel: '港风/沪上现代黑色帮派群像剧',
    styleGuide:
      '王家卫与杜琪峰式的现代港沪黑色帮派群像剧。潮湿雨夜、霓虹霓影、老码头与暗堂。多用具体物件与动作（打火机、断表带、湿袖口、旧钥匙、茶渍账本、烟灰、铁门），台词极短有潜台词，人物绝不直白说出情绪。',
    scenes: {
      scene_club: {
        label: '霓虹夜总会暗房',
        file: 'bg_club',
        gradient:
          'radial-gradient(circle at 70% 20%, rgba(158, 59, 46, 0.28), transparent 58%), linear-gradient(180deg, #1a1112 0%, #0b090a 100%)',
      },
      scene_dock: {
        label: '雨夜旧码头',
        file: 'bg_dock',
        gradient:
          'radial-gradient(circle at 35% 18%, rgba(78, 109, 122, 0.28), transparent 60%), linear-gradient(180deg, #11161a 0%, #080b0d 100%)',
      },
      scene_mansion: {
        label: '半山老宅茶堂',
        file: 'bg_mansion',
        gradient:
          'radial-gradient(circle at 50% 16%, rgba(168, 121, 62, 0.24), transparent 60%), linear-gradient(180deg, #1a1510 0%, #0c0a08 100%)',
      },
      scene_car: {
        label: '黑车后座',
        file: 'bg_car',
        gradient:
          'radial-gradient(circle at 60% 24%, rgba(110, 82, 124, 0.25), transparent 58%), linear-gradient(180deg, #141218 0%, #09080c 100%)',
      },
      scene_alley: {
        label: '九龙潮湿后巷',
        file: 'bg_alley',
        gradient:
          'radial-gradient(circle at 45% 22%, rgba(122, 82, 74, 0.24), transparent 60%), linear-gradient(180deg, #151212 0%, #090808 100%)',
      },
    },
    castBlueprint: [
      { id: 'char_1', role: '黑帮继承人', isCore: true, portraitKey: 'g1_heir', accent: '#9e3b2e', initialAttitude: '疏' },
      { id: 'char_2', role: '前任情人', isCore: false, portraitKey: 'g2_ex', accent: '#b56b78', initialAttitude: '疏' },
      { id: 'char_3', role: '贴身司机', isCore: false, portraitKey: 'g3_driver', accent: '#4e6d7a', initialAttitude: '近' },
      { id: 'char_4', role: '头号打手', isCore: false, portraitKey: 'g4_henchman', accent: '#a8793e', initialAttitude: '敌' },
      { id: 'char_5', role: '堂口主母', isCore: false, portraitKey: 'g5_mother', accent: '#6e527c', initialAttitude: '疏' },
    ],
  },
  palace: {
    id: 'palace',
    genreLabel: '古风深宫权谋群像剧',
    styleGuide:
      '克制冷峻的深宫权谋剧。烛火、残茶、朱批、玉佩、雨打宫砖。以物件与微动作传递暗流，人物绝不直白抒情，台词凝练如刀。',
    scenes: {
      scene_club: {
        label: '西苑暖阁',
        file: 'bg_xiyuan',
        gradient:
          'radial-gradient(circle at 72% 24%, rgba(143, 74, 60, 0.26), transparent 58%), linear-gradient(180deg, #191311 0%, #0f0c0b 100%)',
      },
      scene_dock: {
        label: '户部值房',
        file: 'bg_hubu',
        gradient:
          'radial-gradient(circle at 65% 20%, rgba(154, 115, 64, 0.22), transparent 58%), linear-gradient(180deg, #191611 0%, #0f0d0a 100%)',
      },
      scene_mansion: {
        label: '慈宁宫佛堂',
        file: 'bg_cining',
        gradient:
          'radial-gradient(ellipse 75% 40% at 50% 12%, rgba(178, 134, 76, 0.16), transparent 65%), linear-gradient(180deg, #1b1512 0%, #100d0b 100%)',
      },
      scene_car: {
        label: '宫道夜色',
        file: 'bg_road',
        gradient:
          'radial-gradient(circle at 50% 15%, rgba(83, 102, 119, 0.24), transparent 62%), linear-gradient(180deg, #131518 0%, #0b0c0e 100%)',
      },
      scene_alley: {
        label: '御花园冷廊',
        file: 'bg_garden',
        gradient:
          'radial-gradient(circle at 40% 20%, rgba(122, 92, 115, 0.25), transparent 60%), linear-gradient(180deg, #181317 0%, #0e0b0d 100%)',
      },
    },
    castBlueprint: [
      { id: 'char_1', role: '东宫继承人', isCore: true, portraitKey: 'p1_xiaolin', accent: '#9e3b2e', initialAttitude: '疏' },
      { id: 'char_2', role: '旧日红颜', isCore: false, portraitKey: 'p2_xiaoheng', accent: '#b56b78', initialAttitude: '疏' },
      { id: 'char_3', role: '随侍内官', isCore: false, portraitKey: 'p3_xiaojue', accent: '#4e6d7a', initialAttitude: '近' },
      { id: 'char_4', role: '禁军统领', isCore: false, portraitKey: 'p4_xiaoche', accent: '#a8793e', initialAttitude: '敌' },
      { id: 'char_5', role: '垂帘太后', isCore: false, portraitKey: 'taihou', accent: '#6e527c', initialAttitude: '疏' },
    ],
  },
};

function parseArgs(argv) {
  const args = {
    world: 'gangster',
    out: path.join(REPO_ROOT, 'src', 'data', 'generatedStory.json'),
  };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--world' && argv[i + 1]) {
      args.world = argv[++i];
    } else if (argv[i] === '--out' && argv[i + 1]) {
      args.out = path.resolve(REPO_ROOT, argv[++i]);
    }
  }
  return args;
}

function getWorldPreset(worldName) {
  if (WORLD_PRESETS[worldName]) {
    return WORLD_PRESETS[worldName];
  }
  return {
    ...WORLD_PRESETS.gangster,
    id: worldName,
    genreLabel: `${worldName} 黑色悬疑群像剧`,
  };
}

async function callDeepSeek({ system, user, temperature = 0.75, maxTokens = 7500, label = 'API' }) {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    throw new Error('Missing DEEPSEEK_API_KEY environment variable.');
  }

  const maxAttempts = 3;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(DEEPSEEK_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: DEEPSEEK_MODEL,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
          temperature,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' },
        }),
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error(`DeepSeek HTTP ${response.status}: ${errText.slice(0, 300)}`);
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content || typeof content !== 'string') {
        throw new Error(`Empty response content from DeepSeek (${label})`);
      }

      const cleaned = content
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      return JSON.parse(cleaned);
    } catch (err) {
      lastError = err;
      console.warn(`[${label}] Attempt ${attempt}/${maxAttempts} failed: ${err.message}`);
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1500 * attempt));
      }
    }
  }

  throw new Error(`[${label}] Failed after ${maxAttempts} attempts: ${lastError?.message}`);
}

const SYSTEM_WRITER_PROMPT = `你是一位顶级港沪黑色电影编剧与互动叙事设计师。
你必须严格遵守以下创作铁律：
1. 只输出合法 JSON，不夹带任何解释文字或 Markdown 代码块。
2. 写作风格：港风/沪上现代黑色帮派剧，凌厉、潮湿、克制、重潜台词。
3. 细节落地：大量使用具体物件与小动作（打火机、断表带、湿袖口、旧钥匙、茶渍账本、火柴盒、雨伞滴水、铁闸声），绝不空洞抒情。
4. 禁止直白宣泄情绪：人物绝不说"我很愤怒/我很伤心/我恨你/我其实在乎你"，必须通过反问、冷话、转移话题或动作传递情绪。
5. 严格字数控制：每一句台词、旁白（text、intro、prompt、reply、successReply、failReply、wrongClueReply、winLine、loseLine、quote、summary、secretRevealText、hookMessage.text、rumorTo.text）必须 <= 36 个汉字！绝不超过 40 字。选项 label <= 16 个汉字。
6. 严禁 AI 套话：绝对禁止出现"仿佛、宛如、不由自主、空气凝固、眼神深邃、嘴角勾起一抹、惊涛骇浪、不易察觉、空气中弥漫、深吸一口气、眸色一暗、唇角微扬、心中暗道、百感交集"。`;

// ---------------------------------------------------------------------------
// Stage 1: World Bible
// ---------------------------------------------------------------------------
async function generateStage1WorldBible(preset) {
  console.log(`\n[Stage 1/4] Generating World Bible for "${preset.id}"...`);

  const userPrompt = `请为「${preset.genreLabel}」生成完整的 Stage 1 世界观圣经（World Bible），输出严格符合以下结构的 JSON：

风格要求：${preset.styleGuide}

固定场景（必须原样保留这 5 个 key，并可微调 label 使其契合故事，file 和 gradient 保持给定值）：
${JSON.stringify(preset.scenes, null, 2)}

固定 5 位角色骨架（必须严格保留这 5 个 id、isCore、portraitKey、accent、role，请为他们赋予极有港沪电影感的中文姓名、具象物件细节、性格、软肋、秘密与关系网）：
${JSON.stringify(preset.castBlueprint, null, 2)}

强约束：
1. 必须有且仅有 5 个角色（char_1 至 char_5），其中仅 char_1 的 isCore 为 true。
2. 角色关系网（relations）中，至少存在 **2 条隐藏秘密关系（"secret": true）**：
   - 例如：char_1（黑帮继承人）与 char_4（头号打手）之间存在隐秘血缘或替罪交易（kind: "secret_kin" 或 "secret_debt"，secret: true）；
   - 以及 char_2（前任情人）与 char_5（堂口主母）或 char_3（贴身司机）之间存在隐秘勾结/旧账（secret: true）。
   - 每条 relation 必须含 { "targetId": "char_X", "label": "4-8字关系", "kind": "lover|secret_kin|rival|debt|family|subordinate|secret_pact", "secret": true/false }，targetId 不可指向自己。
3. 生成 3 张核心线索卡（clues 字典：clue_1, clue_2, clue_3）：
   - 每张线索卡结构：{ "id": "clue_1", "title": "6-10字具象物证名", "desc": "20-34字说明", "sourceCharId": "char_X", "targetCharId": "char_Y", "revealsSecretBetween": ["char_A", "char_B"] }
   - 必须保证 sourceCharId !== targetCharId。
   - **强制设计**：
     - clue_1：由 char_3（贴身司机）或 char_2（前任情人）在第2章掉落（sourceCharId 设为 "char_3"），目标直指 "char_1"（targetCharId: "char_1"），揭开第一条秘密关系（revealsSecretBetween 对应某条 secret: true 的关系双方）！
     - clue_2：由 char_2（sourceCharId: "char_2"）掉落，目标直指 "char_4"（targetCharId: "char_4"），揭开第二条秘密关系！
     - clue_3：由 char_4（sourceCharId: "char_4"）掉落，目标直指 "char_5"（targetCharId: "char_5"），揭开堂口主母背后的致命旧账！
4. world 对象包含：id ("${preset.id}"), title (4-8字剧名), subtitle (8-16字副标题), hook (20-36字开篇钩子), forcedReason (20-36字为何主角被迫每夜执行强令牌), scenes。

请输出如下顶层 JSON（characters 中每个角色必须严格包含 id, name, role, isCore, initialAttitude, portraitKey, accent, objectDetail, personality, softSpot, secret, relations 这些键，且 5 人的 objectDetail 和 softSpot 必须各不相同、高度具象）：
{
  "world": {
    "id": "${preset.id}",
    "title": "...",
    "subtitle": "...",
    "hook": "...",
    "forcedReason": "...",
    "scenes": { ... }
  },
  "characters": [
    {
      "id": "char_1",
      "name": "...",
      "role": "${preset.castBlueprint[0].role}",
      "isCore": true,
      "initialAttitude": "疏",
      "portraitKey": "${preset.castBlueprint[0].portraitKey}",
      "accent": "${preset.castBlueprint[0].accent}",
      "objectDetail": "10-20字专属具象物件与动作细节（如：铜壳打火机总在左手转三圈）",
      "personality": "10-24字冷峻性格速写",
      "softSpot": "8-18字具体软肋",
      "secret": "14-30字致命秘密",
      "relations": [
        { "targetId": "char_2", "label": "...", "kind": "lover", "secret": false }
      ]
    }
  ],
  "clues": {
    "clue_1": { ... },
    "clue_2": { ... },
    "clue_3": { ... }
  }
}`;

  const raw = await callDeepSeek({
    system: SYSTEM_WRITER_PROMPT,
    user: userPrompt,
    temperature: 0.8,
    maxTokens: 4500,
    label: 'Stage1-WorldBible',
  });

  // Enforce deterministic scene files/gradients and character IDs/portraitKeys
  const world = {
    id: preset.id,
    title: raw.world?.title || '潮夜暗契',
    subtitle: raw.world?.subtitle || '雨落旧码头，谁先亮出底牌',
    hook: raw.world?.hook || '龙头失踪第七夜，桌上多了一副染血的令牌。',
    forcedReason: raw.world?.forcedReason || '堂口规矩：接了暗牌不办，天亮前就得沉海。',
    scenes: {},
  };

  for (const [sceneKey, presetScene] of Object.entries(preset.scenes)) {
    const genScene = raw.world?.scenes?.[sceneKey];
    world.scenes[sceneKey] = {
      label: genScene?.label || presetScene.label,
      file: presetScene.file,
      gradient: presetScene.gradient,
    };
  }

  const charById = new Map((raw.characters || []).map((c) => [c.id, c]));
  const characters = preset.castBlueprint.map((bp, idx) => {
    const gen = charById.get(bp.id) || (raw.characters || [])[idx] || {};
    const validIds = new Set(preset.castBlueprint.map((b) => b.id));
    const relations = Array.isArray(gen.relations)
      ? gen.relations
          .filter((r) => r && validIds.has(r.targetId) && r.targetId !== bp.id)
          .map((r) => ({
            targetId: r.targetId,
            label: String(r.label || '旧识'),
            kind: String(r.kind || 'rival'),
            secret: Boolean(r.secret),
          }))
      : [];
    return {
      id: bp.id,
      name: String(gen.name || `人物${idx + 1}`),
      role: bp.role,
      isCore: bp.isCore,
      initialAttitude: ['亲', '近', '疏', '敌'].includes(gen.initialAttitude)
        ? gen.initialAttitude
        : bp.initialAttitude,
      portraitKey: bp.portraitKey,
      accent: bp.accent,
      objectDetail: String(gen.objectDetail || '旧铜壳打火机'),
      personality: String(gen.personality || '话少手冷'),
      softSpot: String(gen.softSpot || '旧年旧账'),
      secret: String(gen.secret || '夜半码头私会'),
      relations,
    };
  });

  // Ensure at least 2 secret relations exist
  let secretCount = characters.reduce(
    (acc, c) => acc + c.relations.filter((r) => r.secret).length,
    0,
  );
  if (secretCount < 2) {
    characters[0].relations.push({
      targetId: 'char_4',
      label: '隐秘同父兄弟',
      kind: 'secret_kin',
      secret: true,
    });
    characters[1].relations.push({
      targetId: 'char_5',
      label: '暗账共谋',
      kind: 'secret_pact',
      secret: true,
    });
  }

  const clues = {};
  for (const clueId of ['clue_1', 'clue_2', 'clue_3']) {
    const c = raw.clues?.[clueId];
    if (c) {
      clues[clueId] = {
        id: clueId,
        title: String(c.title || '沾茶渍的旧钥匙'),
        desc: String(c.desc || '旧码头三号仓的铜钥匙，齿痕刚挫过。'),
        sourceCharId: c.sourceCharId,
        targetCharId: c.targetCharId,
        revealsSecretBetween: Array.isArray(c.revealsSecretBetween)
          ? c.revealsSecretBetween.slice(0, 2)
          : ['char_1', 'char_4'],
      };
    }
  }

  console.log(
    `[Stage 1/4] Done: "${world.title}", ${characters.length} characters, ${Object.keys(clues).length} clues.`,
  );
  return { world, characters, clues };
}

// ---------------------------------------------------------------------------
// Stage 2: Chapters 1, 2, 3 (one chapter per API call)
// ---------------------------------------------------------------------------
async function generateSingleChapter({ bible, chapterNum, previousSummaries }) {
  console.log(`\n[Stage 2/4] Generating Chapter ${chapterNum}/3...`);

  const charSummary = bible.characters.map((c) => ({
    id: c.id,
    name: c.name,
    role: c.role,
    isCore: c.isCore,
    objectDetail: c.objectDetail,
    softSpot: c.softSpot,
    secret: c.secret,
    relations: c.relations,
  }));

  const sceneKeys = Object.keys(bible.world.scenes);
  const clue1 = bible.clues.clue_1;
  const clue2 = bible.clues.clue_2;
  const clue3 = bible.clues.clue_3;

  let chapterSpec = '';
  if (chapterNum === 1) {
    chapterSpec = `【第 1 章定位：教学破冰章】
- number: 1
- dayActions: 1（白天仅 1 次行动）
- forcedCard: type 为 "conquer"，verb 为 "征服"，allowedTargets 必须仅为 ["char_3"]（仅 1 个允许目标：贴身司机 char_3）。
- 教学目标：让玩家顺畅体验「接牌 -> 白天找人套话 -> 夜晚对峙收服」，节奏凌厉且对峙必胜友好（safe 与 risky 都有清晰反馈）。
- investigations：必须包含全部 5 位角色（char_1, char_2, char_3, char_4, char_5），每人提供 2 个话题（t1, t2）。本章暂不掉落核心线索（dropClueId 均为 null），但可埋下伏笔并触发 rumorTo。
- confrontations：必须包含 "char_3"，且 rounds 必须严格为 4 轮！clueReactions 为 {}。`;
  } else if (chapterNum === 2) {
    chapterSpec = `【第 2 章定位：暗流与首张关键线索掉落】
- number: 2
- dayActions: 2（白天 2 次行动）
- forcedCard: type 为 "lust" 或 "extravagance"（verb 对应 "纵欲" 或 "奢靡"），allowedTargets 必须为 ["char_2", "char_4"]（2 个允许目标）。
- **核心线索掉落要求**：
  - 在 investigations["${clue1.sourceCharId}"] 的某一个明确话题中，必须设置 "dropClueId": "clue_1"（玩家选该话题即可拿到第一张关键线索卡 clue_1：${clue1.title}）！
  - 在 investigations["${clue2.sourceCharId}"] 的某一个话题中，也可设置 "dropClueId": "clue_2"（线索卡 clue_2：${clue2.title}）。
  - 其余话题 dropClueId 为 null。
- investigations：必须包含全部 5 位角色（char_1..char_5），每人 2 个话题（t1, t2）。
- confrontations：必须同时包含 "char_2" 和 "char_4"，每人 rounds 必须严格为 4 轮！
  - 如果 clue_2.targetCharId === "char_4"（或 "char_2"），请在对应角色的 clueReactions 中配置 "clue_2": { "correct": true, "progressBoost": 48, "revealBeats": [...2句带 impact: true 的爆裂台词...], "secretRevealText": "..." }。`;
  } else {
    chapterSpec = `【第 3 章定位：高潮对峙与跨角色亮证爆破】
- number: 3
- dayActions: 2（白天 2 次行动）
- forcedCard: type 为 "kill"（verb 为 "杀戮"）或 "conquer"（verb 为 "征服"），allowedTargets 必须为 ["char_1", "char_5"]（必须包含核心黑帮继承人 char_1，以及堂口主母 char_5）。
- **核心线索掉落与跨角色爆破要求（极其重要）**：
  - 在 investigations["${clue3.sourceCharId}"] 的明确话题中设置 "dropClueId": "clue_3"；同时也在 investigations["${clue1.sourceCharId}"] 的一个兜底话题中允许掉落 "clue_1"（以防玩家第2章错过）。
  - 在 confrontations["char_1"].clueReactions 中，必须包含 "clue_1"：
    {
      "correct": true,
      "progressBoost": 48,
      "revealBeats": [
        { "speaker": "${bible.characters[0].name}", "charId": "char_1", "expression": "angry", "impact": true, "text": "..." },
        { "speaker": "${bible.characters[0].name}", "charId": "char_1", "expression": "tender", "impact": true, "text": "..." }
      ],
      "secretRevealText": "揭穿秘密关系的一句短评（<=32字）"
    }
    这样从 ${clue1.sourceCharId} 拿到的 clue_1 就能在 char_1 的对峙中直接引爆并揭穿隐藏关系！
  - 在 confrontations["char_5"].clueReactions 中，同样为 "clue_3"（或 "clue_2"）配置 "correct": true, "progressBoost": 48, revealBeats (带 impact: true), secretRevealText！
- investigations：必须包含全部 5 位角色（char_1..char_5），每人 2 个话题（t1, t2）。
- confrontations：必须同时包含 "char_1" 和 "char_5"，每人 rounds 必须严格为 4 轮！`;
  }

  const userPrompt = `请根据以下世界观圣经，严格生成【第 ${chapterNum} 章】的完整 JSON 对象。

世界观：
${JSON.stringify({ world: { ...bible.world, scenes: sceneKeys }, characters: charSummary, clues: bible.clues }, null, 2)}

前情提要：
${previousSummaries.length ? previousSummaries.join('\n') : '这是第一章，故事刚刚开始。'}

${chapterSpec}

严格字段规范（所有 id 必须与世界观圣经 100% 匹配，expression 只能是 "calm" | "angry" | "tender"，每句台词/旁白 <= 36 字）：
{
  "number": ${chapterNum},
  "title": "4-8字章回名",
  "sceneId": "${sceneKeys[0]}",
  "introBeats": [
    { "speaker": null, "charId": null, "expression": "calm", "text": "旁白句(<=36字)" },
    { "speaker": "角色名", "charId": "char_X", "expression": "calm", "text": "对白(<=36字)" }
  ],
  "forcedCard": {
    "type": "conquer|lust|extravagance|kill",
    "verb": "征服|纵欲|奢靡|杀戮",
    "command": "12-28字强令要求",
    "allowedTargets": ["char_X"]
  },
  "dayActions": ${chapterNum === 1 ? 1 : 2},
  "investigations": {
    "char_1": {
      "sceneId": "scene_*",
      "intro": "12-30字进场动作描写",
      "topics": [
        {
          "id": "t1",
          "label": "6-14字话题选项",
          "replyBeats": [
            { "speaker": "角色名", "charId": "char_1", "expression": "calm", "text": "<=36字" },
            { "speaker": "角色名", "charId": "char_1", "expression": "angry", "text": "<=36字" }
          ],
          "attitudeShift": 1,
          "dropClueId": null,
          "rumorTo": { "charId": "char_2", "text": "<=32字风声传到另一人耳中" }
        },
        { "id": "t2", "label": "...", "replyBeats": [...], "attitudeShift": 0, "dropClueId": null, "rumorTo": null }
      ]
    }
    // ...必须完整包含 char_1, char_2, char_3, char_4, char_5 五个键！
  },
  "confrontations": {
    "目标charId": {
      "sceneId": "scene_*",
      "openingBeats": [
        { "speaker": null, "charId": null, "expression": "calm", "text": "<=36字" },
        { "speaker": "角色名", "charId": "char_X", "expression": "calm", "text": "<=36字" }
      ],
      "rounds": [
        // 必须严格 4 个回合！
        {
          "prompt": "对方抛出的压迫句(<=36字)",
          "safe": { "label": "稳妥应对(<=14字)", "reply": "对方反应(<=36字)", "expression": "calm" },
          "risky": { "label": "冒险逼问(<=14字)", "successReply": "逼问得手(<=36字)", "failReply": "逼问受挫(<=36字)" }
        }
      ],
      "clueReactions": {},
      "wrongClueReply": "亮错线索时对方的冷嘲(<=36字)",
      "winLine": "对峙胜出时对方松口(<=36字)",
      "loseLine": "对峙失败时对方的冷脸(<=36字)"
    }
  },
  "endingCard": {
    "title": "4-8字章末结算题名",
    "seal": "契|血|暗|破|债 选一字",
    "summary": "18-34字本章局势总结",
    "quote": "12-28字黑色电影金句"
  },
  "hookMessage": {
    "fromCharId": "char_X",
    "text": "16-34字留钩子短信/传话"
  }
}`;

  const ch = await callDeepSeek({
    system: SYSTEM_WRITER_PROMPT,
    user: userPrompt,
    temperature: 0.78,
    maxTokens: 7800,
    label: `Stage2-Chapter${chapterNum}`,
  });

  console.log(`[Stage 2/4] Chapter ${chapterNum} generated: "${ch.title}"`);
  return ch;
}

// ---------------------------------------------------------------------------
// Stage 3: Banquet Pool
// ---------------------------------------------------------------------------
async function generateStage3BanquetPool(bible) {
  console.log('\n[Stage 3/4] Generating Banquet Pool (8 cards + 5x4 generic rounds)...');

  const charSummary = bible.characters.map((c) => ({
    id: c.id,
    name: c.name,
    role: c.role,
    objectDetail: c.objectDetail,
    personality: c.personality,
    softSpot: c.softSpot,
  }));

  const userPrompt = `请为「${bible.world.title}」生成 Stage 3 的自由夜宴随机池（banquetPool），严格输出以下 JSON 结构：

人物表：
${JSON.stringify(charSummary, null, 2)}

要求：
1. cards：必须严格包含 8 张随机强令牌（id 为 b1 到 b8），均匀覆盖 4 种类型（每种 2 张）：
   - "kill" -> verb "杀戮"
   - "lust" -> verb "纵欲"
   - "extravagance" -> verb "奢靡"
   - "conquer" -> verb "征服"
   每张牌 command 为 12-28 字具体可执行的黑色帮派指令。
2. genericRounds：必须包含全部 5 位角色（char_1, char_2, char_3, char_4, char_5），每人严格包含 4 个回合（4 rounds）的对峙模板：
   - prompt (<=36字，带具体物件或暗流)
   - safe: { "label": "<=14字", "reply": "<=36字", "expression": "calm|angry|tender" }
   - risky: { "label": "<=14字", "successReply": "<=36字", "failReply": "<=36字" }

输出 JSON：
{
  "cards": [
    { "id": "b1", "type": "kill", "verb": "杀戮", "command": "..." }
  ],
  "genericRounds": {
    "char_1": [ ...4 rounds... ],
    "char_2": [ ...4 rounds... ],
    "char_3": [ ...4 rounds... ],
    "char_4": [ ...4 rounds... ],
    "char_5": [ ...4 rounds... ]
  }
}`;

  const pool = await callDeepSeek({
    system: SYSTEM_WRITER_PROMPT,
    user: userPrompt,
    temperature: 0.8,
    maxTokens: 6500,
    label: 'Stage3-BanquetPool',
  });

  console.log(
    `[Stage 3/4] Done: ${pool.cards?.length || 0} banquet cards, ${Object.keys(pool.genericRounds || {}).length} character round sets.`,
  );
  return pool;
}

// ---------------------------------------------------------------------------
// Stage 4: Normalization, Validation & Polish Pass
// ---------------------------------------------------------------------------
function normalizeExpression(expr) {
  return VALID_EXPRESSIONS.has(expr) ? expr : 'calm';
}

function normalizeStoryStructure(story, preset) {
  const validCharIds = new Set(story.characters.map((c) => c.id));
  const charMap = new Map(story.characters.map((c) => [c.id, c]));
  const validSceneIds = new Set(Object.keys(story.world.scenes));
  const defaultScene = Object.keys(story.world.scenes)[0] || 'scene_club';
  const validClueIds = new Set(Object.keys(story.clues));

  const fixScene = (s) => (validSceneIds.has(s) ? s : defaultScene);
  const fixChar = (id, fallback = 'char_1') => (validCharIds.has(id) ? id : fallback);
  const fixBeat = (b, fallbackCharId = null) => {
    const cid = b?.charId && validCharIds.has(b.charId) ? b.charId : fallbackCharId;
    return {
      speaker: cid ? charMap.get(cid).name : (b?.speaker || null),
      charId: cid,
      expression: normalizeExpression(b?.expression),
      ...(b?.impact ? { impact: true } : {}),
      text: String(b?.text || '雨点敲在窗玻璃上。').trim(),
    };
  };

  const fixRound = (r, charId) => {
    const cname = charMap.get(charId)?.name || '对方';
    return {
      prompt: String(r?.prompt || `${cname}敲了敲桌沿，没接话。`).trim(),
      safe: {
        label: String(r?.safe?.label || '按兵不动').trim(),
        reply: String(r?.safe?.reply || '“你倒是沉得住气。”').trim(),
        expression: normalizeExpression(r?.safe?.expression),
      },
      risky: {
        label: String(r?.risky?.label || '当面逼问').trim(),
        successReply: String(r?.risky?.successReply || '对方指尖一顿，松了半寸口风。').trim(),
        failReply: String(r?.risky?.failReply || '“少在我面前耍花枪。”').trim(),
      },
    };
  };

  // Fix banquetPool first so we can reuse genericRounds as fallback if any chapter round < 4
  const expectedTypes = ['kill', 'kill', 'lust', 'lust', 'extravagance', 'extravagance', 'conquer', 'conquer'];
  const rawCards = Array.isArray(story.banquetPool?.cards) ? story.banquetPool.cards : [];
  story.banquetPool = {
    cards: expectedTypes.map((fallbackType, idx) => {
      const c = rawCards[idx] || {};
      const type = VALID_CARD_TYPES[c.type] ? c.type : fallbackType;
      return {
        id: `b${idx + 1}`,
        type,
        verb: VALID_CARD_TYPES[type],
        command: String(c.command || '天亮前逼对方交出那枚铜钥匙。').trim(),
      };
    }),
    genericRounds: {},
  };

  const rawGeneric = story._rawBanquetGeneric || {};
  for (const ch of story.characters) {
    const list = Array.isArray(rawGeneric[ch.id]) ? rawGeneric[ch.id] : [];
    const fixed = list.slice(0, 4).map((r) => fixRound(r, ch.id));
    while (fixed.length < 4) {
      fixed.push(fixRound(fixed[fixed.length - 1] || {}, ch.id));
    }
    story.banquetPool.genericRounds[ch.id] = fixed;
  }
  delete story._rawBanquetGeneric;

  // Normalize chapters
  const expectedTargetsByCh = {
    1: ['char_3'],
    2: ['char_2', 'char_4'],
    3: ['char_1', 'char_5'],
  };

  story.chapters = story.chapters.map((ch, idx) => {
    const num = idx + 1;
    const rawAllowed = Array.isArray(ch?.forcedCard?.allowedTargets)
      ? ch.forcedCard.allowedTargets.filter((id) => validCharIds.has(id))
      : [];
    const allowedTargets =
      num === 1
        ? [rawAllowed[0] || 'char_3']
        : rawAllowed.length >= 2
          ? rawAllowed.slice(0, 2)
          : expectedTargetsByCh[num];

    if (num === 3 && !allowedTargets.includes('char_1')) {
      allowedTargets[0] = 'char_1';
    }

    const cardType = VALID_CARD_TYPES[ch?.forcedCard?.type]
      ? ch.forcedCard.type
      : num === 1
        ? 'conquer'
        : num === 2
          ? 'lust'
          : 'kill';

    const investigations = {};
    for (const c of story.characters) {
      const inv = ch?.investigations?.[c.id];
      const rawTopics = Array.isArray(inv?.topics) && inv.topics.length > 0 ? inv.topics : [];
      const topics = (rawTopics.length > 0 ? rawTopics : [{ id: 't1', label: '试探口风' }]).map((t, ti) => {
        const dropId = t?.dropClueId && validClueIds.has(t.dropClueId) ? t.dropClueId : null;
        const rumor =
          t?.rumorTo && validCharIds.has(t.rumorTo.charId) && t.rumorTo.text
            ? { charId: t.rumorTo.charId, text: String(t.rumorTo.text).trim() }
            : null;
        const beats =
          Array.isArray(t?.replyBeats) && t.replyBeats.length > 0
            ? t.replyBeats.map((b) => fixBeat(b, c.id))
            : [fixBeat({ charId: c.id, expression: 'calm', text: '“这事你别打听。”' }, c.id)];
        return {
          id: String(t?.id || `t${ti + 1}`),
          label: String(t?.label || '试探旧账').trim(),
          replyBeats: beats,
          attitudeShift: typeof t?.attitudeShift === 'number' ? Math.max(-2, Math.min(2, Math.round(t.attitudeShift))) : 0,
          dropClueId: dropId,
          rumorTo: rumor,
        };
      });

      investigations[c.id] = {
        sceneId: fixScene(inv?.sceneId),
        intro: String(inv?.intro || `${c.name}独自坐在暗处擦拭${c.objectDetail}。`).trim(),
        topics,
      };
    }

    const confrontations = {};
    for (const targetId of allowedTargets) {
      const conf = ch?.confrontations?.[targetId] || {};
      const c = charMap.get(targetId);
      const rawRounds = Array.isArray(conf.rounds) ? conf.rounds : [];
      const rounds = rawRounds.slice(0, 4).map((r) => fixRound(r, targetId));
      while (rounds.length < 4) {
        const fallbackRound = story.banquetPool.genericRounds[targetId][rounds.length];
        rounds.push(fixRound(fallbackRound, targetId));
      }

      const clueReactions = {};
      if (conf.clueReactions && typeof conf.clueReactions === 'object') {
        for (const [cid, react] of Object.entries(conf.clueReactions)) {
          if (!validClueIds.has(cid)) continue;
          const rBeats = Array.isArray(react?.revealBeats) && react.revealBeats.length > 0
            ? react.revealBeats.map((b) => ({ ...fixBeat(b, targetId), impact: true }))
            : [{ ...fixBeat({ charId: targetId, expression: 'angry', text: '“这东西从哪翻出来的？”' }, targetId), impact: true }];
          clueReactions[cid] = {
            correct: Boolean(react?.correct),
            progressBoost: react?.correct ? 48 : Number(react?.progressBoost || 0),
            revealBeats: rBeats,
            secretRevealText: String(react?.secretRevealText || '旧日隐秘关系浮出水面。').trim(),
          };
        }
      }

      confrontations[targetId] = {
        sceneId: fixScene(conf.sceneId),
        openingBeats:
          Array.isArray(conf.openingBeats) && conf.openingBeats.length > 0
            ? conf.openingBeats.map((b) => fixBeat(b, targetId))
            : [fixBeat({ charId: targetId, expression: 'calm', text: '“这么晚来，带了什么牌？”' }, targetId)],
        rounds,
        clueReactions,
        wrongClueReply: String(conf.wrongClueReply || '“拿这种废纸糊弄我？”').trim(),
        winLine: String(conf.winLine || `${c.name}合上打火机，点了点头。`).trim(),
        loseLine: String(conf.loseLine || '“话不投机，滚出去。”').trim(),
      };
    }

    return {
      number: num,
      title: String(ch?.title || `第${num}夜`).trim(),
      sceneId: fixScene(ch?.sceneId),
      introBeats:
        Array.isArray(ch?.introBeats) && ch.introBeats.length > 0
          ? ch.introBeats.map((b) => fixBeat(b, null))
          : [fixBeat({ speaker: null, charId: null, text: '雨越下越沉，牌桌还没散。' }, null)],
      forcedCard: {
        type: cardType,
        verb: VALID_CARD_TYPES[cardType],
        command: String(ch?.forcedCard?.command || '天亮前拿下对方口风。').trim(),
        allowedTargets,
      },
      dayActions: num === 1 ? 1 : 2,
      investigations,
      confrontations,
      endingCard: {
        title: String(ch?.endingCard?.title || `夜局第${num}折`).trim(),
        seal: String(ch?.endingCard?.seal || '契').slice(0, 1),
        summary: String(ch?.endingCard?.summary || '今夜风声已起，明日见分晓。').trim(),
        quote: String(ch?.endingCard?.quote || '欠的账，总要在雨夜算清。').trim(),
      },
      hookMessage: {
        fromCharId: fixChar(ch?.hookMessage?.fromCharId, 'char_2'),
        text: String(ch?.hookMessage?.text || '明天老地方见，别带外人。').trim(),
      },
    };
  });

  // Guarantee Chapter 2 drops clue_1 from clue_1.sourceCharId
  const ch2 = story.chapters[1];
  const clue1 = story.clues.clue_1;
  if (ch2 && clue1) {
    const ch2Drops = Object.values(ch2.investigations).flatMap((inv) =>
      inv.topics.map((t) => t.dropClueId).filter(Boolean),
    );
    if (!ch2Drops.includes('clue_1')) {
      const srcInv = ch2.investigations[clue1.sourceCharId] || ch2.investigations.char_3;
      if (srcInv?.topics?.[0]) {
        srcInv.topics[0].dropClueId = 'clue_1';
      }
    }
  }

  // Guarantee Chapter 3 has cross-character clue explosion (correct: true, progressBoost: 48)
  const ch3 = story.chapters[2];
  if (ch3 && clue1) {
    const targetConf = ch3.confrontations[clue1.targetCharId] || ch3.confrontations.char_1;
    if (targetConf && !targetConf.clueReactions.clue_1?.correct) {
      const targetChar = charMap.get(clue1.targetCharId) || story.characters[0];
      targetConf.clueReactions.clue_1 = {
        correct: true,
        progressBoost: 48,
        revealBeats: [
          {
            speaker: targetChar.name,
            charId: targetChar.id,
            expression: 'angry',
            impact: true,
            text: `“${clue1.title}……谁给你的？”`,
          },
          {
            speaker: targetChar.name,
            charId: targetChar.id,
            expression: 'tender',
            impact: true,
            text: '“那晚码头的账，你真敢翻？”',
          },
        ],
        secretRevealText: `物证「${clue1.title}」当场揭开了两人隐秘旧账。`,
      };
    }
  }

  return story;
}

function collectDialogueRefs(story) {
  const refs = [];
  const add = (pathKey, obj, field, maxLen = 42) => {
    if (obj && typeof obj[field] === 'string') {
      refs.push({ pathKey, obj, field, maxLen });
    }
  };

  add('world.hook', story.world, 'hook', 42);
  add('world.forcedReason', story.world, 'forcedReason', 42);

  for (const [cid, clue] of Object.entries(story.clues)) {
    add(`clues.${cid}.desc`, clue, 'desc', 42);
  }

  for (const ch of story.chapters) {
    const p = `ch${ch.number}`;
    ch.introBeats.forEach((b, i) => add(`${p}.intro.${i}`, b, 'text', 42));
    add(`${p}.forcedCard.command`, ch.forcedCard, 'command', 42);

    for (const [cid, inv] of Object.entries(ch.investigations)) {
      add(`${p}.inv.${cid}.intro`, inv, 'intro', 42);
      inv.topics.forEach((t, ti) => {
        t.replyBeats.forEach((b, bi) => add(`${p}.inv.${cid}.t${ti}.b${bi}`, b, 'text', 42));
        if (t.rumorTo) add(`${p}.inv.${cid}.t${ti}.rumor`, t.rumorTo, 'text', 42);
      });
    }

    for (const [cid, conf] of Object.entries(ch.confrontations)) {
      conf.openingBeats.forEach((b, i) => add(`${p}.conf.${cid}.open.${i}`, b, 'text', 42));
      conf.rounds.forEach((r, ri) => {
        add(`${p}.conf.${cid}.r${ri}.prompt`, r, 'prompt', 42);
        add(`${p}.conf.${cid}.r${ri}.safe`, r.safe, 'reply', 42);
        add(`${p}.conf.${cid}.r${ri}.riskyOk`, r.risky, 'successReply', 42);
        add(`${p}.conf.${cid}.r${ri}.riskyFail`, r.risky, 'failReply', 42);
      });
      for (const [clueId, react] of Object.entries(conf.clueReactions)) {
        react.revealBeats.forEach((b, bi) => add(`${p}.conf.${cid}.clue.${clueId}.b${bi}`, b, 'text', 42));
        add(`${p}.conf.${cid}.clue.${clueId}.secret`, react, 'secretRevealText', 42);
      }
      add(`${p}.conf.${cid}.wrongClue`, conf, 'wrongClueReply', 42);
      add(`${p}.conf.${cid}.win`, conf, 'winLine', 42);
      add(`${p}.conf.${cid}.lose`, conf, 'loseLine', 42);
    }

    add(`${p}.ending.summary`, ch.endingCard, 'summary', 42);
    add(`${p}.ending.quote`, ch.endingCard, 'quote', 42);
    add(`${p}.hookMessage`, ch.hookMessage, 'text', 42);
  }

  story.banquetPool.cards.forEach((c, i) => add(`banquet.card.${i}`, c, 'command', 42));
  for (const [cid, rounds] of Object.entries(story.banquetPool.genericRounds)) {
    rounds.forEach((r, ri) => {
      add(`banquet.gen.${cid}.r${ri}.prompt`, r, 'prompt', 42);
      add(`banquet.gen.${cid}.r${ri}.safe`, r.safe, 'reply', 42);
      add(`banquet.gen.${cid}.r${ri}.riskyOk`, r.risky, 'successReply', 42);
      add(`banquet.gen.${cid}.r${ri}.riskyFail`, r.risky, 'failReply', 42);
    });
  }

  return refs;
}

function isLineFlagged(text, maxLen = 42) {
  if (text.length > maxLen) return true;
  return AI_SLOP_PATTERNS.some((re) => re.test(text));
}

function hardTrimLine(text, maxLen = 42) {
  if (text.length <= maxLen) return text;
  const sliced = text.slice(0, maxLen - 1);
  const lastPunc = Math.max(
    sliced.lastIndexOf('。'),
    sliced.lastIndexOf('？'),
    sliced.lastIndexOf('！'),
    sliced.lastIndexOf('”'),
    sliced.lastIndexOf('，'),
  );
  if (lastPunc >= Math.floor(maxLen * 0.55)) {
    const base = sliced.slice(0, lastPunc + 1);
    return base.endsWith('，') ? `${base.slice(0, -1)}。` : base;
  }
  const hasOpenQuote = (sliced.match(/“/g) || []).length > (sliced.match(/”/g) || []).length;
  return hasOpenQuote ? `${sliced.slice(0, maxLen - 2)}。”` : `${sliced}。`;
}

async function runStage4ValidateAndPolish(story, preset) {
  console.log('\n[Stage 4/4] Running automated validation & noir polish pass...');

  normalizeStoryStructure(story, preset);

  const refs = collectDialogueRefs(story);
  const flagged = refs.filter((r) => isLineFlagged(r.obj[r.field], r.maxLen));

  console.log(`[Stage 4/4] Checked ${refs.length} lines; flagged ${flagged.length} lines (>42 chars or AI-slop).`);

  if (flagged.length > 0) {
    // Polish in batches of 35 lines
    const batchSize = 35;
    for (let i = 0; i < flagged.length; i += batchSize) {
      const batch = flagged.slice(i, i + batchSize);
      const payload = {};
      for (const item of batch) {
        payload[item.pathKey] = item.obj[item.field];
      }

      const polishPrompt = `下面这些台词或旁白超长（超过42字）或带有AI套话。请逐条精炼改写为港沪黑色电影风格的短句：
要求：
1. 保持原有剧情信息、潜台词与人称不变；
2. 每条严格 <= 36 个汉字（绝不超过 40 字）；
3. 绝对禁用"仿佛、宛如、不由自主、空气凝固、眼神深邃、嘴角勾起、惊涛骇浪、不易察觉、深吸一口气"等套话；
4. 返回 JSON 对象：{ "rewrites": { "<原key>": "<改写后文本>" } }，key 必须完全一致。

待改写清单：
${JSON.stringify(payload, null, 2)}`;

      try {
        const res = await callDeepSeek({
          system: SYSTEM_WRITER_PROMPT,
          user: polishPrompt,
          temperature: 0.5,
          maxTokens: 4000,
          label: `Stage4-Polish-${Math.floor(i / batchSize) + 1}`,
        });
        const rewrites = res?.rewrites || res || {};
        for (const item of batch) {
          const next = rewrites[item.pathKey];
          if (typeof next === 'string' && next.trim().length > 0) {
            item.obj[item.field] = next.trim();
          }
        }
      } catch (err) {
        console.warn(`[Stage 4/4] Polish batch failed (${err.message}); applying safe trim fallback.`);
      }
    }
  }

  // Final strict guard: ensure zero lines exceed 42 chars
  let hardTrimmed = 0;
  for (const item of refs) {
    if (item.obj[item.field].length > item.maxLen) {
      item.obj[item.field] = hardTrimLine(item.obj[item.field], item.maxLen);
      hardTrimmed++;
    }
  }
  if (hardTrimmed > 0) {
    console.log(`[Stage 4/4] Hard-trimmed ${hardTrimmed} residual long lines to <= 42 chars.`);
  }

  // Final strict structural assertions
  const errors = validateStorySchema(story);
  if (errors.length > 0) {
    throw new Error(`Schema validation failed:\n- ${errors.join('\n- ')}`);
  }

  console.log('[Stage 4/4] All schema, reference, and length checks PASSED.');
  return story;
}

function validateStorySchema(story) {
  const errors = [];
  if (!story.world?.id || !story.world?.title || !story.world?.scenes) {
    errors.push('Missing world metadata or scenes');
  }
  const sceneIds = new Set(Object.keys(story.world?.scenes || {}));
  if (sceneIds.size < 5) {
    errors.push(`Expected 5 scenes, got ${sceneIds.size}`);
  }

  if (!Array.isArray(story.characters) || story.characters.length !== 5) {
    errors.push(`Expected 5 characters, got ${story.characters?.length}`);
  }
  const charIds = new Set((story.characters || []).map((c) => c.id));
  const coreCount = (story.characters || []).filter((c) => c.isCore).length;
  if (coreCount !== 1) errors.push(`Expected exactly 1 core character, got ${coreCount}`);

  const secretRelCount = (story.characters || []).reduce(
    (sum, c) => sum + (c.relations || []).filter((r) => r.secret).length,
    0,
  );
  if (secretRelCount < 2) {
    errors.push(`Expected at least 2 secret relationships, got ${secretRelCount}`);
  }

  const clueIds = new Set(Object.keys(story.clues || {}));
  if (clueIds.size < 1) errors.push('Expected at least 1 clue in clues dictionary');

  if (!Array.isArray(story.chapters) || story.chapters.length !== 3) {
    errors.push(`Expected 3 chapters, got ${story.chapters?.length}`);
  }

  let ch2HasClueDrop = false;
  let ch3HasCrossClueExplosion = false;

  for (const ch of story.chapters || []) {
    if (!sceneIds.has(ch.sceneId)) errors.push(`Chapter ${ch.number} invalid sceneId: ${ch.sceneId}`);
    if (ch.number === 1 && ch.forcedCard.allowedTargets.length !== 1) {
      errors.push('Chapter 1 must have exactly 1 allowedTarget');
    }
    if (ch.number === 1 && ch.dayActions !== 1) {
      errors.push('Chapter 1 must have dayActions === 1');
    }
    if (ch.number === 2 && ch.forcedCard.allowedTargets.length !== 2) {
      errors.push('Chapter 2 must have 2 allowedTargets');
    }
    if (ch.number === 2 && ch.dayActions !== 2) {
      errors.push('Chapter 2 must have dayActions === 2');
    }
    if (ch.number === 3 && ch.dayActions !== 2) {
      errors.push('Chapter 3 must have dayActions === 2');
    }

    for (const cid of charIds) {
      if (!ch.investigations?.[cid]) {
        errors.push(`Chapter ${ch.number} missing investigations.${cid}`);
      } else {
        for (const t of ch.investigations[cid].topics || []) {
          if (ch.number === 2 && t.dropClueId && clueIds.has(t.dropClueId)) {
            ch2HasClueDrop = true;
          }
        }
      }
    }

    for (const targetId of ch.forcedCard.allowedTargets) {
      const conf = ch.confrontations?.[targetId];
      if (!conf) {
        errors.push(`Chapter ${ch.number} missing confrontation for allowedTarget ${targetId}`);
        continue;
      }
      if (!Array.isArray(conf.rounds) || conf.rounds.length !== 4) {
        errors.push(`Chapter ${ch.number} confrontation.${targetId} must have 4 rounds, got ${conf.rounds?.length}`);
      }
      if (ch.number === 3) {
        for (const [clueId, react] of Object.entries(conf.clueReactions || {})) {
          const clue = story.clues[clueId];
          if (clue && clue.sourceCharId !== targetId && react.correct && react.progressBoost >= 48) {
            ch3HasCrossClueExplosion = true;
          }
        }
      }
    }
  }

  if (!ch2HasClueDrop) errors.push('Chapter 2 must drop at least one valid clue card');
  if (!ch3HasCrossClueExplosion) {
    errors.push('Chapter 3 must have a cross-character clue reaction with correct: true and progressBoost: 48');
  }

  if (!Array.isArray(story.banquetPool?.cards) || story.banquetPool.cards.length !== 8) {
    errors.push(`Expected 8 banquetPool.cards, got ${story.banquetPool?.cards?.length}`);
  }
  for (const cid of charIds) {
    const gr = story.banquetPool?.genericRounds?.[cid];
    if (!Array.isArray(gr) || gr.length !== 4) {
      errors.push(`banquetPool.genericRounds.${cid} must have 4 rounds, got ${gr?.length}`);
    }
  }

  const refs = collectDialogueRefs(story);
  const tooLong = refs.filter((r) => r.obj[r.field].length > 42);
  if (tooLong.length > 0) {
    errors.push(`${tooLong.length} dialogue lines still exceed 42 chars (e.g. ${tooLong[0].pathKey})`);
  }

  return errors;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  const args = parseArgs(process.argv.slice(2));
  const preset = getWorldPreset(args.world);

  console.log(`=== DeepSeek 4-Stage Story Pipeline ===`);
  console.log(`World: ${preset.id} | Output: ${args.out}`);

  // Stage 1
  const bible = await generateStage1WorldBible(preset);

  // Stage 2 (sequential, 1 chapter per call)
  const chapters = [];
  const summaries = [];
  for (let num = 1; num <= 3; num++) {
    const ch = await generateSingleChapter({
      bible,
      chapterNum: num,
      previousSummaries: summaries,
    });
    chapters.push(ch);
    summaries.push(`第${num}章《${ch.title || ''}》：${ch.endingCard?.summary || ''}`);
  }

  // Stage 3
  const rawBanquetPool = await generateStage3BanquetPool(bible);

  const story = {
    world: bible.world,
    characters: bible.characters,
    clues: bible.clues,
    chapters,
    banquetPool: {
      cards: rawBanquetPool.cards || [],
      genericRounds: {},
    },
    _rawBanquetGeneric: rawBanquetPool.genericRounds || {},
  };

  // Stage 4
  const finalStory = await runStage4ValidateAndPolish(story, preset);

  await fs.mkdir(path.dirname(args.out), { recursive: true });
  await fs.writeFile(args.out, JSON.stringify(finalStory, null, 2) + '\n', 'utf8');
  console.log(`\nSaved valid story JSON to ${args.out}`);
}

main().catch((err) => {
  console.error(`\n[FATAL] ${err.message}`);
  process.exit(1);
});
