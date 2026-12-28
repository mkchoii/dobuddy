import BestWeekBanner from './BestWeekBanner';
import vectorLeftIcon from '../../assets/icons/vector-left.svg';
import vectorRightIcon from '../../assets/icons/vector.svg';

import './AchievementCalendar.css';

const DAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'];
const STATUS_LABELS = {
    NONE: '예정 태스크 없음',
    NOT_ACHIEVED: '미달성',
    PARTIAL: '일부 달성',
    COMPLETED: '전부 달성',
    FUTURE: '미래 주',
};

function shiftMonth(value, offset) {
    const [year, month] = value.split('-').map(Number);
    const date = new Date(year, month - 1 + offset, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function getCalendarWeeks(month, reportedWeeks) {
    const [year, monthNumber] = month.split('-').map(Number);
    const first = new Date(Date.UTC(year, monthNumber - 1, 1));
    const last = new Date(Date.UTC(year, monthNumber, 0));
    first.setUTCDate(first.getUTCDate() - (first.getUTCDay() + 6) % 7);
    const weeksByStart = new Map(reportedWeeks.map((week) => [week.weekStart, week]));
    const weeks = [];

    for (const date = first; date <= last; date.setUTCDate(date.getUTCDate() + 7)) {
        const weekStart = date.toISOString().slice(0, 10);
        const existingWeek = weeksByStart.get(weekStart);
        if (existingWeek) {
            weeks.push(existingWeek);
            continue;
        }

        const days = Array.from({ length: 7 }, (_, offset) => {
            const day = new Date(date);
            day.setUTCDate(day.getUTCDate() + offset);
            return { date: day.toISOString().slice(0, 10), status: 'FUTURE', today: false };
        });
        weeks.push({ weekStart, days, achievementRate: null, bestWeek: false });
    }

    return weeks;
}

function AchievementCalendar({ calendar, onSelectMonth, isLoading }) {
    const [year, month] = calendar.month.split('-').map(Number);
    const weeks = getCalendarWeeks(calendar.month, calendar.weeks);

    return (
        <section className="achievement-calendar" aria-labelledby="achievement-calendar-title">
            <h2 id="achievement-calendar-title">달성 달력</h2>
            <div className="achievement-calendar-card">
                <BestWeekBanner bestWeek={calendar.bestWeek} minMonth={calendar.minMonth} maxMonth={calendar.maxMonth} onSelectMonth={onSelectMonth} isLoading={isLoading} />

                <div className="achievement-calendar-heading">
                    <button type="button" onClick={() => onSelectMonth(shiftMonth(calendar.month, -1))} disabled={!calendar.canMovePrevious || isLoading} aria-label="이전 달">
                        <img src={vectorLeftIcon} alt="" />
                    </button>
                    <h3>{year}년 {month}월</h3>
                    <button type="button" onClick={() => onSelectMonth(shiftMonth(calendar.month, 1))} disabled={!calendar.canMoveNext || isLoading} aria-label="다음 달">
                        <img src={vectorRightIcon} alt="" />
                    </button>
                </div>

                <div className="achievement-calendar-grid" role="table" aria-label={`${year}년 ${month}월 달성 달력`}>
                    <div className="achievement-calendar-row achievement-calendar-labels" role="row">
                        {DAY_LABELS.map((day) => <span key={day} role="columnheader">{day}</span>)}
                        <span role="columnheader">주 달성률</span>
                    </div>
                    {weeks.map((week) => (
                        <div className={`achievement-calendar-row${week.bestWeek ? ' best-week' : ''}`} role="row" key={week.weekStart}>
                            {week.days.map((day) => (
                                <span className="achievement-calendar-cell" role="cell" key={day.date}>
                                    <span
                                        className={`achievement-calendar-date achievement-calendar-date-${day.status.toLowerCase()}${day.today ? ' today' : ''}`}
                                        aria-label={`${day.date} ${STATUS_LABELS[day.status] ?? ''}${day.today ? ', 오늘' : ''}`}
                                    >
                                        {Number(day.date.slice(-2))}
                                    </span>
                                </span>
                            ))}
                            <span className="achievement-calendar-rate" role="cell">
                                {week.bestWeek && <span className="achievement-calendar-star" aria-label="베스트 주">★ </span>}
                                {week.achievementRate == null ? '–' : `${week.achievementRate}%`}
                            </span>
                        </div>
                    ))}
                </div>

                <div className="achievement-calendar-legend" aria-label="달력 범례">
                    <span><i className="achievement-calendar-legend-empty" />미달성</span>
                    <span><i className="achievement-calendar-legend-partial" />일부</span>
                    <span><i className="achievement-calendar-legend-completed" />전부</span>
                    <span className="achievement-calendar-legend-best"><b>★</b> 베스트 주</span>
                </div>
            </div>
        </section>
    );
}

export default AchievementCalendar;
