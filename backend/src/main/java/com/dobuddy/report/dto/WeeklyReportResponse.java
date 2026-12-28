package com.dobuddy.report.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDate;
import java.util.List;

@Getter
@AllArgsConstructor
public class WeeklyReportResponse {
    private String status;
    private LocalDate firstReportDate;
    private CurrentWeek currentWeek;
    private ReportData report;

    @Getter
    @AllArgsConstructor
    public static class CurrentWeek {
        private LocalDate weekStart;
        private LocalDate weekEnd;
        private List<Day> days;
    }

    @Getter
    @AllArgsConstructor
    public static class Day {
        private LocalDate date;
        private String status;
    }
}
