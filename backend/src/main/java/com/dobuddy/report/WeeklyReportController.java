package com.dobuddy.report;

import com.dobuddy.report.dto.WeeklyReportResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.YearMonth;

@RestController
@RequestMapping("/report")
@RequiredArgsConstructor
public class WeeklyReportController {
    private final WeeklyReportService weeklyReportService;

    @GetMapping
    public ResponseEntity<WeeklyReportResponse> getWeeklyReport(
            @RequestParam(required = false) LocalDate weekStart,
            @RequestParam(required = false) YearMonth month,
            Authentication authentication) {
        Integer userId = (Integer) authentication.getPrincipal();
        return ResponseEntity.ok(weeklyReportService.getWeeklyReport(userId, weekStart, month));
    }
}
