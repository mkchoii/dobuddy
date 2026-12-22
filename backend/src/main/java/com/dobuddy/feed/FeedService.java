package com.dobuddy.feed;

import com.dobuddy.BusinessException;
import com.dobuddy.feed.dto.FeedListResponse;
import com.dobuddy.study.StudyMemberRepository;
import com.dobuddy.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FeedService {
    private final FeedRepository feedRepository;
    private final FeedReactionRepository reactionRepository;
    private final StudyMemberRepository studyMemberRepository;

    public FeedListResponse getFeeds(Integer userId) {
        if (!studyMemberRepository.existsByUserId(userId)) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "스터디 참여자만 피드를 볼 수 있습니다.");
        }
        List<Feed> feeds = feedRepository.findAllVisibleOrderByCreatedAtDesc();
        if (feeds.isEmpty()) {
            return new FeedListResponse(List.of());
        }
        List<Integer> feedIds = feeds.stream().map(Feed::getId).toList();
        Map<Integer, Map<ReactionType, Long>> counts = new HashMap<>();
        Map<Integer, ReactionType> myReactions = new HashMap<>();
        for (FeedReaction reaction : reactionRepository.findAllForFeeds(feedIds)) {
            Integer feedId = reaction.getFeed().getId();
            counts.computeIfAbsent(feedId, ignored -> new EnumMap<>(ReactionType.class))
                    .merge(reaction.getReactionType(), 1L, Long::sum);
            if (reaction.getUser().getId().equals(userId)) {
                myReactions.put(feedId, reaction.getReactionType());
            }
        }

        LocalDateTime now = LocalDateTime.now(ZoneId.of("Asia/Seoul"));
        List<FeedListResponse.FeedItem> items = new ArrayList<>();
        for (Feed feed : feeds) {
            Map<ReactionType, Long> reactionCounts = new EnumMap<>(ReactionType.class);
            Map<ReactionType, Long> feedCounts = counts.getOrDefault(feed.getId(), Map.of());
            for (ReactionType type : ReactionType.values()) {
                reactionCounts.put(type, feedCounts.getOrDefault(type, 0L));
            }
            User author = feed.getUser();
            items.add(new FeedListResponse.FeedItem(
                    feed.getId(), feed.getTask().getId(), feed.getGoalName(), feed.getContent(),
                    feed.getCreatedAt(), elapsedTime(feed.getCreatedAt(), now),
                    new FeedListResponse.Author(author.getId(), author.getNickname(), author.getProfileImageId()),
                    reactionCounts, myReactions.get(feed.getId())));
        }
        return new FeedListResponse(items);
    }

    public static FeedListResponse.ElapsedTime elapsedTime(LocalDateTime createdAt, LocalDateTime now) {
        long seconds = Math.max(0, Duration.between(createdAt, now).getSeconds());
        if (seconds < 60) return new FeedListResponse.ElapsedTime(seconds, "SECOND");
        if (seconds < 3_600) return new FeedListResponse.ElapsedTime(seconds / 60, "MINUTE");
        if (seconds < 86_400) return new FeedListResponse.ElapsedTime(seconds / 3_600, "HOUR");
        if (seconds < 30L * 86_400) return new FeedListResponse.ElapsedTime(seconds / 86_400, "DAY");
        return new FeedListResponse.ElapsedTime(seconds / (30L * 86_400), "MONTH");
    }
}
