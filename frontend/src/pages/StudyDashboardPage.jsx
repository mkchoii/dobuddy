import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { addFeedReaction, deleteFeedReaction, getFeeds, getMatchingGoals, getStudyDashboard, getStudyMemberDetail, updateStudyGoal } from '../api/studyApi';
import { getDashboard } from '../api/dashboardApi';

import UserHeader from '../components/layout/UserHeader';
import ChallengeMissionCard from '../components/study/ChallengeMissionCard';
import StudyMemberList from '../components/study/StudyMemberList';
import FeedCard from '../components/feed/FeedCard';
import StudyCategoryFilter from '../components/study/StudyCategoryFilter';
import Toast from '../components/common/Toast';
import StudyMemberDetailModal from '../components/modal/StudyMemberDetailModal';
import StudyGoalManageModal from '../components/modal/StudyGoalManageModal';
import { handleApiError } from '../handleApiError';

import './StudyDashboardPage.css';
import vectorIcon from '../assets/icons/vector.svg';
import linkIcon from '../assets/icons/link.svg';
import { trackStudyMemberModalViewed } from '../amplitude';

function StudyDashboardPage({ studyId }) {
    const navigate = useNavigate();

    const [dashboard, setDashboard] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');
    const [activeTab, setActiveTab] = useState('members');
    const [selectedCategory, setSelectedCategory] = useState('ALL');
    const [createTarget, setCreateTarget] = useState(null);
    const [feeds, setFeeds] = useState([]);
    const [isFeedLoading, setIsFeedLoading] = useState(false);
    const [feedError, setFeedError] = useState('');
    const [reactionErrors, setReactionErrors] = useState({});
    const [pendingFeedIds, setPendingFeedIds] = useState(new Set());
    const [toastQueue, setToastQueue] = useState([]);
    const pendingFeedIdsRef = useRef(new Set());
    const reactionQueueRef = useRef(Promise.resolve());
    const feedListRef = useRef(null);
    const feedRevisionRef = useRef(0);
    const nextToastIdRef = useRef(0);
    const closeToast = useCallback(() => setToastQueue((queue) => queue.slice(1)), []);

    const [selectedMember, setSelectedMember] = useState(null);
    const [isMemberLoading, setIsMemberLoading] = useState(false);
    const [memberError, setMemberError] = useState('');

    const [isGoalManageOpen, setIsGoalManageOpen] = useState(false);
    const [matchingGoals, setMatchingGoals] = useState([]);
    const [isMatchingGoalLoading, setIsMatchingGoalLoading] = useState(false);
    const [isGoalManageSaving, setIsGoalManageSaving] = useState(false);

    useEffect(() => {
        let cancelled = false;

        const loadDashboard = async () => {
            try {
                setIsLoading(true);
                setErrorMessage('');
                setCreateTarget(null);

                const data = await getStudyDashboard(studyId);
                if (cancelled) return;
                setDashboard(data);

                if (data.challengeMission) {
                    try {
                        const personalDashboard = await getDashboard();
                        const personalMission = personalDashboard.personalMission;
                        const challenge = data.challengeMission;
                        const sameWeek = personalMission?.cohortNo === challenge.cohortNo
                            && personalMission?.weekIndex === challenge.weekIndex
                            && personalMission?.weekStart === challenge.weekStart;
                        if (!cancelled && sameWeek) {
                            const p1 = personalMission.missionProgress?.find((mission) => mission.key === 'P1_CREATE');
                            setCreateTarget(p1?.target ?? null);
                        }
                    } catch (error) {
                        if (!cancelled && !handleApiError(error)) {
                            console.error('개인 미션 목표를 불러오지 못했습니다.', error);
                        }
                    }
                }
            } catch (error) {
                if (cancelled) return;
                if (handleApiError(error)) return;
                setErrorMessage(error.message);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        loadDashboard();
        return () => { cancelled = true; };
    }, [studyId]);

    useEffect(() => {
        if (activeTab !== 'feed') return undefined;
        let cancelled = false;
        const revision = feedRevisionRef.current;

        const loadFeeds = async () => {
            setIsFeedLoading(true);
            setFeedError('');
            try {
                const data = await getFeeds();
                if (!cancelled && revision === feedRevisionRef.current) {
                    setFeeds(data.feeds);
                }
            } catch (error) {
                if (!cancelled && !handleApiError(error)) setFeedError(error.message);
            } finally {
                if (!cancelled) setIsFeedLoading(false);
            }
        };

        loadFeeds();
        return () => { cancelled = true; };
    }, [activeTab, studyId]);

    useEffect(() => {
        const list = feedListRef.current;
        if (!list) return undefined;
        if (feeds.length <= 4) {
            list.style.removeProperty('max-height');
            return undefined;
        }

        const cards = list.querySelectorAll('.study-feed-card');
        const updateHeight = () => {
            const first = cards[0]?.getBoundingClientRect();
            const fourth = cards[3]?.getBoundingClientRect();
            if (first && fourth) list.style.maxHeight = `${Math.ceil(fourth.bottom - first.top)}px`;
        };
        updateHeight();
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateHeight);
        cards.forEach((card, index) => { if (index < 4) observer?.observe(card); });
        window.addEventListener('resize', updateHeight);
        return () => {
            observer?.disconnect();
            window.removeEventListener('resize', updateHeight);
        };
    }, [activeTab, feeds.length, isFeedLoading, feedError]);

    const handleReaction = async (feed, reactionType) => {
        if (pendingFeedIdsRef.current.has(feed.feedId)) return;
        if (feed.myReaction && feed.myReaction !== reactionType) {
            return;
        }

        pendingFeedIdsRef.current.add(feed.feedId);
        setPendingFeedIds(new Set(pendingFeedIdsRef.current));
        setReactionErrors((errors) => ({ ...errors, [feed.feedId]: '' }));
        const previousReaction = reactionQueueRef.current;
        let releaseQueue;
        reactionQueueRef.current = new Promise((resolve) => { releaseQueue = resolve; });
        try {
            await previousReaction;
            const data = feed.myReaction === reactionType
                ? await deleteFeedReaction(feed.feedId)
                : await addFeedReaction(feed.feedId, reactionType);
            feedRevisionRef.current += 1;
            setFeeds((previous) => previous.map((item) => item.feedId === feed.feedId
                ? { ...item, myReaction: data.myReaction, reactionCounts: data.reactionCounts }
                : item));

            const personalMission = data.personalMission;
            const missionKeys = ['P1_CREATE', 'P2_COMPLETE', 'P3_REACTION'];
            const completionFlags = personalMission
                ? Object.fromEntries(missionKeys.map((key) => [key,
                    personalMission.missionProgress?.some((mission) => mission.key === key && mission.status === 'COMPLETED') ?? false]))
                : null;
            setDashboard((previous) => previous && ({
                ...previous,
                members: (previous.members ?? []).map((member) => (member.me ?? member.isMe)
                    ? { ...member, personalMission: completionFlags }
                    : member),
            }));

            const messages = [];
            if (data.isMissionFirstAchieved === true) messages.push({ message: '「팀원 응원하기」 개인 미션 완료 🎉' });
            if (data.showDailyReactionLimitToast === true) {
                messages.push({ message: '응원하기는 개인 미션에서 하루 3번까지 반영됩니다.\n내일 또 응원하러 와주세요!', className: 'toast-daily-limit' });
            }
            if (messages.length) {
                const toasts = messages.map((toast) => ({ id: ++nextToastIdRef.current, ...toast }));
                setToastQueue((queue) => [...queue, ...toasts]);
            }
        } catch (error) {
            if (!handleApiError(error)) {
                setReactionErrors((errors) => ({ ...errors, [feed.feedId]: error.message }));
            }
        } finally {
            pendingFeedIdsRef.current.delete(feed.feedId);
            setPendingFeedIds(new Set(pendingFeedIdsRef.current));
            releaseQueue();
        }
    };

    const handleMemberClick = async (member) => {
        try {
            setIsMemberLoading(true);
            setMemberError('');

            const data = await getStudyMemberDetail(studyId, member.studyMemberId);
            trackStudyMemberModalViewed({
                studyId,
                viewedUserId: member.userId,
                isSelfViewed: member.me ?? member.isMe,
            });
            setSelectedMember(data);
        } catch (error) {
            if (handleApiError(error)) return;
            setMemberError(error.message);
        } finally {
            setIsMemberLoading(false);
        }
    };

    const handleOpenGoalManage = async () => {
        try {
            setIsMatchingGoalLoading(true);

            const data = await getMatchingGoals(studyId);

            setMatchingGoals(data.goals);
            setIsGoalManageOpen(true);
        } catch (error) {
            if (handleApiError(error)) return;
            alert(error.message);
        } finally {
            setIsMatchingGoalLoading(false);
        }
    };

    const handleConfirmGoalManage = async (selectedGoalIds) => {
        try {
            setIsGoalManageSaving(true);

            await updateStudyGoal(studyId, selectedGoalIds);

            const revision = feedRevisionRef.current;
            try {
                const updatedDashboard = await getStudyDashboard(studyId);
                setDashboard((previous) => {
                    if (revision === feedRevisionRef.current || !previous) return updatedDashboard;

                    const myMission = previous.members?.find((member) => member.me ?? member.isMe)?.personalMission;
                    return {
                        ...updatedDashboard,
                        members: updatedDashboard.members.map((member) => (member.me ?? member.isMe)
                            ? { ...member, personalMission: myMission }
                            : member),
                    };
                });
            } catch (error) {
                if (!handleApiError(error)) {
                    alert('세부목표는 저장됐지만 스터디원 목록을 갱신하지 못했습니다. 화면을 다시 열어주세요.');
                }
            }
            setIsGoalManageOpen(false);
        } catch (error) {
            if (handleApiError(error)) return;
            alert(error.message);
        } finally {
            setIsGoalManageSaving(false);
        }
    };

    const filteredMembers = (dashboard?.members ?? []).filter((member) =>
        selectedCategory === 'ALL' || member.category === selectedCategory
    );

    return (
        <div className="study-dashboard-screen">
            <UserHeader />
            {toastQueue.length > 0 && (
                <Toast key={toastQueue[0].id} message={toastQueue[0].message} className={toastQueue[0].className} onClose={closeToast} duration={2000} />
            )}
            <div className="study-dashboard-page">
                <div className="study-dashboard-container">
                    <main className="study-dashboard-content">
                        <div className="study-dashboard-button-row">
                            <button 
                            className="study-goal-manage-button" 
                            onClick={handleOpenGoalManage} 
                            disabled={isMatchingGoalLoading}
                            >
                                <img src={linkIcon} alt="" className="study-goal-manage-icon" />
                                <span>연동 세부목표 관리</span>
                            </button>

                            <button
                                type="button"
                                className="study-dashboard-list-button"
                                onClick={() => navigate('/study/list')}
                            >
                                스터디 목록
                                <img
                                    src={vectorIcon}
                                    alt=""
                                    className="study-dashboard-list-icon"
                                />
                            </button>
                        </div>
                        
                        {isLoading ? (
                            <div className="study-dashboard-message">
                                스터디 대시보드를 불러오는 중입니다.
                            </div>
                        ) : errorMessage ? (
                            <div className="study-dashboard-message">
                                {errorMessage}
                            </div>
                        ) : dashboard ? (
                            <>
                                <ChallengeMissionCard challengeMission={dashboard.challengeMission} createTarget={createTarget} />

                                <div className="study-dashboard-tabs" role="tablist" aria-label="팀 스페이스 메뉴">
                                    <button
                                        type="button"
                                        id="study-members-tab"
                                        role="tab"
                                        aria-selected={activeTab === 'members'}
                                        aria-controls="study-members-panel"
                                        className={`study-dashboard-tab${activeTab === 'members' ? ' selected' : ''}`}
                                        onClick={() => setActiveTab('members')}
                                    >
                                        스터디원 목록
                                    </button>
                                    <button
                                        type="button"
                                        id="study-feed-tab"
                                        role="tab"
                                        aria-selected={activeTab === 'feed'}
                                        aria-controls="study-feed-panel"
                                        className={`study-dashboard-tab${activeTab === 'feed' ? ' selected' : ''}`}
                                        onClick={() => setActiveTab('feed')}
                                    >
                                        활동 피드
                                    </button>
                                </div>

                                {activeTab === 'members' ? (
                                    <section className="study-dashboard-panel" id="study-members-panel" role="tabpanel" aria-labelledby="study-members-tab">
                                        <div className="study-dashboard-category-filter">
                                            <StudyCategoryFilter
                                                selectedCategory={selectedCategory}
                                                onSelectCategory={setSelectedCategory}
                                            />
                                        </div>
                                        <StudyMemberList
                                            members={filteredMembers}
                                            onMemberClick={handleMemberClick}
                                        />
                                        {isMemberLoading && <p className="study-dashboard-member-message">멤버 정보를 불러오는 중입니다.</p>}
                                        {memberError && <p className="study-dashboard-member-message" role="alert">{memberError}</p>}
                                    </section>
                                ) : (
                                    <section className="study-dashboard-panel" id="study-feed-panel" role="tabpanel" aria-labelledby="study-feed-tab">
                                        {isFeedLoading ? (
                                            <p className="study-dashboard-feed-message">활동 피드를 불러오는 중입니다.</p>
                                        ) : feedError ? (
                                            <p className="study-dashboard-feed-message" role="alert">{feedError}</p>
                                        ) : feeds.length === 0 ? (
                                            <p className="study-dashboard-feed-message">아직 활동 피드가 없습니다.</p>
                                        ) : (
                                            <div ref={feedListRef} className="study-feed-list">
                                                {feeds.map((feed) => (
                                                    <FeedCard
                                                        key={feed.feedId}
                                                        feed={feed}
                                                        isPending={pendingFeedIds.has(feed.feedId)}
                                                        reactionError={reactionErrors[feed.feedId]}
                                                        onReaction={handleReaction}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </section>
                                )}
                            </>
                        ) : null}
                    </main>
                    {selectedMember && (
                        <StudyMemberDetailModal
                            member={selectedMember}
                            goals={selectedMember.goals}
                            onClose={() => setSelectedMember(null)}
                        />
                    )}
                    {isGoalManageOpen && (
                        <StudyGoalManageModal 
                        goals={matchingGoals} 
                        studyCategory={dashboard.category}
                        onClose={() => setIsGoalManageOpen(false)} 
                        onConfirm={handleConfirmGoalManage}
                        isSaving={isGoalManageSaving}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

export default StudyDashboardPage;
