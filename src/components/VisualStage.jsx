import React, { useState, useEffect, useRef, useCallback } from 'react';
import { getSceneBg, getImageCandidates } from '../data/visualAssets';
import { CharacterHalfBody, SmartImage } from './Emblems';
import { palaceAudio } from '../engine/audio';

// 已读句缓存（本会话内再次经过时直接整句显示，不重复打字）
const SEEN_BEATS = new Set();

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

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
  const [beatIdx, setBeatIdx] = useState(0);
  const [displayedLen, setDisplayedLen] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [showBacklog, setShowBacklog] = useState(false);
  const [shaking, setShaking] = useState(false);
  const touchStartY = useRef(null);
  const timerRef = useRef(null);
  const autoTimerRef = useRef(null);

  const beatsKey = beats.map((b) => b.text).join('|');

  useEffect(() => {
    setBeatIdx(0);
    setDisplayedLen(0);
  }, [beatsKey]);

  const currentBeat = beats[Math.min(beatIdx, Math.max(0, beats.length - 1))] || null;
  const activeSceneId = currentBeat?.sceneId || sceneId;
  const sceneBg = getSceneBg(activeSceneId);
  const bgCandidates = getImageCandidates(sceneBg.baseName);

  const fullText = currentBeat?.text || '';
  const alreadySeen = fullText ? SEEN_BEATS.has(fullText) : false;
  const isTypingDone = !fullText || alreadySeen || displayedLen >= fullText.length;
  const isLastBeat = beatIdx >= Math.max(0, beats.length - 1);
  const showChoices = isLastBeat && isTypingDone;

  // 同步场景环境音
  useEffect(() => {
    palaceAudio.setAmbientScene(activeSceneId);
  }, [activeSceneId]);

  // 关键时刻镜头震动 + 重音
  useEffect(() => {
    if (!currentBeat) return;
    if (currentBeat.impact && !prefersReducedMotion()) {
      setShaking(true);
      const t = setTimeout(() => setShaking(false), 320);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [beatIdx, beatsKey]);

  // 逐字打字机定时器（~35ms/字，逗号停 120ms，句末停 300ms）
  useEffect(() => {
    clearTimeout(timerRef.current);
    if (!fullText) return undefined;

    if (SEEN_BEATS.has(fullText)) {
      setDisplayedLen(fullText.length);
      return undefined;
    }

    if (displayedLen >= fullText.length) {
      SEEN_BEATS.add(fullText);
      return undefined;
    }

    const prevChar = displayedLen > 0 ? fullText[displayedLen - 1] : '';
    let delay = 35;
    if (/[，,；;：:、]/.test(prevChar)) delay = 120;
    else if (/[。！？!?…]/.test(prevChar)) delay = 300;

    timerRef.current = setTimeout(() => {
      setDisplayedLen((n) => n + 1);
      if (displayedLen % 2 === 0) {
        palaceAudio.playTypeTick();
      }
    }, delay);

    return () => clearTimeout(timerRef.current);
  }, [fullText, displayedLen]);

  // 全部节拍播完回调
  useEffect(() => {
    if (showChoices && onBeatsEnd) {
      onBeatsEnd();
    }
  }, [showChoices, onBeatsEnd]);

  // 自动播放（一句显示完停留 ~1.5s 后自动进入下一句）
  useEffect(() => {
    clearTimeout(autoTimerRef.current);
    if (!autoPlay || !isTypingDone || isLastBeat || showBacklog) return undefined;

    autoTimerRef.current = setTimeout(() => {
      setBeatIdx((i) => Math.min(beats.length - 1, i + 1));
      setDisplayedLen(0);
    }, 1500);

    return () => clearTimeout(autoTimerRef.current);
  }, [autoPlay, isTypingDone, isLastBeat, beats.length, showBacklog]);

  const handleAdvance = useCallback(() => {
    if (!fullText) return;
    if (!isTypingDone) {
      // 出字过程中点一下立即显示整句
      clearTimeout(timerRef.current);
      setDisplayedLen(fullText.length);
      SEEN_BEATS.add(fullText);
      return;
    }
    if (!isLastBeat) {
      palaceAudio.playClick();
      setBeatIdx((i) => i + 1);
      setDisplayedLen(0);
    }
  }, [fullText, isTypingDone, isLastBeat]);

  // 上滑打开回看
  const handleTouchStart = (e) => {
    touchStartY.current = e.touches?.[0]?.clientY ?? null;
  };
  const handleTouchEnd = (e) => {
    if (touchStartY.current === null) return;
    const endY = e.changedTouches?.[0]?.clientY ?? touchStartY.current;
    if (touchStartY.current - endY > 56) {
      setShowBacklog(true);
    }
    touchStartY.current = null;
  };

  const renderedText = isTypingDone ? fullText : fullText.slice(0, displayedLen);
  const allHistory = [
    ...history,
    ...beats.slice(0, beatIdx + 1).map((b) => ({ speaker: b.speaker, text: b.text })),
  ];

  return (
    <div
      className={`visual-stage-root ${shaking ? 'stage-shake' : ''}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* 电影黑边遮幅 */}
      <div className="letterbox-bar letterbox-top" aria-hidden="true" />
      <div className="letterbox-bar letterbox-bottom" aria-hidden="true" />

      {/* 全屏场景背景 + 缓慢推拉平移 + 淡入淡出 */}
      <div className="visual-bg-layer" style={{ background: sceneBg.gradient }}>
        <SmartImage
          candidates={bgCandidates}
          alt={sceneBg.label}
          className="visual-bg-img"
          fallback={null}
        />
        <div className="visual-vignette" />
      </div>

      {/* 顶部右侧控制胶囊：地点标签 + 自动播放 + 回看 + 显隐界面 */}
      <div className="visual-top-controls">
        <span className="visual-loc-tag">{sceneBg.label}</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            className={`visual-chip ${autoPlay ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              setAutoPlay((v) => !v);
            }}
          >
            {autoPlay ? '自动中' : '自动'}
          </button>
          <button
            className="visual-chip"
            onClick={(e) => {
              e.stopPropagation();
              setShowBacklog(true);
            }}
          >
            回看
          </button>
          {onToggleChrome && (
            <button
              className="visual-chip"
              onClick={(e) => {
                e.stopPropagation();
                onToggleChrome();
              }}
            >
              {chromeVisible ? '收起栏' : '数值栏'}
            </button>
          )}
        </div>
      </div>

      {/* 顶部可选附加条（如夜宴「今夜所求」进度条） */}
      {headerSlot && <div className="visual-header-slot">{headerSlot}</div>}

      {/* 边缘数值浮字（在一句话播完后安静浮出，不打断阅读） */}
      {isTypingDone && pendingToasts.length > 0 && (
        <div className="edge-toast-stack" aria-live="polite">
          {pendingToasts.map((t) => (
            <div key={t.id} className={`edge-toast ${t.positive ? 'pos' : 'neg'}`}>
              {t.label}
            </div>
          ))}
        </div>
      )}

      {/* 角色半身立绘区 */}
      <div
        className="visual-actor-area"
        onClick={() => {
          // 轻点屏幕上方边缘可唤出/隐藏界面
          if (onToggleChrome) onToggleChrome();
        }}
      >
        {currentBeat?.charId && (
          <CharacterHalfBody
            charId={currentBeat.charId}
            expression={currentBeat.expression || 'calm'}
            impact={Boolean(currentBeat.impact)}
          />
        )}
      </div>

      {/* 底部半透明文字区 + 选项卡片 */}
      <div className="visual-bottom-dock">
        {currentBeat && (
          <div className="visual-dialogue-box" onClick={handleAdvance} role="button" tabIndex={0}>
            {currentBeat.speaker && (
              <div className="speaker-tag">{currentBeat.speaker}</div>
            )}
            <div className="visual-dialogue-text">
              {renderedText}
              {!isTypingDone && <span className="type-cursor" />}
            </div>
            <div className="visual-beat-footer">
              <span>
                {beatIdx + 1} / {beats.length}
              </span>
              {!isTypingDone ? (
                <span>点击显示整句</span>
              ) : !isLastBeat ? (
                <span className="beat-next-hint">点击继续 ▸</span>
              ) : (
                <span>{choicesSlot ? '请作抉择' : '本段已毕'}</span>
              )}
            </div>
          </div>
        )}

        {showChoices && choicesSlot && (
          <div className="visual-choices-dock">{choicesSlot}</div>
        )}
      </div>

      {/* 回看历史台词浮层 */}
      {showBacklog && (
        <div className="modal-backdrop" onClick={() => setShowBacklog(false)}>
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
                    fontSize: 15,
                    lineHeight: 1.65,
                  }}
                >
                  {item.speaker && (
                    <div style={{ fontSize: 12, color: 'var(--cinnabar-light)', marginBottom: 2 }}>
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
      <div style={{ fontSize: 15, color: 'var(--text-warm)', marginBottom: 26 }}>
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

      <div style={{ marginTop: 22, fontSize: 15, color: 'var(--text-silk)', letterSpacing: '0.1em' }}>
        {torn ? '蜡封已裂……' : holding ? '正在撕开火漆…' : '长按朱砂蜡封 · 拆开懿旨'}
      </div>
      <div style={{ marginTop: 6, fontSize: 12.5, color: 'var(--text-muted)' }}>
        （{decreeTitle}）
      </div>

      {!torn && (
        <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: 280 }}>
          <button
            className="btn btn-ghost"
            style={{ fontSize: 13 }}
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
