import React, { useState, useEffect, useRef, useCallback } from 'react';
import storyData from '../data/generatedStory.json';
import {
  ATTITUDES,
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
import { getSceneBg, getImageCandidates, getPortraitCandidates } from '../data/visualAssets';
import { palaceAudio } from '../engine/audio';
import { SmartImage } from './Emblems';
import { ForcedCard, BreakCardRitual } from './CardRituals';

/**
 * 极简电影式网状剧情播放器（100% 对齐 storydate-next 骨架）：
 * - 零底部导航栏、零顶栏数值盒、零卡片网格墙、零多余 chrome
 * - 从头到尾只有一块 fixed inset-0 全屏电影画布
 * - 接卡、找人、亮线索、四招对峙、长按折卡、3D 翻牌结局全部原生融合在底部毛玻璃胶囊里
 */
export default function CinemaPlayer() {
  const story = storyData;
  const charactersList = getCharactersList(story);

  const [meta, setMeta] = useState(loadWebMeta);
  const [state, setState] = useState(() => loadWebState());
  const [introDone, setIntroDone] = useState(false);
  const [visitingCharId, setVisitingCharId] = useState(null);
  const [visitReply, setVisitReply] = useState(null);
  const [visibleCount, setVisibleCount] = useState(1);
  const [echoLine, setEchoLine] = useState(null);
  const [choicesReadyAt, setChoicesReadyAt] = useState(0);
  const [drawer, setDrawer] = useState(null); // null | 'web' | 'menu' | 'dev'
  const [muted, setMuted] = useState(() => palaceAudio.isMuted());

  const [activeShot, setActiveShot] = useState(null);
  const [prevShot, setPrevShot] = useState(null);
  const scrollRef = useRef(null);

  // 派生当前场景与台词（放在所有 Hook 之前，保证 React Hook 顺序恒定）
  const chapter = state ? getCurrentChapter(state, story) : null;
  const tutorial = state ? isTutorialChapter(state, story) : false;
  const currentCard = state?.currentCard || null;
  const targetMeta = state?.targetId ? getCharacterMeta(story, state.targetId) : null;

  let sceneId = chapter?.sceneId || 'scene_club';
  let charId = null;
  let expr = 'calm';
  let topTitle = state
    ? state.mode === 'banquet'
      ? `宴局 · 第 ${state.round} 局`
      : `第 ${chapter?.number || 1} 章 · ${chapter?.title || ''}`
    : '';
  let topSub = '';
  let progressPct = state ? ((state.chapterIndex + 1) / 3) * 100 : 0;
  let lines = [];
  let centerCard = null;
  let stageKey = state
    ? `${state.mode}_${state.chapterIndex}_${state.phase}_${introDone}_${visitingCharId}_${Boolean(visitReply)}_${state.confrontation?.log?.length || 0}`
    : 'cover';

  if (state) {
    if (state.phase === 'game_over') {
      sceneId = 'scene_dock';
      topSub = '终局';
      lines = [
        { speaker: null, text: '连续三次失手，递牌的人终于收手了。' },
        { speaker: null, text: '雨夜码头上，只剩一盏被风吹灭的车灯。' },
      ];
    } else if (state.phase === 'assign_card' || state.phase === 'banquet_select') {
      sceneId = chapter?.sceneId || 'scene_club';
      if (state.mode === 'plot' && !introDone && chapter?.introBeats?.length > 0) {
        topSub = getSceneBg(sceneId).label;
        lines = chapter.introBeats.map((b) => ({
          speaker: b.speaker || null,
          charId: b.charId || null,
          expression: b.expression || 'calm',
          text: b.text,
        }));
      } else {
        topSub = `强令牌 · ${currentCard?.verb || ''}`;
        centerCard = <ForcedCard card={currentCard} size="md" />;
        lines = [
          {
            speaker: null,
            text:
              state.mode === 'banquet'
                ? `今夜落牌「${currentCard?.verb}」：${currentCard?.command}。选定一人，即刻入局。`
                : `「${currentCard?.command}」—— 把这张牌递给谁，这一章便冲谁下手。`,
          },
        ];
      }
    } else if (state.phase === 'investigation') {
      if (visitingCharId) {
        const charMeta = getCharacterMeta(story, visitingCharId);
        const inv = chapter?.investigations?.[visitingCharId];
        sceneId = inv?.sceneId || 'scene_alley';
        charId = visitingCharId;
        topSub = `${charMeta?.name} · ${getSceneBg(sceneId).label}`;
        if (visitReply) {
          lines = visitReply.beats;
          expr = visitReply.beats[visitReply.beats.length - 1]?.expression || 'calm';
        } else {
          lines = [{ speaker: null, charId: visitingCharId, text: inv?.intro || `你推门见到了${charMeta?.name}。` }];
        }
      } else {
        sceneId = 'scene_alley';
        topSub = `雨夜打探 · 还可找 ${state.dayActionsLeft} 人`;
        lines = [
          {
            speaker: null,
            text:
              state.dayActionsLeft <= 0
                ? `夜已深，该去见 ${targetMeta?.name} 了。`
                : `强令指向 ${targetMeta?.name}。动身前，你想先去见谁套话？`,
          },
        ];
      }
    } else if (state.phase === 'confrontation' && state.confrontation) {
      const conf = state.confrontation;
      const rawPct = conf.progress || 0;
      const clampedPct = Math.max(0, Math.min(100, rawPct));
      const movesLeft = conf.movesLeft ?? MAX_CONFRONTATION_MOVES;
      const roundIdx = Math.min(conf.roundIndex || 0, Math.max(0, (conf.rounds?.length || 1) - 1));
      const curRound = conf.rounds?.[roundIdx];
      const wonNow = rawPct >= 100;
      const finished = wonNow || conf.finished || movesLeft <= 0;

      sceneId = conf.sceneId || 'scene_club';
      charId = state.targetId;
      expr =
        conf.expression === 'angry' || conf.expression === 'shaken'
          ? 'angry'
          : conf.expression === 'tender' || conf.expression === 'moved'
            ? 'tender'
            : 'calm';
      progressPct = clampedPct;
      topTitle = `${currentCard?.verb || '对峙'} · ${targetMeta?.name || ''}`;
      topSub = wonNow ? '防线已破 · 100%' : `进度 ${clampedPct}% · 剩 ${movesLeft} 招`;

      const lastEntry = conf.log?.[conf.log.length - 1];
      if (lastEntry?.text) {
        lines.push({ speaker: lastEntry.speaker || targetMeta?.name, charId, expression: expr, text: lastEntry.text });
      }
      if (!finished && curRound?.prompt) {
        lines.push({ speaker: targetMeta?.name, charId, expression: 'calm', text: curRound.prompt });
      }
    }
  }

  const safeCount = Math.min(visibleCount, Math.max(1, lines.length));
  const shownLines = lines.slice(0, safeCount);
  const currentLine = shownLines[shownLines.length - 1];
  const allShown = safeCount >= lines.length;

  const activeChar = currentLine?.charId ?? charId;
  const activeExpr = currentLine?.expression ?? expr;
  const bgObj = getSceneBg(sceneId);
  const shotKey = activeChar ? `c:${activeChar}:${activeExpr}:${sceneId}` : `s:${sceneId}`;
  const shotCandidates = activeChar
    ? [...getPortraitCandidates(activeChar, activeExpr), ...getImageCandidates(bgObj.baseName)]
    : getImageCandidates(bgObj.baseName);

  // ================= 所有 Hooks 统一声明于此 =================
  useEffect(() => {
    if (state) saveWebState(state);
  }, [state]);

  useEffect(() => {
    setIntroDone(false);
    setVisitingCharId(null);
    setVisitReply(null);
    setEchoLine(null);
    setVisibleCount(1);
  }, [state?.chapterIndex, state?.mode, state?.round]);

  useEffect(() => {
    if (!state) return;
    setActiveShot((curr) => {
      if (curr && curr.key === shotKey) return curr;
      if (curr) setPrevShot(curr);
      return { key: shotKey, candidates: shotCandidates, gradient: bgObj.gradient, isChar: Boolean(activeChar) };
    });
  }, [shotKey, Boolean(state)]);

  useEffect(() => {
    if (allShown) setChoicesReadyAt(Date.now());
  }, [allShown, stageKey]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [safeCount, allShown, stageKey]);

  const advance = useCallback(() => {
    if (!state || drawer) return;
    if (!allShown) {
      palaceAudio.playClick();
      setVisibleCount((n) => Math.min(lines.length, n + 1));
    }
  }, [state, drawer, allShown, lines.length]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && state && !drawer && !allShown) {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance, state, drawer, allShown]);

  const startRun = (mode = 'plot') => {
    palaceAudio.playUnsealDecree();
    const fresh = createInitialWebState(story, mode);
    setState(fresh);
    setIntroDone(mode === 'banquet');
    setVisitingCharId(null);
    setVisitReply(null);
    setEchoLine(null);
    setVisibleCount(1);
    setDrawer(null);
  };

  // ================= 0. 极简电影封面 =================
  if (!state) {
    const bg = getSceneBg('scene_alley');
    return (
      <div className="sd-viewport" style={{ background: bg.gradient }}>
        <div className="sd-art-layer">
          <SmartImage
            candidates={[...getImageCandidates('cover_gangster'), ...getImageCandidates('bg_alley')]}
            alt=""
            className="sd-art-img"
            fallback={null}
          />
        </div>
        <div className="sd-scrim" />
        <div className="sd-grain" />

        <div className="sd-cover-content">
          <div className="sd-eyebrow">{story.world.subtitle}</div>
          <h1 className="sd-cover-title">{story.world.title}</h1>
          <p className="sd-cover-hook">{story.world.hook}</p>
          <div className="sd-cover-actions">
            <button className="sd-pill-primary" onClick={() => startRun('plot')}>
              开始今夜
            </button>
            {meta.banquetUnlocked && (
              <button className="sd-pill-ghost" onClick={() => startRun('banquet')}>
                宴局模式 · 无限折卡
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ================= 折卡仪式 =================
  if (state.phase === 'break_ritual' && state.breakRitual) {
    return (
      <div className="sd-viewport">
        <BreakCardRitual
          card={state.breakRitual.card || currentCard}
          targetName={targetMeta?.name || ''}
          winLine={state.breakRitual.winLine || state.confrontation?.breakLine}
          onBroken={() => {
            const next = finishBreakRitual(state, story);
            setState(next);
            if (next.banquetUnlocked && !meta.banquetUnlocked) {
              const updated = { ...meta, banquetUnlocked: true };
              setMeta(updated);
              saveWebMeta(updated);
            }
          }}
        />
      </div>
    );
  }

  // ================= 3D 翻牌结局卡 + 钩子消息 =================
  if (state.phase === 'chapter_end') {
    const won = state.lastConfrontationWon !== false;
    const isBanquet = state.mode === 'banquet';
    const endCard = isBanquet
      ? {
          title: won ? `${currentCard?.verb || '强令'}已断` : '今夜失手',
          seal: currentCard?.verb?.[0] || '断',
          summary: won
            ? `四招之内逼破${targetMeta?.name || '目标'}的防线，亲手折断这张「${currentCard?.verb}」。`
            : `未能拿下${targetMeta?.name || '目标'}，记下一次惩罚（${state.penalties}/${MAX_PENALTIES}）。`,
          quote: won ? `「${state.confrontation?.breakLine || '这一局，算我赢。'}」` : '「下次出手，别再留情。」',
        }
      : chapter?.endingCard;
    const hookMsg = !isBanquet ? chapter?.hookMessage : null;
    const hookSender = hookMsg ? getCharacterMeta(story, hookMsg.fromCharId) : null;
    const isAfterCh3 = !isBanquet && state.chapterIndex >= (story.chapters?.length || 3) - 1;
    const endBg = getSceneBg(chapter?.sceneId || 'scene_alley');

    return (
      <div className="sd-viewport" style={{ background: endBg.gradient }}>
        <div className="sd-art-layer">
          <SmartImage
            candidates={[...getPortraitCandidates(hookMsg?.fromCharId || state.targetId, 'calm'), ...getImageCandidates(endBg.baseName)]}
            alt=""
            className="sd-art-img"
            style={{ opacity: 0.42 }}
            fallback={null}
          />
        </div>
        <div className="sd-scrim" />
        <div className="sd-grain" />

        <div className="sd-card-reveal-wrap">
          <div className="ending-share-card" style={{ width: '100%', maxWidth: 380 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <div className="sd-eyebrow" style={{ marginBottom: 4 }}>
                  {isBanquet ? `宴局第 ${state.round} 局` : `第 ${chapter?.number} 章 · 结局卡`}
                </div>
                <h2 style={{ margin: 0, fontSize: 28, fontWeight: 700, color: '#f3ede3' }}>
                  {endCard?.title}
                </h2>
              </div>
              <div className="vertical-seal">{endCard?.seal || '令'}</div>
            </div>
            <div className="divider-line" />
            <p className="sd-prose" style={{ fontSize: 16, color: '#e6ded2' }}>{endCard?.summary}</p>
            <p style={{ margin: '12px 0 0', fontStyle: 'italic', color: '#e7b07a', fontSize: 15 }}>
              {endCard?.quote}
            </p>
          </div>

          {hookMsg && (
            <div className="sd-hook-msg">
              <div className="sd-speaker-name">
                {hookSender ? `${hookSender.name} · 发来消息` : '匿名消息'}
              </div>
              <p className="sd-prose" style={{ fontSize: 16, margin: 0, color: '#f3ede3' }}>
                「{hookMsg.text}」
              </p>
            </div>
          )}

          <div className="sd-cover-actions" style={{ width: '100%', maxWidth: 380, marginTop: 18 }}>
            {isBanquet ? (
              <button
                className="sd-pill-primary"
                onClick={() => {
                  palaceAudio.playUnsealDecree();
                  setState((prev) => startBanquetRound(prev, story));
                }}
              >
                再抽一张强令牌
              </button>
            ) : isAfterCh3 ? (
              <>
                <button className="sd-pill-primary" onClick={() => startRun('banquet')}>
                  进入已解锁的「宴局模式」
                </button>
                <button className="sd-pill-ghost" onClick={() => startRun('plot')}>
                  重玩剧情模式
                </button>
              </>
            ) : (
              <button
                className="sd-pill-primary"
                onClick={() => {
                  palaceAudio.playClick();
                  const next = advanceToNextChapter(state, story);
                  setState(next);
                  if (next.banquetUnlocked && !meta.banquetUnlocked) {
                    const updated = { ...meta, banquetUnlocked: true };
                    setMeta(updated);
                    saveWebMeta(updated);
                  }
                }}
              >
                迈入第 {(chapter?.number || 1) + 1} 章
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ================= 组装当前底部毛玻璃选项胶囊 =================
  let choices = null;
  if (state.phase === 'game_over') {
    choices = (
      <button className="sd-choice-pill sd-choice-accent" onClick={() => startRun(state.mode)}>
        重开今夜
      </button>
    );
  } else if (state.phase === 'assign_card' || state.phase === 'banquet_select') {
    if (state.mode === 'plot' && !introDone && chapter?.introBeats?.length > 0) {
      choices = (
        <button
          className="sd-choice-pill sd-choice-accent"
          onClick={() => {
            palaceAudio.playUnsealDecree();
            setIntroDone(true);
            setVisibleCount(1);
          }}
        >
          翻开今夜强令牌
        </button>
      );
    } else {
      const allowedIds =
        state.mode === 'banquet'
          ? charactersList.map((c) => c.id)
          : currentCard?.allowedTargets || charactersList.map((c) => c.id);
      choices = (
        <div className="sd-choices-stack">
          {charactersList
            .filter((c) => allowedIds.includes(c.id))
            .map((c) => {
              const cs = state.characters[c.id];
              return (
                <button
                  key={c.id}
                  className="sd-choice-pill"
                  onClick={() => {
                    palaceAudio.playUnsealDecree();
                    setEchoLine(`将「${currentCard?.verb}」指向 ${c.name}`);
                    setState((prev) => assignForcedCard(prev, story, c.id));
                    setVisibleCount(1);
                  }}
                >
                  <div className="sd-choice-main">
                    <span>{c.name}</span>
                    <span className="sd-choice-meta">{c.role} · {cs?.attitude || '疏'}</span>
                  </div>
                  {cs?.redHint && <div className="sd-choice-red">※ {cs.redHint}</div>}
                </button>
              );
            })}
        </div>
      );
    }
  } else if (state.phase === 'investigation') {
    if (visitingCharId) {
      const charMeta = getCharacterMeta(story, visitingCharId);
      const inv = chapter?.investigations?.[visitingCharId];
      if (visitReply) {
        choices = (
          <div className="sd-choices-stack">
            {visitReply.clue && (
              <div className="sd-clue-toast">
                ✦ 获得线索：《{visitReply.clue.title}》— {visitReply.clue.desc}
              </div>
            )}
            <button
              className="sd-choice-pill sd-choice-accent"
              onClick={() => {
                palaceAudio.playClick();
                setVisitReply(null);
                setVisitingCharId(null);
                setVisibleCount(1);
                if (state.dayActionsLeft <= 0) {
                  setState((prev) => startConfrontation(prev, story));
                }
              }}
            >
              {state.dayActionsLeft <= 0 ? `转身离去 · 赴 ${targetMeta?.name} 之局` : '收回视线 · 离开此人'}
            </button>
          </div>
        );
      } else {
        choices = (
          <div className="sd-choices-stack">
            {(inv?.topics || []).map((t) => (
              <button
                key={t.id}
                className="sd-choice-pill"
                onClick={() => {
                  palaceAudio.playClick();
                  setEchoLine(t.label);
                  const next = runInvestigationTopic(state, story, visitingCharId, t.id);
                  setState(next);
                  const clue = t.dropClueId ? getClueById(story, t.dropClueId) : null;
                  if (clue) palaceAudio.playDecreeFulfilled();
                  setVisitReply({
                    beats: (t.replyBeats || []).map((b) => ({
                      speaker: b.speaker ?? charMeta?.name,
                      charId: b.charId || visitingCharId,
                      expression: b.expression || 'calm',
                      text: b.text,
                    })),
                    clue,
                  });
                  setVisibleCount(1);
                }}
              >
                {t.label}
              </button>
            ))}
            <button
              className="sd-choice-pill"
              style={{ opacity: 0.72 }}
              onClick={() => {
                setVisitingCharId(null);
                setVisibleCount(1);
              }}
            >
              暂不开口，先退一步
            </button>
          </div>
        );
      }
    } else {
      const pool =
        chapter?.number === 1
          ? charactersList.filter((c) => c.id === state.targetId)
          : charactersList;
      choices =
        state.dayActionsLeft <= 0 ? (
          <button
            className="sd-choice-pill sd-choice-accent"
            onClick={() => {
              palaceAudio.playDramaticAccent();
              setState((prev) => startConfrontation(prev, story));
              setVisibleCount(1);
            }}
          >
            推门入局 · 与 {targetMeta?.name} 对峙
          </button>
        ) : (
          <div className="sd-choices-stack">
            {pool.map((c) => {
              const cs = state.characters[c.id];
              return (
                <button
                  key={c.id}
                  className="sd-choice-pill"
                  onClick={() => {
                    palaceAudio.playClick();
                    setVisitingCharId(c.id);
                    setVisibleCount(1);
                  }}
                >
                  <div className="sd-choice-main">
                    <span>去找 {c.name}</span>
                    <span className="sd-choice-meta">
                      {c.role} · {cs?.attitude || '疏'}
                      {c.id === state.targetId ? ' · 目标' : ''}
                    </span>
                  </div>
                  {cs?.redHint && <div className="sd-choice-red">※ {cs.redHint}</div>}
                </button>
              );
            })}
            <button
              className="sd-choice-pill"
              style={{ opacity: 0.75 }}
              onClick={() => {
                palaceAudio.playDramaticAccent();
                setState((prev) => startConfrontation(prev, story));
                setVisibleCount(1);
              }}
            >
              不等了，直接去见 {targetMeta?.name}
            </button>
          </div>
        );
    }
  } else if (state.phase === 'confrontation' && state.confrontation) {
    const conf = state.confrontation;
    const rawPct = conf.progress || 0;
    const movesLeft = conf.movesLeft ?? MAX_CONFRONTATION_MOVES;
    const roundIdx = Math.min(conf.roundIndex || 0, Math.max(0, (conf.rounds?.length || 1) - 1));
    const curRound = conf.rounds?.[roundIdx];
    const wonNow = rawPct >= 100;
    const finished = wonNow || conf.finished || movesLeft <= 0;
    const safeDelta = tutorial ? TUTORIAL_SAFE_MOVE_DELTA : SAFE_MOVE_DELTA;
    const availableClues = !tutorial && !conf.clueFlashed ? state.clues : [];

    choices = finished ? (
      <button
        className="sd-choice-pill sd-choice-accent"
        onClick={() => {
          const next = completeConfrontation(state, story, wonNow);
          if (!wonNow) palaceAudio.playDecreeExpired();
          setState(next);
          setVisibleCount(1);
        }}
      >
        {wonNow ? '进度已满 · 折断这张强令牌' : '四招已尽 · 承受惩罚'}
      </button>
    ) : (
      <div className="sd-choices-stack">
        {curRound?.safe && (
          <button
            className="sd-choice-pill"
            onClick={() => {
              palaceAudio.playClick();
              setEchoLine(curRound.safe.label);
              setState((prev) => playConfrontationMove(prev, story, 'safe'));
              setVisibleCount(1);
            }}
          >
            <div className="sd-choice-main">
              <span>{curRound.safe.label}</span>
              <span className="sd-choice-meta">稳妥 +{safeDelta}%</span>
            </div>
          </button>
        )}
        {curRound?.risky && (
          <button
            className="sd-choice-pill"
            onClick={() => {
              palaceAudio.playDramaticAccent();
              setEchoLine(curRound.risky.label);
              setState((prev) => playConfrontationMove(prev, story, 'risky'));
              setVisibleCount(1);
            }}
          >
            <div className="sd-choice-main">
              <span>{curRound.risky.label}</span>
              <span className="sd-choice-meta" style={{ color: '#e7b07a' }}>
                {tutorial ? '险招 +55%' : '险招 60% +55%'}
              </span>
            </div>
          </button>
        )}
        {availableClues.map((cid) => {
          const clue = getClueById(story, cid);
          if (!clue) return null;
          return (
            <button
              key={cid}
              className="sd-choice-pill sd-choice-clue"
              onClick={() => {
                palaceAudio.playSoftSpotHit();
                setEchoLine(`拍出线索：《${clue.title}》`);
                setState((prev) => playConfrontationMove(prev, story, 'clue', { clueId: cid }));
                setVisibleCount(1);
              }}
            >
              <div className="sd-choice-main">
                <span>✦ 亮出线索：《{clue.title}》</span>
                <span className="sd-choice-meta" style={{ color: '#f2a79c' }}>不耗招</span>
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  const renderShot = activeShot || {
    key: shotKey,
    candidates: shotCandidates,
    gradient: bgObj.gradient,
    isChar: Boolean(activeChar),
  };

  return (
    <div className="sd-viewport" onClick={advance}>
      <div className="sd-art-layer" style={{ background: renderShot.gradient }}>
        {prevShot && prevShot.key !== renderShot.key && (
          <div key={`p_${prevShot.key}`} className="cinema-shot-layer cinema-shot-prev">
            <SmartImage
              candidates={prevShot.candidates}
              alt=""
              className={`sd-art-img ${prevShot.isChar ? 'shot-portrait' : 'shot-scene'}`}
              fallback={null}
            />
          </div>
        )}
        <div key={`c_${renderShot.key}`} className="cinema-shot-layer cinema-shot-curr">
          <SmartImage
            candidates={renderShot.candidates}
            alt=""
            className={`sd-art-img ${renderShot.isChar ? 'shot-portrait' : 'shot-scene'}`}
            fallback={null}
          />
        </div>
      </div>
      <div className="sd-scrim" />
      <div className="sd-grain" />

      <div className="sd-progress-hairline">
        <div className="sd-progress-fill" style={{ width: `${Math.max(4, Math.min(100, progressPct))}%` }} />
      </div>

      <div className="sd-topbar" onClick={(e) => e.stopPropagation()}>
        <button className="sd-circle-btn" onClick={() => setDrawer('menu')} aria-label="菜单">
          ☰
        </button>
        <div className="sd-top-center">
          <div className="sd-top-title">{topTitle}</div>
          {topSub && <div className="sd-top-sub">{topSub}</div>}
        </div>
        <button className="sd-pill-badge" onClick={() => setDrawer('web')}>
          <span style={{ color: '#e7b07a' }}>✦</span>
          <span>网 · {state.clues.length}</span>
        </button>
      </div>

      {centerCard && (
        <div className="sd-center-card" onClick={(e) => e.stopPropagation()}>
          {centerCard}
        </div>
      )}

      <div className="sd-bottom-sheet">
        <div className="sd-prose-column" ref={scrollRef}>
          {echoLine && <div className="sd-echo">你：{echoLine}</div>}

          <div className="sd-lines-stack">
            {shownLines.map((l, idx) => (
              <div key={`${stageKey}_${idx}`} className={`story-beat-block ${l.speaker ? 'is-dialogue' : 'is-narration'}`}>
                {l.speaker && <div className="sd-speaker-name">{l.speaker}</div>}
                <p className="sd-prose">{l.speaker ? `「${l.text.replace(/^[「『]|[」』]$/g, '')}」` : l.text}</p>
              </div>
            ))}
          </div>

          {!allShown && <div key={`t_${safeCount}`} className="tap-continue-hint">轻 触 继 续</div>}

          {allShown && choices && (
            <div
              className="sd-choices-container"
              onClickCapture={(e) => {
                if (Date.now() - choicesReadyAt < 350) {
                  e.stopPropagation();
                  e.preventDefault();
                }
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {choices}
            </div>
          )}
        </div>
      </div>

      {drawer === 'web' && (
        <div className="modal-backdrop" onClick={() => setDrawer(null)}>
          <div className="sd-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="sd-drawer-handle" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span className="sd-eyebrow" style={{ margin: 0 }}>五人关系网 · 线索（{state.clues.length}）· 惩罚 {state.penalties}/{MAX_PENALTIES}</span>
              <button className="icon-btn" onClick={() => setDrawer(null)}>关闭</button>
            </div>
            {state.clues.length > 0 && (
              <div style={{ marginBottom: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {state.clues.map((cid) => {
                  const cl = getClueById(story, cid);
                  return cl ? <span key={cid} className="sd-clue-chip">✦ {cl.title}</span> : null;
                })}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {charactersList.map((c) => {
                const cs = state.characters[c.id];
                return (
                  <div key={c.id} className="sd-web-row">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ color: '#f3ede3' }}>
                        {c.name}{' '}
                        <span style={{ fontWeight: 400, fontSize: 12.5, color: '#9b9080' }}>{c.role}</span>
                      </strong>
                      <span style={{ fontSize: 12, color: '#e7b07a' }}>{cs?.attitude || '疏'}</span>
                    </div>
                    <div style={{ fontSize: 12.5, color: '#9b9080', marginTop: 2 }}>{c.objectDetail}</div>
                    {cs?.redHint && <div style={{ fontSize: 12.5, color: '#f2a79c', marginTop: 4 }}>▸ {cs.redHint}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {drawer === 'menu' && (
        <div className="modal-backdrop" onClick={() => setDrawer(null)}>
          <div className="sd-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="sd-drawer-handle" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                className="sd-choice-pill"
                onClick={() => {
                  const next = !muted;
                  palaceAudio.setMuted(next);
                  setMuted(next);
                }}
              >
                声音：{muted ? '已静音（点此开启）' : '已开启'}
              </button>
              <button className="sd-choice-pill" onClick={() => setDrawer('dev')}>
                开发者调试（跳章 / 改态度 / 发线索）
              </button>
              <button
                className="sd-choice-pill"
                onClick={() => {
                  clearWebState();
                  setState(null);
                  setDrawer(null);
                }}
              >
                返回封面 / 重开一局
              </button>
              <button className="sd-choice-pill" style={{ opacity: 0.65 }} onClick={() => setDrawer(null)}>
                继续观看
              </button>
            </div>
          </div>
        </div>
      )}

      {drawer === 'dev' && (
        <div className="modal-backdrop" onClick={() => setDrawer(null)}>
          <div className="sd-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="sd-drawer-handle" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span className="sd-eyebrow" style={{ margin: 0 }}>开发者面板</span>
              <button className="icon-btn" onClick={() => setDrawer(null)}>关闭</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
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
                    setIntroDone(true);
                    setDrawer(null);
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
                  startRun('banquet');
                }}
              >
                解锁并进宴局模式
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
              {charactersList.map((c) => (
                <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <span>{c.name}</span>
                  <select
                    className="text-input"
                    style={{ width: 92, padding: '3px 6px', fontSize: 12.5 }}
                    value={state.characters[c.id]?.attitude || '疏'}
                    onChange={(e) => {
                      const att = e.target.value;
                      setState((prev) => ({
                        ...prev,
                        characters: { ...prev.characters, [c.id]: { ...prev.characters[c.id], attitude: att } },
                      }));
                    }}
                  >
                    {ATTITUDES.map((a) => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {Object.values(story.clues || {}).map((cl) => (
                <button
                  key={cl.id}
                  className="icon-btn"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      clues: prev.clues.includes(cl.id) ? prev.clues : [...prev.clues, cl.id],
                    }))
                  }
                >
                  {state.clues.includes(cl.id) ? `✓ ${cl.title}` : `+ ${cl.title}`}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
