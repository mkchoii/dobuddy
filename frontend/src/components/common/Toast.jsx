import { useEffect } from 'react';
import toastFox from '../../assets/icons/toast-fox.svg';

import './Toast.css';

const EXIT_DURATION = 200;

function Toast({ message, onClose, duration = 2000, className = '' }) {
    const visibleDuration = Math.max(0, duration);

    useEffect(() => {
        if (!message || !onClose) return undefined;

        const timer = setTimeout(onClose, visibleDuration + EXIT_DURATION);
        return () => clearTimeout(timer);
    }, [message, onClose, visibleDuration]);

    if (!message) return null;

    return (
        <div
            key={message}
            className={`toast${onClose ? ' toast-auto-close' : ''}${className ? ` ${className}` : ''}`}
            style={{ '--toast-visible-duration': `${visibleDuration}ms` }}
            role="status"
            aria-live="polite"
        >
            <img className="toast-fox" src={toastFox} alt="" aria-hidden="true" />
            <p className="toast-message">{message}</p>
        </div>
    );
}

export default Toast;
