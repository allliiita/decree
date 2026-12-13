import React, { useState, useEffect, useCallback } from 'react';
import storyData from '../data/generatedStory.json';
import {
  ATTITUDES,
  ATTITUDE_START_PROGRESS,
  MAX_CONFRONTATION_MOVES,
  MAX_PENALTIES,
  SAFE_MOVE_DELTA,
  TUTORIAL_SAFE_MOVE_DELTA,
  createInitialWebState,
  assignForcedCard,
  runInvestigationTopic,
  startConfrontation,
  playConfrontationMove,
  completeConfrontation,
  finishBreakRitual,
  advanceToNextChapter,
  startBanquetRound,
  evaluateFreeTextLocal,
  getCharactersList,
  getCharacterMeta,
  getClueById,
  getCurrentChapter,
  isTutorialChapter,
  saveWebState,
  loadWebState,
  clearWebState,
  loadWebMeta,
  saveWebMeta,
} from '../engine/webEngine';
import { loadViewMode, saveViewMode } from '../engine/gameState';
import { getSceneBg, getImageCandidates, getPortraitCandidates } from '../data/visualAssets';
import { palaceAudio } from '../engine/audio';
import { VisualStage } from './VisualStage';
import { ForcedCard, CardAssignStage, BreakCardRitual } from './CardRituals';
import { SmartImage } from './Emblems';

