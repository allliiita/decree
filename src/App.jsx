import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  createNewGame,
  loadGameState,
  saveGameState,
  loadMeta,
  saveMeta,
  loadViewMode,
  saveViewMode,
  unsealPendingDecree,
  swapPendingDecree,
  rewindToCurrentDusk,
  resolveDecreeScene,
  resolveNight3Crisis,
  resolveDaytimeEvent,
  finishNightAndAdvance,
  advanceFromDawn,
  applyStatDeltas,
  addWorldMemory,
  computeDeltaBadges,
  getMaxDisappointments,
  STAT_META,
} from './engine/gameState';
import { DECREE_TYPES } from './data/decrees';
import { GRADE_LABELS, getPrinceById } from './data/princes';
import { DAYTIME_EVENTS, NIGHT3_CRISIS } from './data/events';
import { BANQUET_SCRIPTS, generateBanquetGoal } from './data/banquets';
import { buildDecreeScene } from './data/decreeScenes';
import { ENDINGS } from './data/endings';
import { getSceneBg, getImageCandidates, EVENT_SCENE_MAP, CHARACTER_LABELS } from './data/visualAssets';
import { textToBeats, inferExpression } from './engine/beats';
import { palaceAudio } from './engine/audio';
import { DecreeEmblem, SmartImage } from './components/Emblems';
import { VisualStage, WaxSealRitual } from './components/VisualStage';
import { BanquetView } from './components/BanquetView';
import { PrincesPanel } from './components/PrincesPanel';
import { DecreesPanel } from './components/DecreesPanel';
import { EndingShareView, GalleryPanel } from './components/EndingView';
import { SettingsModal, DevPanelModal } from './components/Modals';

const PHASE_LABELS = {
  dusk: '黄昏 · 拆旨',
  day: '白昼 · 周旋',
  banquet: '夜宴 · 对峙',
  dawn: '黎明 · 结算',
  ending: '终局 · 定鼎',
};

// 开场 6 拍倒叙钩子（乾清宫前 -> 七夜之前）
const PROLOGUE_BEATS = [
  { text: '第七夜，黎明前的风最冷。', speaker: null, charId: null, expression: 'calm', sceneId: 'qianqing' },
  { text: '你跪在乾清宫外的青砖上，膝下寒意透骨。', speaker: null, charId: null, expression: 'calm', sceneId: 'qianqing' },
  { text: '袖中死死攥着两道笔迹相同、储君名字却截然不同的遗诏。', speaker: null, charId: null, expression: 'calm', sceneId: 'qianqing' },
  { text: '沉重的朱漆殿门缓缓推开一道缝，里头传出一声拉长的唱喝——', speaker: null, charId: null, expression: 'calm', sceneId: 'qianqing' },
  { text: '「宣——」', speaker: '司礼监内侍', charId: null, expression: 'angry', sceneId: 'qianqing', impact: true },
  { text: '……七夜之前。', speaker: null, charId: null, expression: 'calm', sceneId: 'cining' },
];

