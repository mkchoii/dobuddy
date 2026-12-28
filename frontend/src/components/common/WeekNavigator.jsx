import vectorLeftIcon from '../../assets/icons/vector-left.svg';
import vectorRightIcon from '../../assets/icons/vector.svg';

import './WeekNavigator.css';

function WeekNavigator({ label, onPrevious, onNext, canMovePrevious = true, canMoveNext = true }) {
    return (
        <div className="week-navigator">
            <button
                type="button"
                className="week-navigation-button"
                onClick={onPrevious}
                disabled={!canMovePrevious}
                aria-label="이전 주"
            >
                <img src={vectorLeftIcon} alt="" />
            </button>
            <h2 className="week-navigator-title">{label}</h2>
            <button
                type="button"
                className="week-navigation-button"
                onClick={onNext}
                disabled={!canMoveNext}
                aria-label="다음 주"
            >
                <img src={vectorRightIcon} alt="" />
            </button>
        </div>
    );
}

export default WeekNavigator;
