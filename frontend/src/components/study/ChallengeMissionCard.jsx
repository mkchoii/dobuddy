import missionCheckInProgress from '../../assets/icons/mission-check-in-progress.svg';
import missionCheckCompleted from '../../assets/icons/mission-check-completed.svg';

import './ChallengeMissionCard.css';

const MISSION_ORDER = ['C1_CREATE', 'C2_COMPLETE'];

function ChallengeMissionCard({ challengeMission, createTarget }) {
    if (!challengeMission) return null;

    const missions = MISSION_ORDER.map((key) =>
        challengeMission.missionProgress?.find((mission) => mission.key === key)
    ).filter(Boolean);

    const getMissionLabel = (mission) => {
        if (mission.key === 'C1_CREATE') {
            return createTarget != null
                ? `팀원 전원 이번 주 태스크 ${createTarget}개 이상 생성`
                : '팀원 전원 이번 주 태스크 생성 미션 달성';
        }

        return `팀 전체 이번 주 달성 태스크 합계 ${mission.target}개 이상`;
    };

    return (
        <section className="challenge-mission-card" aria-labelledby="challenge-mission-title">
            <div className="challenge-mission-header">
                <span className="challenge-mission-week">{challengeMission.weekIndex}주차</span>
                <h2 className="challenge-mission-title" id="challenge-mission-title">
                    {challengeMission.cohortNo}기 챌린지 미션
                </h2>
            </div>

            <ul className="challenge-mission-list">
                {missions.map((mission) => {
                    const completed = mission.status === 'COMPLETED';
                    const current = Math.max(0, mission.current ?? 0);
                    const target = Math.max(0, mission.target ?? 0);
                    const percent = target > 0 ? Math.min(100, (current / target) * 100) : 0;
                    const label = getMissionLabel(mission);
                    const unit = mission.key === 'C1_CREATE' ? '명' : '개';

                    return (
                        <li className="challenge-mission-row" key={mission.key}>
                            <img
                                className="challenge-mission-check"
                                src={completed ? missionCheckCompleted : missionCheckInProgress}
                                alt=""
                                aria-hidden="true"
                            />
                            <div className="challenge-mission-details">
                                <div className="challenge-mission-line">
                                    <p className={`challenge-mission-label${completed ? ' challenge-mission-label-completed' : ''}`}>
                                        {label}
                                    </p>
                                    <span className="challenge-mission-count">
                                        {current}<span className="challenge-mission-target">/{target}{unit}</span>
                                    </span>
                                </div>
                                <div
                                    className="challenge-mission-bar"
                                    role="progressbar"
                                    aria-label={label}
                                    aria-valuemin={0}
                                    aria-valuemax={target}
                                    aria-valuenow={Math.min(current, target)}
                                >
                                    <div className="challenge-mission-progress" style={{ width: `${percent}%` }} />
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

export default ChallengeMissionCard;
