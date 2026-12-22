package com.dobuddy.dashboard;

import com.dobuddy.BusinessException;
import com.dobuddy.ProgressService;
import com.dobuddy.dashboard.dto.*;
import com.dobuddy.goal.Goal;
import com.dobuddy.goal.GoalRepository;
import com.dobuddy.mission.MissionService;
import com.dobuddy.mission.dto.PersonalMissionResponse;
import com.dobuddy.study.StudyMemberGoalRepository;
import com.dobuddy.task.Task;
import com.dobuddy.task.TaskRepository;
import com.dobuddy.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    private final ProgressService progressService;
    private final MissionService missionService;

    private final UserRepository userRepository;
    private final GoalRepository goalRepository;
    private final TaskRepository taskRepository;
    private final StudyMemberGoalRepository studyMemberGoalRepository;

    public DashboardResponse getDashboard(Integer userId, LocalDate date) {

        if (!userRepository.existsById(userId)) {
            throw new BusinessException(
                    HttpStatus.NOT_FOUND,
                    "사용자를 찾을 수 없습니다."
            );
        }

        // 세부목표를 생성일 기준 오래된 순으로 조회
        List<Goal> goals = goalRepository.findAllByUserIdOrderByCreatedAtAsc(userId);

        // 캘린더 달성일 조회
        List<LocalDate> achievedDates = progressService.getAchievedDates(userId, date);

        // 현재 주차 개인 미션 조회
        PersonalMissionResponse personalMission = missionService.getPersonalMission(userId);

        // 선택한 날짜의 태스크 조회
        List<Task> dailyTasks = taskRepository.findAllByGoalUserIdAndTaskDate(
                userId,
                date
        );

        List<DashboardGoalResponse> dashboardGoals = goals.stream()
                .map(goal -> {
                        boolean isLinked = studyMemberGoalRepository.existsByGoalId(goal.getId());
                        List<DashboardTaskResponse> tasks = dailyTasks.stream()
                                .filter(task ->
                                        task.getGoal().getId().equals(goal.getId())
                                )
                                .map(task -> new DashboardTaskResponse(
                                        task.getId(),
                                        task.getContent(),
                                        task.isCompleted(),
                                        task.getCreatedAt()
                                ))
                                .toList();

                        return new DashboardGoalResponse(
                                goal.getId(),
                                goal.getGoalName(),
                                goal.getCategory(),
                                isLinked,
                                tasks
                        );
                })
                .toList();

        return new DashboardResponse(
                date,
                achievedDates,
                personalMission,
                dashboardGoals
        );
    }
}
