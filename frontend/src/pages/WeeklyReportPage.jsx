import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { getWeeklyReport } from '../api/reportApi';
import { getGoalColors } from '../categories';
import Button from '../components/common/Button';
import WeekNavigator from '../components/common/WeekNavigator';
import WeeklySummaryCard from '../components/report/WeeklySummaryCard';
import GoalDistributionChart from '../components/report/GoalDistributionChart';
import WeekdayAchievementChart from '../components/report/WeekdayAchievementChart';
import AchievementCalendar from '../components/report/AchievementCalendar';
import GoalAchievementTrendChart from '../components/report/GoalAchievementTrendChart';
import { handleApiError } from '../handleApiError';
import backIcon from '../assets/icons/vector-left.svg';
import foxImage from '../assets/profile/fox.svg';

import './WeeklyReportPage.css';

const DAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'];

function formatMonthDay(date) {
    const [, month, day] = date.split('-').map(Number);
    return `${month}/${day}`;
}

function addWeeks(date, offset) {
    const [year, month, day] = date.split('-').map(Number);
    const result = new Date(year, month - 1, day + offset * 7);
    return `${result.getFullYear()}-${String(result.getMonth() + 1).padStart(2, '0')}-${String(result.getDate()).padStart(2, '0')}`;
}

function getWeekLabel(weekStart) {
    const [year, month, day] = weekStart.split('-').map(Number);
    const thursday = new Date(year, month - 1, day + 3);
    return `${thursday.getMonth() + 1}월 ${Math.ceil(thursday.getDate() / 7)}주차`;
}

function WeeklyReportPage() {
    const navigate = useNavigate();
    const [report, setReport] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [request, setRequest] = useState(null);
    const [isChangingReport, setIsChangingReport] = useState(false);

    useEffect(() => {
        let cancelled = false;

        const loadReport = async () => {
            try {
                const data = await getWeeklyReport(request?.weekStart, request?.month);
                if (!cancelled) {
                    setReport(data);
                    setError('');
                }
            } catch (err) {
                if (!cancelled && !handleApiError(err)) setError(err.message);
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                    setIsChangingReport(false);
                }
            }
        };

        loadReport();
        return () => { cancelled = true; };
    }, [request]);

    const goToDashboard = () => navigate('/dashboard');
    const availableReport = report?.status === 'AVAILABLE' ? report.report : null;
    const selectedWeek = availableReport?.selectedWeek;
    const goalColors = getGoalColors(availableReport?.weeklySummary?.goals ?? []);
    const moveWeek = (offset) => {
        if (!selectedWeek || isChangingReport) return;
        setIsChangingReport(true);
        setRequest({ weekStart: addWeeks(selectedWeek.weekStart, offset), month: availableReport.calendar?.month });
    };
    const selectMonth = (month) => {
        if (!selectedWeek || isChangingReport) return;
        setIsChangingReport(true);
        setRequest({ weekStart: selectedWeek.weekStart, month });
    };

    return (
        <div className="weekly-report-page">
            <div className="weekly-report-container">
                <header className="weekly-report-header">
                    <button type="button" className="weekly-report-back" onClick={goToDashboard} aria-label="개인 대시보드로 돌아가기">
                        <img src={backIcon} alt="" />
                    </button>
                    <h1>주간 리포트</h1>
                </header>

                <main className={`weekly-report-content${availableReport ? ' weekly-report-content-available' : ''}`}>
                    {isLoading ? (
                        <p className="weekly-report-message">주간 리포트를 불러오는 중입니다.</p>
                    ) : error && !report ? (
                        <p className="weekly-report-message" role="alert">{error}</p>
                    ) : report?.status === 'LOCKED' && report.currentWeek ? (
                        <div className="weekly-report-locked">
                            <img className="weekly-report-fox" src={foxImage} alt="" />
                            <h2>일주일 기록이 쌓이면 확인할 수 있어요</h2>
                            <p className="weekly-report-description">
                                이번 주 일요일까지 기록하면<br />다음 주 월요일에 첫 리포트가 열려요
                            </p>

                            <section className="weekly-report-week" aria-label="이번 주 달성 기록">
                                <p className="weekly-report-week-title">
                                    이번 주 ({formatMonthDay(report.currentWeek.weekStart)} - {formatMonthDay(report.currentWeek.weekEnd)})
                                </p>
                                <ul className="weekly-report-days">
                                    {report.currentWeek.days.map((day, index) => (
                                        <li key={day.date} className="weekly-report-day">
                                            <span className="weekly-report-day-label">{DAY_LABELS[index]}</span>
                                            <span className={`weekly-report-day-date weekly-report-day-${day.status.toLowerCase()}`}>
                                                {Number(day.date.slice(-2))}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                                <p className="weekly-report-first-date">
                                    첫 리포트는 <strong>{Number(report.firstReportDate.slice(5, 7))}월 {Number(report.firstReportDate.slice(8, 10))}일</strong>에 열려요
                                </p>
                            </section>
                        </div>
                    ) : availableReport?.selectedWeek && availableReport.weeklySummary ? (
                        <div className="weekly-report-available">
                            <div className="weekly-report-selector">
                                <WeekNavigator
                                    label={getWeekLabel(selectedWeek.weekStart)}
                                    onPrevious={() => moveWeek(-1)}
                                    onNext={() => moveWeek(1)}
                                    canMovePrevious={selectedWeek.canMovePrevious && !isChangingReport}
                                    canMoveNext={selectedWeek.canMoveNext && !isChangingReport}
                                />
                                <p>{formatMonthDay(selectedWeek.weekStart)} (월) - {formatMonthDay(selectedWeek.weekEnd)} (일)</p>
                            </div>
                            {error && <p className="weekly-report-message" role="alert">{error}</p>}
                            <WeeklySummaryCard
                                summary={availableReport.weeklySummary}
                                title={selectedWeek.canMoveNext ? getWeekLabel(selectedWeek.weekStart) : '이번 주'}
                                onCreateTask={goToDashboard}
                                goalColors={goalColors}
                            />
                            {availableReport.goalDistribution && (
                                <GoalDistributionChart
                                    distribution={availableReport.goalDistribution}
                                    goalColors={goalColors}
                                />
                            )}
                            {availableReport.weekdayAchievement && (
                                <WeekdayAchievementChart achievement={availableReport.weekdayAchievement} />
                            )}
                            {availableReport.calendar && (
                                <AchievementCalendar calendar={availableReport.calendar} onSelectMonth={selectMonth} isLoading={isChangingReport} />
                            )}
                            {availableReport.goalTrend && (
                                <GoalAchievementTrendChart trend={availableReport.goalTrend} goalColors={goalColors} />
                            )}
                        </div>
                    ) : (
                        <p className="weekly-report-message">주간 리포트는 준비 중입니다.</p>
                    )}
                </main>

                {!availableReport && (
                    <div className="weekly-report-footer">
                        <Button onClick={goToDashboard}>개인 대시보드로 돌아가기</Button>
                    </div>
                )}
            </div>
        </div>
    );
}

export default WeeklyReportPage;
