package com.dobuddy.report.dto;

import com.dobuddy.goal.Category;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;

@Getter
@AllArgsConstructor
public class ReportData {
    private LocalDateTime asOf;
    private LocalDate today;
    private SelectedWeek selectedWeek;
    private WeeklySummary weeklySummary;
    private GoalDistribution goalDistribution;
    private WeekdayAchievement weekdayAchievement;
    private Calendar calendar;
    private GoalTrend goalTrend;

    @Getter
    @AllArgsConstructor
    public static class SelectedWeek {
        private LocalDate weekStart;
        private LocalDate weekEnd;
        private Boolean canMovePrevious;
        private Boolean canMoveNext;
    }

    @Getter
    @AllArgsConstructor
    public static class WeeklySummary {
        private int plannedTaskCount;
        private int completedTaskCount;
        private int achievementDayCount;
        private Integer achievementRate;
        private Integer achievementRateDifference;
        private Integer completedTaskCountDifference;
        private List<GoalSummary> goals;
    }

    @Getter
    @AllArgsConstructor
    public static class GoalSummary {
        private Integer goalId;
        private String goalName;
        private Category category;
        private boolean studyLinked;
        private int plannedTaskCount;
        private int completedTaskCount;
        private Integer achievementRate;
        private Integer achievementRateDifference;
    }

    @Getter
    @AllArgsConstructor
    public static class GoalDistribution {
        private int totalCompletedTaskCount;
        private List<GoalDistributionItem> goals;
    }

    @Getter
    @AllArgsConstructor
    public static class GoalDistributionItem {
        private Integer goalId;
        private String goalName;
        private int completedTaskCount;
        private int percentage;
    }

    @Getter
    @AllArgsConstructor
    public static class WeekdayAchievement {
        private MostAchievedDay mostAchievedDay;
        private Integer completedTaskCountDifference;
        private List<WeekdayCount> days;
    }

    @Getter
    @AllArgsConstructor
    public static class MostAchievedDay {
        private DayOfWeek dayOfWeek;
        private int completedTaskCount;
    }

    @Getter
    @AllArgsConstructor
    public static class WeekdayCount {
        private DayOfWeek dayOfWeek;
        private int completedTaskCount;
        private Integer previousWeekCompletedTaskCount;
    }

    @Getter
    @AllArgsConstructor
    public static class Calendar {
        private YearMonth month;
        private YearMonth minMonth;
        private YearMonth maxMonth;
        private Boolean canMovePrevious;
        private Boolean canMoveNext;
        private BestWeek bestWeek;
        private List<CalendarWeek> weeks;
    }

    @Getter
    @AllArgsConstructor
    public static class BestWeek {
        private LocalDate weekStart;
        private LocalDate weekEnd;
        private int completedTaskCount;
        private Integer achievementRate;
        private int achievementDayCount;
        private boolean visibleInMonth;
    }

    @Getter
    @AllArgsConstructor
    public static class CalendarWeek {
        private LocalDate weekStart;
        private LocalDate weekEnd;
        private Integer achievementRate;
        private boolean bestWeek;
        private List<CalendarDay> days;
    }

    @Getter
    @AllArgsConstructor
    public static class CalendarDay {
        private LocalDate date;
        private int plannedTaskCount;
        private int completedTaskCount;
        private String status;
        private boolean today;
    }

    @Getter
    @AllArgsConstructor
    public static class GoalTrend {
        private List<TrendWeek> weeks;
        private List<TrendGoal> goals;
    }

    @Getter
    @AllArgsConstructor
    public static class TrendWeek {
        private LocalDate weekStart;
        private LocalDate weekEnd;
        private boolean current;
    }

    @Getter
    @AllArgsConstructor
    public static class TrendGoal {
        private Integer goalId;
        private String goalName;
        private Category category;
        private List<TrendPoint> points;
    }

    @Getter
    @AllArgsConstructor
    public static class TrendPoint {
        private LocalDate weekStart;
        private int plannedTaskCount;
        private int completedTaskCount;
        private Integer achievementRate;
    }
}
