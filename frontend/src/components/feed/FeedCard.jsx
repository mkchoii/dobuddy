import { profileImages } from '../../assets/profile/profileImages';
import FeedReactionButton from './FeedReactionButton';
import './FeedCard.css';

const FEED_REACTIONS = [
    { key: 'GREAT', label: '대단해요' },
    { key: 'CHEER', label: '응원해요' },
    { key: 'METOO', label: '나도 열심히 할래요' },
    { key: 'LIKE', label: '좋아요' },
];

const ELAPSED_UNITS = {
    SECOND: '초',
    MINUTE: '분',
    HOUR: '시간',
    DAY: '일',
    MONTH: '달',
};

function FeedCard({ feed, isPending, reactionError, onReaction }) {
    return (
        <article className="study-feed-card">
            <div className="study-feed-content">
                <img
                    className="study-feed-avatar"
                    src={profileImages[feed.author.profileImageId] || profileImages[1]}
                    alt=""
                />
                <div className="study-feed-details">
                    <div className="study-feed-author-line">
                        <span className="study-feed-author">{feed.author.nickname}</span>
                        {feed.elapsedTime && ELAPSED_UNITS[feed.elapsedTime.unit] && (
                            <span className="study-feed-time">
                                {feed.elapsedTime.value}{ELAPSED_UNITS[feed.elapsedTime.unit]} 전
                            </span>
                        )}
                    </div>
                    <p className="study-feed-text">{feed.goalName}에서 「{feed.content}」를 달성했습니다</p>
                </div>
            </div>
            <div className="study-feed-reactions" aria-label="피드 반응">
                {FEED_REACTIONS.map(({ key, label }) => (
                    <FeedReactionButton
                        key={key}
                        label={label}
                        count={feed.reactionCounts?.[key] ?? 0}
                        selected={feed.myReaction === key}
                        disabled={isPending || Boolean(feed.myReaction && feed.myReaction !== key)}
                        onClick={() => onReaction(feed, key)}
                    />
                ))}
            </div>
            {reactionError && <p className="study-feed-reaction-error" role="alert">{reactionError}</p>}
        </article>
    );
}

export default FeedCard;
