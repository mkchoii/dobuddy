package com.dobuddy.dashboard.dto;

import com.dobuddy.mission.dto.PersonalMissionResponse;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDate;
import java.util.List;

@Getter
@AllArgsConstructor
public class DashboardResponse {

    private LocalDate selectedDate;
    private List<LocalDate> achievedDates;
    private PersonalMissionResponse personalMission;
    private List<DashboardGoalResponse> goals;
}
