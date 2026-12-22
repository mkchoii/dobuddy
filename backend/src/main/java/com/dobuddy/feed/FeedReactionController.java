package com.dobuddy.feed;

import com.dobuddy.feed.dto.FeedReactionRequest;
import com.dobuddy.feed.dto.FeedReactionResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/feeds/{feedId}/reaction")
public class FeedReactionController {
    private final FeedReactionService feedReactionService;

    @PutMapping
    public ResponseEntity<FeedReactionResponse> addReaction(
            @PathVariable Integer feedId, @Valid @RequestBody FeedReactionRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(feedReactionService.addReaction(
                (Integer) authentication.getPrincipal(), feedId, request.getReactionType()));
    }

    @DeleteMapping
    public ResponseEntity<FeedReactionResponse> deleteReaction(
            @PathVariable Integer feedId, Authentication authentication) {
        return ResponseEntity.ok(feedReactionService.deleteReaction(
                (Integer) authentication.getPrincipal(), feedId));
    }
}
