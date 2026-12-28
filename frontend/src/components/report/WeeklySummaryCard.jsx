import { useState } from 'react';

import CategoryChip from '../CategoryChip';
import { CATEGORIES } from '../../categories';
import chevronDown from '../../assets/icons/chevron-down.svg';
import chevronUp from '../../assets/icons/chevron-up.svg';
import linkIcon from '../../assets/icons/link.svg';

import './WeeklySummaryCard.css';

function formatDifference(value, unit) {
    if (value === 0) return '–';
    return `${value > 0 ? '▲' : '▼'} ${Math.abs(value)}${unit}`;
}

function WeeklySummaryCard({ summary, title, onCreateTask, goalColors }) {
    const [expanded, setExpanded] = useState(false);
    const hasTasks = summary.plannedTaskCount > 0;
    const rate = summary.achievementRate;
    const hasComparison = summary.achievementRateDifference != null
        || summary.completedTaskCountDifference != null;

    return (
        <section className="weekly-summary-card" aria-labelledby="weekly-summary-title">
            <div className="weekly-summary-heading">
                <h2 id="weekly-summary-title">{title}</h2>
                <span>목표 전체 합산</span>
            </div>

            <div className="weekly-summary-stats">
                <div className="weekly-summary-stat"><span>예정 태스크</span><strong>{summary.plannedTaskCount}<small>개</small></strong></div>
                <div className="weekly-summary-stat"><span>완료 태스크</span><strong className="weekly-summary-completed">{summary.completedTaskCount}<small>개</small></strong></div>
                <div className="weekly-summary-stat"><span>달성한 날</span><strong>{summary.achievementDayCount}<small>일</small></strong></div>
            </div>

            <div className="weekly-summary-rate-heading">
                <h3>통합 달성률</h3>
                {hasTasks ? (
                    <button type="button" className="weekly-summary-toggle" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-controls="weekly-summary-goals">
                        <span>{rate == null ? '–' : `${rate}%`}</span>
                        <img src={expanded ? chevronUp : chevronDown} alt="" />
                    </button>
                ) : <span className="weekly-summary-no-rate">–</span>}
            </div>
            <div className="weekly-summary-track" role="progressbar" aria-label="통합 달성률" aria-valuemin={0} aria-valuemax={100} aria-valuenow={rate ?? 0}>
                <div className="weekly-summary-fill" style={{ width: `${Math.max(0, Math.min(100, rate ?? 0))}%` }} />
            </div>

            {!hasTasks ? (
                <div className="weekly-summary-empty">
                    <strong>{title}에 예정된 태스크가 없습니다</strong>
                    <p>태스크를 생성하면 목표별 달성률을 확인할 수 있습니다</p>
                    <button type="button" onClick={onCreateTask}>태스크 생성하러 가기</button>
                </div>
            ) : (
                <>
                    {!expanded && <p className="weekly-summary-hint">눌러서 목표별 달성률 보기</p>}
                    {hasComparison && (
                        <div className="weekly-summary-comparison">
                            <span>지난주 대비</span>
                            {summary.achievementRateDifference != null && <span className="weekly-summary-comparison-chip">달성률 {formatDifference(summary.achievementRateDifference, '%p')}</span>}
                            {summary.completedTaskCountDifference != null && <span className="weekly-summary-comparison-chip">완료 {formatDifference(summary.completedTaskCountDifference, '개')}</span>}
                        </div>
                    )}
                    <div className={`weekly-summary-goals-panel${expanded ? ' expanded' : ''}`} id="weekly-summary-goals" aria-hidden={!expanded}>
                        <div className="weekly-summary-goals-clip">
                            <div className="weekly-summary-goals">
                            <h3>목표별 달성률</h3>
                            {(summary.goals ?? []).map((goal) => {
                                const category = CATEGORIES.find((item) => item.value === goal.category);
                                const color = goalColors.get(goal.goalId) ?? '#9461ff';
                                const goalRate = goal.achievementRate;
                                return (
                                    <div className="weekly-summary-goal" key={goal.goalId} style={{ '--goal-color': color }}>
                                        <div className="weekly-summary-goal-heading">
                                            {category && <CategoryChip category={category} />}
                                            <strong className="weekly-summary-goal-name">{goal.goalName}</strong>
                                            {goal.studyLinked && <span className="weekly-summary-linked"><img src={linkIcon} alt="" />스터디 연동</span>}
                                        </div>
                                        <div className="weekly-summary-goal-details">
                                            <strong>{goalRate == null ? '–' : `${goalRate}%`}</strong>
                                            {goal.achievementRateDifference != null && <span className="weekly-summary-goal-difference">{formatDifference(goal.achievementRateDifference, '%p')}</span>}
                                            <span className="weekly-summary-goal-count">태스크 {goal.plannedTaskCount}개 중 <b>{goal.completedTaskCount}개</b> 완료</span>
                                        </div>
                                        <div className="weekly-summary-track" role="progressbar" aria-label={`${goal.goalName} 달성률`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={goalRate ?? 0}>
                                            <div className="weekly-summary-goal-fill" style={{ width: `${Math.max(0, Math.min(100, goalRate ?? 0))}%` }} />
                                        </div>
                                    </div>
                                );
                            })}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}

export default WeeklySummaryCard;
