import '../CategoryChip.css';
import './GoalDistributionChart.css';

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function GoalDistributionChart({ distribution, goalColors }) {
    const total = distribution.totalCompletedTaskCount;
    const items = distribution.goals.map((goal, index) => {
        const length = total > 0 ? CIRCUMFERENCE * goal.completedTaskCount / total : 0;
        const previousCount = distribution.goals.slice(0, index)
                .reduce((sum, item) => sum + item.completedTaskCount, 0);
        return {
            ...goal,
            length,
            offset: total > 0 ? CIRCUMFERENCE * previousCount / total : 0,
            color: goalColors.get(goal.goalId) ?? '#9461ff',
        };
    });
    const segments = items.filter((item) => item.length > 0);

    return (
        <section className="goal-distribution" aria-labelledby="goal-distribution-title">
            <h2 id="goal-distribution-title">목표별 달성 비중</h2>
            <div className="goal-distribution-card">
                <div className="goal-distribution-chart">
                    <svg viewBox="0 0 100 100" role="img" aria-label={`목표별 완료 태스크 총 ${total}개`}>
                        <circle cx="50" cy="50" r={RADIUS} className="goal-distribution-track" />
                        {segments.map((item) => (
                            <circle
                                key={item.goalId}
                                cx="50"
                                cy="50"
                                r={RADIUS}
                                className="goal-distribution-segment"
                                stroke={item.color}
                                strokeDasharray={`${item.length} ${CIRCUMFERENCE}`}
                                strokeDashoffset={-item.offset}
                                transform="rotate(180 50 50)"
                            />
                        ))}
                        {segments.length > 1 && segments.map((item) => {
                            const angle = Math.PI + item.offset / RADIUS;
                            return (
                                <line
                                    key={`separator-${item.goalId}`}
                                    x1={50 + (RADIUS - 8) * Math.cos(angle)}
                                    y1={50 + (RADIUS - 8) * Math.sin(angle)}
                                    x2={50 + (RADIUS + 8) * Math.cos(angle)}
                                    y2={50 + (RADIUS + 8) * Math.sin(angle)}
                                    stroke="#fff"
                                    strokeWidth="0.8"
                                    aria-hidden="true"
                                />
                            );
                        })}
                    </svg>
                    <div className="goal-distribution-center" aria-hidden="true">
                        <span>완료</span>
                        <strong>{total}개</strong>
                    </div>
                </div>
                <ul className="goal-distribution-legend" aria-label="목표별 완료 비중">
                    {items.map((item) => (
                        <li key={item.goalId}>
                            <span className="goal-distribution-dot" style={{ backgroundColor: item.color }} aria-hidden="true" />
                            <span className="goal-distribution-name">{item.goalName}</span>
                            <span className="goal-distribution-percent">{item.percentage}%</span>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

export default GoalDistributionChart;
