import React, { useState, useEffect, useRef, useCallback } from 'react';
import { getSceneBg, getImageCandidates, getPortraitCandidates } from '../data/visualAssets';
import { SmartImage } from './Emblems';
import { palaceAudio } from '../engine/audio';

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * 电影级全屏单镜头舞台（完全对齐 StoryDate 电影镜头与柔焦堆叠手感）：
 * - 人物立绘本身就是 2:3 全景电影剧照：有角色在场时直接全屏切为人物中景/近景镜头，无角色时切为空镜场景，绝不把方图贴在画面正中
 * - 切镜头 1.1s 交叉淡化 + 14s 缓慢镜头呼吸（scale 1.07 -> 1.0）+ 真实 SVG feTurbulence 胶片颗粒
 * - 逐拍 0.65s 柔焦浮现（opacity + blur(6px) + y:10px），无黑框、顶部 80px mask 渐隐堆叠
 * - 选项 70ms 逐条交错浮现 + 350ms 快点防误触保护
 * - 延迟 1.4s 缓慢呼吸的「轻 触 继 续」提示
 */
export function VisualStage({
  sceneId = 'road',
  beats = [],
  history = [],
  headerSlot = null,
  choicesSlot = null,
  pendingToasts = [],
  onToggleChrome,
  chromeVisible = false,
  onBeatsEnd,
}) {
  const [visibleCount, setVisibleCount] = useState(1);
  const [autoPlay, setAutoPlay] = useState(false);
  const [showBacklog, setShowBacklog] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [choicesReadyAt, setChoicesReadyAt] = useState(0);

  // 双层交叉淡化背景状态：保留上一帧镜头，新镜头 1.1s 淡入覆盖
  const [activeShot, setActiveShot] = useState(null);
  const [prevShot, setPrevShot] = useState(null);

  const scrollRef = useRef(null);
  const touchStartY = useRef(null);
  const autoTimerRef = useRef(null);

  const beatsKey = beats.map((b) => b.text).join('|');

  useEffect(() => {
    setVisibleCount(1);
  }, [beatsKey]);

  const safeCount = Math.min(visibleCount, Math.max(1, beats.length));
  const visibleBeats = beats.slice(0, safeCount);
  const currentBeat = visibleBeats[visibleBeats.length - 1] || null;
  const activeSceneId = currentBeat?.sceneId || sceneId;
  const sceneBg = getSceneBg(activeSceneId);

  // 决定当前镜头的全屏剧照候选列表：有角色时切全屏人物剧照（自动回落平静图 -> 场景空镜），无角色时用场景空镜
  const currentCharId = currentBeat?.charId || null;
  const currentExpr = currentBeat?.expression || 'calm';
  const shotKey = currentCharId ? `char:${currentCharId}:${currentExpr}:${activeSceneId}` : `scene:${activeSceneId}`;
  const shotCandidates = currentCharId
    ? [...getPortraitCandidates(currentCharId, currentExpr), ...getImageCandidates(sceneBg.baseName)]
    : getImageCandidates(sceneBg.baseName);
  const isCharacterShot = Boolean(currentCharId);

  // 镜头切换时触发平滑 1.1s 交叉淡化
  useEffect(() => {
    setActiveShot((curr) => {
      if (curr && curr.key === shotKey) return curr;
      if (curr) setPrevShot(curr);
      return {
        key: shotKey,
        candidates: shotCandidates,
        gradient: sceneBg.gradient,
        isCharacterShot,
        label: sceneBg.label,
      };
    });
  }, [shotKey]);

  const isAllShown = safeCount >= beats.length;

  // 记录选项出现时间戳（350ms 防快点误触保护）
  useEffect(() => {
    if (isAllShown && choicesSlot) {
      setChoicesReadyAt(Date.now());
    }
  }, [isAllShown, beatsKey, Boolean(choicesSlot)]);

  // 平滑滚动到底部新节拍
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    }
  }, [safeCount, isAllShown, beatsKey]);

  // 同步场景环境音
  useEffect(() => {
    palaceAudio.setAmbientScene(activeSceneId);
  }, [activeSceneId]);

  // 关键拍镜头微震动 + 轻柔落笔声
  useEffect(() => {
    if (currentBeat) {
      palaceAudio.playTypeTick();
    }
    if (currentBeat?.impact && !prefersReducedMotion()) {
      setShaking(true);
      const t = setTimeout(() => setShaking(false), 300);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [safeCount, beatsKey]);

  useEffect(() => {
    if (isAllShown && onBeatsEnd) {
      onBeatsEnd();
    }
  }, [isAllShown, onBeatsEnd]);

  // 自动播放（停留 1.8s 后推进下一拍）
  useEffect(() => {
    clearTimeout(autoTimerRef.current);
    if (!autoPlay || isAllShown || showBacklog) return undefined;
    autoTimerRef.current = setTimeout(() => {
      setVisibleCount((n) => Math.min(beats.length, n + 1));
    }, 1800);
    return () => clearTimeout(autoTimerRef.current);
  }, [autoPlay, isAllShown, safeCount, beats.length, showBacklog]);

  const handleAdvance = useCallback(() => {
    if (showBacklog) return;
    if (!isAllShown) {
      palaceAudio.playClick();
      setVisibleCount((n) => Math.min(beats.length, n + 1));
    }
  }, [isAllShown, beats.length, showBacklog]);

  // 空格 / 回车键推进
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.code === 'Space' || e.code === 'Enter') && !showBacklog && document.activeElement?.tagName !== 'INPUT') {
        if (!isAllShown) {
          e.preventDefault();
          handleAdvance();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAdvance, isAllShown, showBacklog]);

  // 上滑打开回看
  const handleTouchStart = (e) => {
    touchStartY.current = e.touches?.[0]?.clientY ?? null;
  };
  const handleTouchEnd = (e) => {
    if (touchStartY.current === null) return;
    const endY = e.changedTouches?.[0]?.clientY ?? touchStartY.current;
    if (touchStartY.current - endY > 72) {
      setShowBacklog(true);
    }
    touchStartY.current = null;
  };

  // 快点防误触拦截器（选项刚出现 350ms 内不触发误点）
  const handleChoicesClickCapture = (e) => {
    if (Date.now() - choicesReadyAt < 350) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  const allHistory = [
    ...history,
    ...visibleBeats.map((b) => ({ speaker: b.speaker, text: b.text })),
  ];

  const renderShot = activeShot || {
    key: shotKey,
    candidates: shotCandidates,
    gradient: sceneBg.gradient,
    isCharacterShot,
    label: sceneBg.label,
  };

  return (
    <div
      className={`visual-stage-root ${shaking ? 'stage-shake' : ''}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onClick={handleAdvance}
    >
      {/* 电影黑边遮幅 */}
      <div className="letterbox-bar letterbox-top" aria-hidden="true" />
      <div className="letterbox-bar letterbox-bottom" aria-hidden="true" />

      {/* 全屏电影镜头层（空镜 / 人物近景直接全屏无缝 1.1s 交叉淡化 + 14s 缓慢推远） */}
      <div className="visual-bg-layer" style={{ background: renderShot.gradient }}>
        {prevShot && prevShot.key !== renderShot.key && (
          <div key={`prev_${prevShot.key}`} className="cinema-shot-layer cinema-shot-prev">
            <SmartImage
              candidates={prevShot.candidates}
              alt=""
              className={`cinema-shot-img ${prevShot.isCharacterShot ? 'shot-portrait' : 'shot-scene'}`}
              fallback={null}
            />
          </div>
        )}
        <div
          key={`curr_${renderShot.key}`}
          className={`cinema-shot-layer cinema-shot-curr ${currentBeat?.impact ? 'shot-impact' : ''}`}
        >
          <SmartImage
            candidates={renderShot.candidates}
            alt={renderShot.label}
            className={`cinema-shot-img ${renderShot.isCharacterShot ? 'shot-portrait' : 'shot-scene'}`}
            fallback={null}
          />
        </div>
        <div className="visual-vignette" />
        <div className="visual-film-grain" aria-hidden="true" />
      </div>

      {/* 顶部极简控制胶囊：地点 + 自动 + 回看 + 数值栏 */}
      <div className="visual-top-controls" onClick={(e) => e.stopPropagation()}>
        <span className="visual-loc-tag">{sceneBg.label}</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            className={`visual-chip ${autoPlay ? 'active' : ''}`}
            onClick={() => setAutoPlay((v) => !v)}
          >
            {autoPlay ? '自动中' : '自动'}
          </button>
          <button className="visual-chip" onClick={() => setShowBacklog(true)}>
            回看
          </button>
          {onToggleChrome && (
            <button className="visual-chip" onClick={onToggleChrome}>
              {chromeVisible ? '收起栏' : '数值栏'}
            </button>
          )}
        </div>
      </div>

      {/* 顶部可选附加条（如夜宴「今夜所求」进度条） */}
      {headerSlot && (
        <div className="visual-header-slot" onClick={(e) => e.stopPropagation()}>
          {headerSlot}
        </div>
      )}

      {/* 边缘数值浮字（安静浮出，不打断阅读） */}
      {pendingToasts.length > 0 && (
        <div className="edge-toast-stack" aria-live="polite">
          {pendingToasts.map((t) => (
            <div key={t.id} className={`edge-toast ${t.positive ? 'pos' : 'neg'}`}>
              {t.label}
            </div>
          ))}
        </div>
      )}

      {/* 上半屏留白：让电影剧照与人物眼神完整呼吸，不再贴任何方框 */}
      <div className="cinema-breathing-space" />

      {/* 底部悬浮文字流（无黑框，顶部 80px 渐隐融入画面，0.65s 柔焦堆叠） */}
      <div className="story-bottom-flow">
        <div className="story-scroll-column" ref={scrollRef}>
          {visibleBeats.map((beat, idx) => (
            <div
              key={`${beatsKey}_${idx}`}
              className={`story-beat-block ${beat.speaker ? 'is-dialogue' : 'is-narration'}`}
            >
              {beat.speaker && <div className="story-speaker-label">{beat.speaker}</div>}
              <p className="story-beat-text">{beat.text}</p>
            </div>
          ))}

          {/* 选项卡片（70ms 逐条交错柔焦浮现 + 350ms 防误触） */}
          {isAllShown && choicesSlot && (
            <div
              className="story-choices-wrap"
              onClickCapture={handleChoicesClickCapture}
              onClick={(e) => e.stopPropagation()}
            >
              {choicesSlot}
            </div>
          )}
        </div>

        {/* 延迟 1.4s 才缓慢呼吸浮现的继续提示 */}
        {!isAllShown && (
          <div key={`hint_${safeCount}`} className="tap-continue-hint">
            轻 触 继 续
          </div>
        )}
      </div>

      {/* 回看历史台词浮层 */}
      {showBacklog && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            e.stopPropagation();
            setShowBacklog(false);
          }}
        >
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div className="section-label" style={{ marginBottom: 0 }}>本场台词回看</div>
              <button className="icon-btn" onClick={() => setShowBacklog(false)}>关闭</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: '62dvh', overflowY: 'auto' }}>
              {allHistory.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    paddingBottom: 8,
                    borderBottom: '1px solid var(--border-hairline)',
                    fontSize: 15.5,
                    lineHeight: 1.65,
                  }}
                >
                  {item.speaker && (
                    <div style={{ fontSize: 12, color: '#e7b07a', marginBottom: 2 }}>
                      {item.speaker}
                    </div>
                  )}
                  <div style={{ color: 'var(--text-silk)' }}>{item.text}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * 黄昏拆懿旨仪式（画面模式专属）：全屏黑场 -> 蜡封特写 -> 长按撕开 -> 回调展开懿旨
 */
export function WaxSealRitual({ night, decreeTitle, decreeTypeLabel, onUnsealed, onSwap, swapLeft, onToggleChrome }) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [torn, setTorn] = useState(false);
  const rafRef = useRef(null);
  const startRef = useRef(null);
  const HOLD_MS = 720;

  const stopHold = () => {
    setHolding(false);
    cancelAnimationFrame(rafRef.current);
    if (!torn) setProgress(0);
  };

  const startHold = () => {
    if (torn) return;
    setHolding(true);
    startRef.current = performance.now();
    const tick = (now) => {
      const pct = Math.min(100, ((now - startRef.current) / HOLD_MS) * 100);
      setProgress(pct);
      if (pct >= 100) {
        setTorn(true);
        setHolding(false);
        palaceAudio.playUnsealDecree();
        setTimeout(() => onUnsealed(), 260);
      } else {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const ringCircumference = 2 * Math.PI * 52;
  const dashOffset = ringCircumference * (1 - progress / 100);

  return (
    <div className={`wax-ritual-overlay ${torn ? 'wax-torn' : ''}`} style={{ position: 'relative' }}>
      <SmartImage
        candidates={getImageCandidates('card_decree')}
        alt=""
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: 0.22,
          filter: 'blur(2px)',
          pointerEvents: 'none',
        }}
        fallback={null}
      />
      <div className="visual-film-grain" aria-hidden="true" />
      {onToggleChrome && (
        <button
          type="button"
          className="visual-chip"
          style={{ position: 'absolute', top: 18, right: 14, zIndex: 5 }}
          onClick={onToggleChrome}
        >
          显/隐菜单
        </button>
      )}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div className="section-label" style={{ color: '#c9b79c', letterSpacing: '0.24em' }}>
          第 {night} 夜 · 黄昏 · 慈宁宫密谕
        </div>
        <div style={{ fontSize: 15.5, color: 'var(--text-warm)', marginBottom: 26 }}>
          内侍捧来一道火漆封缄的{decreeTypeLabel}
        </div>

        <button
          type="button"
          className={`wax-seal-btn ${holding ? 'holding' : ''}`}
          onPointerDown={startHold}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          onContextMenu={(e) => e.preventDefault()}
        >
          <svg className="wax-ring" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(236,226,207,0.16)" strokeWidth="3" />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="#c94a3a"
              strokeWidth="3.5"
              strokeDasharray={ringCircumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 60 60)"
            />
          </svg>
          <span className="wax-seal-char">懿</span>
        </button>

        <div style={{ marginTop: 22, fontSize: 16, color: 'var(--text-silk)', letterSpacing: '0.1em' }}>
          {torn ? '蜡封已裂……' : holding ? '正在撕开火漆…' : '长按朱砂蜡封 · 拆开懿旨'}
        </div>
        <div style={{ marginTop: 6, fontSize: 13, color: 'var(--text-muted)' }}>
          （{decreeTitle}）
        </div>

        {!torn && (
          <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: 280 }}>
            <button
              className="btn btn-ghost"
              style={{ fontSize: 13.5 }}
              disabled={swapLeft <= 0}
              onClick={onSwap}
            >
              {swapLeft > 0 ? '未拆先请「换旨」（信任-12，耳目+8）' : '本局换旨已用尽'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
