package com.dobuddy.feed;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface FeedReactionRepository extends JpaRepository<FeedReaction, Integer> {
    Optional<FeedReaction> findByFeedIdAndUserId(Integer feedId, Integer userId);
    List<FeedReaction> findAllByFeedId(Integer feedId);

    @Query("select r from FeedReaction r join fetch r.user where r.feed.id in :feedIds")
    List<FeedReaction> findAllForFeeds(@Param("feedIds") Collection<Integer> feedIds);

    long countByUserIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
            Integer userId, LocalDateTime start, LocalDateTime end);

    @Query(value = """
        SELECT COALESCE(SUM(LEAST(daily_count, 3)), 0)
        FROM (
            SELECT COUNT(*) AS daily_count
            FROM feed_reactions fr
            WHERE fr.user_id = :userId
              AND fr.created_at >= :weekStartTime
              AND fr.created_at < :weekStartEnd
            GROUP BY CAST(fr.created_at AS DATE)
        ) AS daily_reactions
        """, nativeQuery = true)
    int countValidReactions(
            @Param("userId") Integer userId,
            @Param("weekStartTime") LocalDateTime weekStartTime,
            @Param("weekStartEnd") LocalDateTime weekStartEnd
    );
}
