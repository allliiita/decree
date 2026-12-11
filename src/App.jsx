import React, { useState, useEffect, useCallback } from 'react';
import {
  createNewGame,
  loadGameState,
  saveGameState,
  loadMeta,
  saveMeta,
  unsealPendingDecree,
  swapPendingDecree,
  rewindToCurrentDusk,
  fulfillDecree,
  resolveNight3Crisis,
  resolveDaytimeEvent,
  finishNightAndAdvance,
  applyStatDeltas,
  addWorldMemory,
  STAT_META,
} from './engine/gameState';
import { DECREE_TYPES } from './data/decrees';
import { GRADE_LABELS, getPrinceById } from './data/princes';
import { DAYTIME_EVENTS, NIGHT3_CRISIS } from './data/events';
import { BANQUET_SCRIPTS } from './data/banquets';
import { ENDINGS } from './data/endings';
import { palaceAudio } from './engine/audio';
import { DecreeEmblem } from './components/Emblems';
import { BanquetView } from './components/BanquetView';
import { PrincesPanel } from './components/PrincesPanel';
import { DecreesPanel } from './components/DecreesPanel';
import { EndingShareView, GalleryPanel } from './components/EndingView';
import { AiConfigModal, DevPanelModal } from './components/Modals';

const PHASE_LABELS = {
  dusk: '黄昏 · 拆旨',
  day: '白昼 · 周旋',
  banquet: '夜宴 · 对峙',
  ending: '终局 · 定鼎',
};

