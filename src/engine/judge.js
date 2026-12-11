// 夜宴自由输入裁判：内置本地规则裁判 + OpenAI / DeepSeek 兼容接口配置
// 铁律：AI 仅负责判断意图与即兴对白，不可改动规则、不可越界修改数值、不可新增结局

import { PRINCES, getPrinceById } from '../data/princes';

const AI_CONFIG_KEY = 'decree_banquet_ai_config_v1';

export function loadAiConfig() {
  try {
    const raw = localStorage.getItem(AI_CONFIG_KEY);
    if (!raw) {
      return {
        enabled: false,
        baseUrl: 'https://api.deepseek.com/v1',
        apiKey: '',
        model: 'deepseek-chat',
      };
    }
    return JSON.parse(raw);
  } catch {
    return {
      enabled: false,
      baseUrl: 'https://api.deepseek.com/v1',
      apiKey: '',
      model: 'deepseek-chat',
    };
  }
}

export function saveAiConfig(cfg) {
  localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(cfg));
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, Math.round(n || 0)));
}

// 规则裁定边界：无论是本地还是外部 AI，单轮数值变动严格受限
export function clampJudgeDeltas(raw = {}, hitSoftSpot = false) {
  return {
    favor: clamp(raw.favor, hitSoftSpot ? -16 : -12, 12),
    ambition: clamp(raw.ambition, hitSoftSpot ? -16 : -10, 10),
    trust: clamp(raw.trust, -10, 10),
    dread: clamp(raw.dread, -10, 10),
    eyes: clamp(raw.eyes, -10, 10),
    silver: clamp(raw.silver, -12, 12),
    goalProgress: clamp(
      raw.goalProgress !== undefined ? raw.goalProgress : hitSoftSpot ? 52 : 26,
      -10,
      hitSoftSpot ? 55 : 40
    ),
  };
}

