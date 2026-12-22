package com.dobuddy.feed.dto;

import com.dobuddy.feed.ReactionType;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;

@Getter
public class FeedReactionRequest {
    @NotNull(message = "반응 종류를 선택해주세요.")
    private ReactionType reactionType;
}
