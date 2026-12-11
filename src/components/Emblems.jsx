import React, { useState } from 'react';

// 优先读取 public/images/<imageKey>.png，若不存在则无缝渲染内置唐宋风 SVG 剪影/徽记
export function PrincePortrait({ prince, size = 'md' }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className={`portrait-box ${size === 'sm' ? 'sm' : ''}`}>
      {!imgFailed ? (
        <img
          src={`/images/${prince.imageKey}.png`}
          alt={`${prince.rank}${prince.name}`}
          onError={() => setImgFailed(true)}
        />
      ) : (
        <PrinceEmblemSvg id={prince.id} accent={prince.accent} />
      )}
    </div>
  );
}

export function DecreeEmblem({ type, size = 44 }) {
  const [imgFailed, setImgFailed] = useState(false);
  const key = `decree_${type}`;

  if (!imgFailed) {
    return (
      <img
        src={`/images/${key}.png`}
        alt={type}
        width={size}
        height={size}
        style={{ borderRadius: 3, objectFit: 'cover' }}
        onError={() => setImgFailed(true)}
      />
    );
  }
  return <DecreeSealSvg type={type} size={size} />;
}

function PrinceEmblemSvg({ id, accent }) {
  // 五位皇子各配专属器物与剪影（铁扳指与松、湘妃扇、沉香算珠、残梅手炉、红绳玉佛）
  return (
    <svg viewBox="0 0 80 100" width="100%" height="100%" aria-hidden="true">
      <defs>
        <radialGradient id={`g_${id}`} cx="50%" cy="30%" r="70%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.32" />
          <stop offset="100%" stopColor="#120f0d" stopOpacity="0.98" />
        </radialGradient>
      </defs>
      <rect width="80" height="100" fill={`url(#g_${id})`} />
      {/* 远山/灯影圆月 */}
      <circle cx="40" cy="34" r="21" fill="none" stroke="#e8decb" strokeOpacity="0.16" strokeWidth="1" />

      {/* 人物肩颈水墨剪影 */}
      <path
        d="M16 98 C18 76, 26 66, 40 66 C54 66, 62 76, 64 98 Z"
        fill="#0d0b0a"
        stroke={accent}
        strokeOpacity="0.45"
        strokeWidth="0.8"
      />
      <circle cx="40" cy="48" r="11" fill="#0d0b0a" stroke="#e8decb" strokeOpacity="0.22" strokeWidth="0.8" />
      {/* 发冠剪影 */}
      <path d="M35 37 L40 31 L45 37 Z" fill={accent} fillOpacity="0.75" />

      {/* 专属器物徽记 */}
      {id === 'xiao_lin' && (
        // 铁扳指与断箭
        <g stroke="#d8c3a5" strokeOpacity="0.75" fill="none" strokeWidth="1.4">
          <ellipse cx="58" cy="24" rx="7" ry="5" />
          <line x1="16" y1="20" x2="32" y2="30" />
          <path d="M30 26 L33 31 L28 31" />
        </g>
      )}
      {id === 'xiao_heng' && (
        // 湘妃竹折扇
        <g stroke="#d8c3a5" strokeOpacity="0.75" fill="none" strokeWidth="1.2">
          <path d="M48 28 L68 16 A20 20 0 0 1 68 38 Z" fill={accent} fillOpacity="0.25" />
          <line x1="48" y1="28" x2="67" y2="27" />
        </g>
      )}
      {id === 'xiao_jue' && (
        // 沉香算盘珠与方孔钱
        <g stroke="#dfc28e" strokeOpacity="0.8" fill="none" strokeWidth="1.3">
          <circle cx="58" cy="24" r="8" />
          <rect x="55" y="21" width="6" height="6" />
          <circle cx="20" cy="26" r="2.5" fill="#dfc28e" fillOpacity="0.6" />
          <circle cx="20" cy="33" r="2.5" fill="#dfc28e" fillOpacity="0.6" />
        </g>
      )}
      {id === 'xiao_che' && (
        // 梅枝与紫铜炉烟
        <g stroke="#c6d6cc" strokeOpacity="0.72" fill="none" strokeWidth="1.2">
          <path d="M12 30 Q24 22 34 15" />
          <circle cx="25" cy="21" r="2.2" fill="#c95b4e" stroke="none" />
          <circle cx="32" cy="16" r="1.8" fill="#c95b4e" stroke="none" />
          <path d="M58 32 Q62 24 57 18" strokeOpacity="0.5" />
        </g>
      )}
      {id === 'xiao_yan' && (
        // 红绳玉佛与海棠
        <g stroke="#e0c7c0" strokeOpacity="0.8" fill="none" strokeWidth="1.3">
          <path d="M58 10 L58 20" stroke="#b23c2e" strokeWidth="1.6" />
          <ellipse cx="58" cy="26" rx="5.5" ry="7" fill="#6b8a7a" fillOpacity="0.32" />
          <circle cx="22" cy="24" r="2.4" fill="#d48c84" stroke="none" />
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
