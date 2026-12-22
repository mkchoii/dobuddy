package com.dobuddy.feed.dto;

import com.dobuddy.feed.ReactionType;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Getter
@AllArgsConstructor
public class FeedListResponse {
    private List<FeedItem> feeds;

    @Getter
    @AllArgsConstructor
    public static class FeedItem {
        private Integer feedId;
        private Integer taskId;
        private String goalName;
        private String content;
        private LocalDateTime createdAt;
        private ElapsedTime elapsedTime;
        private Author author;
        private Map<ReactionType, Long> reactionCounts;
        private ReactionType myReaction;
    }

    @Getter
    @AllArgsConstructor
    public static class ElapsedTime {
        private long value;
        private String unit;
    }

    @Getter
    @AllArgsConstructor
    public static class Author {
        private Integer userId;
        private String nickname;
        private Integer profileImageId;
    }
}
