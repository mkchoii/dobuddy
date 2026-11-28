package com.dobuddy.study.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDate;
import java.util.List;

@Getter
@AllArgsConstructor
public class StudyMemberDailyTaskResponse {
    private LocalDate taskDate;
    private List<StudyMemberTaskResponse> tasks;
}
