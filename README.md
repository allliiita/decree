# 《雨夜强令牌》— 五人网状电影剧原型（分支 `feat/gangster-web`）

融合三套原型精华的手机优先网状群像剧：
- **九重夜宴手感**：竖版强制卡（杀戮 / 纵欲 / 奢靡 / 征服）、拖拽/点击指派对象、4 招推 100% 进度条、长按裂纹折卡仪式。
- **StoryDate 电影演出**：首页一键开玩、全屏 2:3 电影切镜、`1.1s` 交叉淡化 + `14s` 呼吸缩放、真实 `feTurbulence` 胶片颗粒、`0.65s` 柔焦堆叠出字、选项交错浮现与 350ms 防误触、3D 翻牌结局卡。
- **五人网状世界与 DeepSeek 离线剧本**：核心人物（黑帮继承人程家栋）+ 前女友苏丽珍 + 司机陈七 + 手下麦志雄 + 母亲白萍；态度起手（恨 -20% / 怨 -10% / 疏 0% / 亲 +10% / 倾心 +20%）、稳妥招 +24%（全稳妥停在 96%）、险招六成 +55% / 四成 -10%、亮出线索炸场并揭开秘密关系、传话红字与 8 条记忆账本。

## 本地启动

```bash
npm install
npm run dev
```

手机端同局域网访问请运行 `npm run dev -- --host`。

## 使用 DeepSeek 重新生成或切换世界剧本

前端绝不直接调用 DeepSeek，也不保存任何 API Key。通过离线脚本生成 `src/data/generatedStory.json`：

```bash
export DEEPSEEK_API_KEY="你的 DeepSeek Key"
# 默认生成黑帮世界
node scripts/generate-story.mjs --world gangster
# 也可切换为宫廷或任意自定义世界
node scripts/generate-story.mjs --world palace
```

脚本按 4 阶段流水线运行：世界观与 5 人关系网 → 逐章生成第 1~3 章（保证线索 ID 严格对齐）→ 宴局模式卡池与反应 → 文风与字数（≤42 字）自动校验润色。

## 图片素材（放入 `public/images/`，支持 `.webp` 或 `.png`）
- 场景：`bg_club`、`bg_dock`、`bg_mansion`、`bg_car`、`bg_alley`、`cover_gangster`
- 角色（平静 / `_angry` / `_tender`）：`g1_heir`、`g2_ex`、`g3_driver`、`g4_henchman`、`g5_mother`
- 缺图时自动回落港风氛围渐变与大字印章头像，无图也可完整通关。