// 内置本地规则裁判（离线可用，支持软肋戳破与邪道解法）
export function evaluateLocalFreeText(inputText, princeId, state) {
  const text = (inputText || '').trim();
  const prince = getPrinceById(princeId);
  if (!prince) {
    return {
      intentLabel: '本地裁定 · 闲谈',
      reply: '烛火微晃，对方听完只是淡淡一笑，没有接茬。',
      deltas: clampJudgeDeltas({ favor: 1 }),
      hitSoftSpot: false,
      memoryNote: null,
      source: 'local',
    };
  }

  // 1. 检测是否戳中本皇子软肋关键词
  const hitKeyword = prince.softSpotKeywords.find((kw) => text.includes(kw));
  if (hitKeyword) {
    const replies = {
      xiao_lin: `「${hitKeyword}」二字出口，萧凛指间铁扳指骤然滑落案面。他脸色铁青，胸口剧烈起伏：「你从哪儿听来的？！那三百人的血，轮不到太后宫里的人拿来当筹码！」`,
      xiao_heng: `听见「${hitKeyword}」，萧珩湘妃竹扇猛地一合，指节在茶盏沿急叩三下。他强撑着笑，声音却哑了：「女官查得可真细……既如此，开个条件罢。」`,
      xiao_jue: `「${hitKeyword}」刚落地，萧珏手里的沉香算珠便撒了一桌。他收起所有笑意，眼底罕见地发狠：「冲我来就行，别打她主意！你要银子还是人情，今夜我都认。」`,
      xiao_che: `你提及「${hitKeyword}」的一瞬，萧澈攥紧紫铜手炉，右眼下意识微微一眯，月白狐裘下的肩膀绷成一条直线。「好敏锐的女官……看来我这局，得为你改一改画法了。」`,
      xiao_yan: `「${hitKeyword}」像根针扎进少年心口。萧晏猛地护住颈间红绳玉佛，眼眶通红：「别说了！你们一个个都拿这个压我……我才不是母后的木偶！」`,
    };
    return {
      intentLabel: `本地裁定 · 戳中软肋（${hitKeyword}）`,
      reply: replies[princeId],
      deltas: clampJudgeDeltas({ favor: -12, ambition: -14, dread: +8, trust: +5 }, true),
      hitSoftSpot: true,
      memoryNote: `你在夜宴上直戳${prince.rank}软肋（「${hitKeyword}」），令其当场破防。`,
      source: 'local',
    };
  }

  // 2. 检测邪道解法（掀桌/下药/纵火/私奔/假传圣旨/装病/装哭/自曝）
  const unorthodoxPatterns = [
    { kw: ['掀桌', '摔杯', '砸', '翻脸', '拔刀', '动手', '杀'], tag: '邪道 · 掀桌威慑', deltas: { favor: -6, ambition: -8, dread: +9, eyes: +8, trust: -4 } },
    { kw: ['下药', '毒', '迷药', '蒙汗药', '换茶', '动了手脚'], tag: '邪道 · 暗中设局', deltas: { favor: -8, ambition: -9, eyes: +7, dread: +6, trust: -5 } },
    { kw: ['私奔', '跑路', '出宫', '不干了', '辞官', '退隐'], tag: '邪道 · 弃局破题', deltas: { favor: +9, ambition: -5, trust: -7, dread: -5 } },
    { kw: ['假传', '伪造', '遗诏', '圣旨', '偷印', '换旨'], tag: '邪道 · 伪诏险招', deltas: { favor: +6, ambition: +9, dread: +8, trust: -8, eyes: +6 } },
    { kw: ['哭', '跪', '装病', '晕', '咳血', '装疯'], tag: '邪道 · 苦肉奇谋', deltas: { favor: +7, ambition: 0, eyes: -5, dread: -4, trust: +3 } },
  ];
  for (const pat of unorthodoxPatterns) {
    if (pat.kw.some((k) => text.includes(k))) {
      return {
        intentLabel: `本地裁定 · ${pat.tag}`,
        reply: `${prince.name}显然没料到你竟出此怪招，愣了足足三息才回过神来。烛影摇曳间，他重新审视着你，低声叹道：「这深宫规矩森严，偏偏你敢不按章法出牌……有意思，这笔账我记下了。」`,
        deltas: clampJudgeDeltas(pat.deltas),
        hitSoftSpot: false,
        memoryNote: `夜宴上你使出「${pat.tag}」，打乱了${prince.rank}原本的盘算。`,
        source: 'local',
      };
    }
  }

  // 3. 检测是否提及竞争皇子（借刀挑拨）
  const mentionedOther = PRINCES.find(
    (p) => p.id !== princeId && (text.includes(p.name) || text.includes(p.rank))
  );
  if (mentionedOther) {
    const isRival = prince.rivals.includes(mentionedOther.id);
    return {
      intentLabel: `本地裁定 · 借刀挑拨（提及${mentionedOther.rank}）`,
      reply: isRival
        ? `听你提起${mentionedOther.rank}${mentionedOther.name}，${prince.name}眼底寒意立现：「哼，他那点心思瞒不过我。女官今夜特意提他，是想递把刀给我么？」`
        : `${prince.name}闻言若有所思地摩挲器物：「${mentionedOther.rank}那边确实动静不小。女官消息灵通，倒省了我不少力气。」`,
      deltas: clampJudgeDeltas(
        isRival
          ? { favor: +7, ambition: +6, dread: +4, eyes: +4 }
          : { favor: +4, ambition: +4, eyes: +3 }
      ),
      hitSoftSpot: false,
      memoryNote: `你在夜宴上借${mentionedOther.rank}试探挑拨${prince.rank}。`,
      source: 'local',
    };
  }

  // 4. 利诱 / 银两交易
  if (/(银|钱|账|买|交易|好处|利益|筹码|金|俸|分红)/.test(text)) {
    const isJue = princeId === 'xiao_jue';
    return {
      intentLabel: '本地裁定 · 利诱交易',
      reply: isJue
        ? '萧珏眼睛一亮，算珠拨得清脆：「谈银子就不见外了！女官这笔价码开得实在，咱们有得商量。」'
        : `${prince.name}目光微沉，审视了你片刻：「倒也干脆。宫里人人满口仁义，肯把价码摆在明面上的反倒省心。」`,
      deltas: clampJudgeDeltas(
        isJue
          ? { favor: +9, ambition: +6, silver: -6, trust: -2 }
          : { favor: +5, ambition: +5, silver: -8, dread: +2 }
      ),
      hitSoftSpot: false,
      memoryNote: null,
      source: 'local',
    };
  }

  // 5. 太后施压
  if (/(太后|慈宁宫|懿旨|哀家|凤印|娘娘)/.test(text)) {
    return {
      intentLabel: '本地裁定 · 以太后压人',
      reply: `${prince.name}神色微敛，垂眸避开你的目光：「太后娘娘的威仪，我自然不敢忘。只是女官也要想想，七夜之后，慈宁宫的风还能吹多远。」`,
      deltas: clampJudgeDeltas({ favor: -6, ambition: -5, trust: +7, dread: +4 }),
      hitSoftSpot: false,
      memoryNote: null,
      source: 'local',
    };
  }

  // 6. 温情 / 结盟 / 效忠
  if (/(帮|护|忠|信你|结盟|联手|支持|登基|储君|龙椅|陪|心意)/.test(text)) {
    return {
      intentLabel: '本地裁定 · 结盟示好',
      reply: `${prince.name}听完沉默片刻，灯火映在他眉宇间，戒备稍松：「宫里真话最贵。你这句话我先收着，若七夜后你未食言，我也绝不负你。」`,
      deltas: clampJudgeDeltas({ favor: +8, ambition: +6, trust: -3, eyes: +2 }),
      hitSoftSpot: false,
      memoryNote: `夜宴上你向${prince.rank}递出了结盟的口风。`,
      source: 'local',
    };
  }

  // 7. 试探 / 质问 / 警告
  if (/(秘密|真相|证据|查|知道|小心|警告|休想|别装)/.test(text)) {
    return {
      intentLabel: '本地裁定 · 敲打试探',
      reply: `${prince.name}轻轻放下手中之物，声音冷了几分：「女官这番敲打，是在替太后问话，还是替你自己试深浅？」`,
      deltas: clampJudgeDeltas({ favor: -4, ambition: -4, dread: +5, eyes: +4 }),
      hitSoftSpot: false,
      memoryNote: null,
      source: 'local',
    };
  }

  // 8. 默认稳健回应（短句或开放表达）
  return {
    intentLabel: '本地裁定 · 暗语周旋',
    reply: `${prince.name}听罢细细品了片刻，唇角浮起一丝捉摸不透的弧度：「女官说话总留半截在灯影里。也罢，今夜还长，咱们慢慢看。」`,
    deltas: clampJudgeDeltas({ favor: +3, ambition: +2, eyes: -2 }),
    hitSoftSpot: false,
    memoryNote: null,
    source: 'local',
  };
}

