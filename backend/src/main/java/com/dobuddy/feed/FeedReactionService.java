package com.dobuddy.feed;

import com.dobuddy.BusinessException;
import com.dobuddy.feed.dto.FeedReactionResponse;
import com.dobuddy.mission.MissionService;
import com.dobuddy.mission.dto.PersonalMissionResponse;
import com.dobuddy.study.StudyMemberRepository;
import com.dobuddy.task.Task;
import com.dobuddy.task.TaskRepository;
import com.dobuddy.user.User;
import com.dobuddy.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.EnumMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class FeedReactionService {
    private final FeedRepository feedRepository;
    private final FeedReactionRepository reactionRepository;
    private final UserRepository userRepository;
    private final StudyMemberRepository studyMemberRepository;
    private final TaskRepository taskRepository;
    private final MissionService missionService;

    @Transactional
    public FeedReactionResponse addReaction(Integer userId, Integer feedId, ReactionType type) {
        User user = lockUser(userId);
        Feed feed = findVisibleFeed(userId, feedId);
        if (reactionRepository.findByFeedIdAndUserId(feedId, userId).isPresent()) {
            throw new BusinessException(HttpStatus.CONFLICT, "기존 반응을 취소한 뒤 다시 선택해주세요.");
        }

        LocalDateTime now = LocalDateTime.now(ZoneId.of("Asia/Seoul"));
        reactionRepository.saveAndFlush(new FeedReaction(feed, user, type, now));
        long dailyCount = reactionRepository.countByUserIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
                userId, now.toLocalDate().atStartOfDay(), now.toLocalDate().plusDays(1).atStartOfDay());
        PersonalMissionResponse mission = missionService.getPersonalMission(userId);
        boolean achieved = missionService.recordReactionAchievement(userId, now, mission);
        return new FeedReactionResponse(feedId, type, reactionCounts(feedId), achieved, dailyCount == 4, mission);
    }

    @Transactional
    public FeedReactionResponse deleteReaction(Integer userId, Integer feedId) {
        lockUser(userId);
        findVisibleFeed(userId, feedId);
        FeedReaction reaction = reactionRepository.findByFeedIdAndUserId(feedId, userId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "반응을 찾을 수 없습니다."));
        reactionRepository.delete(reaction);
        reactionRepository.flush();
        return new FeedReactionResponse(feedId, null, reactionCounts(feedId), null, null,
                missionService.getPersonalMission(userId));
    }

    private User lockUser(Integer userId) {
        return userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "사용자를 찾을 수 없습니다."));
    }

    private Feed findVisibleFeed(Integer userId, Integer feedId) {
        if (!studyMemberRepository.existsByUserId(userId)) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "스터디 참여자만 반응할 수 있습니다.");
        }
        Feed feed = feedRepository.findById(feedId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "피드를 찾을 수 없습니다."));
        Task task = taskRepository.findByIdForUpdate(feed.getTask().getId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "피드를 찾을 수 없습니다."));
        if (!task.isCompleted() || !studyMemberRepository.existsByUserId(feed.getUser().getId())) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "피드를 찾을 수 없습니다.");
        }
        return feed;
    }

    private Map<ReactionType, Long> reactionCounts(Integer feedId) {
        Map<ReactionType, Long> counts = new EnumMap<>(ReactionType.class);
        for (ReactionType type : ReactionType.values()) {
            counts.put(type, 0L);
        }
        for (FeedReaction reaction : reactionRepository.findAllByFeedId(feedId)) {
            counts.merge(reaction.getReactionType(), 1L, Long::sum);
        }
        return counts;
    }
}
