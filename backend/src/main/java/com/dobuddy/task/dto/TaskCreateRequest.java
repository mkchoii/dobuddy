package com.dobuddy.task.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;

import java.time.LocalDate;

@Getter
public class TaskCreateRequest {

    private Integer goalId;
    private LocalDate taskDate;

    @NotBlank(message = "태스크 내용을 입력하세요.")
    @Size(max = 30, message = "태스크는 30자 이내로 입력해주세요.")
    private String content;
}
