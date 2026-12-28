package com.dobuddy.report;

import com.dobuddy.BusinessException;
import com.dobuddy.analytics.WeeklySnapshotService;
import com.dobuddy.goal.Goal;
import com.dobuddy.goal.GoalRepository;
import com.dobuddy.report.dto.ReportData;
import com.dobuddy.report.dto.WeeklyReportResponse;
import com.dobuddy.study.StudyMemberGoalRepository;
import com.dobuddy.task.TaskRepository;
import com.dobuddy.user.User;
import com.dobuddy.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.ArrayList;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
public class WeeklyReportService {
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    private static final YearMonth LAST_REPORT_MONTH = YearMonth.of(2027, 3);

    private final UserRepository userRepository;
    private final TaskRepository taskRepository;
    private final GoalRepository goalRepository;
    private final StudyMemberGoalRepository studyMemberGoalRepository;
    private final WeeklySnapshotService snapshotService;
    private final JdbcTemplate jdbcTemplate;

    public WeeklyReportResponse getWeeklyReport(Integer userId, LocalDate requestedWeekStart, YearMonth requestedMonth) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "사용자를 찾을 수 없습니다."));

        LocalDateTime now = LocalDateTime.now(SEOUL);
        LocalDate today = now.toLocalDate();
        LocalDate signupWeekStart = user.getCreatedAt().toLocalDate()
                .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate firstReportDate = signupWeekStart.plusWeeks(1);

        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        if (!today.isBefore(firstReportDate)) {
            return getAvailableReport(userId, requestedWeekStart, requestedMonth,
                    user.getCreatedAt().toLocalDate(), signupWeekStart, weekStart, now);
        }

        LocalDate weekEnd = weekStart.plusDays(6);
        Set<LocalDate> achievedDates = taskRepository.findCompletionTimes(
                        userId, weekStart.atStartOfDay(), weekEnd.plusDays(1).atStartOfDay())
                .stream()
                .map(completedAt -> completedAt.toLocalDate())
                .collect(Collectors.toSet());

        List<WeeklyReportResponse.Day> days = IntStream.range(0, 7)
                .mapToObj(offset -> {
                    LocalDate date = weekStart.plusDays(offset);
                    String status = date.isAfter(today) ? "UPCOMING"
                            : achievedDates.contains(date) ? "ACHIEVED" : "NO_RECORD";
                    return new WeeklyReportResponse.Day(date, status);
                })
                .toList();

        return new WeeklyReportResponse("LOCKED", firstReportDate,
                new WeeklyReportResponse.CurrentWeek(weekStart, weekEnd, days), null);
    }

    private WeeklyReportResponse getAvailableReport(Integer userId, LocalDate requestedWeekStart,
                                                     YearMonth requestedMonth, LocalDate signupDate,
                                                     LocalDate firstWeekStart, LocalDate currentWeekStart,
                                                     LocalDateTime now) {
        LocalDate selectedWeekStart = requestedWeekStart == null ? currentWeekStart : requestedWeekStart;
        if (selectedWeekStart.getDayOfWeek() != DayOfWeek.MONDAY
                || selectedWeekStart.isBefore(firstWeekStart)
                || selectedWeekStart.isAfter(currentWeekStart)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "조회할 수 없는 주차입니다.");
        }

        // 스냅샷이 없으면 마감된 주를 빈 주로 취급하지 않는다.
        if (!snapshotService.isSnapshotSaved(currentWeekStart.minusWeeks(1))) {
            throw new BusinessException(HttpStatus.SERVICE_UNAVAILABLE, "주간 리포트 집계가 아직 완료되지 않았습니다.");
        }

        Map<LocalDate, WeekCounts> weekCache = loadClosedWeeks(userId, firstWeekStart, currentWeekStart);
        WeekCounts selected = getCachedWeekCounts(weekCache, userId, selectedWeekStart, currentWeekStart);
        LocalDate previousWeekStart = selectedWeekStart.minusWeeks(1);
        WeekCounts previous = !previousWeekStart.isBefore(firstWeekStart)
                && snapshotService.isSnapshotSaved(previousWeekStart)
                ? getCachedWeekCounts(weekCache, userId, previousWeekStart, currentWeekStart) : null;

        List<Goal> currentGoals = goalRepository.findAllByUserIdOrderByCreatedAtAsc(userId);
        List<ReportData.GoalSummary> goals = currentGoals.stream()
                .map(goal -> toGoalSummary(goal, selected, previous))
                .toList();
        Integer rate = calculateRate(selected.tasks().size(), selected.completedCount());
        Integer previousRate = previous == null ? null
                : calculateRate(previous.tasks().size(), previous.completedCount());
        ReportData.WeeklySummary summary = new ReportData.WeeklySummary(
                selected.tasks().size(), selected.completedCount(), selected.achievementDays(), rate,
                rate == null || previousRate == null ? null : rate - previousRate,
                previous == null || previous.tasks().isEmpty()
                        ? null : selected.completedCount() - previous.completedCount(), goals);
        ReportData.GoalDistribution goalDistribution = buildGoalDistribution(goals);
        ReportData.WeekdayAchievement weekdayAchievement = buildWeekdayAchievement(selected, previous);
        ReportData.Calendar calendar = buildCalendar(userId, requestedMonth, signupDate,
                firstWeekStart, currentWeekStart, now.toLocalDate(), weekCache);
        ReportData.GoalTrend goalTrend = buildGoalTrend(
                userId, currentGoals, firstWeekStart, currentWeekStart, weekCache);

        ReportData.SelectedWeek selectedWeek = new ReportData.SelectedWeek(
                selectedWeekStart, selectedWeekStart.plusDays(6),
                selectedWeekStart.isAfter(firstWeekStart), selectedWeekStart.isBefore(currentWeekStart));
        ReportData report = new ReportData(now, now.toLocalDate(), selectedWeek, summary,
                goalDistribution, weekdayAchievement, calendar, goalTrend);
        return new WeeklyReportResponse("AVAILABLE", null, null, report);
    }

    private ReportData.GoalTrend buildGoalTrend(Integer userId, List<Goal> goals,
                                                 LocalDate firstWeekStart, LocalDate currentWeekStart,
                                                 Map<LocalDate, WeekCounts> weekCache) {
        List<LocalDate> weekStarts = IntStream.rangeClosed(0, 3)
                .mapToObj(offset -> currentWeekStart.minusWeeks(3 - offset))
                .toList();
        List<ReportData.TrendWeek> weeks = weekStarts.stream()
                .map(week -> new ReportData.TrendWeek(week, week.plusDays(6), week.equals(currentWeekStart)))
                .toList();

        List<ReportData.TrendGoal> trendGoals = goals.stream()
                .map(goal -> {
                    List<ReportData.TrendPoint> points = weekStarts.stream()
                            .map(week -> {
                                if (week.isBefore(firstWeekStart)
                                        || !goal.getCreatedAt().isBefore(week.plusWeeks(1).atStartOfDay())) {
                                    return new ReportData.TrendPoint(week, 0, 0, null);
                                }
                                GoalCounts counts = getCachedWeekCounts(weekCache, userId, week, currentWeekStart)
                                        .byGoal().getOrDefault(goal.getId(), new GoalCounts(0, 0));
                                Integer rate = calculateRate(counts.planned(), counts.completed());
                                return new ReportData.TrendPoint(week, counts.planned(), counts.completed(),
                                        rate == null ? 0 : rate);
                            })
                            .toList();
                    return new ReportData.TrendGoal(goal.getId(), goal.getGoalName(), goal.getCategory(), points);
                })
                .toList();
        return new ReportData.GoalTrend(weeks, trendGoals);
    }

    private ReportData.Calendar buildCalendar(Integer userId, YearMonth requestedMonth, LocalDate signupDate,
                                               LocalDate firstWeekStart, LocalDate currentWeekStart,
                                               LocalDate today, Map<LocalDate, WeekCounts> weekCache) {
        YearMonth firstMonth = YearMonth.from(signupDate);
        if (firstMonth.isAfter(LAST_REPORT_MONTH)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "조회할 수 있는 달력 기간이 없습니다.");
        }
        YearMonth month = requestedMonth == null ? YearMonth.from(today) : requestedMonth;
        if (month.isBefore(firstMonth) || month.isAfter(LAST_REPORT_MONTH)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "조회할 수 없는 달입니다.");
        }

        LocalDate bestWeekStart = firstWeekStart;
        WeekCounts best = null;
        for (LocalDate week = firstWeekStart; !week.isAfter(currentWeekStart); week = week.plusWeeks(1)) {
            WeekCounts counts = getCachedWeekCounts(weekCache, userId, week, currentWeekStart);
            if (best == null || isBetterWeek(counts, best)) {
                bestWeekStart = week;
                best = counts;
            }
        }

        boolean bestVisible = !bestWeekStart.isAfter(month.atEndOfMonth())
                && !bestWeekStart.plusDays(6).isBefore(month.atDay(1));
        ReportData.BestWeek bestWeek = new ReportData.BestWeek(bestWeekStart, bestWeekStart.plusDays(6),
                best.completedCount(), calculateRate(best.tasks().size(), best.completedCount()),
                best.achievementDays(), bestVisible);

        LocalDate firstCalendarWeek = month.atDay(1).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate lastCalendarWeek = month.atEndOfMonth().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        List<ReportData.CalendarWeek> weeks = new ArrayList<>();
        for (LocalDate week = firstCalendarWeek;
             !week.isAfter(lastCalendarWeek) && !week.isAfter(currentWeekStart);
             week = week.plusWeeks(1)) {
            WeekCounts counts = week.isBefore(firstWeekStart)
                    ? null : getCachedWeekCounts(weekCache, userId, week, currentWeekStart);
            List<ReportData.CalendarDay> days = new ArrayList<>();
            for (int offset = 0; offset < 7; offset++) {
                LocalDate date = week.plusDays(offset);
                List<ReportTask> dayTasks = counts == null ? List.of() : counts.tasks().stream()
                        .filter(task -> task.taskDate().equals(date)).toList();
                int planned = dayTasks.size();
                int completed = (int) dayTasks.stream().filter(ReportTask::completed).count();
                String status = planned == 0 ? "NONE" : completed == 0 ? "NOT_ACHIEVED"
                        : completed == planned ? "COMPLETED" : "PARTIAL";
                days.add(new ReportData.CalendarDay(date, planned, completed, status, date.equals(today)));
            }
            weeks.add(new ReportData.CalendarWeek(week, week.plusDays(6),
                    counts == null ? null : calculateRate(counts.tasks().size(), counts.completedCount()),
                    week.equals(bestWeekStart), days));
        }
        return new ReportData.Calendar(month, firstMonth, LAST_REPORT_MONTH,
                month.isAfter(firstMonth), month.isBefore(LAST_REPORT_MONTH), bestWeek, weeks);
    }

    private boolean isBetterWeek(WeekCounts candidate, WeekCounts best) {
        if (candidate.completedCount() != best.completedCount()) {
            return candidate.completedCount() > best.completedCount();
        }
        Integer candidateRate = calculateRate(candidate.tasks().size(), candidate.completedCount());
        Integer bestRate = calculateRate(best.tasks().size(), best.completedCount());
        int candidateValue = candidateRate == null ? 0 : candidateRate;
        int bestValue = bestRate == null ? 0 : bestRate;
        // 같은 점수면 시간순으로 나중에 평가하는 주를 선택한다.
        return candidateValue >= bestValue;
    }

    private WeekCounts getCachedWeekCounts(Map<LocalDate, WeekCounts> weekCache, Integer userId,
                                            LocalDate weekStart, LocalDate currentWeekStart) {
        return weekCache.computeIfAbsent(weekStart, week -> getWeekCounts(userId, week, currentWeekStart));
    }

    private Map<LocalDate, WeekCounts> loadClosedWeeks(Integer userId, LocalDate firstWeekStart,
                                                       LocalDate currentWeekStart) {
        Set<LocalDate> savedWeeks = Set.copyOf(jdbcTemplate.queryForList("""
                SELECT week_start FROM weekly_snapshot_runs
                WHERE status = 'SUCCESS' AND week_start >= ? AND week_start < ?
                """, LocalDate.class, firstWeekStart, currentWeekStart));
        for (LocalDate week = firstWeekStart; week.isBefore(currentWeekStart); week = week.plusWeeks(1)) {
            if (!savedWeeks.contains(week)) {
                throw new BusinessException(HttpStatus.SERVICE_UNAVAILABLE, "해당 주의 스냅샷을 확인할 수 없습니다.");
            }
        }

        Map<LocalDate, List<ReportTask>> tasksByWeek = new HashMap<>();
        jdbcTemplate.query("""
                SELECT t.week_start, t.goal_id, t.task_date,
                       COALESCE(last_log.action = 'complete', false) AS completed
                FROM weekly_snapshot_tasks t
                JOIN weekly_snapshot_goals g ON g.week_start = t.week_start AND g.goal_id = t.goal_id
                LEFT JOIN LATERAL (
                    SELECT l.action FROM task_completion_log l
                    WHERE l.user_id = ? AND l.task_id = t.task_id
                      AND l.occurred_at < t.week_start + INTERVAL '7 days'
                    ORDER BY l.occurred_at DESC, l.id DESC LIMIT 1
                ) last_log ON true
                WHERE g.user_id = ? AND t.week_start >= ? AND t.week_start < ?
                  AND t.task_date >= t.week_start AND t.task_date < t.week_start + INTERVAL '7 days'
                """, rs -> {
            LocalDate week = rs.getDate("week_start").toLocalDate();
            tasksByWeek.computeIfAbsent(week, ignored -> new ArrayList<>()).add(
                    new ReportTask(rs.getInt("goal_id"), rs.getDate("task_date").toLocalDate(),
                            rs.getBoolean("completed")));
        }, userId, userId, firstWeekStart, currentWeekStart);

        Map<LocalDate, List<LocalDateTime>> completionsByWeek = new HashMap<>();
        jdbcTemplate.query("""
                SELECT occurred_at FROM (
                    SELECT action, occurred_at,
                           LEAD(occurred_at) OVER (PARTITION BY task_id ORDER BY occurred_at, id) AS next_at
                    FROM task_completion_log
                    WHERE user_id = ? AND occurred_at < ?
                ) logs
                WHERE action = 'complete' AND occurred_at >= ?
                  AND (next_at IS NULL OR next_at >= date_trunc('week', occurred_at) + INTERVAL '7 days')
                """, rs -> {
            LocalDateTime completedAt = rs.getTimestamp("occurred_at").toLocalDateTime();
            LocalDate week = completedAt.toLocalDate().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            completionsByWeek.computeIfAbsent(week, ignored -> new ArrayList<>()).add(completedAt);
        }, userId, currentWeekStart.atStartOfDay(), firstWeekStart.atStartOfDay());

        Map<LocalDate, WeekCounts> weeks = new HashMap<>();
        for (LocalDate week = firstWeekStart; week.isBefore(currentWeekStart); week = week.plusWeeks(1)) {
            weeks.put(week, makeWeekCounts(tasksByWeek.getOrDefault(week, List.of()),
                    completionsByWeek.getOrDefault(week, List.of())));
        }
        return weeks;
    }

    private ReportData.WeekdayAchievement buildWeekdayAchievement(WeekCounts selected, WeekCounts previous) {
        Map<DayOfWeek, Long> currentCounts = countByWeekday(selected.completionTimes());
        boolean hasPreviousData = previous != null
                && (!previous.tasks().isEmpty() || !previous.completionTimes().isEmpty());
        Map<DayOfWeek, Long> previousCounts = hasPreviousData
                ? countByWeekday(previous.completionTimes()) : Map.of();

        List<ReportData.WeekdayCount> days = IntStream.range(0, 7)
                .mapToObj(offset -> {
                    DayOfWeek day = DayOfWeek.of(offset + 1);
                    int count = Math.toIntExact(currentCounts.getOrDefault(day, 0L));
                    Integer previousCount = hasPreviousData
                            ? Math.toIntExact(previousCounts.getOrDefault(day, 0L)) : null;
                    return new ReportData.WeekdayCount(day, count, previousCount);
                })
                .toList();

        ReportData.WeekdayCount mostAchieved = days.get(0);
        for (ReportData.WeekdayCount day : days) {
            if (day.getCompletedTaskCount() > mostAchieved.getCompletedTaskCount()) {
                mostAchieved = day;
            }
        }
        Integer difference = hasPreviousData
                ? selected.completionTimes().size() - previous.completionTimes().size() : null;
        return new ReportData.WeekdayAchievement(
                new ReportData.MostAchievedDay(mostAchieved.getDayOfWeek(), mostAchieved.getCompletedTaskCount()),
                difference, days);
    }

    private Map<DayOfWeek, Long> countByWeekday(List<LocalDateTime> completionTimes) {
        return completionTimes.stream().collect(Collectors.groupingBy(
                LocalDateTime::getDayOfWeek, Collectors.counting()));
    }

    private ReportData.GoalDistribution buildGoalDistribution(List<ReportData.GoalSummary> goals) {
        int totalCompleted = goals.stream()
                .mapToInt(ReportData.GoalSummary::getCompletedTaskCount)
                .sum();
        List<ReportData.GoalDistributionItem> items = goals.stream()
                .map(goal -> {
                    int completed = goal.getCompletedTaskCount();
                    int percentage = totalCompleted == 0 ? 0 : (int) ((long) completed * 100 / totalCompleted);
                    return new ReportData.GoalDistributionItem(
                            goal.getGoalId(), goal.getGoalName(), completed, percentage);
                })
                .toList();
        return new ReportData.GoalDistribution(totalCompleted, items);
    }

    private ReportData.GoalSummary toGoalSummary(Goal goal, WeekCounts selected, WeekCounts previous) {
        GoalCounts currentGoal = selected.byGoal().getOrDefault(goal.getId(), new GoalCounts(0, 0));
        GoalCounts previousGoal = previous == null ? null : previous.byGoal().get(goal.getId());
        Integer rate = calculateRate(currentGoal.planned(), currentGoal.completed());
        Integer previousRate = previousGoal == null ? null
                : calculateRate(previousGoal.planned(), previousGoal.completed());
        return new ReportData.GoalSummary(goal.getId(), goal.getGoalName(), goal.getCategory(),
                studyMemberGoalRepository.existsByGoalId(goal.getId()),
                currentGoal.planned(), currentGoal.completed(), rate,
                rate == null || previousRate == null ? null : rate - previousRate);
    }

    private WeekCounts getWeekCounts(Integer userId, LocalDate weekStart, LocalDate currentWeekStart) {
        LocalDate weekEnd = weekStart.plusDays(6);
        List<ReportTask> tasks;
        List<LocalDateTime> completionTimes;
        if (weekStart.equals(currentWeekStart)) {
            tasks = taskRepository.findAllByGoalUserIdAndTaskDateBetween(userId, weekStart, weekEnd)
                    .stream()
                    .map(task -> new ReportTask(task.getGoal().getId(), task.getTaskDate(), task.isCompleted()))
                    .toList();
            completionTimes = taskRepository.findCompletionTimes(
                    userId, weekStart.atStartOfDay(), weekEnd.plusDays(1).atStartOfDay());
        } else {
            if (!snapshotService.isSnapshotSaved(weekStart)) {
                throw new BusinessException(HttpStatus.SERVICE_UNAVAILABLE, "해당 주의 스냅샷을 확인할 수 없습니다.");
            }
            tasks = jdbcTemplate.query("""
                    SELECT t.goal_id, t.task_date, COALESCE(last_log.action = 'complete', false) AS completed
                    FROM weekly_snapshot_tasks t
                    JOIN weekly_snapshot_goals g ON g.week_start = t.week_start AND g.goal_id = t.goal_id
                    LEFT JOIN LATERAL (
                        SELECT l.action
                        FROM task_completion_log l
                        WHERE l.user_id = ? AND l.task_id = t.task_id AND l.occurred_at < ?
                        ORDER BY l.occurred_at DESC, l.id DESC
                        LIMIT 1
                    ) last_log ON true
                    WHERE g.user_id = ? AND t.week_start = ? AND t.task_date >= ? AND t.task_date < ?
                    """, (rs, rowNum) -> new ReportTask(rs.getInt("goal_id"),
                            rs.getDate("task_date").toLocalDate(), rs.getBoolean("completed")),
                    userId, weekEnd.plusDays(1).atStartOfDay(), userId, weekStart, weekStart, weekEnd.plusDays(1));
            completionTimes = jdbcTemplate.query("""
                    SELECT latest.occurred_at
                    FROM (
                        SELECT DISTINCT ON (task_id) task_id, action, occurred_at
                        FROM task_completion_log
                        WHERE user_id = ? AND occurred_at < ?
                        ORDER BY task_id, occurred_at DESC, id DESC
                    ) latest
                    WHERE latest.action = 'complete' AND latest.occurred_at >= ?
                    """, (rs, rowNum) -> rs.getTimestamp("occurred_at").toLocalDateTime(),
                    userId, weekEnd.plusDays(1).atStartOfDay(), weekStart.atStartOfDay());
        }

        return makeWeekCounts(tasks, completionTimes);
    }

    private WeekCounts makeWeekCounts(List<ReportTask> tasks, List<LocalDateTime> completionTimes) {
        Map<Integer, GoalCounts> byGoal = tasks.stream().collect(Collectors.groupingBy(
                ReportTask::goalId,
                Collectors.collectingAndThen(Collectors.toList(), goalTasks -> new GoalCounts(
                        goalTasks.size(), (int) goalTasks.stream().filter(ReportTask::completed).count()))));
        int completedCount = (int) tasks.stream().filter(ReportTask::completed).count();
        int achievementDays = (int) completionTimes.stream().map(LocalDateTime::toLocalDate).distinct().count();
        return new WeekCounts(tasks, completedCount, achievementDays, byGoal, completionTimes);
    }

    private Integer calculateRate(int planned, int completed) {
        return planned == 0 ? null : (int) ((long) completed * 100 / planned);
    }

    private record ReportTask(Integer goalId, LocalDate taskDate, boolean completed) {}
    private record GoalCounts(int planned, int completed) {}
    private record WeekCounts(List<ReportTask> tasks, int completedCount, int achievementDays,
                              Map<Integer, GoalCounts> byGoal, List<LocalDateTime> completionTimes) {}
}
