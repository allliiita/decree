import React, { useState, useEffect } from 'react';
import {
  getPortraitCandidates,
  getImageCandidates,
  EXPRESSION_LABELS,
} from '../data/visualAssets';
import { getPrinceById } from '../data/princes';

// 通用多后缀图片组件：按候选列表依次尝试（.webp -> .png -> 退回平静图），全部缺失时渲染 fallback
export function SmartImage({ candidates = [], alt = '', className = '', style, fallback = null }) {
  const key = candidates.join('|');
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [key]);

  if (!candidates.length || idx >= candidates.length) {
    return fallback;
  }

  return (
    <img
      key={candidates[idx]}
      src={candidates[idx]}
      alt={alt}
      className={className}
      style={style}
      onError={() => setIdx((i) => i + 1)}
    />
  );
}

// 角色半身立绘（2:3 竖版：优先表情图 .webp/.png -> 退回平静图 .webp/.png -> SVG 剪影）
export function CharacterHalfBody({ charId, expression = 'calm', impact = false }) {
  const expr = expression === 'moved' ? 'tender' : expression;
  const candidates = getPortraitCandidates(charId, expr);
  const prince = getPrinceById(charId);
  const accent = charId === 'empress' ? '#a8382b' : prince?.accent || '#7d6f5c';

  return (
    <div className={`visual-portrait-wrap ${impact ? 'portrait-impact' : ''}`}>
      <SmartImage
        candidates={candidates}
        alt={`${charId}-${expr}`}
        className="visual-portrait-img"
        fallback={
          <div className="visual-portrait-fallback">
            <PrinceEmblemSvg id={charId} accent={accent} expression={expr} />
            {expr !== 'calm' && (
              <span className={`expr-pill expr-${expr}`}>
                {EXPRESSION_LABELS[expr] || ''}
              </span>
            )}
          </div>
        }
      />
    </div>
  );
}

// 列表与立绘墙头像（读取平静图 .webp/.png，回落 SVG）
export function PrincePortrait({ prince, size = 'md' }) {
  const candidates = getPortraitCandidates(prince.id, 'calm');

  return (
    <div className={`portrait-box ${size === 'sm' ? 'sm' : ''} ${size === 'card' ? 'card' : ''}`}>
      <SmartImage
        candidates={candidates}
        alt={`${prince.rank}${prince.name}`}
        style={{ objectPosition: 'center top' }}
        fallback={<PrinceEmblemSvg id={prince.id} accent={prince.accent} expression="calm" />}
      />
    </div>
  );
}

// 懿旨徽记 / 卡面（优先读取 card_decree 或 decree_<type>，回落篆书印章 SVG）
export function DecreeEmblem({ type, size = 44 }) {
  const candidates = [
    ...getImageCandidates(`decree_${type}`),
    ...getImageCandidates('card_decree'),
  ];

  return (
    <SmartImage
      candidates={candidates}
      alt={type}
      style={{ width: size, height: size, borderRadius: 3, objectFit: 'cover', flexShrink: 0 }}
      fallback={<DecreeSealSvg type={type} size={size} />}
    />
  );
}

