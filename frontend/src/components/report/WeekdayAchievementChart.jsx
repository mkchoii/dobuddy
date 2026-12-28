import './WeekdayAchievementChart.css';

const DAY_LABELS = {
    MONDAY: '월',
    TUESDAY: '화',
    WEDNESDAY: '수',
    THURSDAY: '목',
    FRIDAY: '금',
    SATURDAY: '토',
    SUNDAY: '일',
};

function formatDifference(value) {
    if (value == null || value === 0) return '–';
    return `${value > 0 ? '▲' : '▼'} ${Math.abs(value)}개`;
}

function WeekdayAchievementChart({ achievement }) {
    const { days, mostAchievedDay, completedTaskCountDifference } = achievement;
    const maxCount = Math.max(1, ...days.flatMap((day) => [
        day.completedTaskCount,
        day.previousWeekCompletedTaskCount ?? 0,
    ]));
    const hasPreviousData = days.some((day) => day.previousWeekCompletedTaskCount != null);

    return (
        <section className="weekday-achievement" aria-labelledby="weekday-achievement-title">
            <h2 id="weekday-achievement-title">요일별 달성</h2>
            <div className="weekday-achievement-card">
                <div className="weekday-achievement-summary">
                    <div>
                        <span>가장 많이 달성한 요일</span>
                        <strong>{DAY_LABELS[mostAchievedDay.dayOfWeek]}요일 · {mostAchievedDay.completedTaskCount}개</strong>
                    </div>
                    <div className="weekday-achievement-difference">
                        <span>지난주 대비 완료</span>
                        <strong>{formatDifference(completedTaskCountDifference)}</strong>
                    </div>
                </div>

                <ul className="weekday-achievement-chart" aria-label="요일별 완료 태스크 수">
                    {days.map((day) => {
                        const highlighted = day.dayOfWeek === mostAchievedDay.dayOfWeek;
                        const currentHeight = day.completedTaskCount / maxCount * 100;
                        const previousHeight = day.previousWeekCompletedTaskCount == null
                            ? null : day.previousWeekCompletedTaskCount / maxCount * 100;
                        const previousDescription = day.previousWeekCompletedTaskCount == null
                            ? '지난주 기록 없음' : `지난주 ${day.previousWeekCompletedTaskCount}개`;

                        return (
                            <li className="weekday-achievement-column" key={day.dayOfWeek} aria-label={`${DAY_LABELS[day.dayOfWeek]}요일 이번 주 ${day.completedTaskCount}개, ${previousDescription}`}>
                                <div className="weekday-achievement-plot" aria-hidden="true">
                                    <div
                                        className={`weekday-achievement-bar${highlighted ? ' highlighted' : ''}`}
                                        style={{ height: `${currentHeight}%` }}
                                    >
                                        <span className="weekday-achievement-value">{day.completedTaskCount}</span>
                                    </div>
                                    {previousHeight != null && (
                                        <span className="weekday-achievement-previous" style={{ bottom: `${previousHeight}%` }} />
                                    )}
                                </div>
                                <span className="weekday-achievement-day" aria-hidden="true">{DAY_LABELS[day.dayOfWeek]}</span>
                            </li>
                        );
                    })}
                </ul>

                <div className="weekday-achievement-legend" aria-hidden="true">
                    <span><i className="weekday-achievement-legend-current" />이번 주</span>
                    {hasPreviousData && <span><i className="weekday-achievement-legend-previous" />지난주</span>}
                </div>
            </div>
        </section>
    );
}

export default WeekdayAchievementChart;
