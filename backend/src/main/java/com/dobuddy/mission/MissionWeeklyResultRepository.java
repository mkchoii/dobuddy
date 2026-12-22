package com.dobuddy.mission;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface MissionWeeklyResultRepository extends JpaRepository<MissionWeeklyResult, Integer> {
    @Modifying
    @Query(value = """
            INSERT INTO mission_weekly_results
                (cohort_no, week_index, mission_key, user_id, first_achieved_at)
            VALUES (:cohortNo, :weekIndex, :missionKey, :userId, :achievedAt)
            ON CONFLICT (cohort_no, week_index, mission_key, user_id) WHERE user_id IS NOT NULL
            DO UPDATE SET first_achieved_at = EXCLUDED.first_achieved_at
            WHERE mission_weekly_results.first_achieved_at IS NULL
              AND mission_weekly_results.finalized_at IS NULL
            """, nativeQuery = true)
    int recordFirstAchievement(@Param("cohortNo") int cohortNo,
                               @Param("weekIndex") int weekIndex,
                               @Param("missionKey") String missionKey,
                               @Param("userId") Integer userId,
                               @Param("achievedAt") LocalDateTime achievedAt);
}