export default function App() {
  const [meta, setMeta] = useState(loadMeta);
  const [viewMode, setViewMode] = useState(loadViewMode);
  const [state, setState] = useState(() => loadGameState());
  const [activeTab, setActiveTab] = useState('stage'); // 'stage' | 'princes' | 'decrees' | 'gallery'
  const [muted, setMuted] = useState(() => palaceAudio.isMuted());
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showDevModal, setShowDevModal] = useState(false);
  const [coverDifficulty, setCoverDifficulty] = useState('story');
  const [showCoverRules, setShowCoverRules] = useState(false);
  const [coverBgFailed, setCoverBgFailed] = useState(false);

  // 画面模式交互子状态
  const [waxTornThisNight, setWaxTornThisNight] = useState(false);
  const [activeDayEventId, setActiveDayEventId] = useState(null);
  const [showMoreEvents, setShowMoreEvents] = useState(false);
  const [decreeScene, setDecreeScene] = useState(null);
  const [chromeOverride, setChromeOverride] = useState(false);

  // 数值变化浮字与顶部进度条跳动反馈
  const [pendingToasts, setPendingToasts] = useState([]);
  const [bouncingStats, setBouncingStats] = useState({});
  const toastTimerRef = useRef(null);

  // 自动保存
  useEffect(() => {
    if (state) saveGameState(state);
  }, [state]);

  // 切换夜数时重置当夜蜡封状态
  useEffect(() => {
    setWaxTornThisNight(false);
    setActiveDayEventId(null);
    setShowMoreEvents(false);
    setDecreeScene(null);
  }, [state?.night, state?.phase]);

  // 达成结局时自动写入图鉴并播放远钟
  useEffect(() => {
    if (state?.phase === 'ending' && state.ending?.endingId) {
      const eid = state.ending.endingId;
      palaceAudio.playEnding();
      setMeta((prev) => {
        if (prev.unlockedEndings.includes(eid)) return prev;
        const updated = { ...prev, unlockedEndings: [...prev.unlockedEndings, eid] };
        saveMeta(updated);
        return updated;
      });
    }
  }, [state?.phase, state?.ending?.endingId]);

  const triggerStatFeedback = useCallback((beforeState, afterState) => {
    const badges = computeDeltaBadges(beforeState, afterState);
    if (!badges.length) return;
    setPendingToasts(badges);

    const bounced = {};
    badges.forEach((b) => {
      if (b.statKey) bounced[b.statKey] = true;
    });
    setBouncingStats(bounced);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setPendingToasts([]);
      setBouncingStats({});
    }, 2500);
  }, []);

  const updateStateWithFeedback = useCallback(
    (computeNext) => {
      setState((prev) => {
        if (!prev) return prev;
        const next = computeNext(prev);
        triggerStatFeedback(prev, next);
        return next;
      });
    },
    [triggerStatFeedback]
  );

  const startFreshRun = useCallback((pastLifeId = null, diff = 'story') => {
    const newGame = createNewGame(pastLifeId, diff);
    setState(newGame);
    setActiveTab('stage');
    setWaxTornThisNight(false);
    setActiveDayEventId(null);
    setDecreeScene(null);
    setChromeOverride(false);
    setMeta((prev) => {
      const updated = {
        ...prev,
        runCount: (prev.runCount || 0) + 1,
        selectedPastLife: pastLifeId,
      };
      saveMeta(updated);
      return updated;
    });
  }, []);

  const handleChangeViewMode = (mode) => {
    setViewMode(mode);
    saveViewMode(mode);
    palaceAudio.playClick();
  };

  const handleChangeDifficulty = (diff) => {
    palaceAudio.playClick();
    setState((prev) => (prev ? { ...prev, difficulty: diff } : prev));
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    palaceAudio.setMuted(nextMuted);
    setMuted(nextMuted);
    if (!nextMuted) palaceAudio.playClick();
  };

  const switchTab = (tab) => {
    palaceAudio.playClick();
    setActiveTab(tab);
    setChromeOverride(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  // ================= 首页封面 =================
  if (!state) {
    const coverBg = getSceneBg('cover');
    return (
      <div className="app-shell">
        <div className="cover-hero-visual" style={{ background: coverBg.gradient }}>
          <SmartImage
            candidates={getImageCandidates(coverBg.baseName)}
            alt="大胤夜宫"
            className="visual-bg-img"
            style={{ position: 'absolute', inset: 0, zIndex: 0 }}
            fallback={null}
          />
          <div className="visual-vignette" style={{ zIndex: 1 }} />

          <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <div className="section-label" style={{ color: '#d4cab9' }}>大胤深宫 · 七夜权谋录</div>
                <h1 className="cover-title">懿旨·宴会</h1>
              </div>
              <div className="vertical-seal">懿</div>
            </div>

            <p className="card-desc" style={{ color: 'var(--text-silk)', fontSize: 16.5 }}>
              老皇帝只剩七夜。你执太后懿旨，在五位争储的皇子之间周旋定鼎。
            </p>

            {/* 难度选择：听书（默认） / 掌印 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                className="choice-btn"
                style={{
                  borderColor: coverDifficulty === 'story' ? 'var(--cinnabar-light)' : undefined,
                  padding: '9px 11px',
                }}
                onClick={() => setCoverDifficulty('story')}
              >
                <span className="choice-btn-title" style={{ fontSize: 14.5 }}>听书（推荐）</span>
                <span className="choice-btn-sub" style={{ fontSize: 12 }}>一次极值挽回 · 轻提示</span>
              </button>
              <button
                className="choice-btn"
                style={{
                  borderColor: coverDifficulty === 'seal' ? 'var(--cinnabar-light)' : undefined,
                  padding: '9px 11px',
                }}
                onClick={() => setCoverDifficulty('seal')}
              >
                <span className="choice-btn-title" style={{ fontSize: 14.5 }}>掌印（完整）</span>
                <span className="choice-btn-sub" style={{ fontSize: 12 }}>无提示 · 可开隐藏结局</span>
              </button>
            </div>

            <button
              className="btn btn-primary"
              style={{ padding: '14px 16px', fontSize: 17 }}
              onClick={() => {
                palaceAudio.playUnsealDecree();
                startFreshRun(null, coverDifficulty);
              }}
            >
              提灯入宫
            </button>

            {/* 规则折叠进「宫闱铁律」 */}
            <div style={{ background: 'rgba(15,14,13,0.78)', border: '1px solid var(--border-hairline)', borderRadius: 4, padding: '8px 12px' }}>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ border: 'none', padding: 0, justifyContent: 'space-between', fontSize: 13.5 }}
                onClick={() => setShowCoverRules((v) => !v)}
              >
                <span>宫闱铁律（可选查阅）</span>
                <span>{showCoverRules ? '收起 ▲' : '展开 ▼'}</span>
              </button>
              {showCoverRules && (
                <div style={{ marginTop: 8, fontSize: 13.5, color: 'var(--text-warm)', lineHeight: 1.7 }}>
                  <div>· 太后信任、朝臣忌惮、宫人耳目、私库银两，任一触及 0 或 100 都会出事。</div>
                  <div>· 懿旨限两夜内办成，手上最多同时压两道；逾期记太后「失望」。</div>
                  <div>· 帮一位皇子便会得罪他的政敌，你的行踪会沿关系网传话失真。</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= 首次开局 6 拍倒叙钩子 =================
  if (!state.prologueDone) {
    return (
      <div className="app-shell">
        <VisualStage
          sceneId="qianqing"
          beats={PROLOGUE_BEATS}
          history={[]}
          choicesSlot={
            <button
              className="btn btn-primary"
              onClick={() => {
                palaceAudio.playClick();
                setState((prev) => ({ ...prev, prologueDone: true }));
              }}
            >
              步入第一夜 · 黄昏
            </button>
          }
        />
      </div>
    );
  }

  // ================= 业务交互处理 =================
  const handleUnseal = () => {
    const prevDis = state.disappointments;
    let nextObj = null;
    setState((prev) => {
      const next = unsealPendingDecree(prev);
      nextObj = next;
      triggerStatFeedback(prev, next);
      return next;
    });
    if (nextObj && nextObj.disappointments > prevDis) {
      palaceAudio.playDecreeExpired();
    } else if (viewMode === 'text') {
      palaceAudio.playUnsealDecree();
    }
  };

  const handleSwap = () => {
    palaceAudio.playClick();
    updateStateWithFeedback((prev) => swapPendingDecree(prev));
  };

  // 打开办懿旨 2~3 拍短场景
  const handleStartDecreeScene = (decree, targetId) => {
    const scene = buildDecreeScene(decree, targetId, state);
    setDecreeScene(scene);
    setActiveTab('stage');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleResolveDecreeApproach = (approachId) => {
    if (!decreeScene) return;
    const result = resolveDecreeScene(state, decreeScene.decreeUid, decreeScene.targetId, approachId);
    if (result.outcomeType === 'failed') {
      palaceAudio.playDramaticAccent();
    } else if (result.outcomeType === 'spotted') {
      palaceAudio.playDramaticAccent();
    } else {
      palaceAudio.playDecreeFulfilled();
    }
    triggerStatFeedback(state, result.nextState);
    setState(result.nextState);
    setDecreeScene((prev) => (prev ? { ...prev, resolved: result } : null));
  };

  const handleCrisisChoice = (choice) => {
    palaceAudio.playUnsealDecree();
    updateStateWithFeedback((prev) => resolveNight3Crisis(prev, choice));
  };

  const handleEventChoice = (eventId, idx) => {
    palaceAudio.playClick();
    setActiveDayEventId(null);
    updateStateWithFeedback((prev) => resolveDaytimeEvent(prev, eventId, idx));
  };

  const handleEnterBanquet = () => {
    palaceAudio.playClick();
    setDecreeScene(null);
    setActiveDayEventId(null);
    setState((prev) => ({ ...prev, phase: 'banquet', banquet: null, lastFeedback: null }));
    setActiveTab('stage');
  };

  const handleStartBanquet = (princeId) => {
    const script = BANQUET_SCRIPTS[princeId];
    const opening = script.opening(state.princes[princeId], state.memories);
    const goal = generateBanquetGoal(princeId, state);
    const maxRounds = state.night === 1 ? 3 : state.night >= 4 ? 5 : 4; // 3~5 轮
    setState((prev) => ({
      ...prev,
      banquet: {
        princeId,
        round: 1,
        maxRounds,
        softSpotUsed: false,
        goal,
        goalProgress: 0,
        lastReply: null,
        lastExpression: 'calm',
        lastImpact: false,
        messages: [{ role: 'prince', text: opening }],
      },
    }));
  };

  const handleApplyBanquetTurn = ({ playerText, reply, intentLabel, deltas, hitSoftSpot, memoryNote }) => {
    updateStateWithFeedback((prev) => {
      let next = structuredClone(prev);
      const pid = next.banquet.princeId;
      const princeState = next.princes[pid];

      const favorBonus = next.selectedPastLife === 'pl_bronze_warmer' && (deltas.favor || 0) > 0 ? 2 : 0;
      princeState.favor = Math.max(0, Math.min(100, princeState.favor + (deltas.favor || 0) + favorBonus));
      princeState.ambition = Math.max(0, Math.min(100, princeState.ambition + (deltas.ambition || 0)));

      if (deltas.rivalId && next.princes[deltas.rivalId]) {
        next.princes[deltas.rivalId].ambition = Math.max(
          0,
          Math.min(100, next.princes[deltas.rivalId].ambition + (deltas.rivalAmbition || 0))
        );
      }

      if (hitSoftSpot) {
        next.banquet.softSpotUsed = true;
        princeState.softSpotKnown = true;
      }

      const gpAdd = deltas.goalProgress ?? (hitSoftSpot ? 55 : 28);
      next.banquet.goalProgress = Math.max(0, Math.min(100, (next.banquet.goalProgress || 0) + gpAdd));
      next.banquet.lastReply = reply;
      next.banquet.lastExpression = inferExpression(deltas, hitSoftSpot);
      next.banquet.lastImpact = hitSoftSpot || next.banquet.lastExpression !== 'calm';

      next.banquet.messages.push(
        { role: 'player', text: `你：${playerText}` },
        { role: 'judge', text: `【${intentLabel}】` },
        { role: 'prince', text: reply }
      );
      next.banquet.round += 1;

      if (memoryNote) {
        const pMeta = getPrinceById(pid);
        const rivalId = pMeta?.rivals?.[0] || null;
        next = addWorldMemory(next, {
          targetId: pid,
          summary: memoryNote,
          rumorTo: rivalId,
          rumorText: rivalId ? `有暗桩传话：第${next.night}年夜宴上，${memoryNote}` : null,
        });
      }

      next = applyStatDeltas(next, deltas);
      return next;
    });
  };

  const handleFinishNight = () => {
    const prevDis = state.disappointments;
    let nextObj = null;
    setState((prev) => {
      const next = finishNightAndAdvance(prev);
      nextObj = next;
      triggerStatFeedback(prev, next);
      return next;
    });
    if (nextObj && nextObj.disappointments > prevDis) {
      palaceAudio.playDecreeExpired();
    }
    setActiveTab('stage');
  };

  const handleAdvanceFromDawn = () => {
    palaceAudio.playClick();
    setState((prev) => advanceFromDawn(prev));
    setActiveTab('stage');
  };

  // 是否处于画面模式全屏剧情中（自动隐藏顶部数值条与底部导航栏，轻点边缘可切换显隐）
  const isVisualStoryPlaying =
    activeTab === 'stage' &&
    viewMode === 'visual' &&
    state.phase !== 'ending' &&
    state.phase !== 'dawn' &&
    (Boolean(decreeScene) ||
      Boolean(activeDayEventId) ||
      Boolean(state.banquet) ||
      (state.phase === 'dusk' && Boolean(state.pendingDecree)) ||
      (state.phase === 'day' && state.night === 3 && !state.crisisResolved));

  const hideChrome = isVisualStoryPlaying && !chromeOverride;

  // ================= 主舞台渲染 =================
  const renderStage = () => {
    if (state.phase === 'ending') {
      return (
        <EndingShareView
          state={state}
          meta={meta}
          onRestartWithPastLife={(plId, diff) => startFreshRun(plId, diff || state.difficulty)}
          onOpenGallery={() => switchTab('gallery')}
        />
      );
    }

    // 办懿旨 2~3 拍短场景（两种模式均为演戏，不能一键完成）
    if (decreeScene) {
      const { resolved, sceneId, charId, targetName, title, openingText, approaches } = decreeScene;

      const choicesUi = !resolved ? (
        <div className="choice-list" style={{ marginTop: 4 }}>
          {approaches.map((ap) => (
            <button
              key={ap.id}
              className="choice-btn"
              onClick={() => handleResolveDecreeApproach(ap.id)}
            >
              <span className="choice-btn-title">{ap.label}</span>
              <span className="choice-btn-sub">{ap.hint}</span>
            </button>
          ))}
        </div>
      ) : (
        <div>
          {resolved.witnessNote && (
            <div className="causality-red" style={{ marginBottom: 10 }}>
              {resolved.witnessNote}
            </div>
          )}
          <button
            className="btn btn-primary"
            onClick={() => {
              palaceAudio.playClick();
              setDecreeScene(null);
            }}
          >
            收拢衣袖 · 返回宫闱
          </button>
        </div>
      );

      if (viewMode === 'visual') {
        const beats = !resolved
          ? textToBeats(openingText, {
              defaultSpeaker: targetName,
              charId,
              expression: 'calm',
              sceneId,
            })
          : textToBeats(resolved.narrative, {
              defaultSpeaker: targetName,
              charId,
              expression: resolved.outcomeType === 'failed' ? 'angry' : resolved.outcomeType === 'spotted' ? 'angry' : 'moved',
              sceneId,
            }).map((b, i) =>
              i === 0 && resolved.outcomeType !== 'success' ? { ...b, impact: true } : b
            );

        return (
          <VisualStage
            sceneId={sceneId}
            beats={beats}
            history={[{ speaker: null, text: `【办旨】${title} → ${targetName}` }]}
            choicesSlot={choicesUi}
            pendingToasts={pendingToasts}
            chromeVisible={chromeOverride}
            onToggleChrome={() => setChromeOverride((v) => !v)}
          />
        );
      }

      return (
        <div className="palace-card sealed">
          <div className="section-label">办旨现场 · {title} → {targetName}</div>
          <p className="card-desc">{resolved ? resolved.narrative : openingText}</p>
          {choicesUi}
        </div>
      );
    }

    // 阶段四：黎明结算页
    if (state.phase === 'dawn' && state.dawnSummary) {
      const ds = state.dawnSummary;
      return (
        <div className="palace-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <div className="section-label">第 {ds.night} 夜 · 黎明结算</div>
            <h2 className="card-title">五更天微明，今夜账目已清</h2>
          </div>

          {ds.banquetGoalResult && (
            <div
              style={{
                padding: '9px 11px',
                borderRadius: 3,
                background: ds.banquetGoalResult.succeeded ? 'var(--jade-soft)' : 'var(--cinnabar-soft)',
                fontSize: 14,
              }}
            >
              {ds.banquetGoalResult.succeeded ? '✦ 夜宴所求达成：' : '× 夜宴所求未竟：'}
              {ds.banquetGoalResult.title}
            </div>
          )}

          <div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>今夜懿旨</div>
            {ds.completedTonight.length === 0 && ds.expiredTitles.length === 0 ? (
              <div style={{ fontSize: 14, color: 'var(--text-warm)' }}>今夜无办成或过期的懿旨。</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 14 }}>
                {ds.completedTonight.map((t, i) => (
                  <div key={i} style={{ color: '#b4d6c4' }}>✓ 办成：{t}</div>
                ))}
                {ds.expiredTitles.map((t, i) => (
                  <div key={i} style={{ color: '#f2a79c' }}>× 过期：{t}</div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 6 }}>今夜数值净变化</div>
            <div className="stats-grid" style={{ marginTop: 0 }}>
              {STAT_META.map((s) => {
                const diff = ds.statDiffs[s.key] || 0;
                return (
                  <div key={s.key} className="stat-item" style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{s.short}</div>
                    <div
                      style={{
                        fontSize: 15,
                        fontWeight: 600,
                        color: diff > 0 ? '#a8d1bb' : diff < 0 ? '#f2a79c' : 'var(--text-muted)',
                      }}
                    >
                      {diff > 0 ? `+${diff}` : diff}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {ds.newRumors.length > 0 && (
            <div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>传出去的风声</div>
              <div className="causality-red" style={{ marginTop: 0 }}>
                {ds.newRumors.map((r, i) => (
                  <div key={i}>▸ {r}</div>
                ))}
              </div>
            </div>
          )}

          {ds.cliffhanger && (
            <div
              style={{
                padding: '11px 13px',
                background: 'rgba(243,236,224,0.06)',
                borderLeft: '3px solid var(--cinnabar-light)',
                fontSize: 14.5,
                color: 'var(--text-silk)',
              }}
            >
              {ds.cliffhanger}
            </div>
          )}

          <button className="btn btn-primary" onClick={handleAdvanceFromDawn}>
            天色将暮 · 迎第 {state.night + 1} 夜黄昏
          </button>
        </div>
      );
    }

    // 阶段一：黄昏 · 拆懿旨
    if (state.phase === 'dusk' && state.pendingDecree) {
      const dec = state.pendingDecree;
      const typeMeta = DECREE_TYPES[dec.type];

      // 画面模式：先全屏黑场 + 长按蜡封撕开仪式，撕开后逐字浮现懿旨内容
      if (viewMode === 'visual') {
        if (!waxTornThisNight) {
          return (
            <WaxSealRitual
              night={state.night}
              decreeTitle={dec.title}
              decreeTypeLabel={typeMeta.fullName}
              swapLeft={state.night >= 2 ? state.swapLeft : 0}
              onSwap={handleSwap}
              onUnsealed={() => setWaxTornThisNight(true)}
              onToggleChrome={() => setChromeOverride((v) => !v)}
            />
          );
        }

        const decreeBeats = [
          {
            text: `第 ${state.night} 夜黄昏，太后赐下${GRADE_LABELS[dec.grade]}品${typeMeta.fullName}「${dec.title}」。`,
            speaker: null,
            charId: 'empress',
            expression: 'calm',
            sceneId: 'cining',
          },
          ...textToBeats(dec.flavor, {
            defaultSpeaker: CHARACTER_LABELS.empress,
            charId: 'empress',
            expression: 'calm',
            sceneId: 'cining',
          }),
        ];

        return (
          <VisualStage
            sceneId="cining"
            beats={decreeBeats}
            history={[]}
            chromeVisible={chromeOverride}
            onToggleChrome={() => setChromeOverride((v) => !v)}
            pendingToasts={pendingToasts}
            choicesSlot={
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 13, color: 'var(--text-warm)', padding: '0 2px' }}>
                  {typeMeta.shortDesc}（需「{GRADE_LABELS[dec.grade]}品及以上」对象，第 {dec.dueNight} 夜截止）
                </div>
                <button className="btn btn-primary" onClick={handleUnseal}>
                  领旨谢恩 · 进入白昼
                </button>
              </div>
            }
          />
        );
      }

      // 文字模式黄昏拆旨
      return (
        <div className="palace-card sealed">
          <div className="section-label">第 {state.night} 夜 · 黄昏拆旨</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
            <DecreeEmblem type={dec.type} size={56} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <h2 className="card-title" style={{ margin: 0 }}>
                  {typeMeta.fullName} · {dec.title}
                </h2>
                <span className={`grade-tag grade-${dec.grade}`}>{GRADE_LABELS[dec.grade]}品</span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3 }}>
                须对「{GRADE_LABELS[dec.grade]}品及以上」办理 · 第 {dec.dueNight} 夜截止
                {dec.silverCost > 0 ? ` · 需银 ${dec.silverCost}` : ''}
              </div>
            </div>
          </div>

          <p className="card-desc" style={{ marginTop: 12, color: 'var(--text-silk)' }}>
            {dec.flavor}
          </p>

          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '8px 0 12px' }}>
            {typeMeta.shortDesc}（当前手上 {state.activeDecrees.length}/2 道）
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button className="btn btn-primary" onClick={handleUnseal}>
              领旨谢恩 · 拆开蜡封进入白昼
            </button>
            {state.night >= 2 && (
              <button className="btn btn-ghost" disabled={state.swapLeft <= 0} onClick={handleSwap}>
                {state.swapLeft > 0
                  ? '跪请「换旨」（每局 1 次：信任 -12，耳目 +8）'
                  : '本局「换旨」已用尽'}
              </button>
            )}
          </div>
        </div>
      );
    }

    // 阶段二：白昼 · 宫闱周旋
    if (state.phase === 'day') {
      // 第三夜固定事件「北境告急」
      if (state.night === 3 && !state.crisisResolved) {
        const crisisChoices = (
          <div className="choice-list">
            {NIGHT3_CRISIS.choices.map((ch) => (
              <button key={ch.id} className="choice-btn" onClick={() => handleCrisisChoice(ch)}>
                <span className="choice-btn-title">{ch.label}</span>
                <span className="choice-btn-sub" style={{ color: '#e6c999' }}>{ch.tag}</span>
                <span className="choice-btn-sub">{ch.hint}</span>
              </button>
            ))}
          </div>
        );

        if (viewMode === 'visual') {
          const beats = [
            { text: NIGHT3_CRISIS.subtitle, speaker: null, charId: null, expression: 'angry', sceneId: 'camp', impact: true },
            ...textToBeats(NIGHT3_CRISIS.narrative, {
              defaultSpeaker: CHARACTER_LABELS.empress,
              charId: 'empress',
              expression: 'angry',
              sceneId: 'camp',
            }),
          ];
          return (
            <VisualStage
              sceneId="camp"
              beats={beats}
              history={[]}
              choicesSlot={crisisChoices}
              pendingToasts={pendingToasts}
              chromeVisible={chromeOverride}
              onToggleChrome={() => setChromeOverride((v) => !v)}
            />
          );
        }

        return (
          <div className="palace-card crisis">
            <div className="section-label" style={{ color: '#f2a79c' }}>第三夜固定事件 · 军情急报</div>
            <h2 className="card-title">{NIGHT3_CRISIS.title}</h2>
            <div style={{ fontSize: 13.5, color: 'var(--text-warm)', marginBottom: 8 }}>{NIGHT3_CRISIS.subtitle}</div>
            <p className="card-desc">{NIGHT3_CRISIS.narrative}</p>
            {crisisChoices}
          </div>
        );
      }

      // 画面模式下点开了某个白昼事件 -> 进入电影舞台按节拍读完
      if (viewMode === 'visual' && activeDayEventId) {
        const evt = DAYTIME_EVENTS.find((e) => e.id === activeDayEventId);
        if (evt) {
          const sceneId = EVENT_SCENE_MAP[evt.id] || 'road';
          const beats = textToBeats(evt.desc, {
            defaultSpeaker: null,
            charId: evt.requirePresent || null,
            expression: 'calm',
            sceneId,
          });
          return (
            <VisualStage
              sceneId={sceneId}
              beats={beats}
              history={[]}
              pendingToasts={pendingToasts}
              chromeVisible={chromeOverride}
              onToggleChrome={() => setChromeOverride((v) => !v)}
              choicesSlot={
                <div className="choice-list">
                  {evt.choices.map((ch, idx) => (
                    <button key={idx} className="choice-btn" onClick={() => handleEventChoice(evt.id, idx)}>
                      <span className="choice-btn-title">{ch.label}</span>
                    </button>
                  ))}
                  <button className="btn btn-ghost btn-sm" onClick={() => setActiveDayEventId(null)}>
                    暂且退回
                  </button>
                </div>
              }
            />
          );
        }
      }

      const currentEvents = state.nightEvents
        .map((id) => DAYTIME_EVENTS.find((e) => e.id === id))
        .filter(Boolean);

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* 第二夜解锁一句话提示 */}
          {state.night === 2 && state.actionsLeft === 2 && (
            <div className="feedback-banner" style={{ borderLeftColor: 'var(--jade)' }}>
              第二夜起：顶部显露全部四项数值，白昼开放宫闱事件；你的举动也会沿关系网传话给政敌。
            </div>
          )}

          {/* 白昼行动卡 */}
          <div className="palace-card" style={{ padding: '12px 14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="section-label" style={{ marginBottom: 2 }}>第 {state.night} 夜 · 白昼</div>
                <div style={{ fontSize: 15, fontWeight: 600 }}>
                  剩余行动：<span style={{ color: 'var(--cinnabar-light)' }}>{state.actionsLeft}</span> / {state.night === 1 ? 1 : 2}
                </div>
              </div>
              <button className="btn btn-amber btn-sm" onClick={handleEnterBanquet}>
                {state.actionsLeft > 0 ? '提前入夜宴' : '步入今夜夜宴 →'}
              </button>
            </div>

            {state.activeDecrees.length > 0 && (
              <div
                style={{
                  marginTop: 10,
                  padding: '9px 11px',
                  background: 'rgba(181,61,47,0.12)',
                  border: '1px solid rgba(181,61,47,0.38)',
                  borderRadius: 3,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 13.5,
                }}
              >
                <span>
                  {state.night === 1
                    ? '眼下先去把太后的第一道「恩旨」办妥。'
                    : `手上有 ${state.activeDecrees.length} 道未办懿旨${
                        state.activeDecrees.some((d) => d.dueNight <= state.night) ? '（今夜截止！）' : ''
                      }`}
                </span>
                <button className="btn btn-primary btn-sm" onClick={() => switchTab('decrees')}>
                  去办旨
                </button>
              </div>
            )}
          </div>

          {state.actionsLeft <= 0 ? (
            <div className="palace-card" style={{ textAlign: 'center', padding: '18px 14px' }}>
              <p className="card-desc" style={{ marginBottom: 12 }}>
                暮色沉落宫檐，今日白昼气力已尽。宫灯渐次亮起，请前往夜宴与皇子对峙。
              </p>
              <button className="btn btn-primary" onClick={handleEnterBanquet}>
                掌灯入席 · 开启第 {state.night} 夜夜宴
              </button>
            </div>
          ) : viewMode === 'visual' && currentEvents.length > 0 ? (
            // 画面模式：每次只重点展示 1 件「眼下最要紧的事」，其余收进「另有两件事」
            <>
              {(() => {
                const topEvt = currentEvents[0];
                const restEvts = currentEvents.slice(1);
                const bg = getSceneBg(EVENT_SCENE_MAP[topEvt.id] || 'road');
                const hookLine = topEvt.desc.split(/[。！？]/)[0] + '。';
                return (
                  <>
                    <button
                      className="hook-card"
                      onClick={() => {
                        palaceAudio.playClick();
                        setActiveDayEventId(topEvt.id);
                      }}
                    >
                      <div className="hook-card-bg" style={{ background: bg.gradient }}>
                        <SmartImage
                          candidates={getImageCandidates(bg.baseName)}
                          alt={topEvt.title}
                          fallback={null}
                        />
                      </div>
                      <div className="hook-card-body">
                        <div className="section-label">眼下最要紧的事 · {topEvt.tag}</div>
                        <div style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-silk)', marginBottom: 4 }}>
                          {topEvt.title}
                        </div>
                        <div style={{ fontSize: 14.5, color: 'var(--text-warm)' }}>{hookLine}</div>
                        <div style={{ fontSize: 12.5, color: 'var(--cinnabar-light)', marginTop: 8 }}>
                          点击踏入现场 ▸
                        </div>
                      </div>
                    </button>

                    {restEvts.length > 0 && (
                      <div className="palace-card" style={{ padding: '10px 12px' }}>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ border: 'none', padding: 0, justifyContent: 'space-between', fontSize: 14 }}
                          onClick={() => setShowMoreEvents((v) => !v)}
                        >
                          <span>另有 {restEvts.length} 件事</span>
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {showMoreEvents ? '收起 ▲' : '展开 ▼'}
                          </span>
                        </button>
                        {showMoreEvents && (
                          <div className="choice-list" style={{ marginTop: 10 }}>
                            {restEvts.map((e) => (
                              <button
                                key={e.id}
                                className="choice-btn"
                                onClick={() => {
                                  palaceAudio.playClick();
                                  setActiveDayEventId(e.id);
                                }}
                              >
                                <span className="choice-btn-title">{e.title}</span>
                                <span className="choice-btn-sub">{e.desc.split(/[。！？]/)[0]}。</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                );
              })()}
            </>
          ) : (
            // 文字模式：整段展示白昼事件
            currentEvents.map((evt) => (
              <div key={evt.id} className="palace-card">
                <div className="section-label">{evt.tag}</div>
                <h3 className="card-title" style={{ fontSize: 17 }}>{evt.title}</h3>
                <p className="card-desc">{evt.desc}</p>
                <div className="choice-list">
                  {evt.choices.map((ch, idx) => (
                    <button key={idx} className="choice-btn" onClick={() => handleEventChoice(evt.id, idx)}>
                      <span className="choice-btn-title">{ch.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      );
    }

    // 阶段三：夜宴 · 烛影对峙
    return (
      <BanquetView
        state={state}
        viewMode={viewMode}
        pendingToasts={pendingToasts}
        chromeVisible={chromeOverride}
        onToggleChrome={() => setChromeOverride((v) => !v)}
        onStartBanquet={handleStartBanquet}
        onApplyBanquetTurn={handleApplyBanquetTurn}
        onFinishNight={handleFinishNight}
      />
    );
  };

  // 第一夜教学只显示「太后信任」一项数值，第二夜起全部四项展开
  const visibleStats = state.night === 1 ? STAT_META.slice(0, 1) : STAT_META;
  const maxDis = getMaxDisappointments(state);

  return (
    <div className="app-shell">
      {/* 顶部固定状态栏（剧情中自动淡出，轻点屏幕边缘可唤出） */}
      <header className={`top-hud ${hideChrome ? 'chrome-hidden' : ''}`}>
        <div className="hud-row">
          <div className="night-badge">
            <span className="night-title">第 {state.night} / 7 夜</span>
            <span className="phase-pill">{PHASE_LABELS[state.phase]}</span>
          </div>
          <div className="hud-tools">
            <button className="icon-btn" onClick={() => setShowSettingsModal(true)}>
              设置
            </button>
            <button className="icon-btn" onClick={() => setShowDevModal(true)}>
              调试
            </button>
            <button
              className="icon-btn"
              onClick={() => {
                if (window.confirm('确定重开一局？当前进度将被清空（已解锁结局图鉴与前世记忆保留）。')) {
                  palaceAudio.playUnsealDecree();
                  startFreshRun(meta.selectedPastLife, state.difficulty);
                }
              }}
            >
              重开
            </button>
          </div>
        </div>

        {/* 太后失望印记 */}
        <div className="disappointment-bar">
          <span>
            太后失望（满 {maxDis} 出局 · {state.difficulty === 'story' ? '听书' : '掌印'}）
          </span>
          <div className="seal-slots">
            {Array.from({ length: maxDis }).map((_, i) => (
              <span key={i} className={`seal-slot ${i < state.disappointments ? 'filled' : ''}`}>
                失
              </span>
            ))}
          </div>
        </div>

        {/* 数值条（第一夜只显太后信任，第二夜全显） */}
        <div
          className="stats-grid"
          style={{ gridTemplateColumns: `repeat(${visibleStats.length}, 1fr)` }}
        >
          {visibleStats.map((s) => {
            const val = state.stats[s.key];
            const danger = val <= 15 || val >= 85;
            const popping = Boolean(bouncingStats[s.key]);
            return (
              <div
                key={s.key}
                className={`stat-item ${danger ? 'danger' : ''} ${popping ? 'stat-pop' : ''}`}
              >
                <div className="stat-head">
                  <span>{visibleStats.length === 1 ? s.label : s.short}</span>
                  <span className="stat-val">{val}</span>
                </div>
                <div className="stat-track">
                  <div className="stat-fill" style={{ width: `${val}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </header>

      {/* 非全屏剧情页的全局数值浮字反馈 */}
      {!isVisualStoryPlaying && pendingToasts.length > 0 && (
        <div className="global-toast-stack" aria-live="polite">
          {pendingToasts.map((t) => (
            <div key={t.id} className={`edge-toast ${t.positive ? 'pos' : 'neg'}`}>
              {t.label}
            </div>
          ))}
        </div>
      )}

      {/* 主内容区 */}
      <main className={`main-stage ${isVisualStoryPlaying ? 'visual-fullbleed' : ''}`}>
        {state.lastFeedback &&
          activeTab === 'stage' &&
          !isVisualStoryPlaying &&
          state.phase !== 'ending' &&
          state.phase !== 'dawn' && <div className="feedback-banner">{state.lastFeedback}</div>}

        {activeTab === 'stage' && renderStage()}
        {activeTab === 'princes' && <PrincesPanel state={state} viewMode={viewMode} />}
        {activeTab === 'decrees' && (
          <DecreesPanel
            state={state}
            onStartDecreeScene={handleStartDecreeScene}
            onRewind={() => {
              setState((prev) => rewindToCurrentDusk(prev));
              switchTab('stage');
            }}
          />
        )}
        {activeTab === 'gallery' && (
          <GalleryPanel
            meta={meta}
            onStartWithPastLife={(plId) => startFreshRun(plId, state.difficulty)}
          />
        )}
      </main>

      {/* 底部导航栏（始终可点，包括黄昏阶段点图鉴；剧情播放时平滑淡出） */}
      <nav className={`bottom-nav ${hideChrome ? 'chrome-hidden' : ''}`}>
        <button
          className={`nav-tab ${activeTab === 'stage' ? 'active' : ''}`}
          onClick={() => switchTab('stage')}
        >
          <span>宫闱</span>
        </button>
        <button
          className={`nav-tab ${activeTab === 'princes' ? 'active' : ''}`}
          onClick={() => switchTab('princes')}
        >
          <span>皇子</span>
          {state.night >= 2 && state.memories.some((m) => m.rumorTo) && <span className="nav-badge">!</span>}
        </button>
        <button
          className={`nav-tab ${activeTab === 'decrees' ? 'active' : ''}`}
          onClick={() => switchTab('decrees')}
        >
          <span>懿旨</span>
          {state.activeDecrees.length > 0 && (
            <span className="nav-badge">{state.activeDecrees.length}</span>
          )}
        </button>
        <button
          className={`nav-tab ${activeTab === 'gallery' ? 'active' : ''}`}
          onClick={() => switchTab('gallery')}
        >
          <span>图鉴</span>
        </button>
      </nav>

      {showSettingsModal && (
        <SettingsModal
          viewMode={viewMode}
          onChangeViewMode={handleChangeViewMode}
          difficulty={state.difficulty || 'story'}
          onChangeDifficulty={handleChangeDifficulty}
          muted={muted}
          onToggleMute={toggleMute}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showDevModal && (
        <DevPanelModal
          state={state}
          onPatchState={(mutator) =>
            setState((prev) => {
              const draft = structuredClone(prev);
              mutator(draft);
              return draft;
            })
          }
          onUnlockAllEndings={() => {
            const allIds = ENDINGS.map((e) => e.id);
            const updated = { ...meta, unlockedEndings: allIds };
            setMeta(updated);
            saveMeta(updated);
          }}
          onTriggerEnding={(endingId) => {
            setState((prev) => ({
              ...prev,
              phase: 'ending',
              ending: {
                endingId,
                winnerPrinceId: null,
                reason: '（开发者面板触发结局预览）',
              },
            }));
            switchTab('stage');
          }}
          onClose={() => setShowDevModal(false)}
        />
      )}
    </div>
  );
}
