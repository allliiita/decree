import React, { useState } from 'react';
import { ENDINGS, getEndingById } from '../data/endings';
import { getPrinceById } from '../data/princes';
import { getImageCandidates } from '../data/visualAssets';
import { STAT_META } from '../engine/gameState';
import { palaceAudio } from '../engine/audio';
import { SmartImage } from './Emblems';

// 将结局卡绘制为高清 PNG 方便玩家保存或分享
function exportEndingCardPng(ending, state, winnerPrince) {
  const canvas = document.createElement('canvas');
  const W = 750;
  const H = 1080;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 宣纸暗漆底色
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#211914');
  bg.addColorStop(1, '#120e0b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 烛光柔晕
  const glow = ctx.createRadialGradient(560, 180, 20, 560, 180, 340);
  glow.addColorStop(0, 'rgba(184, 139, 74, 0.22)');
  glow.addColorStop(1, 'rgba(184, 139, 74, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 宋式双层细边框
  ctx.strokeStyle = 'rgba(184, 139, 74, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, W - 56, H - 56);
  ctx.strokeStyle = 'rgba(236, 226, 207, 0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  // 顶部抬头
  ctx.fillStyle = '#b88b4a';
  ctx.font = '24px "Noto Serif SC", serif';
  ctx.fillText(`大胤宫闱录 · ${ending.category}`, 72, 108);

  // 朱砂印章
  ctx.save();
  ctx.translate(615, 118);
  ctx.rotate(-0.06);
  ctx.fillStyle = 'rgba(178, 60, 46, 0.2)';
  ctx.strokeStyle = '#b23c2e';
  ctx.lineWidth = 3;
  ctx.fillRect(-38, -38, 76, 76);
  ctx.strokeRect(-38, -38, 76, 76);
  ctx.fillStyle = '#e05b4b';
  ctx.font = '46px "Ma Shan Zheng", "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ending.seal, 0, 4);
  ctx.restore();

  // 结局主标题
  ctx.fillStyle = '#ece2cf';
  ctx.font = 'bold 58px "Noto Serif SC", serif';
  ctx.fillText(ending.title, 72, 195);

  ctx.fillStyle = '#bfb097';
  ctx.font = '24px "Noto Serif SC", serif';
  const subText = winnerPrince
    ? `终局：第${state.night}夜 · 新帝 ${winnerPrince.rank}${winnerPrince.name}`
    : `终局：第${state.night}夜 · ${state.ending?.reason?.slice(0, 26) || '尘埃落定'}`;
  ctx.fillText(subText, 72, 245);

  // 分割线
  ctx.strokeStyle = 'rgba(184, 139, 74, 0.35)';
  ctx.beginPath();
  ctx.moveTo(72, 278);
  ctx.lineTo(W - 72, 278);
  ctx.stroke();

  // 正文自动换行
  const wrapText = (text, x, y, maxW, lineH) => {
    let line = '';
    let curY = y;
    for (const ch of text) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxW) {
        ctx.fillText(line, x, curY);
        line = ch;
        curY += lineH;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, curY);
      curY += lineH;
    }
    return curY;
  };

  ctx.fillStyle = '#dfd3be';
  ctx.font = '26px "Noto Serif SC", serif';
  const afterBody = wrapText(ending.epilogue, 72, 336, W - 144, 44);

  // 判词金句
  ctx.fillStyle = '#d4aa6a';
  ctx.font = 'italic 25px "Noto Serif SC", serif';
  wrapText(ending.quote, 72, Math.max(afterBody + 36, 670), W - 144, 40);

  // 四维终局数值
  const statsY = 820;
  ctx.fillStyle = 'rgba(236, 226, 207, 0.06)';
  ctx.fillRect(72, statsY, W - 144, 110);
  STAT_META.forEach((s, i) => {
    const colX = 104 + i * 155;
    ctx.fillStyle = '#8e7e68';
    ctx.font = '20px "Noto Serif SC", serif';
    ctx.fillText(s.label, colX, statsY + 42);
    ctx.fillStyle = '#ece2cf';
    ctx.font = 'bold 34px "Noto Serif SC", serif';
    ctx.fillText(String(state.stats[s.key]), colX + 18, statsY + 86);
  });

  // 落款
  ctx.fillStyle = '#847561';
  ctx.font = '20px "Noto Serif SC", serif';
  ctx.fillText(`《懿旨·宴会》· 解锁前世记忆《${ending.pastLife.name}》`, 72, 995);

  const link = document.createElement('a');
  link.download = `懿旨宴会_结局_${ending.title}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function EndingShareView({ state, meta, onRestartWithPastLife, onOpenGallery }) {
  const [savedNotice, setSavedNotice] = useState(false);
  const ending = getEndingById(state.ending?.endingId);
  const winnerPrince = state.ending?.winnerPrinceId ? getPrinceById(state.ending.winnerPrinceId) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="ending-share-card">
        <SmartImage
          candidates={getImageCandidates('card_ending')}
          alt="结局卡底纹"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.22,
            pointerEvents: 'none',
          }}
          fallback={null}
        />
        <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <div className="section-label" style={{ marginBottom: 4 }}>
              《懿旨·宴会》 · {ending.category}
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: 30,
                fontWeight: 700,
                letterSpacing: '0.1em',
                color: 'var(--text-silk)',
              }}
            >
              {ending.title}
            </h1>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
              止于第{state.night}夜
              {winnerPrince ? ` · 新帝：${winnerPrince.rank}${winnerPrince.name}` : ''}
            </div>
          </div>
          <div className="vertical-seal">{ending.seal}</div>
        </div>

        <div className="divider-line" />

        {state.ending?.reason && (
          <div style={{ fontSize: 12.5, color: '#e68a7d', marginBottom: 8 }}>
            {state.ending.reason}
          </div>
        )}

        <p className="card-desc" style={{ color: 'var(--text-silk)', fontSize: 14.5 }}>
          {ending.epilogue}
        </p>

        <div
          style={{
            marginTop: 14,
            padding: '10px 12px',
            background: 'rgba(184, 139, 74, 0.09)',
            borderLeft: '2px solid var(--amber)',
            fontSize: 13.5,
            color: '#e6c999',
          }}
        >
          {ending.quote}
        </div>

        {/* 终局四维印记 */}
        <div className="stats-grid" style={{ marginTop: 14 }}>
          {STAT_META.map((s) => (
            <div key={s.key} className="stat-item" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.short}</div>
              <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-silk)' }}>
                {state.stats[s.key]}
              </div>
            </div>
          ))}
        </div>

        {/* 解锁的前世记忆 */}
        <div
          style={{
            marginTop: 14,
            padding: '10px 12px',
            borderRadius: 3,
            background: 'var(--jade-soft)',
            border: '1px solid rgba(107,138,122,0.45)',
          }}
        >
          <div style={{ fontSize: 11.5, color: '#a8cab8', letterSpacing: '0.1em' }}>
            ✦ 已解锁前世记忆（可带入下一局）
          </div>
          <div style={{ fontSize: 14.5, fontWeight: 600, marginTop: 2 }}>
            《{ending.pastLife.name}》
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--text-warm)', marginTop: 2 }}>
            {ending.pastLife.desc}
          </div>
        </div>
        </div>
      </div>

      {/* 行动按钮：立刻携带此记忆再开一局！ */}
      <button
        className="btn btn-primary"
        onClick={() => {
          palaceAudio.playUnsealDecree();
          onRestartWithPastLife(ending.pastLife.id, state.difficulty);
        }}
      >
        携《{ending.pastLife.name}》立刻再开一局
      </button>

      {state.difficulty === 'story' && (
        <div
          className="palace-card"
          style={{
            padding: '11px 13px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            borderColor: 'var(--border-accent)',
          }}
        >
          <div style={{ fontSize: 13.5, color: 'var(--text-warm)' }}>
            已历一局「听书」，下一局不妨试试<strong style={{ color: 'var(--text-silk)' }}>「掌印」</strong>完整规则，解锁隐藏结局《深宫女相》。
          </div>
          <button
            className="btn btn-amber btn-sm"
            style={{ whiteSpace: 'nowrap' }}
            onClick={() => {
              palaceAudio.playUnsealDecree();
              onRestartWithPastLife(ending.pastLife.id, 'seal');
            }}
          >
            试「掌印」
          </button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <button
          className="btn btn-amber"
          onClick={() => {
            palaceAudio.playClick();
            exportEndingCardPng(ending, state, winnerPrince);
            setSavedNotice(true);
            setTimeout(() => setSavedNotice(false), 2600);
          }}
        >
          {savedNotice ? '已导出 PNG' : '保存结局卡 PNG'}
        </button>
        <button
          className="btn btn-ghost"
          onClick={() => {
            palaceAudio.playClick();
            onOpenGallery();
          }}
        >
          查看结局图鉴（{meta.unlockedEndings.length}/{ENDINGS.length}）
        </button>
      </div>
    </div>
  );
}

export function GalleryPanel({ meta, onStartWithPastLife }) {
  const unlockedSet = new Set(meta.unlockedEndings);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="palace-card">
        <div className="section-label">结局图鉴与前世记忆</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h2 className="card-title" style={{ marginBottom: 2 }}>
            已收集 {meta.unlockedEndings.length} / {ENDINGS.length} 个结局
          </h2>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>已历 {meta.runCount} 局</span>
        </div>
        <p className="card-desc" style={{ fontSize: 12.5 }}>
          每解锁一个结局，即可将其对应的「前世记忆」带入下一局，破开前世未竟之局。
        </p>
      </div>

      {ENDINGS.map((end) => {
        const unlocked = unlockedSet.has(end.id);
        return (
          <div
            key={end.id}
            className="palace-card"
            style={{
              opacity: unlocked ? 1 : 0.72,
              borderColor: unlocked ? 'var(--border-accent)' : 'var(--border-hairline)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <div style={{ fontSize: 11, color: unlocked ? 'var(--amber)' : 'var(--text-muted)' }}>
                  {end.category} {unlocked ? '· 已达成' : '· 未解锁'}
                </div>
                <div style={{ fontSize: 16, fontWeight: 600, marginTop: 2 }}>
                  {unlocked ? end.title : '？？？'}
                </div>
              </div>
              <div
                className="vertical-seal"
                style={{
                  width: 34,
                  height: 34,
                  fontSize: 18,
                  opacity: unlocked ? 1 : 0.25,
                }}
              >
                {unlocked ? end.seal : '秘'}
              </div>
            </div>

            {unlocked ? (
              <div style={{ marginTop: 8 }}>
                <p className="card-desc" style={{ fontSize: 12.5 }}>{end.quote}</p>
                <div
                  style={{
                    marginTop: 8,
                    padding: '7px 9px',
                    background: 'var(--jade-soft)',
                    borderRadius: 3,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div style={{ fontSize: 12 }}>
                    <strong style={{ color: '#b4d6c4' }}>前世《{end.pastLife.name}》</strong>
                    <div style={{ color: 'var(--text-warm)', fontSize: 11.5 }}>{end.pastLife.desc}</div>
                  </div>
                  <button
                    className="btn btn-amber btn-sm"
                    onClick={() => {
                      palaceAudio.playUnsealDecree();
                      onStartWithPastLife(end.pastLife.id);
                    }}
                  >
                    携此开局
                  </button>
                </div>
              </div>
            ) : (
              <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
                模糊线索：{end.hint}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
