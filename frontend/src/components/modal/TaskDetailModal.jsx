import { useRef } from 'react';

import './TaskDetailModal.css';

import SmallButton from '../common/SmallButton';
import closeIcon from '../../assets/icons/close.svg';
import calendarIcon from '../../assets/icons/calendar.svg';

function TaskDetailModal({
    text,
    taskDate,
    isDateChanged,
    onChangeText,
    onChangeDate,
    onEdit,
    onDelete,
    onClose,
}) {
    const isTooLong = text.length > 20;
    const dateInputRef = useRef(null);

    const handleClickCalendar = () => {
        if (dateInputRef.current?.showPicker) {
            dateInputRef.current.showPicker();
        } else {
            dateInputRef.current?.focus();
            dateInputRef.current?.click();
        }
    };

    const handleChangeDate = (e) => {
        const date = e.target.value;

        if (date) {
            onChangeDate(date);
        }
    };

     // 변경 날짜 표시 형식
    const formatTaskDate = (dateString) => {
        const [year, month, day] = dateString.split('-').map(Number);
        const date = new Date(year, month - 1, day);
        const dayLabels = ['일', '월', '화', '수', '목', '금', '토'];

        return `${year}년 ${month}월 ${day}일 (${dayLabels[date.getDay()]})`;
    };

    return (
        <div className="task-detail-modal-overlay">
            <div className="task-detail-modal">
                <button
                    type="button"
                    className="task-detail-modal-close"
                    onClick={onClose}
                    aria-label="팝업 닫기"
                >
                    <img
                        src={closeIcon}
                        alt=""
                        className="task-detail-modal-close-icon"
                    />
                </button>

                <div className="task-detail-modal-content">
                    <div className="task-detail-modal-input-area">
                        <div className="task-detail-modal-input-wrapper">
                            <input
                                type="text"
                                className={`task-detail-modal-input ${isTooLong ? 'error' : ''}`}
                                value={text}
                                onChange={(e) => onChangeText(e.target.value)}
                            />

                            <button
                                type="button"
                                className="task-detail-modal-calendar-button"
                                onClick={handleClickCalendar}
                                aria-label="태스크 날짜 변경"
                            >
                                <img src={calendarIcon} alt="" />
                            </button>

                            <input
                                ref={dateInputRef}
                                type="date"
                                className="task-detail-modal-date-input"
                                value={taskDate}
                                onChange={handleChangeDate}
                                aria-label="태스크 날짜"
                            />
                            </div>

                            {isDateChanged && taskDate && (
                                <p className="task-detail-modal-changed-date">
                                    {formatTaskDate(taskDate)}
                                </p>
                            )}

                            {isTooLong && (
                                <p className="task-detail-modal-error">
                                    태스크는 20자 이내로 입력해주세요.
                                </p>
                            )}
                        </div>
                    
                        <div className="task-detail-modal-buttons">
                            <SmallButton 
                                onClick={onEdit} 
                                disabled={isTooLong || !text.trim() || !taskDate}
                            >
                                수정하기
                            </SmallButton>

                            <SmallButton onClick={onDelete}>
                                삭제하기
                            </SmallButton>
                        </div>
                </div>
                
            </div>
        </div>
    );
}

export default TaskDetailModal;