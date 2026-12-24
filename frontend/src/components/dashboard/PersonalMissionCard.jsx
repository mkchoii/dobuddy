import { useNavigate } from 'react-router-dom';
import watermarkImage from '../../assets/watermark.svg';
import missionCheckInProgress from '../../assets/icons/mission-check-in-progress.svg';
import missionCheckCompleted from '../../assets/icons/mission-check-completed.svg';
import './PersonalMissionCard.css';

const MISSION_ORDER = ['P1_CREATE', 'P2_COMPLETE', 'P3_REACTION'];

const getMissionLabel = (key, target) => {
    switch (key) {
        case 'P1_CREATE': return `이번 주 태스크 ${target}개 생성하기`;
        case 'P2_COMPLETE': return `이번 주 ${target}일 이상 태스크 달성하기`;
        case 'P3_REACTION': return `활동 피드에서 응원 ${target}번 보내기`;
        default: return '';
    }
};

const getMissionUnit = (key) => ({
    P1_CREATE: '개',
    P2_COMPLETE: '일',
    P3_REACTION: '번',
}[key]);

function PersonalMissionCard({ personalMission }) {
    const navigate = useNavigate();
    const missions = MISSION_ORDER.map((key) =>
        personalMission?.missionProgress?.find((mission) => mission.key === key)
    ).filter(Boolean);
    const isReactionLocked = missions.some(
        (mission) => mission.key === 'P3_REACTION' && mission.status === 'LOCKED'
    );

    return (
        <section className="personal-mission-card" aria-labelledby="personal-mission-title">
            <img className="personal-mission-watermark" src={watermarkImage} alt="" aria-hidden="true" />
            <div className="personal-mission-content">
                <div className="personal-mission-heading">
                    {personalMission?.weekIndex != null && (
                        <span className="personal-mission-week">{personalMission.weekIndex}주차</span>
                    )}
                    <h2 className="personal-mission-title" id="personal-mission-title">개인 미션</h2>
                </div>

                {missions.length > 0 ? (
                    <ul className="personal-mission-list">
                        {missions.map((mission) => {
                            const locked = mission.status === 'LOCKED';
                            const completed = mission.status === 'COMPLETED';
                            const current = Math.max(0, mission.current ?? 0);
                            const target = Math.max(0, mission.target ?? 0);
                            const percentage = target > 0 ? Math.min(100, (current / target) * 100) : 0;
                            const label = getMissionLabel(mission.key, target);

                            return (
                                <li className={`personal-mission-row${locked ? ' personal-mission-row-locked' : ''}`} key={mission.key}>
                                    <img
                                        className="personal-mission-check"
                                        src={completed ? missionCheckCompleted : missionCheckInProgress}
                                        alt=""
                                        aria-hidden="true"
                                    />
                                    <div className="personal-mission-details">
                                        <div className="personal-mission-line">
                                            <p className={`personal-mission-label${completed ? ' personal-mission-label-completed' : ''}`}>
                                                {label}
                                            </p>
                                            {locked ? (
                                                <span className="personal-mission-locked-label">잠김</span>
                                            ) : (
                                                <span className="personal-mission-count">
                                                    {current}<span className="personal-mission-target">/{target}{getMissionUnit(mission.key)}</span>
                                                </span>
                                            )}
                                        </div>
                                        <div
                                            className="personal-mission-bar"
                                            {...(!locked ? { role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': target, 'aria-valuenow': Math.min(current, target) } : { 'aria-hidden': true })}
                                        >
                                            {!locked && <div className="personal-mission-progress" style={{ width: `${percentage}%` }} />}
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <p className="personal-mission-empty">현재 진행 중인 개인 미션이 없습니다.</p>
                )}

                {isReactionLocked && (
                    <button type="button" className="personal-mission-button" onClick={() => navigate('/study/list')}>
                        스터디 참여하고 응원 미션 열기
                    </button>
                )}
            </div>
        </section>
    );
}

export default PersonalMissionCard;
