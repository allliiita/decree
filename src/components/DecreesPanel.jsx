import React, { useState } from 'react';
import { DECREE_TYPES } from '../data/decrees';
import { GRADE_LABELS, getAllTargets, canTargetFulfillDecree } from '../data/princes';
import { DecreeEmblem } from './Emblems';
import { palaceAudio } from '../engine/audio';

export function DecreesPanel({ state, onFulfillDecree, onRewind }) {
  const [selectedDecreeUid, setSelectedDecreeUid] = useState(null);
  const allTargets = getAllTargets();
  const canActNow = state.phase === 'day' && state.actionsLeft > 0 && !(state.night === 3 && !state.crisisResolved);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* 后悔药区域 */}
      <div className="palace-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div>
          <div className="section-label" style={{ marginBottom: 2 }}>慈宁宫退路 · 后悔药</div>
          <div style={{ fontSize: 12.5, color: 'var(--text-warm)' }}>
            换旨剩余 <strong>{state.swapLeft}</strong> 次（黄昏拆旨前可用） · 回溯剩余 <strong>{state.rewindsLeft}</strong> 次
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

      {/* 手上压着的懿旨 */}
      <div className="palace-card">
        <div className="section-label">当前在手懿旨（最多同时压 2 道）</div>
        {state.activeDecrees.length === 0 ? (
          <p className="card-desc" style={{ fontSize: 13 }}>
            案头暂无未办懿旨。今夜安稳，但明日黄昏太后仍会赐下新旨。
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
                    border: `1px solid ${urgent ? 'rgba(178,60,46,0.65)' : 'var(--border-hairline)'}`,
                    background: urgent ? 'rgba(178,60,46,0.08)' : 'rgba(20,16,13,0.75)',
                    borderRadius: 4,
                    padding: 12,
                  }}
                >
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <DecreeEmblem type={dec.type} size={46} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                        <span style={{ fontSize: 15, fontWeight: 600 }}>
                          {typeMeta.fullName} · {dec.title}
                        </span>
                        <span className={`grade-tag grade-${dec.grade}`}>
                          {GRADE_LABELS[dec.grade]}品及以上
                        </span>
                      </div>
                      <p style={{ margin: '4px 0', fontSize: 12.5, color: 'var(--text-warm)' }}>
                        {dec.flavor}
                      </p>
                      <div style={{ fontSize: 11.5, color: urgent ? '#e68a7d' : 'var(--text-muted)' }}>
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
                        {isPicking ? '收起对象名册' : '消耗 1 次白昼行动 · 挑选对象办成此旨'}
                      </button>
                    ) : (
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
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
                            style={{ opacity: disabled ? 0.38 : 1, padding: '8px 10px' }}
                            onClick={() => {
                              setSelectedDecreeUid(null);
                              onFulfillDecree(dec.uid, t.id);
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span className="choice-btn-title" style={{ fontSize: 13 }}>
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5, color: 'var(--text-muted)' }}>
            {state.completedDecrees.map((d) => (
              <div key={d.uid}>
                ✓ 第{d.completedNight}夜 · {DECREE_TYPES[d.type].fullName}「{d.title}」
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