export default function App() {
  const [meta, setMeta] = useState(loadMeta);
  const [state, setState] = useState(() => loadGameState());
  const [activeTab, setActiveTab] = useState('stage'); // 'stage' | 'princes' | 'decrees' | 'gallery'
  const [muted, setMuted] = useState(() => palaceAudio.isMuted());
  const [showAiModal, setShowAiModal] = useState(false);
  const [showDevModal, setShowDevModal] = useState(false);
  const [chosenPastLife, setChosenPastLife] = useState(meta.selectedPastLife || null);

  // 自动保存到 localStorage
  useEffect(() => {
    if (state) {
      saveGameState(state);
    }
  }, [state]);

  // 达成结局时自动写入图鉴并播放钟声
  useEffect(() => {
    if (state?.phase === 'ending' && state.ending?.endingId) {
      const eid = state.ending.endingId;
      palaceAudio.playEnding();
      setMeta((prev) => {
        if (prev.unlockedEndings.includes(eid)) return prev;
        const updated = {
          ...prev,
          unlockedEndings: [...prev.unlockedEndings, eid],
        };
        saveMeta(updated);
        return updated;
      });
    }
  }, [state?.phase, state?.ending?.endingId]);

  const startFreshRun = useCallback((pastLifeId = null) => {
    const newGame = createNewGame(pastLifeId);
    setState(newGame);
    setActiveTab('stage');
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

  const toggleMute = () => {
    const nextMuted = !muted;
    palaceAudio.setMuted(nextMuted);
    setMuted(nextMuted);
    if (!nextMuted) palaceAudio.playClick();
  };

  // 封面页（首次进入，尚未开局）
  if (!state) {
    const unlockedPerks = ENDINGS.filter((e) => meta.unlockedEndings.includes(e.id)).map((e) => e.pastLife);

    return (
      <div className="app-shell">
        <div className="cover-hero">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div className="section-label">大胤深宫 · 七夜权谋录</div>
              <h1 className="cover-title">懿旨·宴会</h1>
            </div>
            <div className="vertical-seal">懿</div>
          </div>

          <p className="card-desc" style={{ fontSize: 14.5 }}>
            老皇帝病重弥留，太医密报只剩七夜。储君未立，太后半掌朝政。你是慈宁宫最得力的心腹女官——黄昏拆一道不可拒绝的懿旨，白昼在五位争储的皇子间走钢丝，入夜于烛影灯火下对峙破局。
          </p>

          <div className="palace-card" style={{ fontSize: 12.5, color: 'var(--text-warm)' }}>
            <div className="section-label">宫闱铁律</div>
            <div>· 太后信任、朝臣忌惮、宫人耳目、私库银两，任一触及 0 或 100 即刻出事。</div>
            <div>· 懿旨限两夜内办成，手上最多压两道；累计三道「失望」即刻出局。</div>
            <div>· 帮一位皇子，便会得罪他的政敌；你做的每件事都会沿关系网传话失真。</div>
          </div>

          {unlockedPerks.length > 0 && (
            <div className="palace-card">
              <div className="section-label">携带前世记忆开局（已解锁 {unlockedPerks.length} 条）</div>
              <div className="choice-list" style={{ marginTop: 6 }}>
                <button
                  className="choice-btn"
                  style={{
                    borderColor: chosenPastLife === null ? 'var(--amber)' : undefined,
                  }}
                  onClick={() => setChosenPastLife(null)}
                >
                  <span className="choice-btn-title">不携前世 · 清白入宫</span>
                </button>
                {unlockedPerks.map((pl) => (
                  <button
                    key={pl.id}
                    className="choice-btn"
                    style={{
                      borderColor: chosenPastLife === pl.id ? 'var(--amber)' : undefined,
                    }}
                    onClick={() => setChosenPastLife(pl.id)}
                  >
                    <span className="choice-btn-title">《{pl.name}》</span>
                    <span className="choice-btn-sub">{pl.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            className="btn btn-primary"
            style={{ padding: '13px 16px', fontSize: 16 }}
            onClick={() => {
              palaceAudio.playUnsealDecree();
              startFreshRun(chosenPastLife);
            }}
          >
            提灯入宫 · 启第一夜
          </button>
        </div>
      </div>
    );
  }

  // 各类游戏操作处理
  const handleUnseal = () => {
    const prevDis = state.disappointments;
    const next = unsealPendingDecree(state);
    if (next.disappointments > prevDis) {
      palaceAudio.playDecreeExpired();
    } else {
      palaceAudio.playUnsealDecree();
    }
    setState(next);
  };

  const handleSwap = () => {
    palaceAudio.playClick();
    setState((prev) => swapPendingDecree(prev));
  };

  const handleFulfillDecree = (decreeUid, targetId) => {
    palaceAudio.playDecreeFulfilled();
    setState((prev) => fulfillDecree(prev, decreeUid, targetId));
  };

  const handleCrisisChoice = (choice) => {
    palaceAudio.playUnsealDecree();
    setState((prev) => resolveNight3Crisis(prev, choice));
  };

  const handleEventChoice = (eventId, idx) => {
    palaceAudio.playClick();
    setState((prev) => resolveDaytimeEvent(prev, eventId, idx));
  };

  const handleEnterBanquet = () => {
    palaceAudio.playClick();
    setState((prev) => ({ ...prev, phase: 'banquet', banquet: null, lastFeedback: null }));
    setActiveTab('stage');
  };

  const handleStartBanquet = (princeId) => {
    const script = BANQUET_SCRIPTS[princeId];
    const opening = script.opening(state.princes[princeId], state.memories);
    const maxRounds = 3 + (state.night >= 4 ? 2 : 1); // 3~5轮
    setState((prev) => ({
      ...prev,
      banquet: {
        princeId,
        round: 1,
        maxRounds: Math.min(5, Math.max(3, maxRounds)),
        softSpotUsed: false,
        messages: [{ role: 'prince', text: opening }],
      },
    }));
  };

  const handleApplyBanquetTurn = ({ playerText, reply, intentLabel, deltas, hitSoftSpot, memoryNote }) => {
    setState((prev) => {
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
    const next = finishNightAndAdvance(state);
    if (next.disappointments > prevDis) {
      palaceAudio.playDecreeExpired();
    }
    setState(next);
    setActiveTab('stage');
  };

  const handlePatchState = (mutator) => {
    setState((prev) => {
      const draft = structuredClone(prev);
      mutator(draft);
      return draft;
    });
  };

  const handleUnlockAllEndings = () => {
    const allIds = ENDINGS.map((e) => e.id);
    const updated = { ...meta, unlockedEndings: allIds };
    setMeta(updated);
    saveMeta(updated);
  };

  const handleTriggerEnding = (endingId) => {
    setState((prev) => ({
      ...prev,
      phase: 'ending',
      ending: {
        endingId,
        winnerPrinceId: null,
        reason: '（开发者面板触发结局预览）',
      },
    }));
    setActiveTab('stage');
  };

  // 主舞台内容渲染
  const renderStage = () => {
    if (state.phase === 'ending') {
      return (
        <EndingShareView
          state={state}
          meta={meta}
          onRestartWithPastLife={(plId) => startFreshRun(plId)}
          onOpenGallery={() => setActiveTab('gallery')}
        />
      );
    }

    // 阶段一：黄昏 · 拆懿旨
    if (state.phase === 'dusk' && state.pendingDecree) {
      const dec = state.pendingDecree;
      const typeMeta = DECREE_TYPES[dec.type];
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
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                须对「{GRADE_LABELS[dec.grade]}品及以上」人物办理 · 第 {dec.dueNight} 夜截止
                {dec.silverCost > 0 ? ` · 需耗私库银 ${dec.silverCost}` : ''}
              </div>
            </div>
          </div>

          <p
            className="card-desc"
            style={{
              marginTop: 12,
              padding: '10px 12px',
              background: 'rgba(17, 14, 12, 0.65)',
              borderLeft: '2px solid var(--amber)',
              color: 'var(--text-silk)',
            }}
          >
            {dec.flavor}
          </p>

          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '8px 0 12px' }}>
            {typeMeta.shortDesc}（当前手上已有 {state.activeDecrees.length}/2 道未办懿旨）
          </p>

          {state.activeDecrees.length >= 2 && (
            <div className="causality-red" style={{ marginBottom: 10 }}>
              ⚠ 你手上已压满 2 道懿旨！拆开此旨将迫使最旧一道逾期退回，太后将记你一道「失望」。
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button className="btn btn-primary" onClick={handleUnseal}>
              领旨谢恩 · 拆开蜡封进入白昼
            </button>

            <button
              className="btn btn-ghost"
              disabled={state.swapLeft <= 0}
              onClick={handleSwap}
            >
              {state.swapLeft > 0
                ? '跪请「换旨」（每局限 1 次 · 太后信任 -12，耳目 +8）'
                : '本局「换旨」机会已耗尽'}
            </button>
          </div>
        </div>
      );
    }

    // 阶段二：白昼 · 宫闱周旋（第3夜先处理固定事件「北境告急」）
    if (state.phase === 'day') {
      if (state.night === 3 && !state.crisisResolved) {
        return (
          <div className="palace-card crisis">
            <div className="section-label" style={{ color: '#e68a7d' }}>
              第三夜固定事件 · 军情急报
            </div>
            <h2 className="card-title">{NIGHT3_CRISIS.title}</h2>
            <div style={{ fontSize: 12.5, color: 'var(--amber)', marginBottom: 8 }}>
              {NIGHT3_CRISIS.subtitle}
            </div>
            <p className="card-desc">{NIGHT3_CRISIS.narrative}</p>

            <div className="choice-list">
              {NIGHT3_CRISIS.choices.map((ch) => (
                <button
                  key={ch.id}
                  className="choice-btn"
                  onClick={() => handleCrisisChoice(ch)}
                >
                  <span className="choice-btn-title">{ch.label}</span>
                  <span className="choice-btn-sub" style={{ color: 'var(--amber)' }}>
                    {ch.tag}
                  </span>
                  <span className="choice-btn-sub">{ch.hint}</span>
                </button>
              ))}
            </div>
          </div>
        );
      }

      const currentEvents = state.nightEvents
        .map((id) => DAYTIME_EVENTS.find((e) => e.id === id))
        .filter(Boolean);

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* 白昼行动提示卡 */}
          <div className="palace-card" style={{ padding: '12px 14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="section-label" style={{ marginBottom: 2 }}>
                  第 {state.night} 夜 · 白昼行动
                </div>
                <div style={{ fontSize: 14.5, fontWeight: 600 }}>
                  剩余行动次数：<span style={{ color: 'var(--amber)' }}>{state.actionsLeft}</span> / 2
                </div>
              </div>
              <button className="btn btn-amber btn-sm" onClick={handleEnterBanquet}>
                {state.actionsLeft > 0 ? '提前入夜宴' : '步入今夜夜宴 →'}
              </button>
            </div>

            {state.activeDecrees.length > 0 && (
              <div
                style={{
                  marginTop: 8,
                  padding: '7px 9px',
                  background: 'rgba(184,139,74,0.08)',
                  borderRadius: 3,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 12,
                }}
              >
                <span>
                  手上有 <strong>{state.activeDecrees.length}</strong> 道未办懿旨
                  {state.activeDecrees.some((d) => d.dueNight <= state.night) ? '（有今夜截止！）' : ''}
                </span>
                <button
                  className="icon-btn"
                  style={{ borderColor: 'var(--border-accent)', color: 'var(--amber)' }}
                  onClick={() => setActiveTab('decrees')}
                >
                  去办旨
                </button>
              </div>
            )}
          </div>

          {/* 白昼可触发事件 */}
          {state.actionsLeft <= 0 ? (
            <div className="palace-card" style={{ textAlign: 'center', padding: '18px 14px' }}>
              <p className="card-desc" style={{ marginBottom: 12 }}>
                暮色沉落宫檐，今日白昼气力已尽。宫灯渐次亮起，请前往夜宴与皇子对峙。
              </p>
              <button className="btn btn-primary" onClick={handleEnterBanquet}>
                掌灯入席 · 开启第 {state.night} 夜夜宴
              </button>
            </div>
          ) : (
            currentEvents.map((evt) => (
              <div key={evt.id} className="palace-card">
                <div className="section-label">{evt.tag}</div>
                <h3 className="card-title" style={{ fontSize: 16 }}>{evt.title}</h3>
                <p className="card-desc" style={{ fontSize: 13.5 }}>{evt.desc}</p>
                <div className="choice-list">
                  {evt.choices.map((ch, idx) => (
                    <button
                      key={idx}
                      className="choice-btn"
                      onClick={() => handleEventChoice(evt.id, idx)}
                    >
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
        onStartBanquet={handleStartBanquet}
        onApplyBanquetTurn={handleApplyBanquetTurn}
        onFinishNight={handleFinishNight}
      />
    );
  };

  return (
    <div className="app-shell">
      {/* 顶部固定状态栏 */}
      <header className="top-hud">
        <div className="hud-row">
          <div className="night-badge">
            <span className="night-title">第 {state.night} / 7 夜</span>
            <span className="phase-pill">{PHASE_LABELS[state.phase]}</span>
          </div>
          <div className="hud-tools">
            <button className="icon-btn" onClick={toggleMute} title="音效开关">
              {muted ? '静音' : '声效'}
            </button>
            <button className="icon-btn" onClick={() => setShowAiModal(true)} title="AI裁判设置">
              裁判
            </button>
            <button className="icon-btn" onClick={() => setShowDevModal(true)} title="开发者面板">
              调试
            </button>
            <button
              className="icon-btn"
              onClick={() => {
                if (window.confirm('确定重开一局？当前进度将被清空（已解锁结局图鉴与前世记忆保留）。')) {
                  palaceAudio.playUnsealDecree();
                  startFreshRun(meta.selectedPastLife);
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
            太后失望（满 3 出局）
            {state.selectedPastLife && (
              <span style={{ color: 'var(--jade)', marginLeft: 8 }}>✦ 前世已启</span>
            )}
          </span>
          <div className="seal-slots">
            {[0, 1, 2].map((i) => (
              <span key={i} className={`seal-slot ${i < state.disappointments ? 'filled' : ''}`}>
                失
              </span>
            ))}
          </div>
        </div>

        {/* 四维数值条 */}
        <div className="stats-grid">
          {STAT_META.map((s) => {
            const val = state.stats[s.key];
            const danger = val <= 15 || val >= 85;
            return (
              <div key={s.key} className={`stat-item ${danger ? 'danger' : ''}`}>
                <div className="stat-head">
                  <span>{s.short}</span>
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

      {/* 主内容区 */}
      <main className="main-stage">
        {state.lastFeedback && activeTab === 'stage' && state.phase !== 'ending' && (
          <div className="feedback-banner">{state.lastFeedback}</div>
        )}

        {activeTab === 'stage' && renderStage()}
        {activeTab === 'princes' && <PrincesPanel state={state} />}
        {activeTab === 'decrees' && (
          <DecreesPanel
            state={state}
            onFulfillDecree={handleFulfillDecree}
            onRewind={() => {
              setState((prev) => rewindToCurrentDusk(prev));
              setActiveTab('stage');
            }}
          />
        )}
        {activeTab === 'gallery' && (
          <GalleryPanel
            meta={meta}
            onStartWithPastLife={(plId) => startFreshRun(plId)}
          />
        )}
      </main>

      {/* 底部导航栏 */}
      <nav className="bottom-nav">
        <button
          className={`nav-tab ${activeTab === 'stage' ? 'active' : ''}`}
          onClick={() => {
            palaceAudio.playClick();
            setActiveTab('stage');
          }}
        >
          <span>宫闱</span>
        </button>
        <button
          className={`nav-tab ${activeTab === 'princes' ? 'active' : ''}`}
          onClick={() => {
            palaceAudio.playClick();
            setActiveTab('princes');
          }}
        >
          <span>皇子</span>
          {state.memories.some((m) => m.rumorTo) && <span className="nav-badge">!</span>}
        </button>
        <button
          className={`nav-tab ${activeTab === 'decrees' ? 'active' : ''}`}
          onClick={() => {
            palaceAudio.playClick();
            setActiveTab('decrees');
          }}
        >
          <span>懿旨</span>
          {state.activeDecrees.length > 0 && (
            <span className="nav-badge">{state.activeDecrees.length}</span>
          )}
        </button>
        <button
          className={`nav-tab ${activeTab === 'gallery' ? 'active' : ''}`}
          onClick={() => {
            palaceAudio.playClick();
            setActiveTab('gallery');
          }}
        >
          <span>图鉴</span>
        </button>
      </nav>

      {showAiModal && <AiConfigModal onClose={() => setShowAiModal(false)} />}
      {showDevModal && (
        <DevPanelModal
          state={state}
          onPatchState={handlePatchState}
          onUnlockAllEndings={handleUnlockAllEndings}
          onTriggerEnding={handleTriggerEnding}
          onClose={() => setShowDevModal(false)}
        />
      )}
    </div>
  );
}
