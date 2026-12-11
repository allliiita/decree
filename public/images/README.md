# `public/images/` 图片素材完整清单

所有图片均支持 `.webp` 或 `.png`（优先读取 `.webp`，缺失则自动尝试 `.png`），推荐统一 **竖版 2:3（1024×1536）**。

- 场景图缺失时：自动回落为对应地点的氛围渐变。
- 表情立绘缺失时：自动退回该角色的平静图；平静图也缺失时，回落为内置宋式 SVG 剪影。

## 一、场景背景（8 张）
- `bg_cining` — 慈宁宫佛堂（黄昏拆旨、太后侍茶）
- `bg_xiyuan` — 西苑暖阁（大皇子萧凛夜宴与事件）
- `bg_hubu` — 户部值房（三皇子萧珏夜宴与事件）
- `bg_garden` — 御花园（四皇子萧澈、五皇子萧晏夜宴与事件）
- `bg_road` — 宫道夜色（二皇子萧珩夜宴、白昼暗访、办旨过场）
- `bg_camp` — 北境军帐（第三夜固定事件「北境告急」）
- `bg_shanggong` — 尚宫局居所（典当玉簪、居所日常）
- `bg_qianqing` — 乾清宫前（开场 6 拍倒叙钩子、乾清宫窗外影、参汤异香、终局禁军）

## 二、封面与卡面（3 张）
- `cover` — 首页封面大图
- `card_decree` — 懿旨卡面图
- `card_ending` — 结局卡面底图

## 三、角色半身立绘（6 人 × 3 表情 = 18 张）
每人三张：平静（无后缀）、动怒（`_angry`）、动情（`_tender`）：
- **大皇子 · 萧凛**：`p1_xiaolin`、`p1_xiaolin_angry`、`p1_xiaolin_tender`
- **二皇子 · 萧珩**：`p2_xiaoheng`、`p2_xiaoheng_angry`、`p2_xiaoheng_tender`
- **三皇子 · 萧珏**：`p3_xiaojue`、`p3_xiaojue_angry`、`p3_xiaojue_tender`
- **四皇子 · 萧澈**：`p4_xiaoche`、`p4_xiaoche_angry`、`p4_xiaoche_tender`
- **五皇子 · 萧晏**：`p5_xiaoyan`、`p5_xiaoyan_angry`、`p5_xiaoyan_tender`
- **太后**：`taihou`、`taihou_angry`、`taihou_tender`
