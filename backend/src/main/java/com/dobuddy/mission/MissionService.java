package com.dobuddy.mission;

import com.dobuddy.mission.dto.PersonalMissionResponse;
import com.dobuddy.mission.dto.MissionProgressResponse;
import com.dobuddy.mission.dto.ChallengeMissionResponse;
import com.dobuddy.task.TaskRepository;
import com.dobuddy.study.StudyMemberRepository;
import com.dobuddy.feed.FeedReactionRepository;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MissionService {

    private final CohortService cohortService;

    private final TaskRepository taskRepository;
    private final StudyMemberRepository studyMemberRepository;
    private final FeedReactionRepository feedReactionRepository;
    private final MissionWeeklyResultRepository missionWeeklyResultRepository;

    public ChallengeMissionResponse getChallengeMission(Short studyCohortNo) {
        CohortPeriod period = cohortService.getCurrentPeriod();
        if (studyCohortNo == null || period == null || studyCohortNo.intValue() != period.getCohortNo()) {
            return null;
        }

        long participantCount = studyMemberRepository.countDistinctUsersByCohortNo(studyCohortNo);
        if (participantCount == 0) {
            return null;
        }
        int createTarget = getCreateTarget(period.getWeekIndex());
        int createAchievers = taskRepository.findCohortUsersAchievingCreateMission(
                studyCohortNo, period.getWeekStart(), period.getWeekEnd(),
                period.getWeekStartTime(), period.getWeekEndTime(), createTarget).size();
        long completedTasks = taskRepository.countCohortCompletedTasks(
                studyCohortNo, period.getWeekStartTime(), period.getWeekEndTime());
        int participants = Math.toIntExact(participantCount);
        int completeTarget = Math.multiplyExact(participants, period.getWeekIndex() == 1 ? 3 : 4);
        int completeCount = Math.toIntExact(completedTasks);

        return new ChallengeMissionResponse(period.getCohortNo(), period.getWeekIndex(),
                period.getWeekStart(), period.getWeekEnd(), participantCount, List.of(
                new MissionProgressResponse(MissionKey.C1_CREATE, participants, createAchievers,
                        createAchievers >= participants ? "COMPLETED" : "IN_PROGRESS"),
                new MissionProgressResponse(MissionKey.C2_COMPLETE, completeTarget, completeCount,
                        completeCount >= completeTarget ? "COMPLETED" : "IN_PROGRESS")));
    }

    @Transactional
    public boolean recordCreatedTaskAchievement(Integer userId, LocalDate taskDate,
                                                LocalDateTime createdAt,
                                                PersonalMissionResponse personalMission) {
        if (personalMission == null
                || taskDate.isBefore(personalMission.getWeekStart())
                || taskDate.isAfter(personalMission.getWeekEnd())
                || createdAt.isBefore(personalMission.getWeekStart().atStartOfDay())
                || !createdAt.isBefore(personalMission.getWeekEnd().plusDays(1).atStartOfDay())) {
            return false;
        }

        return recordAchievement(userId, MissionKey.P1_CREATE, personalMission);
    }

    @Transactional
    public boolean recordCompletedTaskAchievement(Integer userId, LocalDateTime completedAt,
                                                  PersonalMissionResponse personalMission) {
        if (personalMission == null
                || completedAt.isBefore(personalMission.getWeekStart().atStartOfDay())
                || !completedAt.isBefore(personalMission.getWeekEnd().plusDays(1).atStartOfDay())) {
            return false;
        }
        return recordAchievement(userId, MissionKey.P2_COMPLETE, personalMission);
    }

    @Transactional
    public boolean recordReactionAchievement(Integer userId, LocalDateTime reactionAt,
                                             PersonalMissionResponse personalMission) {
        if (personalMission == null
                || reactionAt.isBefore(personalMission.getWeekStart().atStartOfDay())
                || !reactionAt.isBefore(personalMission.getWeekEnd().plusDays(1).atStartOfDay())) {
            return false;
        }
        return recordAchievement(userId, MissionKey.P3_REACTION, personalMission);
    }

    private boolean recordAchievement(Integer userId, MissionKey key,
                                      PersonalMissionResponse personalMission) {
        boolean achieved = personalMission.getMissionProgress().stream()
                .anyMatch(mission -> mission.getKey() == key
                        && "COMPLETED".equals(mission.getStatus()));
        if (!achieved) {
            return false;
        }

        return missionWeeklyResultRepository.recordFirstAchievement(
                personalMission.getCohortNo(), personalMission.getWeekIndex(),
                key.name(), userId, LocalDateTime.now(ZoneId.of("Asia/Seoul"))) == 1;
    }

    public PersonalMissionResponse getPersonalMission(Integer userId) {

        CohortPeriod period = cohortService.getCurrentPeriod();

        if (period == null) {
            return null;
        }

        int cohortNo = period.getCohortNo();
        int weekIndex = period.getWeekIndex();

        LocalDate weekStart = period.getWeekStart();
        LocalDate weekEnd = period.getWeekEnd();

        LocalDateTime weekStartTime = period.getWeekStartTime();
        LocalDateTime weekEndTime = period.getWeekEndTime();

        // 주차별 미션 목표 설정
        int createTarget = getCreateTarget(weekIndex);
        int completeTarget = weekIndex == 1 ? 2 : 3;
        int reactionTarget = weekIndex == 1 ? 4 : 6;

        // P1: 태스크 생성
        int createCount = taskRepository.countCreatedTasks(
                userId, weekStart, weekEnd, weekStartTime, weekEndTime
        );

        // P2: 태스크 완료 날짜 수
        int completeCount = taskRepository.countCompletedDays(
                userId, weekStartTime, weekEndTime
        );

        // P3: 활동 피드 반응
        boolean isStudyMember =
                studyMemberRepository.existsByUserId(userId);

        int reactionCount = isStudyMember
                ? feedReactionRepository.countValidReactions(
                userId, weekStartTime, weekEndTime
        )
                : 0;

        List<MissionProgressResponse> missions = List.of(
                buildMission(
                        MissionKey.P1_CREATE,
                        createTarget,
                        createCount,
                        false
                ),
                buildMission(
                        MissionKey.P2_COMPLETE,
                        completeTarget,
                        completeCount,
                        false
                ),
                buildMission(
                        MissionKey.P3_REACTION,
                        reactionTarget,
                        reactionCount,
                        !isStudyMember
                )
        );

        return new PersonalMissionResponse(
                cohortNo,
                weekIndex,
                weekStart,
                weekEnd,
                missions
        );

    }

    private int getCreateTarget(int weekIndex) {
        return weekIndex == 1 ? 3 : 5;
    }

    private MissionProgressResponse buildMission(
            MissionKey key,
            int target,
            int current,
            boolean isLocked
    ) {
        String status;

        if (isLocked) {
            status = "LOCKED";
        } else if (current >= target) {
            status = "COMPLETED";
        } else {
            status = "IN_PROGRESS";
        }

        return new MissionProgressResponse(
                key,
                target,
                Math.min(current, target),
                status
        );
    }
}
