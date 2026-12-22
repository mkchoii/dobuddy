package com.dobuddy.feed;

import com.dobuddy.feed.dto.FeedListResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/feeds")
@RequiredArgsConstructor
public class FeedController {
    private final FeedService feedService;

    @GetMapping
    public ResponseEntity<FeedListResponse> getFeeds(Authentication authentication) {
        return ResponseEntity.ok(feedService.getFeeds((Integer) authentication.getPrincipal()));
    }
}
