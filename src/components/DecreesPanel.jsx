import React, { useState } from 'react';
import { DECREE_TYPES } from '../data/decrees';
import { GRADE_LABELS, getAllTargets, canTargetFulfillDecree } from '../data/princes';
import { DecreeEmblem } from './Emblems';
import { palaceAudio } from '../engine/audio';

export function DecreesPanel({ state, onStartDecreeScene, onRewind }) {
  const [selectedDecreeUid, setSelectedDecreeUid] = useState(null);
  const [showLedger, setShowLedger] = useState(false);
  const allTargets = getAllTargets();
  const canActNow =
    state.phase === 'day' &&
    state.actionsLeft > 0 &&
    !(state.night === 3 && !state.crisisResolved);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* 后悔药区域：第二夜起才出现「回溯」与一句话说明，不提前打扰第一夜新手 */}
      {state.night >= 2 && (
        <div className="palace-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <div className="section-label" style={{ marginBottom: 2 }}>慈宁宫退路</div>
            <div style={{ fontSize: 13.5, color: 'var(--text-warm)' }}>
              {state.night === 2
                ? '若今夜走错一步，可点右侧「回溯」退回当夜黄昏重来。'
                : `换旨剩 ${state.swapLeft} 次（黄昏可用） · 回溯剩 ${state.rewindsLeft} 次`}
            </div>
          </div>
          <button
            className="btn btn-amber btn-sm"
            disabled={state.rewindsLeft <= 0 || !state.duskSnapshot || state.phase === 'ending'}
            onClick={() => {
              palaceAudio.playRewind();
              onRewind();
            }}
          >
            回溯黄昏
          </button>
        </div>
      )}

      {/* 手上压着的懿旨 */}
      <div className="palace-card">
        <div className="section-label">当前在手懿旨（最多同时压 2 道）</div>
        {state.activeDecrees.length === 0 ? (
          <p className="card-desc" style={{ fontSize: 14.5 }}>
            案头暂无未办懿旨。今夜安稳，明日黄昏太后仍会赐下新旨。
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
            {state.activeDecrees.map((dec) => {
              const typeMeta = DECREE_TYPES[dec.type];
              const nightsLeft = dec.dueNight - state.night;
              const urgent = nightsLeft <= 0;
              const isPicking = selectedDecreeUid === dec.uid;
              const isHalfSilver = state.selectedPastLife === 'pl_double_ledger' && dec.type === 'en';
              const cost = isHalfSilver ? Math.ceil((dec.silverCost || 0) / 2) : dec.silverCost || 0;

              return (
                <div
                  key={dec.uid}
                  style={{
                    border: `1px solid ${urgent ? 'rgba(181,61,47,0.65)' : 'var(--border-hairline)'}`,
                    background: urgent ? 'rgba(181,61,47,0.09)' : 'rgba(18,16,15,0.8)',
                    borderRadius: 4,
                    padding: 12,
                  }}
                >
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <DecreeEmblem type={dec.type} size={46} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ fontSize: 16, fontWeight: 600 }}>
                          {typeMeta.fullName} · {dec.title}
                        </span>
                        <span className={`grade-tag grade-${dec.grade}`}>
                          {GRADE_LABELS[dec.grade]}品及以上
                        </span>
                      </div>
                      <p style={{ margin: '5px 0', fontSize: 14, color: 'var(--text-warm)' }}>
                        {dec.flavor}
                      </p>
                      <div style={{ fontSize: 12.5, color: urgent ? '#f2a79c' : 'var(--text-muted)' }}>
                        {urgent ? '⚠ 今夜夜宴前截止（过期记太后失望）' : `剩余 ${nightsLeft + 1} 夜（第${dec.dueNight}夜截止）`}
                        {cost > 0 ? ` · 需银 ${cost}` : ''}
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: 10 }}>
                    {canActNow ? (
                      <button
                        className="btn btn-amber btn-sm"
                        style={{ width: '100%' }}
                        onClick={() => {
                          palaceAudio.playClick();
                          setSelectedDecreeUid(isPicking ? null : dec.uid);
                        }}
                      >
                        {isPicking ? '收起对象名册' : '挑选对象 · 亲自前去办旨'}
                      </button>
                    ) : (
                      <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                        {state.phase === 'day'
                          ? state.night === 3 && !state.crisisResolved
                            ? '请先回「宫闱」处置北境告急军情'
                            : '今日白昼行动次数已耗尽，请进入夜宴或明日再办'
                          : '须在白昼阶段消耗行动办理懿旨'}
                      </div>
                    )}
                  </div>

                  {isPicking && canActNow && (
                    <div className="choice-list" style={{ marginTop: 8 }}>
                      {allTargets.map((t) => {
                        const eligibleGrade = canTargetFulfillDecree(t.grade, dec.grade);
                        const isAway = t.isPrince && (state.princes[t.id]?.awayUntilNight || 0) > state.night;
                        const disabled = !eligibleGrade || isAway;
                        return (
                          <button
                            key={t.id}
                            className="choice-btn"
                            disabled={disabled}
                            style={{ opacity: disabled ? 0.38 : 1, padding: '9px 11px' }}
                            onClick={() => {
                              palaceAudio.playClick();
                              setSelectedDecreeUid(null);
                              onStartDecreeScene(dec, t.id);
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span className="choice-btn-title" style={{ fontSize: 14.5 }}>
                                {t.name}
                              </span>
                              <span className={`grade-tag grade-${t.grade}`}>
                                {GRADE_LABELS[t.grade]}品
                              </span>
                            </div>
                            <span className="choice-btn-sub">
                              {isAway
                                ? '目前离京在外，无法办旨'
                                : !eligibleGrade
                                  ? `品级不足（需${GRADE_LABELS[dec.grade]}品及以上）`
                                  : t.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 已办成懿旨 */}
      {state.completedDecrees.length > 0 && (
        <div className="palace-card">
          <div className="section-label">本局已办成懿旨（{state.completedDecrees.length}）</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13.5, color: 'var(--text-muted)' }}>
            {state.completedDecrees.map((d) => (
              <div key={d.uid}>
                ✓ 第{d.completedNight}夜 · {DECREE_TYPES[d.type].fullName}「{d.title}」
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 深度藏在可选处：宫闱簿（详细变化与事件记录，默认收起） */}
      <div className="palace-card" style={{ padding: '11px 14px' }}>
        <button
          type="button"
          className="btn btn-ghost"
          style={{ border: 'none', padding: 0, justifyContent: 'space-between' }}
          onClick={() => setShowLedger((v) => !v)}
        >
          <span style={{ fontSize: 14, color: 'var(--text-warm)' }}>
            宫闱簿（本局详细记录 · {state.logs.length} 条）
          </span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{showLedger ? '收起 ▲' : '展开 ▼'}</span>
        </button>
        {showLedger && (
          <div
            style={{
              marginTop: 10,
              paddingTop: 8,
              borderTop: '1px solid var(--border-hairline)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              maxHeight: 240,
              overflowY: 'auto',
              fontSize: 13,
              color: 'var(--text-muted)',
            }}
          >
            {[...state.logs].reverse().map((l, idx) => (
              <div key={idx}>
                <strong style={{ color: 'var(--text-warm)' }}>[第{l.night}夜]</strong> {l.text}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
