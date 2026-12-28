import { useState } from 'react';

import { CATEGORIES } from '../../categories';
import '../CategoryChip.css';
import './GoalAchievementTrendChart.css';

const CHART_LEFT = 50;
const CHART_RIGHT = 350;
const CHART_TOP = 18;
const CHART_BOTTOM = 178;
const MARKERS = ['square', 'diamond', 'circle'];

function getWeekLabel(weekStart) {
    const [year, month, day] = weekStart.split('-').map(Number);
    const thursday = new Date(year, month - 1, day + 3);
    return `${thursday.getMonth() + 1}월 ${Math.ceil(thursday.getDate() / 7)}주`;
}

function Marker({ shape, x, y, color, hollow = false }) {
    const fill = hollow ? '#fff' : color;
    const shared = { fill, stroke: color, strokeWidth: 2 };
    if (shape === 'square') return <rect x={x - 4} y={y - 4} width="8" height="8" {...shared} />;
    if (shape === 'diamond') return <polygon points={`${x},${y - 5} ${x + 5},${y} ${x},${y + 5} ${x - 5},${y}`} {...shared} />;
    return <circle cx={x} cy={y} r="4" {...shared} />;
}

function GoalAchievementTrendChart({ trend, goalColors }) {
    const [selectedCategory, setSelectedCategory] = useState('ALL');
    const availableCategories = CATEGORIES.filter((category) => trend.goals.some((goal) => goal.category === category.value));
    const activeCategory = selectedCategory === 'ALL' || availableCategories.some((category) => category.value === selectedCategory)
        ? selectedCategory : 'ALL';
    const goals = trend.goals.map((goal, index) => ({ ...goal, marker: MARKERS[index % MARKERS.length] }));
    const visibleGoals = goals.filter((goal) => activeCategory === 'ALL' || goal.category === activeCategory);
    const weeks = trend.weeks;
    const xFor = (index) => weeks.length <= 1 ? CHART_LEFT : CHART_LEFT + index * (CHART_RIGHT - CHART_LEFT) / (weeks.length - 1);
    const yFor = (rate) => CHART_BOTTOM - Math.max(0, Math.min(100, rate)) / 100 * (CHART_BOTTOM - CHART_TOP);

    return (
        <section className="goal-trend" aria-labelledby="goal-trend-title">
            <h2 id="goal-trend-title">주차별 목표 달성률</h2>
            <div className="goal-trend-card">
                <div className="goal-trend-filters" aria-label="목표 카테고리 필터">
                    <button type="button" className={`goal-trend-filter${activeCategory === 'ALL' ? ' selected' : ''}`} aria-pressed={activeCategory === 'ALL'} onClick={() => setSelectedCategory('ALL')}>전체</button>
                    {availableCategories.map((category) => (
                        <button key={category.value} type="button" className={`goal-trend-filter${activeCategory === category.value ? ' selected' : ''}`} aria-pressed={activeCategory === category.value} onClick={() => setSelectedCategory(category.value)}>{category.label}</button>
                    ))}
                </div>

                <svg className="goal-trend-chart" viewBox="0 0 375 220" role="img" aria-labelledby="goal-trend-chart-title">
                    <title id="goal-trend-chart-title">최근 4주 목표별 달성률</title>
                    {[100, 50, 0].map((rate) => (
                        <g key={rate}>
                            <line x1={CHART_LEFT} x2={CHART_RIGHT} y1={yFor(rate)} y2={yFor(rate)} className="goal-trend-grid-line" />
                            <text x={CHART_LEFT - 10} y={yFor(rate) + 4} textAnchor="end" className="goal-trend-axis-label">{rate}%</text>
                        </g>
                    ))}
                    {weeks.map((week, index) => (
                        <text key={week.weekStart} x={xFor(index)} y="207" textAnchor="middle" className="goal-trend-axis-label">{getWeekLabel(week.weekStart)}</text>
                    ))}
                    {visibleGoals.map((goal) => {
                        const color = goalColors.get(goal.goalId) ?? '#9461ff';
                        const points = weeks.map((week, index) => {
                            const data = goal.points.find((point) => point.weekStart === week.weekStart);
                            return data?.achievementRate == null ? null : { x: xFor(index), y: yFor(data.achievementRate), current: week.current, weekStart: week.weekStart };
                        });
                        return (
                            <g key={goal.goalId}>
                                {points.map((point, index) => {
                                    const previous = points[index - 1];
                                    if (!point || !previous) return null;
                                    return <line key={point.weekStart} x1={previous.x} y1={previous.y} x2={point.x} y2={point.y} stroke={color} strokeWidth="1.5" strokeDasharray={point.current ? '4 3' : undefined} />;
                                })}
                                {points.filter(Boolean).map((point) => <Marker key={point.weekStart} shape={goal.marker} x={point.x} y={point.y} color={color} hollow={point.current} />)}
                            </g>
                        );
                    })}
                </svg>

                <ul className="goal-trend-legend" aria-label="목표별 주차 달성률">
                    {visibleGoals.map((goal) => {
                        const color = goalColors.get(goal.goalId) ?? '#9461ff';
                        const values = weeks.map((week) => {
                            const point = goal.points.find((item) => item.weekStart === week.weekStart);
                            return `${getWeekLabel(week.weekStart)} ${point?.achievementRate == null ? '목표 생성 전' : `${point.achievementRate}%`}`;
                        }).join(', ');
                        return (
                            <li key={goal.goalId} aria-label={`${goal.goalName}: ${values}`}>
                                <svg viewBox="0 0 14 14" aria-hidden="true"><Marker shape={goal.marker} x={7} y={7} color={color} /></svg>
                                <span>{goal.goalName}</span>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
}

export default GoalAchievementTrendChart;
