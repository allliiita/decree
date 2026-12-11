import React, { useState, useRef, useEffect } from 'react';
import { PRINCES, getPrinceById } from '../data/princes';
import { BANQUET_SCRIPTS } from '../data/banquets';
import { judgeFreeTextInput, loadAiConfig } from '../engine/judge';
import { palaceAudio } from '../engine/audio';
import { PrincePortrait } from './Emblems';

export function BanquetView({ state, onStartBanquet, onApplyBanquetTurn, onFinishNight }) {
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
    const availablePrinces = PRINCES.filter(
      (p) => (state.princes[p.id]?.awayUntilNight || 0) <= state.night
    );

    return (
      <div className="palace-card">
        <div className="section-label">第{state.night}夜 · 夜宴择客</div>
        <h2 className="card-title">烛影深处，今夜请谁入席？</h2>
        <p className="card-desc">
          白昼已尽，宫灯初上。挑一位仍在京中的皇子赴宴对峙（3 至 5 轮）。可按预设周旋，也可自由输入一句「邪道」破局之言。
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
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>({p.title})</span>
                    </div>
                    <div className="choice-btn-sub">
                      好感 {ps.favor} · 储望 {ps.ambition}
                      {ps.softSpotKnown ? ' · 已握软肋' : ''}
                    </div>
                    {rumors.length > 0 && (
                      <div style={{ fontSize: 11, color: '#e68a7d', marginTop: 2 }}>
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
  const { princeId, round, maxRounds, messages, softSpotUsed } = state.banquet;
  const prince = getPrinceById(princeId);
  const princeState = state.princes[princeId];
  const script = BANQUET_SCRIPTS[princeId];
  const currentRoundData = script.rounds[Math.min(round - 1, script.rounds.length - 1)];
  const finished = round > maxRounds;

  const handlePresetChoice = (choice, isSoftSpot = false) => {
    if (judging || finished) return;
    if (isSoftSpot) {
      palaceAudio.playSoftSpotHit();
    } else {
      palaceAudio.playClick();
    }
    onApplyBanquetTurn({
      playerText: choice.label,
      reply: choice.reply,
      intentLabel: isSoftSpot ? '戳中软肋 · 当场破防' : `应对 · ${choice.style || '周旋'}`,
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
    }
    onApplyBanquetTurn({
      playerText: trimmed,
      reply: result.reply,
      intentLabel: result.intentLabel,
      deltas: result.deltas,
      hitSoftSpot: result.hitSoftSpot,
      memoryNote: result.memoryNote,
    });
  };

  return (
    <div className="palace-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <PrincePortrait prince={prince} size="sm" />
          <div>
            <div className="section-label" style={{ marginBottom: 2 }}>
              {script.venue}
            </div>
            <div style={{ fontSize: 16, fontWeight: 600 }}>
              {prince.rank} · {prince.name}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              好感 {princeState.favor} · 储望 {princeState.ambition}
            </div>
          </div>
        </div>
        <div className="phase-pill">
          {finished ? '宴终' : `第 ${round} / ${maxRounds} 轮`}
        </div>
      </div>

      {/* 对话记录区 */}
      <div className="banquet-log" ref={logRef}>
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.text}
          </div>
        ))}
        {!finished && currentRoundData && (
          <div className="bubble prince" style={{ borderLeftColor: 'var(--cinnabar)' }}>
            {currentRoundData.prompt}
          </div>
        )}
      </div>

      {/* 交互选项或自由输入 */}
      {!finished ? (
        <div>
          <div className="choice-list" style={{ marginTop: 4 }}>
            {currentRoundData.choices.map((ch, idx) => (
              <button
                key={idx}
                className="choice-btn"
                disabled={judging}
                onClick={() => handlePresetChoice(ch, false)}
              >
                <span className="choice-btn-title">{ch.label}</span>
                <span className="choice-btn-sub">{ch.style}</span>
              </button>
            ))}

            {princeState.softSpotKnown && !softSpotUsed && (
              <button
                className="choice-btn soft-spot"
                disabled={judging}
                onClick={() => handlePresetChoice(script.softSpotChoice, true)}
              >
                <span className="choice-btn-title">{script.softSpotChoice.label}</span>
                <span className="choice-btn-sub" style={{ color: '#e68a7d' }}>
                  已握软肋 · 戳中令其大幅破防
                </span>
              </button>
            )}
          </div>

          {/* 自由输入（支持邪道解法 + 本地/AI 裁判） */}
          <form onSubmit={handleFreeSubmit} style={{ marginTop: 10 }}>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 4 }}>
              自由言语（支持「邪道」解法 · 当前裁判：
              {aiCfg.enabled && aiCfg.apiKey ? `AI (${aiCfg.model})` : '内置本地规则裁判'}）
            </div>
            <div className="free-input-row">
              <input
                type="text"
                className="text-input"
                placeholder="输入你想说的话或奇招（如：掀桌、提软肋、谈交易…）"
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
                {judging ? '裁定中…' : '落言'}
              </button>
            </div>
          </form>

          {round >= 4 && (
            <button
              className="btn btn-ghost"
              style={{ marginTop: 8, fontSize: 12.5 }}
              onClick={() => {
                palaceAudio.playClick();
                onFinishNight();
              }}
            >
              见好就收 · 提前散席进入结算
            </button>
          )}
        </div>
      ) : (
        <div style={{ marginTop: 6 }}>
          <p className="card-desc" style={{ marginBottom: 10, fontSize: 13 }}>
            更鼓四响，烛泪将尽。今夜对峙已了，请回慈宁宫覆命并结算过期懿旨。
          </p>
          <button
            className="btn btn-primary"
            onClick={() => {
              palaceAudio.playClick();
              onFinishNight();
            }}
          >
            {state.night >= 7 ? '迎第七夜晨钟 · 揭晓新朝结局' : `结束第${state.night}夜 · 迈入第${state.night + 1}夜`}
          </button>
        </div>
      )}
    </div>
  );
}
