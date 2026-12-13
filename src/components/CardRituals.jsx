import React, { useEffect, useMemo, useRef, useState } from 'react';
import { palaceAudio } from '../engine/audio';
import { SmartImage } from './Emblems';

const CARD_THEMES = {
  kill: {
    verb: '杀戮',
    tag: '血令',
    accent: '#b53d2f',
    glow: '#e45c4b',
    deep: '#2b0f0c',
    tint: 'rgba(181, 61, 47, 0.2)',
  },
  lust: {
    verb: '纵欲',
    tag: '红令',
    accent: '#a3495a',
    glow: '#d86c81',
    deep: '#281018',
    tint: 'rgba(163, 73, 90, 0.22)',
  },
  extravagance: {
    verb: '奢靡',
    tag: '金令',
    accent: '#b88b4a',
    glow: '#e2b56e',
    deep: '#261c0e',
    tint: 'rgba(184, 139, 74, 0.2)',
  },
  conquer: {
    verb: '征服',
    tag: '铁令',
    accent: '#556b7d',
    glow: '#82a2bd',
    deep: '#111a22',
    tint: 'rgba(85, 107, 125, 0.24)',
  },
};

const CARD_SIZES = {
  sm: { width: 112, height: 174, verbSize: 34, cmdSize: 11, tagSize: 10, pad: '10px 8px' },
  md: { width: 154, height: 240, verbSize: 48, cmdSize: 12, tagSize: 11, pad: '13px 11px' },
  lg: { width: 204, height: 318, verbSize: 64, cmdSize: 14, tagSize: 12, pad: '16px 14px' },
};

const ATTITUDE_STYLES = {
  恨: { color: '#e66759', bg: 'rgba(181, 61, 47, 0.22)', border: 'rgba(228, 92, 75, 0.45)' },
  怨: { color: '#d48d63', bg: 'rgba(186, 105, 62, 0.2)', border: 'rgba(212, 141, 99, 0.4)' },
  疏: { color: '#9eb0be', bg: 'rgba(85, 107, 125, 0.2)', border: 'rgba(158, 176, 190, 0.35)' },
  亲: { color: '#86b59a', bg: 'rgba(107, 142, 123, 0.2)', border: 'rgba(134, 181, 154, 0.42)' },
  倾心: { color: '#e294a6', bg: 'rgba(163, 73, 90, 0.24)', border: 'rgba(226, 148, 166, 0.5)' },
};

const RITUAL_CSS = `
@keyframes cr-pulse-ring {
  0%, 100% { box-shadow: 0 0 0 1px var(--cr-accent, #b53d2f), 0 0 18px rgba(181, 61, 47, 0.22); }
  50% { box-shadow: 0 0 0 2px var(--cr-glow, #e45c4b), 0 0 28px rgba(228, 92, 75, 0.44); }
}
@keyframes cr-float-idle {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-4px); }
}
@keyframes cr-snap-left {
  0% { transform: translate(0, 0) rotate(0deg); opacity: 1; filter: brightness(2); }
  25% { opacity: 1; filter: brightness(1.3); }
  100% { transform: translate(-118px, 42px) rotate(-24deg); opacity: 0; filter: brightness(0.4) grayscale(0.6); }
}
@keyframes cr-snap-right {
  0% { transform: translate(0, 0) rotate(0deg); opacity: 1; filter: brightness(2); }
  25% { opacity: 1; filter: brightness(1.3); }
  100% { transform: translate(118px, 42px) rotate(24deg); opacity: 0; filter: brightness(0.4) grayscale(0.6); }
}
@keyframes cr-flash {
  0% { opacity: 0.92; }
  100% { opacity: 0; }
}
@keyframes cr-fade-up {
  0% { opacity: 0; transform: translateY(12px) scale(0.96); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
.cr-forced-card {
  position: relative;
  border-radius: 10px;
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease, opacity 0.2s ease;
}
.cr-forced-card.cr-interactive:active {
  transform: scale(0.98);
}
.cr-char-card {
  position: relative;
  border-radius: 10px;
  overflow: hidden;
  background: linear-gradient(180deg, rgba(30, 26, 24, 0.96) 0%, rgba(18, 16, 15, 0.98) 100%);
  border: 1px solid rgba(235, 226, 212, 0.14);
  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.18s ease, box-shadow 0.18s ease, opacity 0.2s ease;
  text-align: left;
  cursor: pointer;
}
.cr-char-card.cr-selectable {
  animation: cr-pulse-ring 2s ease-in-out infinite;
}
.cr-char-card.cr-hovered {
  transform: scale(1.035) translateY(-3px);
  z-index: 4;
}
.cr-char-card.cr-locked {
  opacity: 0.44;
  filter: saturate(0.35);
  cursor: not-allowed;
}
`;

