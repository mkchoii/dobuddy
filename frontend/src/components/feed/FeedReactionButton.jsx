import './FeedReactionButton.css';

function FeedReactionButton({ label, count, selected, disabled, onClick }) {
    return (
        <button
            type="button"
            className={`study-feed-reaction${selected ? ' selected' : ''}`}
            aria-pressed={selected}
            disabled={disabled}
            onClick={onClick}
        >
            {label}{count > 0 && <span>{count}</span>}
        </button>
    );
}

export default FeedReactionButton;
