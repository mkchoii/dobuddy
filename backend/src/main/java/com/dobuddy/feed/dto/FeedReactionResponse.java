package com.dobuddy.feed.dto;

import com.dobuddy.feed.ReactionType;
import com.dobuddy.mission.dto.PersonalMissionResponse;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.Map;

@Getter
@AllArgsConstructor
public class FeedReactionResponse {
    private Integer feedId;
    private ReactionType myReaction;
    private Map<ReactionType, Long> reactionCounts;

    @JsonInclude(JsonInclude.Include.NON_NULL)
    @JsonProperty("isMissionFirstAchieved")
    private Boolean missionFirstAchieved;

    @JsonInclude(JsonInclude.Include.NON_NULL)
    private Boolean showDailyReactionLimitToast;

    private PersonalMissionResponse personalMission;
}
