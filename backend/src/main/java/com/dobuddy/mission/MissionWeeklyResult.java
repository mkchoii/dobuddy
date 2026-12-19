package com.dobuddy.mission;

import com.dobuddy.user.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor
@Table(name = "mission_weekly_results")
public class MissionWeeklyResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false)
    private Short cohortNo;

    @Column(nullable = false)
    private Short weekIndex;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MissionKey missionKey;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    private Integer studyId;

    private LocalDateTime firstAchievedAt;

    private Integer finalProgress;

    private Integer finalTarget;

    private Boolean finalIsAchieved;

    private LocalDateTime finalizedAt;
}