// 导出章末结局分享卡 PNG
function exportWebEndingPng(card, worldTitle, chapterTitle, metaLine) {
  const canvas = document.createElement('canvas');
  canvas.width = 750;
  canvas.height = 1040;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 1040);
  grad.addColorStop(0, '#1e1615');
  grad.addColorStop(1, '#0e0b0a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 750, 1040);

  ctx.strokeStyle = 'rgba(231, 176, 122, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, 686, 976);

  ctx.fillStyle = '#c49b6c';
  ctx.font = '24px "Noto Serif SC", serif';
  ctx.fillText(`${worldTitle} · ${chapterTitle}`, 72, 110);

  // 朱砂印
  ctx.save();
  ctx.translate(618, 118);
  ctx.rotate(-0.06);
  ctx.fillStyle = 'rgba(181, 61, 47, 0.22)';
  ctx.strokeStyle = '#b53d2f';
  ctx.lineWidth = 3;
  ctx.fillRect(-38, -38, 76, 76);
  ctx.strokeRect(-38, -38, 76, 76);
  ctx.fillStyle = '#e56d5c';
  ctx.font = '46px "Ma Shan Zheng", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.seal || '令', 0, 4);
  ctx.restore();

  ctx.fillStyle = '#f3ece0';
  ctx.font = 'bold 54px "Noto Serif SC", serif';
  ctx.fillText(card.title || '夜幕落定', 72, 200);

  ctx.fillStyle = '#9b9080';
  ctx.font = '22px "Noto Serif SC", serif';
  ctx.fillText(metaLine, 72, 250);

  const wrap = (text, x, y, maxW, lh) => {
    let line = '';
    let cy = y;
    for (const ch of text || '') {
      if (ctx.measureText(line + ch).width > maxW) {
        ctx.fillText(line, x, cy);
        line = ch;
        cy += lh;
      } else {
        line += ch;
      }
    }
    if (line) ctx.fillText(line, x, cy);
    return cy + lh;
  };

  ctx.fillStyle = '#dfd5c6';
  ctx.font = '28px "Noto Serif SC", serif';
  const nextY = wrap(card.summary, 72, 340, 606, 48);

  ctx.fillStyle = '#e7b07a';
  ctx.font = 'italic 26px "Noto Serif SC", serif';
  wrap(card.quote, 72, Math.max(nextY + 42, 620), 606, 42);

  const a = document.createElement('a');
  a.download = `${worldTitle}_${card.title || '结局卡'}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
}

export default function WebApp() {
  const story = storyData;
  const charactersList = getCharactersList(story);

  const [viewMode, setViewMode] = useState(loadViewMode);
  const [meta, setMeta] = useState(loadWebMeta);
  const [state, setState] = useState(() => loadWebState());
  const [activeTab, setActiveTab] = useState('stage'); // 'stage' | 'web' | 'clues'
  const [chromeOverride, setChromeOverride] = useState(false);

  // 子舞台交互状态
  const [introDoneForChapter, setIntroDoneForChapter] = useState(false);
  const [visitingCharId, setVisitingCharId] = useState(null);
  const [visitBeats, setVisitBeats] = useState(null);
  const [showCluePicker, setShowCluePicker] = useState(false);
  const [freeText, setFreeText] = useState('');
  const [toastMsg, setToastMsg] = useState(null);

  // 弹窗
  const [showSettings, setShowSettings] = useState(false);
  const [showDev, setShowDev] = useState(false);
  const [muted, setMuted] = useState(() => palaceAudio.isMuted());

  useEffect(() => {
    if (state) saveWebState(state);
  }, [state]);

  useEffect(() => {
    setIntroDoneForChapter(false);
    setVisitingCharId(null);
    setVisitBeats(null);
    setShowCluePicker(false);
    setFreeText('');
  }, [state?.chapterIndex, state?.mode, state?.round]);

  const showToast = useCallback((msg) => {
    if (!msg) return;
    setToastMsg(msg);
    setTimeout(() => setToastMsg((curr) => (curr === msg ? null : curr)), 3200);
  }, []);

  const startNewRun = (mode = 'plot') => {
    palaceAudio.playUnsealDecree();
    const fresh = createInitialWebState(story, mode);
    setState(fresh);
    setActiveTab('stage');
    setIntroDoneForChapter(mode === 'banquet');
    setVisitingCharId(null);
    setVisitBeats(null);
    setChromeOverride(false);
  };

  const handleToggleViewMode = (m) => {
    setViewMode(m);
    saveViewMode(m);
    palaceAudio.playClick();
  };

  const toggleMute = () => {
    const next = !muted;
    palaceAudio.setMuted(next);
    setMuted(next);
    if (!next) palaceAudio.playClick();
  };

  // ================= 极简首页（StoryDate 风格：一个按钮直接开玩） =================
  if (!state) {
    const coverBg = getSceneBg('scene_alley');
    return (
      <div className="app-shell">
        <div className="cover-hero-visual" style={{ background: coverBg.gradient }}>
          <SmartImage
            candidates={[...getImageCandidates('cover_gangster'), ...getImageCandidates('bg_alley')]}
            alt={story.world.title}
            className="visual-bg-img"
            style={{ position: 'absolute', inset: 0, zIndex: 0 }}
            fallback={null}
          />
          <div className="visual-vignette" style={{ zIndex: 1 }} />
          <div className="visual-film-grain" style={{ zIndex: 2 }} />

          <div style={{ position: 'relative', zIndex: 3, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div>
                <div className="section-label" style={{ color: '#e7b07a', letterSpacing: '0.2em' }}>
                  {story.world.subtitle}
                </div>
                <h1 className="cover-title">{story.world.title}</h1>
              </div>
              <div className="vertical-seal">令</div>
            </div>

            <p className="card-desc" style={{ color: '#f3ece0', fontSize: 17 }}>
              {story.world.hook}
            </p>

            <button
              className="btn btn-primary"
              style={{ padding: '15px 18px', fontSize: 17, borderRadius: 999 }}
              onClick={() => startNewRun('plot')}
            >
              踏入雨夜 · 启第一章
            </button>

            {meta.banquetUnlocked && (
              <button
                className="btn btn-amber"
                style={{ borderRadius: 999 }}
                onClick={() => startNewRun('banquet')}
              >
                宴局模式（已解锁 · 无限随机折卡）
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const chapter = getCurrentChapter(state, story);
  const tutorial = isTutorialChapter(state, story);
  const currentCard = state.currentCard;
  const targetMeta = state.targetId ? getCharacterMeta(story, state.targetId) : null;
  const targetState = state.targetId ? state.characters?.[state.targetId] : null;

  // 是否处于全屏电影播放中（自动隐藏顶栏与底栏）
  const isFullCinema =
    activeTab === 'stage' &&
    viewMode === 'visual' &&
    ((state.phase === 'assign_card' && !introDoneForChapter && state.mode === 'plot' && chapter?.introBeats?.length > 0) ||
      (state.phase === 'investigation' && Boolean(visitingCharId)) ||
      state.phase === 'confrontation' ||
      state.phase === 'break_ritual');

  const hideChrome = isFullCinema && !chromeOverride;

  // ================= 业务交互 =================
  const handleAssignCard = (targetId) => {
    palaceAudio.playUnsealDecree();
    const next = assignForcedCard(state, story, targetId);
    setState(next);
    if (next.lastNotice) showToast(next.lastNotice);
  };

  const handlePickTopic = (charId, topic) => {
    palaceAudio.playClick();
    const next = runInvestigationTopic(state, story, charId, topic.id);
    setState(next);

    const charMeta = getCharacterMeta(story, charId);
    const inv = chapter?.investigations?.[charId];
    const sceneId = inv?.sceneId || 'scene_alley';
    const replyBeats = (topic.replyBeats || []).map((b) => ({
      text: b.text,
      speaker: b.speaker ?? charMeta?.name ?? null,
      charId: b.charId || charId,
      expression: b.expression || 'calm',
      sceneId,
    }));

    if (topic.dropClueId) {
      const clue = getClueById(story, topic.dropClueId);
      palaceAudio.playDecreeFulfilled();
      showToast(`✦ 获得线索卡：《${clue?.title || topic.dropClueId}》`);
    } else if (topic.rumorTo?.text) {
      showToast(`风声已传出：${topic.rumorTo.text}`);
    }

    setVisitBeats({
      sceneId,
      charId,
      beats: replyBeats.length
        ? replyBeats
        : [{ text: '对方垂眼沉默片刻，没有多言。', speaker: null, charId, expression: 'calm', sceneId }],
      clueDropped: topic.dropClueId ? getClueById(story, topic.dropClueId) : null,
    });
  };

  const handleInvestigationFreeText = (e) => {
    e.preventDefault();
    const trimmed = freeText.trim();
    if (!trimmed || !visitingCharId) return;
    palaceAudio.playClick();
    const charMeta = getCharacterMeta(story, visitingCharId);
    const res = evaluateFreeTextLocal(trimmed, charMeta, story);
    setFreeText('');
    const inv = chapter?.investigations?.[visitingCharId];
    const sceneId = inv?.sceneId || 'scene_alley';
    showToast(`【${res.intentLabel}】`);
    setVisitBeats({
      sceneId,
      charId: visitingCharId,
      beats: [
        {
          text: res.reply,
          speaker: charMeta?.name || null,
          charId: visitingCharId,
          expression: res.expression || 'calm',
          impact: Boolean(res.hitSoftSpot),
          sceneId,
        },
      ],
      clueDropped: null,
    });
  };

  const handleBeginConfrontation = () => {
    palaceAudio.playDramaticAccent();
    setVisitingCharId(null);
    setVisitBeats(null);
    setState((prev) => startConfrontation(prev, story));
  };

  const handleConfrontMove = (moveType, payload = {}) => {
    if (!state.confrontation || state.confrontation.finished) return;
    if (moveType === 'clue') {
      palaceAudio.playSoftSpotHit();
      setShowCluePicker(false);
    } else if (moveType === 'risky') {
      palaceAudio.playDramaticAccent();
    } else {
      palaceAudio.playClick();
    }

    const next = playConfrontationMove(state, story, moveType, payload);
    setState(next);

    const lastLog = next.confrontation?.log?.[next.confrontation.log.length - 1];
    if (lastLog?.delta !== undefined && lastLog.delta !== 0) {
      showToast(`进度 ${lastLog.delta > 0 ? `+${lastLog.delta}%` : `${lastLog.delta}%`}`);
    } else if (next.lastNotice) {
      showToast(next.lastNotice);
    }
  };

  const handleConfrontationFreeSubmit = (e) => {
    e.preventDefault();
    const trimmed = freeText.trim();
    if (!trimmed) return;
    setFreeText('');
    handleConfrontMove('free', { text: trimmed });
  };

  const handleConcludeConfrontation = (won) => {
    const next = completeConfrontation(state, story, won);
    if (!won) palaceAudio.playDecreeExpired();
    setState(next);
  };

  const handleBreakDone = () => {
    const next = finishBreakRitual(state, story);
    setState(next);
    if (next.banquetUnlocked && !meta.banquetUnlocked) {
      const updated = { ...meta, banquetUnlocked: true };
      setMeta(updated);
      saveWebMeta(updated);
    }
  };

  const handleNextChapter = () => {
    palaceAudio.playClick();
    const next = advanceToNextChapter(state, story);
    setState(next);
    if (next.banquetUnlocked && !meta.banquetUnlocked) {
      const updated = { ...meta, banquetUnlocked: true };
      setMeta(updated);
      saveWebMeta(updated);
    }
    setActiveTab('stage');
  };

  // ================= 主舞台各幕渲染 =================
  const renderStage = () => {
    // 坏结局：惩罚满 3 次
    if (state.phase === 'game_over') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="ending-share-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div className="section-label">终局 · 失手</div>
                <h2 className="card-title" style={{ fontSize: 28 }}>雨夜沉江</h2>
              </div>
              <div className="vertical-seal">败</div>
            </div>
            <p className="card-desc" style={{ marginTop: 12 }}>
              连续三次没能折断强令牌，背后递牌的人终于失去了耐心。雨夜码头上，只剩一盏被风吹灭的车灯。
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => startNewRun(state.mode)}>
            重开一局
          </button>
        </div>
      );
    }

    // 折卡仪式（九重夜宴高潮手感）
    if (state.phase === 'break_ritual' && state.breakRitual) {
      return (
        <BreakCardRitual
          card={state.breakRitual.card || currentCard}
          targetName={targetMeta?.name || ''}
          winLine={state.breakRitual.winLine || state.confrontation?.breakLine}
          onBroken={handleBreakDone}
        />
      );
    }

    // 章末结局卡 + 角色主动发来的钩子消息
    if (state.phase === 'chapter_end') {
      const won = state.lastConfrontationWon !== false;
      const isBanquet = state.mode === 'banquet';
      const endCard = isBanquet
        ? {
            title: won ? `${currentCard?.verb || '强令'}已断` : '今夜失手',
            seal: currentCard?.verb?.[0] || '断',
            summary: won
              ? `你在四招之内逼破了${targetMeta?.name || '目标'}的防线，亲手折断了这张「${currentCard?.verb}」。关系网已泛起新的涟漪。`
              : `你未能拿下${targetMeta?.name || '目标'}，吞下一次惩罚（${state.penalties}/${MAX_PENALTIES}）。`,
            quote: won ? `「${state.confrontation?.breakLine || '这一局，算我赢。'}」` : '「下次出手，别再留情。」',
          }
        : chapter?.endingCard || {
            title: `第${chapter?.number || 1}章落幕`,
            seal: '终',
            summary: '夜色深处，棋局已悄然改写。',
            quote: '「有人输了今夜，有人才刚亮牌。」',
          };

      const hookMsg = !isBanquet ? chapter?.hookMessage : null;
      const hookSender = hookMsg ? getCharacterMeta(story, hookMsg.fromCharId) : null;
      const isAfterCh3 = !isBanquet && state.chapterIndex >= (story.chapters?.length || 3) - 1;

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="ending-share-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <div className="section-label">
                  {isBanquet ? `宴局第 ${state.round} 局` : `第 ${chapter?.number} 章 · 结局卡`}
                </div>
                <h2 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>{endCard.title}</h2>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                  目标：{targetMeta?.name} · 累计惩罚 {state.penalties}/{MAX_PENALTIES}
                </div>
              </div>
              <div className="vertical-seal">{endCard.seal || '令'}</div>
            </div>

            <div className="divider-line" />
            <p className="card-desc" style={{ color: '#f3ece0' }}>{endCard.summary}</p>
            <div
              style={{
                marginTop: 12,
                padding: '10px 12px',
                background: 'rgba(231,176,122,0.08)',
                borderLeft: '2px solid #e7b07a',
                fontSize: 14,
                color: '#e7b07a',
              }}
            >
              {endCard.quote}
            </div>
          </div>

          {/* 角色主动发来的下一章钩子消息 */}
          {hookMsg && (
            <div className="palace-card" style={{ borderColor: 'rgba(181,61,47,0.45)' }}>
              <div className="section-label" style={{ color: '#e57a6d' }}>
                新消息 · {hookSender ? `${hookSender.name}（${hookSender.role}）` : '匿名来信'}
              </div>
              <p className="card-desc" style={{ color: '#f3ece0', fontSize: 15.5 }}>
                「{hookMsg.text}」
              </p>
            </div>
          )}

          {isBanquet ? (
            <button
              className="btn btn-primary"
              onClick={() => {
                palaceAudio.playUnsealDecree();
                setState((prev) => startBanquetRound(prev, story));
              }}
            >
              再抽一张强令牌 · 下一局宴局
            </button>
          ) : isAfterCh3 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="feedback-banner" style={{ borderLeftColor: 'var(--jade)' }}>
                ✦ 三章剧情模式已通关！已永久解锁「宴局模式」——随机强令牌、五人任意拖卡、无限重玩。
              </div>
              <button className="btn btn-primary" onClick={() => startNewRun('banquet')}>
                进入「宴局模式」
              </button>
              <button className="btn btn-ghost" onClick={() => startNewRun('plot')}>
                重玩剧情模式
              </button>
            </div>
          ) : (
            <button className="btn btn-primary" onClick={handleNextChapter}>
              迈入第 {(chapter?.number || 1) + 1} 章 →
            </button>
          )}

          <button
            className="btn btn-amber"
            onClick={() =>
              exportWebEndingPng(
                endCard,
                story.world.title,
                isBanquet ? `宴局第${state.round}局` : `第${chapter?.number}章`,
                `目标：${targetMeta?.name || ''} · 惩罚 ${state.penalties}/${MAX_PENALTIES}`
              )
            }
          >
            保存结局卡 PNG（可截图分享）
          </button>
        </div>
      );
    }

    // ================= 第一幕：起 · 接卡 =================
    if (state.phase === 'assign_card' || state.phase === 'banquet_select') {
      // 剧情模式先播开场电影短镜头
      if (state.mode === 'plot' && !introDoneForChapter && chapter?.introBeats?.length > 0) {
        if (viewMode === 'visual') {
          const beats = chapter.introBeats.map((b) => ({
            ...b,
            sceneId: b.sceneId || chapter.sceneId || 'scene_club',
          }));
          return (
            <VisualStage
              sceneId={chapter.sceneId || 'scene_club'}
              beats={beats}
              history={[]}
              chromeVisible={chromeOverride}
              onToggleChrome={() => setChromeOverride((v) => !v)}
              choicesSlot={
                <button
                  className="btn btn-primary"
                  style={{ borderRadius: 999 }}
                  onClick={() => {
                    palaceAudio.playUnsealDecree();
                    setIntroDoneForChapter(true);
                  }}
                >
                  翻开今夜强令牌
                </button>
              }
            />
          );
        }

        return (
          <div className="palace-card">
            <div className="section-label">第 {chapter.number} 章 · {chapter.title}</div>
            {chapter.introBeats.map((b, i) => (
              <p key={i} className="card-desc" style={{ marginBottom: 8 }}>
                {b.speaker ? `${b.speaker}：` : ''}
                {b.text}
              </p>
            ))}
            <button
              className="btn btn-primary"
              style={{ marginTop: 10 }}
              onClick={() => {
                palaceAudio.playUnsealDecree();
                setIntroDoneForChapter(true);
              }}
            >
              翻开今夜强令牌
            </button>
          </div>
        );
      }

      const allowedIds =
        state.mode === 'banquet'
          ? charactersList.map((c) => c.id)
          : currentCard?.allowedTargets || charactersList.map((c) => c.id);

      const hintText =
        state.mode === 'banquet'
          ? '宴局模式：把强令牌拖到五人中任意一人身上（或点卡再点人），直接开席对峙。'
          : chapter?.number === 1
            ? '把这张牌拖到高亮人物身上（或先点牌再点人），定下本章目标。'
            : `第 ${chapter?.number} 章：把强令牌拖到可选人物身上，决定你今夜要对谁下手。`;

      return (
        <CardAssignStage
          card={currentCard}
          characters={charactersList}
          allowedTargetIds={allowedIds}
          characterStates={state.characters}
          onAssign={handleAssignCard}
          hintText={hintText}
        />
      );
    }

    // ================= 第二幕：承 · 找人调查 =================
    if (state.phase === 'investigation') {
      // 正在与某位角色对话
      if (visitingCharId) {
        const charMeta = getCharacterMeta(story, visitingCharId);
        const inv = chapter?.investigations?.[visitingCharId];
        const sceneId = inv?.sceneId || 'scene_alley';
        const topics = inv?.topics || [];
        const allowFree = (chapter?.number || 1) >= 2;

        // 已选完话题，正在看回复节拍
        if (visitBeats) {
          const doneBtn = (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {visitBeats.clueDropped && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'var(--jade-soft)',
                    border: '1px solid rgba(107,142,123,0.55)',
                    fontSize: 14,
                  }}
                >
                  ✦ 获得线索卡：<strong>《{visitBeats.clueDropped.title}》</strong>
                  <div style={{ fontSize: 12.5, color: 'var(--text-warm)', marginTop: 2 }}>
                    {visitBeats.clueDropped.desc}
                  </div>
                </div>
              )}
              <button
                className="btn btn-primary"
                style={{ borderRadius: 999 }}
                onClick={() => {
                  setVisitBeats(null);
                  setVisitingCharId(null);
                }}
              >
                {state.dayActionsLeft <= 0 ? '离开现场 · 准备对峙' : '离开此人'}
              </button>
            </div>
          );

          if (viewMode === 'visual') {
            return (
              <VisualStage
                sceneId={visitBeats.sceneId}
                beats={visitBeats.beats}
                history={[]}
                chromeVisible={chromeOverride}
                onToggleChrome={() => setChromeOverride((v) => !v)}
                choicesSlot={doneBtn}
              />
            );
          }

          return (
            <div className="palace-card">
              <div className="section-label">{charMeta?.name} · 回应</div>
              {visitBeats.beats.map((b, i) => (
                <p key={i} className="card-desc" style={{ marginBottom: 8 }}>{b.text}</p>
              ))}
              {doneBtn}
            </div>
          );
        }

        // 选择 3 张话题卡（或自由输入一句）
        const topicChoices = (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {topics.map((t) => (
              <button
                key={t.id}
                className="choice-btn"
                onClick={() => handlePickTopic(visitingCharId, t)}
              >
                <span className="choice-btn-title">{t.label}</span>
              </button>
            ))}

            {allowFree && (
              <form onSubmit={handleInvestigationFreeText} className="free-input-row" style={{ marginTop: 4 }}>
                <input
                  className="text-input"
                  placeholder={`也可以自己对${charMeta?.name}说一句…`}
                  value={freeText}
                  onChange={(e) => setFreeText(e.target.value)}
                  maxLength={80}
                />
                <button type="submit" className="btn btn-amber btn-sm" disabled={!freeText.trim()}>
                  开口
                </button>
              </form>
            )}

            <button className="btn btn-ghost btn-sm" onClick={() => setVisitingCharId(null)}>
              先不问了 · 退回
            </button>
          </div>
        );

        const introBeat = [
          {
            text: inv?.intro || `你推门见到了${charMeta?.name}。`,
            speaker: null,
            charId: visitingCharId,
            expression: 'calm',
            sceneId,
          },
        ];

        if (viewMode === 'visual') {
          return (
            <VisualStage
              sceneId={sceneId}
              beats={introBeat}
              history={[]}
              chromeVisible={chromeOverride}
              onToggleChrome={() => setChromeOverride((v) => !v)}
              choicesSlot={topicChoices}
            />
          );
        }

        return (
          <div className="palace-card">
            <div className="section-label">找人套话 · {charMeta?.name}</div>
            <p className="card-desc">{introBeat[0].text}</p>
            <div style={{ marginTop: 10 }}>{topicChoices}</div>
          </div>
        );
      }

      // 找人主界面
      const selectableChars =
        chapter?.number === 1
          ? charactersList.filter((c) => c.id === state.targetId)
          : charactersList;

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="palace-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <div className="section-label" style={{ marginBottom: 2 }}>
                第 {chapter?.number} 章 · 承 · 找人套话
              </div>
              <div style={{ fontSize: 15.5, fontWeight: 600 }}>
                目标：<span style={{ color: '#e7b07a' }}>{targetMeta?.name}</span> · 剩余找人{' '}
                <span style={{ color: '#e57a6d' }}>{state.dayActionsLeft}</span> 次
              </div>
            </div>
            <button className="btn btn-primary btn-sm" onClick={handleBeginConfrontation}>
              {state.dayActionsLeft <= 0 ? '进入对峙 →' : '直接对峙'}
            </button>
          </div>

          {chapter?.number === 2 && state.clues.length === 0 && (
            <div className="feedback-banner" style={{ borderLeftColor: '#e7b07a' }}>
              这一章可以找两个人套话——问对方向，会掉落能用来炸场的「线索卡」。
            </div>
          )}

          {state.dayActionsLeft <= 0 ? (
            <div className="palace-card" style={{ textAlign: 'center', padding: '20px 14px' }}>
              <p className="card-desc" style={{ marginBottom: 14 }}>
                夜色已深，打探到此为止。去见 {targetMeta?.name}，在四招之内把进度条推到 100%。
              </p>
              <button className="btn btn-primary" onClick={handleBeginConfrontation}>
                推门入局 · 与 {targetMeta?.name} 对峙
              </button>
            </div>
          ) : (
            <div className="prince-wall-grid">
              {selectableChars.map((c) => {
                const cs = state.characters[c.id];
                const isTarget = c.id === state.targetId;
                return (
                  <button
                    key={c.id}
                    className="prince-wall-card"
                    style={{ borderColor: isTarget ? 'rgba(181,61,47,0.55)' : undefined }}
                    onClick={() => {
                      palaceAudio.playClick();
                      setVisitingCharId(c.id);
                    }}
                  >
                    <div className="portrait-box card">
                      <SmartImage
                        candidates={getPortraitCandidates(c.id, 'calm')}
                        alt={c.name}
                        style={{ objectPosition: 'center top' }}
                        fallback={
                          <div
                            style={{
                              width: '100%',
                              height: '100%',
                              background: `radial-gradient(circle at 50% 30%, ${c.accent || '#6b4f45'}55, #12100e)`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontFamily: 'var(--font-seal)',
                              fontSize: 44,
                              color: '#e8decb',
                            }}
                          >
                            {c.name?.[0]}
                          </div>
                        }
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                      <strong style={{ fontSize: 15.5 }}>{c.name}</strong>
                      <span className="phase-pill" style={{ fontSize: 11 }}>{cs?.attitude || '疏'}</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {c.role}{isTarget ? ' · 本章目标' : ''}
                    </div>
                    {cs?.redHint && (
                      <div style={{ fontSize: 11.5, color: '#f2a79c', lineHeight: 1.4 }}>
                        ※ {cs.redHint}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    // ================= 第三幕：合 · 对峙（唯一数字 = 进度条 + 4招 + 亮出线索） =================
    if (state.phase === 'confrontation' && state.confrontation) {
      const conf = state.confrontation;
      const progress = Math.max(-20, Math.min(100, conf.progress || 0));
      const displayPct = Math.max(0, Math.min(100, progress));
      const movesLeft = conf.movesLeft ?? MAX_CONFRONTATION_MOVES;
      const roundIdx = Math.min(conf.roundIndex || 0, Math.max(0, (conf.rounds?.length || 1) - 1));
      const currentRound = conf.rounds?.[roundIdx];
      const wonNow = progress >= 100;
      const finished = wonNow || conf.finished || movesLeft <= 0;
      const canFlashClue = !tutorial && !conf.clueFlashed && state.clues.length > 0 && !finished;
      const safeDelta = tutorial ? TUTORIAL_SAFE_MOVE_DELTA : SAFE_MOVE_DELTA;

      const sceneId = conf.sceneId || 'scene_club';
      const lastEntry = conf.log?.[conf.log.length - 1];

      const progressBarHeader = (
        <div className="goal-bar-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13.5, fontWeight: 600, color: '#f3ece0' }}>
              {currentCard?.verb} · {targetMeta?.name}
            </span>
            <span style={{ fontSize: 13, color: wonNow ? '#95bfa8' : '#e7b07a', fontWeight: 600 }}>
              {displayPct}% · 剩 {movesLeft} 招
            </span>
          </div>
          <div className="goal-track">
            <div
              className="goal-fill"
              style={{
                width: `${displayPct}%`,
                background: wonNow
                  ? 'linear-gradient(90deg, #6b8e7b, #a2d4b7)'
                  : 'linear-gradient(90deg, #8e3226, #d95d4c)',
              }}
            />
          </div>
        </div>
      );

      const actionChoices = finished ? (
        <button
          className="btn btn-primary"
          style={{ borderRadius: 999, padding: '14px 16px', fontSize: 16 }}
          onClick={() => handleConcludeConfrontation(wonNow)}
        >
          {wonNow ? '进度已满 · 长按折断强令牌' : '四招已尽 · 承受今夜惩罚'}
        </button>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {currentRound?.safe && (
            <button className="choice-btn" onClick={() => handleConfrontMove('safe')}>
              <span className="choice-btn-title">{currentRound.safe.label}</span>
              <span className="choice-btn-sub">稳妥招 · 必定 +{safeDelta}%</span>
            </button>
          )}
          {currentRound?.risky && (
            <button className="choice-btn" onClick={() => handleConfrontMove('risky')}>
              <span className="choice-btn-title">{currentRound.risky.label}</span>
              <span className="choice-btn-sub" style={{ color: '#e7b07a' }}>
                险招 · {tutorial ? '稳进 +55%' : '六成 +55%，四成 -10%'}
              </span>
            </button>
          )}

          {canFlashClue && (
            <button
              className="choice-btn soft-spot"
              onClick={() => setShowCluePicker((v) => !v)}
            >
              <span className="choice-btn-title">✦ 亮出线索（不耗招数）</span>
              <span className="choice-btn-sub" style={{ color: '#f2a79c' }}>
                亮对大幅推进并揭开秘密；亮错暴露底牌（-15%）
              </span>
            </button>
          )}

          {showCluePicker && (
            <div
              style={{
                padding: 10,
                borderRadius: 12,
                background: 'rgba(15,13,12,0.9)',
                border: '1px solid rgba(181,61,47,0.55)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontSize: 12, color: '#e7b07a' }}>选择要拍在桌上的线索：</div>
              {state.clues.map((cid) => {
                const clue = getClueById(story, cid);
                if (!clue) return null;
                return (
                  <button
                    key={cid}
                    className="btn btn-amber btn-sm"
                    style={{ width: '100%', justifyContent: 'space-between' }}
                    onClick={() => handleConfrontMove('clue', { clueId: cid })}
                  >
                    <span>《{clue.title}》</span>
                    <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>拍桌亮出</span>
                  </button>
                );
              })}
            </div>
          )}

          {!tutorial && (
            <form onSubmit={handleConfrontationFreeSubmit} className="free-input-row" style={{ marginTop: 2 }}>
              <input
                className="text-input"
                placeholder="或自己说一句破局（占 1 招）…"
                value={freeText}
                onChange={(e) => setFreeText(e.target.value)}
                maxLength={80}
              />
              <button type="submit" className="btn btn-amber btn-sm" disabled={!freeText.trim()}>
                出言
              </button>
            </form>
          )}
        </div>
      );

      if (viewMode === 'visual') {
        const expr =
          conf.expression === 'angry' || conf.expression === 'shaken'
            ? 'angry'
            : conf.expression === 'tender' || conf.expression === 'moved'
              ? 'tender'
              : 'calm';

        const beats = [];
        if (lastEntry?.text) {
          beats.push({
            text: lastEntry.text,
            speaker: lastEntry.speaker || targetMeta?.name,
            charId: state.targetId,
            expression: expr,
            impact: lastEntry.type === 'clue_hit' || lastEntry.type === 'risky_hit',
            sceneId,
          });
        }
        if (!finished && currentRound?.prompt) {
          beats.push({
            text: currentRound.prompt,
            speaker: targetMeta?.name,
            charId: state.targetId,
            expression: 'calm',
            sceneId,
          });
        }

        const history = (conf.log || []).map((l) => ({ speaker: l.speaker, text: l.text }));

        return (
          <VisualStage
            sceneId={sceneId}
            beats={beats}
            history={history}
            headerSlot={progressBarHeader}
            choicesSlot={actionChoices}
            pendingToasts={toastMsg ? [{ id: toastMsg, label: toastMsg, positive: !toastMsg.includes('-') }] : []}
            chromeVisible={chromeOverride}
            onToggleChrome={() => setChromeOverride((v) => !v)}
          />
        );
      }

      return (
        <div className="palace-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {progressBarHeader}
          <div className="banquet-log">
            {(conf.log || []).map((l) => (
              <div key={l.id} className={`bubble ${l.type?.includes('clue') ? 'judge' : 'prince'}`}>
                {l.speaker ? <strong>{l.speaker}：</strong> : null}
                {l.text}
              </div>
            ))}
            {!finished && currentRound?.prompt && (
              <div className="bubble prince" style={{ borderLeftColor: 'var(--cinnabar-light)' }}>
                {currentRound.prompt}
              </div>
            )}
          </div>
          {actionChoices}
        </div>
      );
    }

    return null;
  };

  // ================= 人物关系网面板 =================
  const renderWebPanel = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="palace-card" style={{ padding: '10px 12px' }}>
        <div className="section-label" style={{ marginBottom: 2 }}>五人关系网与记忆账本</div>
        <div style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
          态度决定对峙起手进度（恨-20% / 怨-10% / 疏0 / 亲+10% / 倾心+20%）；红字为传话涟漪或已揭开的秘密关系。
        </div>
      </div>

      {charactersList.map((c) => {
        const cs = state.characters[c.id];
        const startPct = ATTITUDE_START_PROGRESS[cs?.attitude || '疏'] ?? 0;
        const knownRelations = (c.relations || []).filter(
          (r) => !r.secret || state.revealedSecrets.some((s) => s.includes(c.id) && s.includes(r.targetId))
        );

        return (
          <div key={c.id} className="palace-card">
            <div className="prince-card">
              <div className="portrait-box">
                <SmartImage
                  candidates={getPortraitCandidates(c.id, 'calm')}
                  alt={c.name}
                  style={{ objectPosition: 'center top' }}
                  fallback={
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        background: `radial-gradient(circle at 50% 30%, ${c.accent || '#5a433d'}55, #12100e)`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: 'var(--font-seal)',
                        fontSize: 32,
                      }}
                    >
                      {c.name?.[0]}
                    </div>
                  }
                />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 16.5 }}>{c.name}</strong>
                  <span className="phase-pill">
                    {cs?.attitude || '疏'}（起手 {startPct >= 0 ? `+${startPct}%` : `${startPct}%`}）
                  </span>
                </div>
                <div style={{ fontSize: 12.5, color: '#e7b07a', marginTop: 2 }}>{c.role}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{c.objectDetail}</div>
                {knownRelations.length > 0 && (
                  <div style={{ fontSize: 12, color: 'var(--text-warm)', marginTop: 6 }}>
                    关系：
                    {knownRelations
                      .map((r) => {
                        const other = getCharacterMeta(story, r.targetId);
                        return `${other?.name || r.targetId}(${r.label}${r.secret ? '·密' : ''})`;
                      })
                      .join(' · ')}
                  </div>
                )}
              </div>
            </div>

            {cs?.redHint && <div className="causality-red">▸ {cs.redHint}</div>}

            {cs?.memories?.length > 0 && (
              <div style={{ marginTop: 8, fontSize: 12.5, color: 'var(--text-muted)' }}>
                记忆账本（{cs.memories.length}/8）：
                {cs.memories.slice(-3).map((m, i) => (
                  <div key={i}>· {m}</div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  // ================= 线索卡包 =================
  const renderCluesPanel = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="palace-card" style={{ padding: '10px 12px' }}>
        <div className="section-label" style={{ marginBottom: 2 }}>线索卡包（{state.clues.length}）</div>
        <div style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
          找人套话拿到的筹码，在对峙中点「亮出线索」拍在桌上，亮对可大幅推进并揭开秘密关系。
        </div>
      </div>

      {state.clues.length === 0 ? (
        <div className="palace-card">
          <p className="card-desc">尚未拿到任何线索卡。试着在白昼找相关人物套话。</p>
        </div>
      ) : (
        state.clues.map((cid) => {
          const clue = getClueById(story, cid);
          if (!clue) return null;
          const src = getCharacterMeta(story, clue.sourceCharId);
          return (
            <div key={cid} className="palace-card" style={{ borderColor: 'var(--border-accent)' }}>
              <div className="section-label" style={{ color: '#e7b07a' }}>
                线索卡 · 得自 {src?.name || '暗访'}
              </div>
              <h3 className="card-title" style={{ fontSize: 17 }}>《{clue.title}》</h3>
              <p className="card-desc">{clue.desc}</p>
            </div>
          );
        })
      )}
    </div>
  );

  return (
    <div className="app-shell">
      {/* 极简顶部状态栏：只显示章节/模式与惩罚格，绝不堆叠多余数字 */}
      <header className={`top-hud ${hideChrome ? 'chrome-hidden' : ''}`}>
        <div className="hud-row">
          <div className="night-badge">
            <span className="night-title">
              {state.mode === 'banquet' ? `宴局 · 第 ${state.round} 局` : `第 ${chapter?.number || 1} 章`}
            </span>
            <span className="phase-pill">
              {state.mode === 'banquet' ? '随机折卡' : chapter?.title || '剧情模式'}
            </span>
          </div>
          <div className="hud-tools">
            <button className="icon-btn" onClick={() => setShowSettings(true)}>设置</button>
            <button className="icon-btn" onClick={() => setShowDev(true)}>调试</button>
            <button
              className="icon-btn"
              onClick={() => {
                if (window.confirm('重开一局？（已解锁的宴局模式会保留）')) {
                  clearWebState();
                  setState(null);
                }
              }}
            >
              重开
            </button>
          </div>
        </div>

        <div className="disappointment-bar">
          <span>失手惩罚（满 {MAX_PENALTIES} 出局）</span>
          <div className="seal-slots">
            {Array.from({ length: MAX_PENALTIES }).map((_, i) => (
              <span key={i} className={`seal-slot ${i < state.penalties ? 'filled' : ''}`}>
                罚
              </span>
            ))}
          </div>
        </div>
      </header>

      {!isFullCinema && toastMsg && (
        <div className="global-toast-stack">
          <div className={`edge-toast ${toastMsg.includes('-') ? 'neg' : 'pos'}`}>{toastMsg}</div>
        </div>
      )}

      <main className={`main-stage ${isFullCinema ? 'visual-fullbleed' : ''}`}>
        {activeTab === 'stage' && renderStage()}
        {activeTab === 'web' && renderWebPanel()}
        {activeTab === 'clues' && renderCluesPanel()}
      </main>

      <nav className={`bottom-nav ${hideChrome ? 'chrome-hidden' : ''}`} style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <button className={`nav-tab ${activeTab === 'stage' ? 'active' : ''}`} onClick={() => setActiveTab('stage')}>
          <span>夜局</span>
        </button>
        <button className={`nav-tab ${activeTab === 'web' ? 'active' : ''}`} onClick={() => setActiveTab('web')}>
          <span>人物网</span>
          {charactersList.some((c) => state.characters?.[c.id]?.redHint) && <span className="nav-badge">!</span>}
        </button>
        <button className={`nav-tab ${activeTab === 'clues' ? 'active' : ''}`} onClick={() => setActiveTab('clues')}>
          <span>线索</span>
          {state.clues.length > 0 && <span className="nav-badge">{state.clues.length}</span>}
        </button>
      </nav>

      {/* 设置弹窗 */}
      {showSettings && (
        <div className="modal-backdrop" onClick={() => setShowSettings(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div className="section-label" style={{ marginBottom: 0 }}>设置</div>
              <button className="icon-btn" onClick={() => setShowSettings(false)}>关闭</button>
            </div>
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 14, marginBottom: 6 }}>呈现方式</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  className={`btn ${viewMode === 'visual' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => handleToggleViewMode('visual')}
                >
                  画面模式（默认）
                </button>
                <button
                  className={`btn ${viewMode === 'text' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => handleToggleViewMode('text')}
                >
                  文字模式
                </button>
              </div>
            </div>
            <button className="btn btn-ghost" onClick={toggleMute}>
              音效与环境音：{muted ? '已静音（点击开启）' : '已开启'}
            </button>
          </div>
        </div>
      )}

      {/* 开发者面板：跳章、改态度、发线索、解锁宴局模式 */}
      {showDev && (
        <div className="modal-backdrop" onClick={() => setShowDev(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div className="section-label" style={{ marginBottom: 0 }}>开发者面板</div>
              <button className="icon-btn" onClick={() => setShowDev(false)}>关闭</button>
            </div>

            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12.5, color: '#e7b07a', marginBottom: 6 }}>跳章 / 切换模式</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                {[0, 1, 2].map((idx) => (
                  <button
                    key={idx}
                    className="btn btn-amber btn-sm"
                    style={{ width: '100%' }}
                    onClick={() => {
                      const ch = story.chapters[idx];
                      setState((prev) => ({
                        ...prev,
                        mode: 'plot',
                        chapterIndex: idx,
                        phase: 'assign_card',
                        currentCard: ch.forcedCard,
                        targetId: null,
                        dayActionsLeft: ch.dayActions ?? 2,
                        confrontation: null,
                        breakRitual: null,
                      }));
                      setIntroDoneForChapter(true);
                      setShowDev(false);
                    }}
                  >
                    跳至第 {idx + 1} 章
                  </button>
                ))}
                <button
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%' }}
                  onClick={() => {
                    const updated = { ...meta, banquetUnlocked: true };
                    setMeta(updated);
                    saveWebMeta(updated);
                    startNewRun('banquet');
                    setShowDev(false);
                  }}
                >
                  解锁并进宴局模式
                </button>
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12.5, color: '#e7b07a', marginBottom: 6 }}>修改五人态度</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {charactersList.map((c) => (
                  <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                    <span>{c.name}（{c.role}）</span>
                    <select
                      className="text-input"
                      style={{ width: 92, padding: '3px 6px', fontSize: 12.5 }}
                      value={state.characters[c.id]?.attitude || '疏'}
                      onChange={(e) => {
                        const att = e.target.value;
                        setState((prev) => ({
                          ...prev,
                          characters: {
                            ...prev.characters,
                            [c.id]: { ...prev.characters[c.id], attitude: att },
                          },
                        }));
                      }}
                    >
                      {ATTITUDES.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12.5, color: '#e7b07a', marginBottom: 6 }}>发放线索卡</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {Object.values(story.clues || {}).map((cl) => {
                  const has = state.clues.includes(cl.id);
                  return (
                    <button
                      key={cl.id}
                      className={`icon-btn ${has ? 'active' : ''}`}
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          clues: prev.clues.includes(cl.id) ? prev.clues : [...prev.clues, cl.id],
                        }))
                      }
                    >
                      {has ? `✓ ${cl.title}` : `+ ${cl.title}`}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