// 统一裁判入口：优先尝试已启用的 OpenAI/DeepSeek 兼容接口，失败则自动无缝回退到本地规则裁判
export async function judgeFreeTextInput(inputText, princeId, state) {
  const aiCfg = loadAiConfig();
  const prince = getPrinceById(princeId);

  if (!aiCfg.enabled || !aiCfg.apiKey || !aiCfg.baseUrl) {
    return evaluateLocalFreeText(inputText, princeId, state);
  }

  const recentMemories = (state.memories || [])
    .slice(-5)
    .map((m) => `第${m.night}夜：${m.summary}`)
    .join('；');

  const systemPrompt = `你是唐宋古风宫廷权谋游戏《懿旨·宴会》的夜宴裁判。
你必须严格遵守游戏规则：只能判断玩家自由输入的意图并生成角色即兴回应，绝对不能改动规则或新增结局。
当前对峙角色：${prince.rank} ${prince.name}（${prince.title}）
性格与物件细节：${prince.objectDetail}；初始态度：${prince.attitude}
软肋：${prince.softSpot}
秘密：${prince.secret}
近期宫廷记忆：${recentMemories || '暂无'}
当前好感：${state.princes[princeId].favor}，当前储望：${state.princes[princeId].ambition}。

请仅返回一个合法 JSON 对象（不要 markdown 代码块），结构如下：
{
  "intentLabel": "简短意图标签，如：邪道破局 / 戳中软肋 / 借刀挑拨 / 利诱结盟",
  "reply": "80字以内的角色古风即兴台词与动作神态描写，有唐宋宫闱克制感与潜台词，不要AI腔",
  "hitSoftSpot": false,
  "deltas": { "favor": 0, "ambition": 0, "trust": 0, "dread": 0, "eyes": 0, "silver": 0 },
  "memoryNote": "若值得记入世界记忆，写一句25字以内的因果摘要，否则为 null"
}
数值范围严格限制在 -12 到 +12 之间（戳中软肋时 favor/ambition 可至 -15）。`;

  try {
    const endpoint = `${aiCfg.baseUrl.replace(/\/+$/, '')}/chat/completions`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiCfg.apiKey}`,
      },
      body: JSON.stringify({
        model: aiCfg.model || 'deepseek-chat',
        temperature: 0.75,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `玩家在夜宴上对${prince.name}说：「${inputText}」` },
        ],
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const rawContent = data?.choices?.[0]?.message?.content || '';
    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid JSON');
    const parsed = JSON.parse(jsonMatch[0]);

    const hitSoftSpot = Boolean(parsed.hitSoftSpot);
    return {
      intentLabel: `AI 裁定 · ${parsed.intentLabel || '即兴应对'}`,
      reply: String(parsed.reply || '').slice(0, 180) || '对方凝视烛火，半晌未语。',
      deltas: clampJudgeDeltas(parsed.deltas, hitSoftSpot),
      hitSoftSpot,
      memoryNote: parsed.memoryNote ? String(parsed.memoryNote).slice(0, 50) : null,
      source: 'ai',
    };
  } catch {
    const fallback = evaluateLocalFreeText(inputText, princeId, state);
    return {
      ...fallback,
      intentLabel: `${fallback.intentLabel}（接口未通已回退本地）`,
    };
  }
}
