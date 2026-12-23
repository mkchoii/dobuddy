package com.dobuddy.study.dto;

import com.dobuddy.goal.Category;
import com.dobuddy.mission.MissionKey;
import com.dobuddy.mission.dto.PersonalMissionResponse;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class StudyMemberResponse {

    private Integer userId;
    private Integer studyMemberId;
    private Integer studyId;
    private Category category;
    private String nickname;
    private Integer profileImageId;
    private boolean isMe;
    private int achievementRate;
    private PersonalMissionStatus personalMission;

    @Getter
    @AllArgsConstructor
    public static class PersonalMissionStatus {
        @JsonProperty("P1_CREATE")
        private boolean p1Create;
        @JsonProperty("P2_COMPLETE")
        private boolean p2Complete;
        @JsonProperty("P3_REACTION")
        private boolean p3Reaction;

        public static PersonalMissionStatus from(PersonalMissionResponse mission) {
            if (mission == null) {
                return null;
            }
            return new PersonalMissionStatus(
                    isCompleted(mission, MissionKey.P1_CREATE),
                    isCompleted(mission, MissionKey.P2_COMPLETE),
                    isCompleted(mission, MissionKey.P3_REACTION));
        }

        private static boolean isCompleted(PersonalMissionResponse mission, MissionKey key) {
            return mission.getMissionProgress().stream()
                    .anyMatch(progress -> progress.getKey() == key && "COMPLETED".equals(progress.getStatus()));
        }
    }
}
