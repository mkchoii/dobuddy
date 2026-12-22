package com.dobuddy.task.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.dobuddy.goal.Category;
import com.dobuddy.mission.dto.PersonalMissionResponse;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class TaskDeleteResponse {
    private Integer taskId;
    private PersonalMissionResponse personalMission;
    private Integer goalId;
    private Category category;

    @JsonProperty("isStudyLinked")
    private boolean studyLinked;
    private Integer linkedStudyId;

    @JsonProperty("isTaskCompleted")
    private boolean taskCompleted;
    private long taskCreatedDayCount;
}