export function PrinceEmblemSvg({ id, accent, expression = 'calm' }) {
  const auraColor =
    expression === 'angry' ? '#b23c2e' : expression === 'tender' ? '#6b8a7a' : accent;

  return (
    <svg viewBox="0 0 80 100" width="100%" height="100%" aria-hidden="true">
      <defs>
        <radialGradient id={`g_${id}_${expression}`} cx="50%" cy="32%" r="72%">
          <stop offset="0%" stopColor={auraColor} stopOpacity="0.34" />
          <stop offset="100%" stopColor="#120f0d" stopOpacity="0.98" />
        </radialGradient>
      </defs>
      <rect width="80" height="100" fill={`url(#g_${id}_${expression})`} />
      <circle cx="40" cy="34" r="21" fill="none" stroke="#ece2cf" strokeOpacity="0.16" strokeWidth="1" />

      <path
        d="M14 98 C16 74, 25 65, 40 65 C55 65, 64 74, 66 98 Z"
        fill="#0d0b0a"
        stroke={auraColor}
        strokeOpacity="0.5"
        strokeWidth="0.9"
      />
      <circle cx="40" cy="47" r="11" fill="#0d0b0a" stroke="#ece2cf" strokeOpacity="0.22" strokeWidth="0.8" />

      {id === 'empress' ? (
        <path d="M30 38 L35 30 L40 34 L45 30 L50 38 Z" fill="#c44b3c" fillOpacity="0.82" />
      ) : (
        <path d="M35 36 L40 30 L45 36 Z" fill={auraColor} fillOpacity="0.8" />
      )}

      {id === 'xiao_lin' && (
        <g stroke="#d8c3a5" strokeOpacity="0.75" fill="none" strokeWidth="1.4">
          <ellipse cx="58" cy="24" rx="7" ry="5" />
          <line x1="16" y1="20" x2="32" y2="30" />
          <path d="M30 26 L33 31 L28 31" />
        </g>
      )}
      {id === 'xiao_heng' && (
        <g stroke="#d8c3a5" strokeOpacity="0.75" fill="none" strokeWidth="1.2">
          <path d="M48 28 L68 16 A20 20 0 0 1 68 38 Z" fill={auraColor} fillOpacity="0.25" />
          <line x1="48" y1="28" x2="67" y2="27" />
        </g>
      )}
      {id === 'xiao_jue' && (
        <g stroke="#dfc28e" strokeOpacity="0.8" fill="none" strokeWidth="1.3">
          <circle cx="58" cy="24" r="8" />
          <rect x="55" y="21" width="6" height="6" />
          <circle cx="20" cy="26" r="2.5" fill="#dfc28e" fillOpacity="0.6" />
          <circle cx="20" cy="33" r="2.5" fill="#dfc28e" fillOpacity="0.6" />
        </g>
      )}
      {id === 'xiao_che' && (
        <g stroke="#c6d6cc" strokeOpacity="0.72" fill="none" strokeWidth="1.2">
          <path d="M12 30 Q24 22 34 15" />
          <circle cx="25" cy="21" r="2.2" fill="#c95b4e" stroke="none" />
          <circle cx="32" cy="16" r="1.8" fill="#c95b4e" stroke="none" />
          <path d="M58 32 Q62 24 57 18" strokeOpacity="0.5" />
        </g>
      )}
      {id === 'xiao_yan' && (
        <g stroke="#e0c7c0" strokeOpacity="0.8" fill="none" strokeWidth="1.3">
          <path d="M58 10 L58 20" stroke="#b23c2e" strokeWidth="1.6" />
          <ellipse cx="58" cy="26" rx="5.5" ry="7" fill="#6b8a7a" fillOpacity="0.32" />
          <circle cx="22" cy="24" r="2.4" fill="#d48c84" stroke="none" />
        </g>
      )}
      {id === 'empress' && (
        <g stroke="#e0a999" strokeOpacity="0.75" fill="none" strokeWidth="1.2">
          <circle cx="20" cy="24" r="3" />
          <circle cx="20" cy="31" r="3" />
          <circle cx="20" cy="38" r="3" />
          <circle cx="60" cy="24" r="5" stroke="#b23c2e" />
        </g>
      )}
    </svg>
  );
}

function DecreeSealSvg({ type, size = 44 }) {
  const map = {
    en: { char: '恩', color: '#6b8a7a', bg: 'rgba(107,138,122,0.14)' },
    chong: { char: '宠', color: '#c49654', bg: 'rgba(196,150,84,0.14)' },
    fa: { char: '罚', color: '#c44b3c', bg: 'rgba(196,75,60,0.16)' },
    qian: { char: '遣', color: '#6f8599', bg: 'rgba(111,133,153,0.16)' },
  };
  const cfg = map[type] || map.en;

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="4" fill={cfg.bg} stroke={cfg.color} strokeWidth="1.8" />
      <rect x="6" y="6" width="36" height="36" rx="2" fill="none" stroke={cfg.color} strokeOpacity="0.4" strokeWidth="0.9" />
      <text
        x="24"
        y="32"
        textAnchor="middle"
        fill={cfg.color}
        fontSize="24"
        style={{ fontFamily: 'var(--font-seal)' }}
      >
        {cfg.char}
      </text>
    </svg>
  );
}
