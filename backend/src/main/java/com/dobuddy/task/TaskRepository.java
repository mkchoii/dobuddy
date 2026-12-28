package com.dobuddy.task;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<Task, Integer> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Task t where t.id = :taskId")
    Optional<Task> findByIdForUpdate(@Param("taskId") Integer taskId);

    Optional<Task> findByIdAndGoalUserId(Integer taskId, Integer userId);

    List<Task> findAllByGoalUserIdAndTaskDate(Integer userId, LocalDate taskDate);

    List<Task> findAllByGoalUserIdAndTaskDateBetween(
            Integer userId,
            LocalDate startDate,
            LocalDate endDate
    );

    List<Task> findAllByGoalIdInAndTaskDateBetween(
            List<Integer> goalIds,
            LocalDate startDate,
            LocalDate endDate
    );

    List<Task> findAllByGoalIdAndTaskDateBetween(
            Integer goalId,
            LocalDate startDate,
            LocalDate endDate
    );

    void deleteAllByGoalUserId(Integer userId);
    void deleteAllByGoalId(Integer goalId);
    long countByGoalId(Integer goalId);
    long countByGoalIdAndIsCompletedTrue(Integer goalId);
    boolean existsByGoalUserId(Integer userId);
    List<Task> findAllByGoalIdAndTaskDateBetweenOrderByTaskDateAscIsCompletedAscCreatedAtAsc(
            Integer goalId,
            LocalDate weekStart,
            LocalDate weekEnd
    );
    @Query("""
        SELECT DISTINCT t.taskDate
        FROM Task t
        WHERE t.goal.user.id = :userId
          AND t.isCompleted = true
          AND t.taskDate BETWEEN :weekStart AND :weekEnd
        ORDER BY t.taskDate ASC
        """)
    List<LocalDate> findAchievedDates(
            @Param("userId") Integer userId,
            @Param("weekStart") LocalDate weekStart,
            @Param("weekEnd") LocalDate weekEnd
    );

    @Query("""
        SELECT t.completedAt
        FROM Task t
        WHERE t.goal.user.id = :userId
          AND t.isCompleted = true
          AND t.completedAt >= :startTime
          AND t.completedAt < :endTime
        """)
    List<LocalDateTime> findCompletionTimes(
            @Param("userId") Integer userId,
            @Param("startTime") LocalDateTime startTime,
            @Param("endTime") LocalDateTime endTime
    );

    @Query("""
    SELECT COUNT(t)
    FROM Task t
    WHERE t.goal.user.id = :userId
      AND t.taskDate BETWEEN :weekStart AND :weekEnd
      AND t.createdAt >= :weekStartTime
      AND t.createdAt < :weekEndTime
    """)
    int countCreatedTasks(
            @Param("userId") Integer userId,
            @Param("weekStart") LocalDate weekStart,
            @Param("weekEnd") LocalDate weekEnd,
            @Param("weekStartTime") LocalDateTime weekStartTime,
            @Param("weekEndTime") LocalDateTime weekEndTime
    );

    @Query("""
    SELECT COUNT(DISTINCT CAST(t.completedAt AS LocalDate))
    FROM Task t
    WHERE t.goal.user.id = :userId
      AND t.isCompleted = true
      AND t.completedAt >= :weekStartTime
      AND t.completedAt < :weekEndTime
    """)
    int countCompletedDays(
            @Param("userId") Integer userId,
            @Param("weekStartTime") LocalDateTime weekStartTime,
            @Param("weekEndTime") LocalDateTime weekEndTime
    );

    @Query("""
        select sm.user.id from StudyMember sm, Task t
        where sm.study.cohortNo = :cohortNo
          and t.goal.user.id = sm.user.id
          and t.taskDate between :weekStart and :weekEnd
          and t.createdAt >= :weekStartTime and t.createdAt < :weekEndTime
        group by sm.user.id
        having count(distinct t.id) >= :target
        """)
    List<Integer> findCohortUsersAchievingCreateMission(
            @Param("cohortNo") Short cohortNo,
            @Param("weekStart") LocalDate weekStart,
            @Param("weekEnd") LocalDate weekEnd,
            @Param("weekStartTime") LocalDateTime weekStartTime,
            @Param("weekEndTime") LocalDateTime weekEndTime,
            @Param("target") long target);

    @Query("""
        select count(distinct t.id) from StudyMember sm, Task t
        where sm.study.cohortNo = :cohortNo
          and t.goal.user.id = sm.user.id
          and t.isCompleted = true
          and t.completedAt >= :weekStartTime and t.completedAt < :weekEndTime
        """)
    long countCohortCompletedTasks(@Param("cohortNo") Short cohortNo,
                                   @Param("weekStartTime") LocalDateTime weekStartTime,
                                   @Param("weekEndTime") LocalDateTime weekEndTime);
}
