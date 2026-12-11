import React, { useState, useEffect, useRef, useCallback } from 'react';
import { getSceneBg, getImageCandidates } from '../data/visualAssets';
import { CharacterHalfBody, SmartImage } from './Emblems';
import { palaceAudio } from '../engine/audio';

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * 电影级画面模式舞台（参考 StoryDate 丝滑柔焦堆叠出字体验）：
 * - 全屏场景插画 + 柔和底部暗幕 + 胶片微颗粒，无厚重黑框
 * - 每一拍以 GPU 柔焦浮现（opacity + blur + translateY），零换行抖动
 * - 已读节拍向上自然堆叠，顶部 72px mask-image 柔化融入画面，始终保留语境
 * - 轻点屏幕任意处或按空格立即出下一拍，零卡顿、无需二次点击跳过
 * - 保留自动播放、上滑/按钮回看、电影黑边遮幅、关键镜头微震动、边缘数值浮字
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
  const [idleHintVisible, setIdleHintVisible] = useState(false);
  const scrollRef = useRef(null);
  const touchStartY = useRef(null);
  const autoTimerRef = useRef(null);
  const hintTimerRef = useRef(null);

  const beatsKey = beats.map((b) => b.text).join('|');

  // 新一批节拍到来时从第 1 拍开始
  useEffect(() => {
    setVisibleCount(1);
    setIdleHintVisible(false);
  }, [beatsKey]);

  const safeCount = Math.min(visibleCount, Math.max(1, beats.length));
  const visibleBeats = beats.slice(0, safeCount);
  const currentBeat = visibleBeats[visibleBeats.length - 1] || null;
  const activeSceneId = currentBeat?.sceneId || sceneId;
  const sceneBg = getSceneBg(activeSceneId);
  const bgCandidates = getImageCandidates(sceneBg.baseName);

  const isAllShown = safeCount >= beats.length;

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

  // 每一拍浮现后轻柔显现「轻触继续」，关键拍触发轻微震动与落笔轻音
  useEffect(() => {
    clearTimeout(hintTimerRef.current);
    setIdleHintVisible(false);

    if (currentBeat) {
      palaceAudio.playTypeTick();
    }

    if (currentBeat?.impact && !prefersReducedMotion()) {
      setShaking(true);
      const t = setTimeout(() => setShaking(false), 280);
      return () => clearTimeout(t);
    }

    if (!isAllShown) {
      hintTimerRef.current = setTimeout(() => setIdleHintVisible(true), 280);
    }
    return () => clearTimeout(hintTimerRef.current);
  }, [safeCount, beatsKey, isAllShown]);

  // 全部节拍播完回调
  useEffect(() => {
    if (isAllShown && onBeatsEnd) {
      onBeatsEnd();
    }
  }, [isAllShown, onBeatsEnd]);

  // 自动播放（停留 ~1.6s 后丝滑推进下一拍）
  useEffect(() => {
    clearTimeout(autoTimerRef.current);
    if (!autoPlay || isAllShown || showBacklog) return undefined;
    autoTimerRef.current = setTimeout(() => {
      setVisibleCount((n) => Math.min(beats.length, n + 1));
    }, 1600);
    return () => clearTimeout(autoTimerRef.current);
  }, [autoPlay, isAllShown, safeCount, beats.length, showBacklog]);

  const handleAdvance = useCallback(() => {
    if (showBacklog) return;
    if (!isAllShown) {
      palaceAudio.playClick();
      setVisibleCount((n) => Math.min(beats.length, n + 1));
    }
  }, [isAllShown, beats.length, showBacklog]);

  // 支持空格键推进（桌面端体验更丝滑）
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Space' && !showBacklog && document.activeElement?.tagName !== 'INPUT') {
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
    if (touchStartY.current - endY > 68) {
      setShowBacklog(true);
    }
    touchStartY.current = null;
  };

  const allHistory = [
    ...history,
    ...visibleBeats.map((b) => ({ speaker: b.speaker, text: b.text })),
  ];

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

      {/* 全屏场景背景 + 柔和底幕 + 胶片微颗粒 */}
      <div className="visual-bg-layer" style={{ background: sceneBg.gradient }}>
        <SmartImage
          candidates={bgCandidates}
          alt={sceneBg.label}
          className="visual-bg-img"
          fallback={null}
        />
        <div className="visual-vignette" />
        <div className="visual-film-grain" aria-hidden="true" />
      </div>

      {/* 顶部右侧极简控制：地点 + 自动 + 回看 + 数值栏 */}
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

      {/* 角色半身立绘区 */}
      <div className="visual-actor-area">
        {currentBeat?.charId && (
          <CharacterHalfBody
            charId={currentBeat.charId}
            expression={currentBeat.expression || 'calm'}
            impact={Boolean(currentBeat.impact)}
          />
        )}
      </div>

      {/* StoryDate 风格底部悬浮文字流（无厚重边框，顶部渐隐融入画面，柔焦逐拍浮现） */}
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

          {/* 选项卡片（所有节拍浮现后柔焦展开） */}
          {isAllShown && choicesSlot && (
            <div className="story-choices-wrap" onClick={(e) => e.stopPropagation()}>
              {choicesSlot}
            </div>
          )}
        </div>

        {/* 底部极简「轻触继续」提示 */}
        {!isAllShown && (
          <div className={`tap-continue-hint ${idleHintVisible ? 'visible' : ''}`}>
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
                    <div style={{ fontSize: 12, color: '#e5a973', marginBottom: 2 }}>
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
      {onToggleChrome && (
        <button
          type="button"
          className="visual-chip"
          style={{ position: 'absolute', top: 16, right: 14 }}
          onClick={onToggleChrome}
        >
          显/隐菜单
        </button>
      )}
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
  );
}
