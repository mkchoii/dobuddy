package com.dobuddy.mission.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDate;
import java.util.List;

@Getter
@AllArgsConstructor
public class PersonalMissionResponse {

    private Integer cohortNo;
    private Integer weekIndex;
    private LocalDate weekStart;
    private LocalDate weekEnd;
    private List<MissionProgressResponse> missionProgress;
}