function RitualStyleTag() {
  return <style data-card-rituals-style="true">{RITUAL_CSS}</style>;
}

function getCardTheme(card) {
  const type = card?.type || 'kill';
  return CARD_THEMES[type] || CARD_THEMES.kill;
}

function resolveAttitude(state, character) {
  const explicit = state?.attitudeLabel || state?.attitude || character?.attitudeLabel || character?.attitude;
  if (explicit && ATTITUDE_STYLES[explicit]) return explicit;
  if (explicit) return explicit;

  const score =
    typeof state?.trust === 'number'
      ? state.trust
      : typeof state?.affinity === 'number'
        ? state.affinity
        : typeof state?.favor === 'number'
          ? state.favor
          : null;

  if (score === null) return '疏';
  if (score <= -30) return '恨';
  if (score < 0) return '怨';
  if (score < 25) return '疏';
  if (score < 60) return '亲';
  return '倾心';
}

function getPortraitCandidates(character) {
  if (!character) return [];
  if (Array.isArray(character.portraitCandidates) && character.portraitCandidates.length) {
    return character.portraitCandidates;
  }
  if (character.portrait) return [character.portrait];
  if (character.avatar) return [character.avatar];
  return [];
}

function rnd(min, max) {
  return min + Math.random() * (max - min);
}

function makeFissure() {
  const pts = [];
  const steps = 12;
  for (let i = 0; i <= steps; i += 1) {
    const y = (i / steps) * 100;
    const x = i === 0 || i === steps ? 50 + rnd(-4, 4) : 50 + (i % 2 ? 1 : -1) * rnd(2.5, 8.5);
    pts.push({ x, y });
  }
  return pts;
}

function makeBranches(fissure) {
  return Array.from({ length: 10 }, (_, idx) => {
    const base = fissure[1 + Math.floor(Math.random() * (fissure.length - 2))];
    const dir = idx % 2 === 0 ? -1 : 1;
    const pts = [base];
    let { x, y } = base;
    for (let k = 0; k < 3; k += 1) {
      x += dir * rnd(5, 13);
      y += rnd(-8, 8);
      pts.push({ x, y });
    }
    return { pts, at: 0.12 + idx * 0.075 };
  });
}

/**
 * 1. 暗漆朱砂强迫卡（竖版）
 */
