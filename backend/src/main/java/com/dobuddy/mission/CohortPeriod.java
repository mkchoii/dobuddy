package com.dobuddy.mission;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class CohortPeriod {

    private final int cohortNo;
    private final int weekIndex;
    private final LocalDate weekStart;
    private final LocalDate weekEnd;

    public LocalDateTime getWeekStartTime() {
        return weekStart.atStartOfDay();
    }

    public LocalDateTime getWeekEndTime() {
        return weekEnd.plusDays(1).atStartOfDay();
    }
}