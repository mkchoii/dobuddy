package com.dobuddy.mission.dto;

import com.dobuddy.mission.MissionKey;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class MissionProgressResponse {

    private MissionKey key;
    private Integer target;
    private Integer current;
    private String status;
}