export function ForcedCard({
  card,
  size = 'md',
  draggable = false,
  selected = false,
  onClick,
  className = '',
  style,
}) {
  const theme = getCardTheme(card);
  const dim = CARD_SIZES[size] || CARD_SIZES.md;
  const verb = card?.verb || theme.verb;
  const command = card?.command || card?.decree || card?.title || '违令者死';
  const topTag = card?.rankLabel || card?.tag || theme.tag;

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick(e);
              }
            }
          : undefined
      }
      className={`cr-forced-card ${onClick || draggable ? 'cr-interactive' : ''} ${className}`}
      style={{
        width: dim.width,
        height: dim.height,
        padding: dim.pad,
        background: `radial-gradient(ellipse 78% 58% at 50% 40%, ${theme.deep} 0%, #100d0c 70%, #090807 100%)`,
        border: `1.5px solid ${selected ? theme.glow : theme.accent}`,
        boxShadow: selected
          ? `0 0 0 2px ${theme.glow}, 0 14px 34px ${theme.accent}66, inset 0 0 24px ${theme.tint}`
          : `0 10px 26px rgba(0, 0, 0, 0.62), 0 0 20px ${theme.accent}33, inset 0 0 18px ${theme.tint}`,
        transform: selected ? 'translateY(-5px) scale(1.03)' : undefined,
        cursor: draggable ? 'grab' : onClick ? 'pointer' : 'default',
        touchAction: draggable ? 'none' : undefined,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        ...style,
      }}
    >
      {/* 细漆金线框与四角菱饰 */}
      <svg
        viewBox="0 0 160 250"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        }}
      >
        <rect
          x="7"
          y="7"
          width="146"
          height="236"
          rx="6"
          fill="none"
          stroke={theme.accent}
          strokeWidth="0.9"
          strokeOpacity="0.65"
        />
        <rect
          x="11"
          y="11"
          width="138"
          height="228"
          rx="4"
          fill="none"
          stroke="#e8dcc6"
          strokeWidth="0.5"
          strokeOpacity="0.18"
        />
        <path
          d="M 28 182 L 28 84 Q 28 42 80 40 Q 132 42 132 84 L 132 182"
          fill="none"
          stroke={theme.glow}
          strokeWidth="0.8"
          strokeOpacity="0.24"
        />
        {[
          [16, 16],
          [144, 16],
          [16, 234],
          [144, 234],
        ].map(([cx, cy], idx) => (
          <g key={idx} transform={`translate(${cx} ${cy}) rotate(45)`}>
            <rect
              x="-3.5"
              y="-3.5"
              width="7"
              height="7"
              fill="#120f0d"
              stroke={theme.glow}
              strokeWidth="0.9"
              strokeOpacity="0.85"
            />
          </g>
        ))}
      </svg>

      {/* 顶部令签 */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: dim.tagSize,
          letterSpacing: '0.26em',
          color: theme.glow,
          opacity: 0.9,
          marginTop: 2,
        }}
      >
        <span style={{ width: 12, height: 1, background: `${theme.accent}99` }} />
        <span>{topTag}</span>
        <span style={{ width: 12, height: 1, background: `${theme.accent}99` }} />
      </div>

      {/* 中央大字书法动词 */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          flex: 1,
          width: '100%',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            width: dim.width * 0.62,
            height: dim.width * 0.62,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${theme.glow}38 0%, transparent 72%)`,
            pointerEvents: 'none',
          }}
        />
        <span
          style={{
            fontFamily: 'var(--font-seal)',
            fontSize: dim.verbSize,
            lineHeight: 1.05,
            letterSpacing: '0.1em',
            color: '#f5ede0',
            textShadow: `0 2px 18px ${theme.glow}88, 0 0 2px rgba(0,0,0,0.9)`,
            position: 'relative',
          }}
        >
          {verb}
        </span>
      </div>

      {/* 底部一句凝练强迫令 */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          padding: size === 'sm' ? '4px 5px' : '6px 8px',
          borderRadius: 4,
          background: 'rgba(10, 9, 8, 0.86)',
          border: `1px solid ${theme.accent}88`,
          textAlign: 'center',
        }}
      >
        <div
          title={command}
          style={{
            fontSize: dim.cmdSize,
            lineHeight: 1.3,
            color: '#efe5d4',
            letterSpacing: '0.04em',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {command}
        </div>
      </div>
    </div>
  );
}

/**
 * 2. 起·接卡 强迫卡指派台（支持 Pointer 拖放 + 点选两步落卡）
 */
export function CardAssignStage({
  card,
  characters = [],
  allowedTargetIds,
  characterStates = {},
  onAssign,
  hintText,
}) {
  const theme = getCardTheme(card);
  const allowedSet = useMemo(() => {
    if (!allowedTargetIds) return null;
    return allowedTargetIds instanceof Set ? allowedTargetIds : new Set(allowedTargetIds);
  }, [allowedTargetIds]);

  const [cardSelected, setCardSelected] = useState(false);
  const [pendingTargetId, setPendingTargetId] = useState(null);
  const [dragPos, setDragPos] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);

  const targetRefs = useRef({});
  const dragMetaRef = useRef({ active: false, moved: false, startX: 0, startY: 0, pointerId: null });

  const isTargetAllowed = (id) => !allowedSet || allowedSet.has(id);

  const hitTestTarget = (clientX, clientY) => {
    const pad = 8;
    for (const ch of characters) {
      if (!isTargetAllowed(ch.id)) continue;
      const el = targetRefs.current[ch.id];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad
      ) {
        return ch.id;
      }
    }
    return null;
  };

  const commitAssign = (targetId) => {
    if (!isTargetAllowed(targetId)) return;
    setCardSelected(false);
    setPendingTargetId(null);
    setDragPos(null);
    setHoveredId(null);
    palaceAudio.playDramaticAccent();
    onAssign?.(targetId);
  };

  const handleCardPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragMetaRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      pointerId: e.pointerId,
    };
  };

  const handleCardPointerMove = (e) => {
    const meta = dragMetaRef.current;
    if (!meta.active) return;
    const dx = e.clientX - meta.startX;
    const dy = e.clientY - meta.startY;
    if (!meta.moved && Math.hypot(dx, dy) > 8) {
      meta.moved = true;
      setPendingTargetId(null);
      palaceAudio.playClick();
    }
    if (meta.moved) {
      setDragPos({ x: e.clientX, y: e.clientY });
      setHoveredId(hitTestTarget(e.clientX, e.clientY));
    }
  };

  const finishPointerDrag = (e) => {
    const meta = dragMetaRef.current;
    if (!meta.active) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const wasMoved = meta.moved;
    dragMetaRef.current = { active: false, moved: false, startX: 0, startY: 0, pointerId: null };

    if (wasMoved) {
      const targetId = hitTestTarget(e.clientX, e.clientY);
      setDragPos(null);
      setHoveredId(null);
      if (targetId) {
        commitAssign(targetId);
      }
    } else {
      palaceAudio.playClick();
      setPendingTargetId(null);
      setCardSelected((prev) => !prev);
    }
  };

  const handleCharacterTap = (char) => {
    if (!isTargetAllowed(char.id)) return;
    if (cardSelected) {
      commitAssign(char.id);
      return;
    }
    if (pendingTargetId === char.id) {
      commitAssign(char.id);
      return;
    }
    palaceAudio.playClick();
    setCardSelected(true);
    setPendingTargetId(char.id);
  };

  const hoveredChar = hoveredId ? characters.find((c) => c.id === hoveredId) : null;
  const isDragging = Boolean(dragPos);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        padding: '10px 14px 20px',
        ['--cr-accent']: theme.accent,
        ['--cr-glow']: theme.glow,
      }}
    >
      <RitualStyleTag />

      {/* 顶部起·接卡主祭坛 */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          padding: '12px 12px 14px',
          borderRadius: 12,
          background:
            'radial-gradient(ellipse 85% 65% at 50% 18%, rgba(255,255,255,0.03), transparent 72%), rgba(22, 20, 18, 0.92)',
          border: '1px solid rgba(235, 226, 212, 0.12)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12,
            letterSpacing: '0.22em',
            color: theme.glow,
          }}
        >
          <span>起 · 接卡</span>
        </div>

        <div
          onPointerDown={handleCardPointerDown}
          onPointerMove={handleCardPointerMove}
          onPointerUp={finishPointerDrag}
          onPointerCancel={finishPointerDrag}
          style={{
            touchAction: 'none',
            animation: !isDragging && !cardSelected ? 'cr-float-idle 3.4s ease-in-out infinite' : undefined,
            opacity: isDragging ? 0.34 : 1,
            transition: 'opacity 0.15s ease',
          }}
        >
          <ForcedCard card={card} size="md" draggable selected={cardSelected} />
        </div>

        <div
          style={{
            fontSize: 12,
            lineHeight: 1.5,
            textAlign: 'center',
            padding: '4px 12px',
            borderRadius: 999,
            background: hoveredChar || cardSelected ? theme.tint : 'rgba(255, 255, 255, 0.04)',
            border: `1px solid ${hoveredChar || cardSelected ? theme.accent : 'rgba(235, 226, 212, 0.12)'}`,
            color: hoveredChar || cardSelected ? '#f5ede0' : 'var(--text-warm, #d4cab9)',
            transition: 'all 0.18s ease',
          }}
        >
          {hoveredChar
            ? `松手落卡 · 将「${card?.verb || theme.verb}」指向 ${hoveredChar.name}`
            : isDragging
              ? '拖至下方高亮人物卡处松手'
              : cardSelected
                ? '已选中强迫卡 · 轻点下方可指派人物落卡'
                : hintText || '按住拖卡至目标人物 · 或轻点卡面后再选人'}
        </div>
      </div>

      {/* 人物肖像网格 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: characters.length === 1 ? '1fr' : 'repeat(2, minmax(0, 1fr))',
          gap: 10,
        }}
      >
        {characters.map((char) => {
          const allowed = isTargetAllowed(char.id);
          const st = characterStates?.[char.id] || {};
          const attitude = resolveAttitude(st, char);
          const attStyle = ATTITUDE_STYLES[attitude] || ATTITUDE_STYLES['疏'];
          const redHint = st.redHint || st.rippleHint || char.redHint;
          const lockNote = st.lockNote || char.lockNote || '本章暂不可选';
          const role = char.role || char.title || char.epithet || '';
          const accent = char.accent || char.color || theme.accent;
          const isHovered = hoveredId === char.id;
          const isPending = pendingTargetId === char.id;
          const candidates = getPortraitCandidates(char);

          return (
            <button
              key={char.id}
              type="button"
              ref={(el) => {
                targetRefs.current[char.id] = el;
              }}
              disabled={!allowed}
              onClick={() => handleCharacterTap(char)}
              className={`cr-char-card ${allowed && cardSelected && !isDragging ? 'cr-selectable' : ''} ${
                isHovered ? 'cr-hovered' : ''
              } ${!allowed ? 'cr-locked' : ''}`}
              style={{
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                borderColor: isHovered || isPending ? theme.glow : undefined,
                boxShadow: isHovered
                  ? `0 0 0 2px ${theme.glow}, 0 12px 28px ${theme.accent}66`
                  : isPending
                    ? `0 0 0 1.5px ${theme.glow}, 0 8px 22px ${theme.accent}44`
                    : undefined,
              }}
            >
              {/* 顶部肖像区 */}
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: '4 / 3',
                  overflow: 'hidden',
                  background: `radial-gradient(circle at 50% 28%, ${accent}48 0%, #141110 74%, #0c0a09 100%)`,
                }}
              >
                <SmartImage
                  candidates={candidates}
                  alt={char.name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center top',
                    display: 'block',
                  }}
                  fallback={
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: `radial-gradient(circle at 50% 32%, ${accent}52 0%, #151210 72%, #0c0a09 100%)`,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--font-seal)',
                          fontSize: 44,
                          lineHeight: 1,
                          color: 'rgba(243, 236, 224, 0.88)',
                          textShadow: `0 2px 14px ${accent}88`,
                        }}
                      >
                        {(char.name || '？').slice(0, 1)}
                      </span>
                    </div>
                  }
                />

                {/* 底部暗角渐变 */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: '45% 0 0 0',
                    background: 'linear-gradient(180deg, transparent 0%, rgba(16, 14, 13, 0.92) 100%)',
                    pointerEvents: 'none',
                  }}
                />

                {/* 右上态度徽章 */}
                <span
                  style={{
                    position: 'absolute',
                    top: 7,
                    right: 7,
                    fontSize: 11,
                    lineHeight: 1.1,
                    padding: '2px 7px',
                    borderRadius: 4,
                    color: attStyle.color,
                    background: attStyle.bg,
                    border: `1px solid ${attStyle.border}`,
                    backdropFilter: 'blur(4px)',
                  }}
                >
                  {attitude}
                </span>

                {/* 拖放磁吸/点选提示浮标 */}
                {allowed && (isHovered || isPending) && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 7,
                      left: 7,
                      fontSize: 10,
                      lineHeight: 1.2,
                      padding: '2px 7px',
                      borderRadius: 4,
                      background: theme.accent,
                      color: '#faf4ea',
                      letterSpacing: '0.06em',
                      boxShadow: `0 2px 10px ${theme.accent}88`,
                    }}
                  >
                    {isHovered ? '松手落卡' : '再点确认'}
                  </span>
                )}
              </div>

              {/* 人物信息与红字因果 */}
              <div
                style={{
                  padding: '8px 10px 10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  flex: 1,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 4 }}>
                  <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-silk, #f3ece0)' }}>
                    {char.name}
                  </span>
                </div>

                {role && (
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--text-muted, #9b9080)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {role}
                  </div>
                )}

                {redHint && allowed && (
                  <div
                    style={{
                      marginTop: 3,
                      paddingLeft: 6,
                      borderLeft: '2px solid rgba(228, 92, 75, 0.78)',
                      fontSize: 11,
                      lineHeight: 1.4,
                      color: '#eb7d70',
                    }}
                  >
                    {redHint}
                  </div>
                )}

                {!allowed && (
                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: 4,
                      fontSize: 11,
                      color: '#9b9080',
                      letterSpacing: '0.04em',
                    }}
                  >
                    🔒 {lockNote}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* 跟随指针的悬浮卡影 */}
      {isDragging && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: dragPos.x,
            top: dragPos.y,
            transform: 'translate(-50%, -50%) scale(0.92) rotate(-6deg)',
            pointerEvents: 'none',
            zIndex: 140,
            filter: `drop-shadow(0 18px 28px rgba(0, 0, 0, 0.72)) drop-shadow(0 0 18px ${theme.glow}66)`,
          }}
        >
          <ForcedCard card={card} size="sm" selected />
        </div>
      )}
    </div>
  );
}

