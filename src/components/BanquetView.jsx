import React, { useState, useRef, useEffect } from 'react';
import { PRINCES, getPrinceById } from '../data/princes';
import { BANQUET_SCRIPTS } from '../data/banquets';
import { PRINCE_SCENE_MAP } from '../data/visualAssets';
import { textToBeats, inferExpression } from '../engine/beats';
import { judgeFreeTextInput, loadAiConfig } from '../engine/judge';
import { palaceAudio } from '../engine/audio';
import { PrincePortrait } from './Emblems';
import { VisualStage } from './VisualStage';

// 听书难度下的极淡倾向提示
function getTendencyHint(deltas = {}) {
  const hints = [];
  if ((deltas.trust || 0) >= 4) hints.push('太后会喜欢');
  if ((deltas.favor || 0) >= 7) hints.push('拉近好感');
  if ((deltas.ambition || 0) >= 7) hints.push('助长储望');
  if ((deltas.dread || 0) >= 4) hints.push('易惹朝臣忌惮');
  if ((deltas.silver || 0) <= -6) hints.push('耗私库银');
  return hints.slice(0, 2).join(' · ');
}

export function BanquetView({
  state,
  viewMode,
  pendingToasts,
  chromeVisible,
  onToggleChrome,
  onStartBanquet,
  onApplyBanquetTurn,
  onFinishNight,
}) {
  const [freeInput, setFreeInput] = useState('');
  const [judging, setJudging] = useState(false);
  const logRef = useRef(null);
  const aiCfg = loadAiConfig();

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [state.banquet?.messages?.length]);

  // 尚未选定今夜夜宴对峙的皇子
  if (!state.banquet) {
    // 第一夜教学：只见五皇子萧晏一人，降低初次选择压力
    const availablePrinces =
      state.night === 1
        ? PRINCES.filter((p) => p.id === 'xiao_yan')
        : PRINCES.filter((p) => (state.princes[p.id]?.awayUntilNight || 0) <= state.night);

    return (
      <div className="palace-card">
        <div className="section-label">第 {state.night} 夜 · 夜宴择客</div>
        <h2 className="card-title">
          {state.night === 1 ? '今夜先见五皇子萧晏' : '烛影深处，今夜请谁入席？'}
        </h2>
        <p className="card-desc">
          {state.night === 1
            ? '第一夜不必急着应付满朝皇子。慈宁宫偏院的海棠灯已亮，去见见太后膝下长大的五皇子吧。'
            : '挑一位仍在京中的皇子赴宴对峙。开席后会明确「今夜所求」，达成所求进度即可占得先机。'}
        </p>

        <div className="choice-list">
          {availablePrinces.map((p) => {
            const ps = state.princes[p.id];
            const rumors = state.memories.filter((m) => m.rumorTo === p.id);
            return (
              <button
                key={p.id}
                className="choice-btn"
                onClick={() => {
                  palaceAudio.playClick();
                  onStartBanquet(p.id);
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <PrincePortrait prince={p} size="sm" />
                  <div style={{ flex: 1 }}>
                    <div className="choice-btn-title">
                      {p.rank} · {p.name}{' '}
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>({p.title})</span>
                    </div>
                    <div className="choice-btn-sub">
                      好感 {ps.favor} · 储望 {ps.ambition}
                      {ps.softSpotKnown ? ' · 已握软肋' : ''}
                    </div>
                    {rumors.length > 0 && state.night >= 2 && (
                      <div style={{ fontSize: 12, color: '#f2a79c', marginTop: 2 }}>
                        ※ 已闻风声：{rumors[rumors.length - 1].rumorText.slice(0, 32)}…
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 夜宴进行中
  const {
    princeId,
    round,
    maxRounds,
    messages,
    softSpotUsed,
    goal,
    goalProgress = 0,
    lastReply,
    lastExpression = 'calm',
    lastImpact = false,
  } = state.banquet;

  const prince = getPrinceById(princeId);
  const princeState = state.princes[princeId];
  const script = BANQUET_SCRIPTS[princeId];
  const currentRoundData = script.rounds[Math.min(round - 1, script.rounds.length - 1)];
  const finished = round > maxRounds;
  const allowFreeText = state.night >= 3; // 第三夜起解锁自由输入
  const showHints = state.difficulty === 'story';

  const handlePresetChoice = (choice, isSoftSpot = false) => {
    if (judging || finished) return;
    if (isSoftSpot) {
      palaceAudio.playSoftSpotHit();
    } else {
      const expr = inferExpression(choice.deltas, false);
      if (expr !== 'calm') palaceAudio.playDramaticAccent();
      else palaceAudio.playClick();
    }
    const goalAdd = choice.deltas?.goalProgress ?? (isSoftSpot ? 55 : 28);
    onApplyBanquetTurn({
      playerText: choice.label,
      reply: choice.reply,
      intentLabel: isSoftSpot
        ? `戳中软肋 · 所求进度 +${goalAdd}%（大幅推进，但伤及好感）`
        : `应对 · ${choice.style || '周旋'}（所求进度 +${goalAdd}%）`,
      deltas: choice.deltas,
      hitSoftSpot: isSoftSpot,
      memoryNote: isSoftSpot ? `你在第${state.night}年夜宴上戳中了${prince.rank}软肋。` : null,
    });
  };

  const handleFreeSubmit = async (e) => {
    e.preventDefault();
    const trimmed = freeInput.trim();
    if (!trimmed || judging || finished) return;
    setJudging(true);
    palaceAudio.playClick();

    const result = await judgeFreeTextInput(trimmed, princeId, state);
    setJudging(false);
    setFreeInput('');

    if (result.hitSoftSpot) {
      palaceAudio.playSoftSpotHit();
    } else if (inferExpression(result.deltas, false) !== 'calm') {
      palaceAudio.playDramaticAccent();
    }

    const gp = result.deltas?.goalProgress ?? 26;
    onApplyBanquetTurn({
      playerText: trimmed,
      reply: result.reply,
      intentLabel: result.hitSoftSpot
        ? `${result.intentLabel} · 所求进度 +${gp}%（伤及好感）`
        : `${result.intentLabel}（所求进度 ${gp >= 0 ? `+${gp}` : gp}%）`,
      deltas: result.deltas,
      hitSoftSpot: result.hitSoftSpot,
      memoryNote: result.memoryNote,
    });
  };

  // 顶部「今夜所求」进度条（两种模式共享）
  const goalHeaderCard = goal ? (
    <div className="goal-bar-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ fontSize: 13.5, color: 'var(--text-silk)', fontWeight: 600 }}>
          今夜所求：{goal.title}
        </div>
        <span style={{ fontSize: 12.5, color: goalProgress >= 100 ? '#95bfa8' : 'var(--text-warm)', whiteSpace: 'nowrap' }}>
          {Math.min(100, goalProgress)}% · {finished ? '宴终' : `${round}/${maxRounds}轮`}
        </span>
      </div>
      <div className="goal-track">
        <div className="goal-fill" style={{ width: `${Math.min(100, Math.max(0, goalProgress))}%` }} />
      </div>
    </div>
  ) : null;

  // 选项与自由输入块（两种模式共享）
  const choicesBlock = !finished ? (
    <div>
      <div className="choice-list" style={{ marginTop: 2 }}>
        {currentRoundData.choices.map((ch, idx) => {
          const hint = showHints ? getTendencyHint(ch.deltas) : '';
          return (
            <button
              key={idx}
              className="choice-btn"
              disabled={judging}
              onClick={() => handlePresetChoice(ch, false)}
            >
              <span className="choice-btn-title">{ch.label}</span>
              <span className="choice-btn-sub">
                {ch.style}
                {hint ? ` · ${hint}` : ''}
              </span>
            </button>
          );
        })}

        {princeState.softSpotKnown && !softSpotUsed && (
          <button
            className="choice-btn soft-spot"
            disabled={judging}
            onClick={() => handlePresetChoice(script.softSpotChoice, true)}
          >
            <span className="choice-btn-title">{script.softSpotChoice.label}</span>
            <span className="choice-btn-sub" style={{ color: '#f2a79c' }}>
              戳中软肋：所求进度大幅推进（+55%），但会伤害对方好感
            </span>
          </button>
        )}
      </div>

      {allowFreeText && (
        <form onSubmit={handleFreeSubmit} style={{ marginTop: 10 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
            {state.night === 3 && round === 1
              ? '今夜起开放自由言语：你可以直接说你想说的话（甚至掀桌、反将一军）。'
              : `自由言语（裁判：${aiCfg.enabled && aiCfg.apiKey ? `AI ${aiCfg.model}` : '本地规则裁判'}）`}
          </div>
          <div className="free-input-row">
            <input
              type="text"
              className="text-input"
              placeholder="输入你想说的话或奇招…"
              value={freeInput}
              onChange={(e) => setFreeInput(e.target.value)}
              disabled={judging}
              maxLength={120}
            />
            <button
              type="submit"
              className="btn btn-amber btn-sm"
              disabled={judging || !freeInput.trim()}
            >
              {judging ? '裁定中' : '落言'}
            </button>
          </div>
        </form>
      )}

      {(round >= 4 || goalProgress >= 100) && (
        <button
          className="btn btn-ghost"
          style={{ marginTop: 8, fontSize: 13.5 }}
          onClick={() => {
            palaceAudio.playClick();
            onFinishNight();
          }}
        >
          {goalProgress >= 100 ? '所求已成 · 见好就收散席' : '提前散席 · 进入黎明结算'}
        </button>
      )}
    </div>
  ) : (
    <div>
      <div
        style={{
          padding: '10px 12px',
          marginBottom: 10,
          borderRadius: 4,
          background: goalProgress >= 100 ? 'var(--jade-soft)' : 'var(--cinnabar-soft)',
          border: `1px solid ${goalProgress >= 100 ? 'rgba(107,142,123,0.5)' : 'rgba(181,61,47,0.5)'}`,
          fontSize: 14,
          color: 'var(--text-silk)',
        }}
      >
        {goalProgress >= 100
          ? `✦ 今夜所求达成（${Math.min(100, goalProgress)}%）：${goal?.title}`
          : `今夜所求未竟（${goalProgress}%）：未能完全压服${prince.name}，只能暂且散席。`}
      </div>
      <button
        className="btn btn-primary"
        onClick={() => {
          palaceAudio.playClick();
          onFinishNight();
        }}
      >
        {state.night >= 7 ? '迎第七夜晨钟 · 揭晓新朝结局' : `散席回宫 · 查看第 ${state.night} 夜黎明结算`}
      </button>
    </div>
  );

  // 画面模式：使用电影级 VisualStage 逐拍呈现同一份台词
  if (viewMode === 'visual') {
    const sceneId = PRINCE_SCENE_MAP[princeId] || 'road';
    const speakerName = `${prince.rank} · ${prince.name}`;
    const rawBeats = [];

    if (round === 1 && !lastReply) {
      // 开场白 + 第1轮提问
      const openingText = messages[0]?.text || '';
      rawBeats.push(
        ...textToBeats(openingText, {
          defaultSpeaker: speakerName,
          charId: princeId,
          expression: 'calm',
          sceneId,
        })
      );
    } else if (lastReply) {
      rawBeats.push(
        ...textToBeats(lastReply, {
          defaultSpeaker: speakerName,
          charId: princeId,
          expression: lastExpression,
          sceneId,
        }).map((b, i) => (i === 0 ? { ...b, impact: lastImpact } : b))
      );
    }

    if (!finished && currentRoundData) {
      rawBeats.push(
        ...textToBeats(currentRoundData.prompt, {
          defaultSpeaker: speakerName,
          charId: princeId,
          expression: 'calm',
          sceneId,
        })
      );
    }

    const historyLines = messages.map((m) => ({
      speaker: m.role === 'prince' ? speakerName : m.role === 'player' ? '你' : null,
      text: m.text.replace(/^你：/, ''),
    }));

    return (
      <VisualStage
        sceneId={sceneId}
        beats={rawBeats}
        history={historyLines}
        headerSlot={goalHeaderCard}
        choicesSlot={choicesBlock}
        pendingToasts={pendingToasts}
        chromeVisible={chromeVisible}
        onToggleChrome={onToggleChrome}
      />
    );
  }

  // 文字模式：保留整段快速阅读体验
  return (
    <div className="palace-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <PrincePortrait prince={prince} size="sm" />
          <div>
            <div className="section-label" style={{ marginBottom: 2 }}>{script.venue}</div>
            <div style={{ fontSize: 17, fontWeight: 600 }}>
              {prince.rank} · {prince.name}
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              好感 {princeState.favor} · 储望 {princeState.ambition}
            </div>
          </div>
        </div>
      </div>

      {goalHeaderCard}

      <div className="banquet-log" ref={logRef}>
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.text}
          </div>
        ))}
        {!finished && currentRoundData && (
          <div className="bubble prince" style={{ borderLeftColor: 'var(--cinnabar-light)' }}>
            {currentRoundData.prompt}
          </div>
        )}
      </div>

      {choicesBlock}
    </div>
  );
}
