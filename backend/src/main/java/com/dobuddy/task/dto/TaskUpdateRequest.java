package com.dobuddy.task.dto;

import jakarta.validation.constraints.Size;
import lombok.Getter;

import java.time.LocalDate;

@Getter
public class TaskUpdateRequest {

    @Size(max=20, message = "태스크는 20자 이내로 입력해주세요.")
    private String content;

    private LocalDate taskDate;
}