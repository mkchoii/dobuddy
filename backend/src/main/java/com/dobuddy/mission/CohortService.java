package com.dobuddy.mission;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

@Service
public class CohortService {

    @Value("${mission.test-date:}")
    private String testDate;

    private static final ZoneId ZONE_ID =
            ZoneId.of("Asia/Seoul");

    private static final LocalDate COHORT_START_DATE =
            LocalDate.of(2026, 12, 21);

    private static final int TOTAL_COHORTS = 3;
    private static final int WEEKS_PER_COHORT = 2;

    public LocalDate getToday() {
        if (!testDate.isBlank()) {
            return LocalDate.parse(testDate);
        }

        return LocalDate.now(ZONE_ID);
    }

    public CohortPeriod getCurrentPeriod() {
        return getPeriod(getToday());
    }

    public CohortPeriod getPeriod(LocalDate date) {

        long elapsedDays = ChronoUnit.DAYS.between(
                COHORT_START_DATE, date
        );

        if (elapsedDays < 0 ||
                elapsedDays >= TOTAL_COHORTS * WEEKS_PER_COHORT * 7) {
            return null;
        }

        int elapsedWeeks = (int) (elapsedDays / 7);
        int cohortNo = elapsedWeeks / WEEKS_PER_COHORT + 1;
        int weekIndex = elapsedWeeks % WEEKS_PER_COHORT + 1;

        LocalDate weekStart =
                COHORT_START_DATE.plusWeeks(elapsedWeeks);

        LocalDate weekEnd = weekStart.plusDays(6);

        return new CohortPeriod(
                cohortNo,
                weekIndex,
                weekStart,
                weekEnd
        );
    }
}