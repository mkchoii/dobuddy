package com.dobuddy.feed;

import com.dobuddy.task.Task;
import com.dobuddy.user.User;
import jakarta.persistence.*;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "feeds")
@NoArgsConstructor
public class Feed {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private User user;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "task_id", nullable = false, unique = true)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Task task;

    @Column(nullable = false, length = 10)
    @Size(max = 10, message = "세부목표명은 10자 이내로 입력해주세요.")
    private String goalName;

    @Column(nullable = false, length = 30)
    @Size(max = 30, message = "태스크는 30자 이내로 입력해주세요.")
    private String content;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public Feed(User user, Task task, String goalName, String content, LocalDateTime createdAt) {
        this.user = user;
        this.task = task;
        this.goalName = goalName;
        this.content = content;
        this.createdAt = createdAt;
    }
}