/**
 * 3. 终·折卡仪式（按住蓄力 ~700ms 裂纹蔓延 + 震颤 + 声效 + 裂成两半飘散 + 火星）
 */
export function BreakCardRitual({ card, targetName, winLine, onBroken }) {
  const theme = getCardTheme(card);
  const dim = CARD_SIZES.lg;
  const W = dim.width;
  const H = dim.height;

  const fissure = useMemo(() => makeFissure(), []);
  const branches = useMemo(() => makeBranches(fissure), [fissure]);

  const sx = W / 100;
  const sy = H / 100;
  const toPoints = (pts) => pts.map((p) => `${(p.x * sx).toFixed(1)},${(p.y * sy).toFixed(1)}`).join(' ');

  const fissureLen = useMemo(
    () => fissure.slice(1).reduce((sum, p, i) => sum + Math.hypot((p.x - fissure[i].x) * sx, (p.y - fissure[i].y) * sy), 0),
    [fissure, sx, sy]
  );
  const branchLens = useMemo(
    () =>
      branches.map((b) =>
        b.pts.slice(1).reduce((sum, p, i) => sum + Math.hypot((p.x - b.pts[i].x) * sx, (p.y - b.pts[i].y) * sy), 0)
      ),
    [branches, sx, sy]
  );

  const [charge, setCharge] = useState(0);
  const [broken, setBroken] = useState(false);
  const [showContinue, setShowContinue] = useState(false);
  const [trail, setTrail] = useState([]);

  const chargeRef = useRef(0);
  const holdingRef = useRef(false);
  const lastPtRef = useRef(null);
  const swipeBoostRef = useRef(0);
  const shakeRef = useRef(null);
  const cardBoxRef = useRef(null);
  const canvasRef = useRef(null);
  const lastVibeRef = useRef(0);
  const onBrokenRef = useRef(onBroken);
  const firedDoneRef = useRef(false);

  useEffect(() => {
    onBrokenRef.current = onBroken;
  }, [onBroken]);

  const triggerDoneOnce = () => {
    if (firedDoneRef.current) return;
    firedDoneRef.current = true;
    onBrokenRef.current?.();
  };

  // 蓄力与震颤主循环（按住约 700ms 达成 100%）
  useEffect(() => {
    if (broken) return undefined;
    let rafId = 0;
    let prev = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.08, (now - prev) / 1000);
      prev = now;

      let c = chargeRef.current;
      if (holdingRef.current) {
        c += dt / 0.7;
      } else {
        c -= dt * 0.52;
      }
      if (swipeBoostRef.current > 0) {
        c += swipeBoostRef.current;
        swipeBoostRef.current = 0;
      }
      c = Math.max(0, Math.min(1, c));
      chargeRef.current = c;
      setCharge(c);

      if (holdingRef.current && c > 0.3 && now - lastVibeRef.current > 210) {
        navigator.vibrate?.(Math.round(10 + c * 22));
        lastVibeRef.current = now;
      }

      if (shakeRef.current) {
        const amp = c * c * 8.5;
        shakeRef.current.style.transform =
          amp > 0.25
            ? `translate(${rnd(-amp, amp).toFixed(1)}px, ${rnd(-amp, amp).toFixed(1)}px) rotate(${(
                rnd(-amp, amp) * 0.14
              ).toFixed(2)}deg)`
            : '';
      }

      if (c >= 1) {
        holdingRef.current = false;
        if (shakeRef.current) shakeRef.current.style.transform = '';
        palaceAudio.playUnsealDecree();
        palaceAudio.playDramaticAccent();
        navigator.vibrate?.([40, 28, 72]);
        setBroken(true);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [broken]);

  // 折断瞬间的火星灰烬粒子与完成时机
  useEffect(() => {
    if (!broken) return undefined;
    const cv = canvasRef.current;
    let rafId = 0;

    if (cv) {
      cv.width = window.innerWidth;
      cv.height = window.innerHeight;
      const ctx = cv.getContext('2d');
      const cx = cv.width / 2;
      const cy = cv.height / 2 - 20;
      const particles = Array.from({ length: 95 }, () => {
        const ember = Math.random() < 0.72;
        return {
          x: cx + rnd(-W * 0.22, W * 0.22),
          y: cy + rnd(-H * 0.44, H * 0.44),
          vx: rnd(-3.4, 3.4),
          vy: rnd(-4.6, -0.4),
          life: 0,
          max: rnd(42, 110),
          r: ember ? rnd(1.2, 3) : rnd(1.5, 3.8),
          ember,
        };
      });

      let frame = 0;
      const render = () => {
        frame += 1;
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.globalCompositeOperation = 'lighter';
        for (const p of particles) {
          p.life += 1;
          p.x += p.vx + Math.sin((p.life + p.y) * 0.05) * 0.35;
          p.y += p.vy;
          p.vy -= 0.02;
          p.vx *= 0.985;
          const k = 1 - p.life / p.max;
          if (k <= 0) continue;
          if (p.ember) {
            ctx.fillStyle = `rgba(255, ${Math.round(115 + 125 * k)}, ${Math.round(45 * k)}, ${k})`;
          } else {
            ctx.fillStyle = `rgba(140, 128, 120, ${k * 0.65})`;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (0.4 + k * 0.6), 0, Math.PI * 2);
          ctx.fill();
        }
        if (frame < 140) rafId = requestAnimationFrame(render);
      };
      rafId = requestAnimationFrame(render);
    }

    const btnTimer = setTimeout(() => setShowContinue(true), 650);
    const autoTimer = setTimeout(() => triggerDoneOnce(), 2900);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(btnTimer);
      clearTimeout(autoTimer);
    };
  }, [broken, W, H]);

  const toLocalPct = (e) => {
    const rect = cardBoxRef.current?.getBoundingClientRect();
    if (!rect) return { x: 50, y: 50 };
    return {
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    };
  };

  const handlePointerDown = (e) => {
    if (broken) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    holdingRef.current = true;
    const pt = toLocalPct(e);
    lastPtRef.current = pt;
    setTrail([pt]);
    palaceAudio.playClick();
  };

  const handlePointerMove = (e) => {
    if (!holdingRef.current || broken) return;
    const pt = toLocalPct(e);
    const prev = lastPtRef.current;
    if (prev) {
      const d = Math.hypot(pt.x - prev.x, pt.y - prev.y);
      swipeBoostRef.current += d / 360;
    }
    lastPtRef.current = pt;
    setTrail((t) => [...t.slice(-22), pt]);
  };

  const handlePointerUp = () => {
    holdingRef.current = false;
    lastPtRef.current = null;
  };

  const leftClip = `polygon(0% 0%, ${fissure.map((p) => `${p.x}% ${p.y}%`).join(', ')}, 0% 100%)`;
  const rightClip = `polygon(100% 0%, ${fissure.map((p) => `${p.x}% ${p.y}%`).join(', ')}, 100% 100%)`;

  const cardNode = useMemo(() => <ForcedCard card={card} size="lg" />, [card]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 110,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 18px',
        background: 'rgba(8, 7, 7, 0.94)',
        backdropFilter: 'blur(8px)',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        overflow: 'hidden',
      }}
    >
      <RitualStyleTag />

      {/* 随蓄力增强的暗红背景光晕 */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle at 50% 48%, ${theme.glow}55 0%, transparent 62%)`,
          opacity: broken ? 0.45 : 0.16 + charge * 0.84,
          transition: broken ? 'opacity 0.8s ease' : undefined,
          pointerEvents: 'none',
        }}
      />

      {/* 折断火星粒子画布 */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 130,
        }}
      />

      {/* 顶部仪式标题 */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          textAlign: 'center',
          marginBottom: 18,
          opacity: broken ? 0.55 : 1,
          transition: 'opacity 0.4s ease',
        }}
      >
        <div
          style={{
            fontSize: 13,
            letterSpacing: '0.38em',
            color: theme.glow,
          }}
        >
          终 · 折卡仪式
        </div>
        {targetName && (
          <div style={{ marginTop: 4, fontSize: 13, color: 'var(--text-warm, #d4cab9)' }}>
            {targetName} · 强迫令已成
          </div>
        )}
      </div>

      {/* 中央卡面 + 环形蓄力张力圈 */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* 环形张力光环 */}
        {!broken && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              width: W + 34,
              height: H + 34,
              borderRadius: 18,
              background: `conic-gradient(${theme.glow} ${Math.round(charge * 360)}deg, rgba(255,255,255,0.06) 0deg)`,
              WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              padding: 3,
              opacity: 0.35 + charge * 0.65,
              pointerEvents: 'none',
            }}
          />
        )}

        <div ref={shakeRef}>
          <div ref={cardBoxRef} style={{ position: 'relative', width: W, height: H }}>
            {!broken ? (
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onPointerLeave={handlePointerUp}
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  cursor: 'pointer',
                  borderRadius: 10,
                  boxShadow: `0 0 ${18 + charge * 52}px ${theme.glow}${charge > 0.1 ? '88' : '33'}`,
                }}
              >
                {cardNode}

                {/* 过载高光叠层 */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 10,
                    background: '#fff7e6',
                    mixBlendMode: 'overlay',
                    opacity: charge * 0.45,
                    pointerEvents: 'none',
                  }}
                />

                {/* 锯齿裂纹与分支裂痕 */}
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  width={W}
                  height={H}
                  aria-hidden="true"
                  style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
                >
                  <polyline
                    points={toPoints(fissure)}
                    fill="none"
                    stroke={theme.glow}
                    strokeWidth={8 + charge * 9}
                    strokeLinejoin="round"
                    opacity={0.22 + charge * 0.25}
                    strokeDasharray={fissureLen}
                    strokeDashoffset={fissureLen * (1 - charge)}
                  />
                  <polyline
                    points={toPoints(fissure)}
                    fill="none"
                    stroke={theme.accent}
                    strokeWidth={3.5 + charge * 3}
                    strokeLinejoin="round"
                    opacity={0.75}
                    strokeDasharray={fissureLen}
                    strokeDashoffset={fissureLen * (1 - charge)}
                  />
                  <polyline
                    points={toPoints(fissure)}
                    fill="none"
                    stroke="#fffbe8"
                    strokeWidth={1.4 + charge * 1.4}
                    strokeLinejoin="round"
                    strokeDasharray={fissureLen}
                    strokeDashoffset={fissureLen * (1 - charge)}
                  />
                  {branches.map((b, i) => {
                    const k = Math.max(0, Math.min(1, (charge - b.at) / 0.14));
                    if (k <= 0) return null;
                    return (
                      <g key={i}>
                        <polyline
                          points={toPoints(b.pts)}
                          fill="none"
                          stroke={theme.glow}
                          strokeWidth={3.5}
                          opacity={0.4}
                          strokeDasharray={branchLens[i]}
                          strokeDashoffset={branchLens[i] * (1 - k)}
                        />
                        <polyline
                          points={toPoints(b.pts)}
                          fill="none"
                          stroke="#ffecc2"
                          strokeWidth={1.1}
                          strokeDasharray={branchLens[i]}
                          strokeDashoffset={branchLens[i] * (1 - k)}
                        />
                      </g>
                    );
                  })}
                  {trail.length > 1 && (
                    <polyline
                      points={toPoints(trail)}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth={1.8}
                      opacity={0.55}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </svg>
              </div>
            ) : (
              <>
                {[
                  { clip: leftClip, anim: 'cr-snap-left 1.45s cubic-bezier(0.2, 0.72, 0.28, 1) forwards' },
                  { clip: rightClip, anim: 'cr-snap-right 1.45s cubic-bezier(0.2, 0.72, 0.28, 1) forwards' },
                ].map((half, idx) => (
                  <div
                    key={idx}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      clipPath: half.clip,
                      WebkitClipPath: half.clip,
                      animation: half.anim,
                    }}
                  >
                    {cardNode}
                    <svg
                      viewBox={`0 0 ${W} ${H}`}
                      width={W}
                      height={H}
                      aria-hidden="true"
                      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
                    >
                      <polyline
                        points={toPoints(fissure)}
                        fill="none"
                        stroke="#ff8a3d"
                        strokeWidth={7}
                        strokeLinejoin="round"
                      />
                      <polyline
                        points={toPoints(fissure)}
                        fill="none"
                        stroke="#fff7df"
                        strokeWidth={2}
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                ))}

                {/* 瞬白闪光 */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'fixed',
                    inset: 0,
                    background: '#fff8ec',
                    pointerEvents: 'none',
                    zIndex: 125,
                    animation: 'cr-flash 0.45s ease-out forwards',
                  }}
                />
              </>
            )}
          </div>
        </div>
      </div>

      {/* 底部蓄力条 / 折断胜利判词 */}
      <div
        style={{
          position: 'relative',
          zIndex: 20,
          marginTop: 26,
          width: '100%',
          maxWidth: 320,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          minHeight: 92,
        }}
      >
        {!broken ? (
          <>
            <div
              style={{
                width: '100%',
                height: 6,
                borderRadius: 999,
                overflow: 'hidden',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <div
                style={{
                  width: `${Math.round(charge * 100)}%`,
                  height: '100%',
                  background: `linear-gradient(90deg, ${theme.accent}, #fff0cc)`,
                  boxShadow: `0 0 14px ${theme.glow}`,
                }}
              />
            </div>
            <div
              style={{
                fontSize: 13,
                color: charge > 0.5 ? '#f5ede0' : 'var(--text-warm, #d4cab9)',
                letterSpacing: '0.08em',
                textAlign: 'center',
              }}
            >
              {charge < 0.08
                ? '按住卡面蓄力，亲手折断此令'
                : charge < 0.62
                  ? '裂痕正在蔓延……别松手'
                  : '就是此刻——折断它！'}
            </div>
          </>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              textAlign: 'center',
              animation: 'cr-fade-up 0.5s ease-out forwards',
            }}
          >
            <div
              style={{
                fontFamily: 'var(--font-seal)',
                fontSize: 28,
                letterSpacing: '0.35em',
                color: theme.glow,
                textShadow: `0 0 18px ${theme.accent}99`,
              }}
            >
              令 断
            </div>
            {winLine && (
              <p
                style={{
                  margin: 0,
                  fontSize: 15,
                  lineHeight: 1.65,
                  color: '#f3ece0',
                }}
              >
                {winLine}
              </p>
            )}
            {showContinue && (
              <button
                type="button"
                onClick={() => {
                  palaceAudio.playClick();
                  triggerDoneOnce();
                }}
                style={{
                  marginTop: 4,
                  padding: '8px 26px',
                  borderRadius: 6,
                  background: theme.tint,
                  border: `1px solid ${theme.glow}`,
                  color: '#f7f0e4',
                  fontSize: 13,
                  letterSpacing: '0.2em',
                  cursor: 'pointer',
                }}
              >
                继续
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
