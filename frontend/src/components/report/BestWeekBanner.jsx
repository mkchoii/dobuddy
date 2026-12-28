import './BestWeekBanner.css';

function getBestWeekMonth(weekStart, minMonth, maxMonth) {
    const [year, month, day] = weekStart.split('-').map(Number);
    const thursday = new Date(year, month - 1, day + 3);
    const preferred = `${thursday.getFullYear()}-${String(thursday.getMonth() + 1).padStart(2, '0')}`;
    if (preferred < minMonth) return minMonth;
    if (preferred > maxMonth) return maxMonth;
    return preferred;
}

function formatWeek(weekStart, weekEnd) {
    const [year, month, day] = weekStart.split('-').map(Number);
    const [, endMonth, endDay] = weekEnd.split('-').map(Number);
    const thursday = new Date(year, month - 1, day + 3);
    const label = `${thursday.getMonth() + 1}월 ${Math.ceil(thursday.getDate() / 7)}주차`;
    return `${label} (${month}/${day} - ${endMonth}/${endDay})`;
}

function BestWeekBanner({ bestWeek, minMonth, maxMonth, onSelectMonth, isLoading }) {
    if (!bestWeek) return null;
    const targetMonth = getBestWeekMonth(bestWeek.weekStart, minMonth, maxMonth);
    const displayMonth = Number(targetMonth.slice(5, 7));

    return (
        <div className="best-week-banner">
            <div className="best-week-info">
                <span className="best-week-icon" aria-hidden="true">★</span>
                <div className="best-week-details">
                    <span className="best-week-caption">나의 베스트 주</span>
                    <strong>{formatWeek(bestWeek.weekStart, bestWeek.weekEnd)}</strong>
                    <p>완료 <b>{bestWeek.completedTaskCount}개</b> · 달성률 <b>{bestWeek.achievementRate == null ? '–' : `${bestWeek.achievementRate}%`}</b> · 달성한 날 <b>{bestWeek.achievementDayCount}일</b></p>
                </div>
            </div>
            {!bestWeek.visibleInMonth && (
                <button type="button" className="best-week-move" onClick={() => onSelectMonth(targetMonth)} disabled={isLoading}>
                    달력에서 베스트 주 보기 ({displayMonth}월)
                </button>
            )}
        </div>
    );
}

export default BestWeekBanner;
