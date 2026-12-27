package com.dobuddy.study.dto;

import com.dobuddy.goal.Category;
import com.dobuddy.mission.dto.ChallengeMissionResponse;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

@Getter
@AllArgsConstructor
public class StudyDashboardResponse {

    private Integer studyId;
    private String studyName;
    private Category category;
    private long currentMembers;
    private Integer maxMembers;
    private List<StudyMemberResponse> members;
    private ChallengeMissionResponse challengeMission;
    private Short cohortNo;
}
