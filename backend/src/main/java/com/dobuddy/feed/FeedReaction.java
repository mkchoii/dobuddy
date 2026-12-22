package com.dobuddy.feed;

import com.dobuddy.user.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(
        name = "feed_reactions",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uq_feed_reactions_feed_user",
                        columnNames = {"feed_id", "user_id"}
                )
        }
)
@NoArgsConstructor
public class FeedReaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "feed_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Feed feed;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private ReactionType reactionType;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public FeedReaction(Feed feed, User user, ReactionType reactionType, LocalDateTime createdAt) {
        this.feed = feed;
        this.user = user;
        this.reactionType = reactionType;
        this.createdAt = createdAt;
    }
}
