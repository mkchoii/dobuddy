import { useEffect, useState } from 'react';
import { updateFinalGoal } from '../api/userApi';
import { createGoal, updateGoal, deleteGoal } from '../api/goalApi';

import UserHeader from '../components/layout/UserHeader';
import MissionCard from '../components/dashboard/MissionCard';
// import PersonalizedProgressCard from '../components/dashboard/PersonalizedProgressCard';
import WeekCalendar from '../components/dashboard/WeekCalendar';
import TaskListCard from '../components/dashboard/TaskListCard';
import FinalGoalEditModal from '../components/modal/FinalGoalEditModal';
import GoalManagementModal from '../components/modal/GoalManagementModal';

// import vectorIcon from '../assets/icons/vector.svg';
import goalIcon from '../assets/icons/goal.svg';

import {
    getDashboard,
    updateTaskCompletion,
    updateTask,
    deleteTask,
    createTask,
} from '../api/dashboardApi';

import './DashboardPage.css';
import { 
    trackApiRequestFailed, 
    trackGoalCreated, 
    trackGoalDeleted, 
    // trackGoalSummaryCardViewed, 
    trackGoalUpdated, 
    trackTaskCompleted, 
    trackTaskCompletedCanceled, 
    trackTaskCreated, 
    trackTaskDeleted, 
    trackTaskUpdated ,
    trackGuestAction
} from '../amplitude';
import { handleApiError } from '../handleApiError';

import {
    getDemoDashboard,
    updateDemoFinalGoal,
    createDemoGoal,
    updateDemoGoal,
    deleteDemoGoal,
    createDemoTask,
    updateDemoTaskCompletion,
    updateDemoTask,
    deleteDemoTask
} from '../demoDashboard';

function DashboardPage() {
    const [dashboard, setDashboard] = useState(null);
    /// const [topCardMode, setTopCardMode] = useState('finalGoal');
    const [isFinalGoalEditModalOpen, setIsFinalGoalEditModalOpen] = useState(false);
    const [isGoalManagementOpen, setIsGoalManagementOpen] = useState(false);
    const [finalGoalInput, setFinalGoalInput] = useState('');
    // const [selectedGoalId, setSelectedGoalId] = useState(null);
    const [error, setError] = useState(null);

    const isDemo = sessionStorage.getItem('isDemo') === 'true';
    const refreshDemoDashboard = (date = dashboard?.selectedDate) => {
        setDashboard(getDemoDashboard(date));
    };

    // 대시보드 조회 및 날짜 선택
    const loadDashboard = async (date) => {
        // 데모 모드
        if (isDemo) {
            setDashboard(getDemoDashboard(date));
            return;
        }

        try {
            const data = await getDashboard(date);
            setDashboard(data);
        } catch (error) {
            if (handleApiError(error)) return;

            console.error(error);
            setError('대시보드를 불러오지 못했습니다.');
        }
    };

    useEffect(() => {
        loadDashboard();
    }, []);

    const handleSelectDate = (date) => {
        loadDashboard(date);
    };

    // 상단 카드 더보기
    /*
    const handleClickMore = () => {
        if (topCardMode === 'finalGoal') {
            if (isDemo) {
            trackGuestAction({
                action: 'goalsummarycard_viewed',
                page_name: 'DashboardPage'
            });
        } else {
            trackGoalSummaryCardViewed();
        }
            
            const goals = dashboard.goalProgress;

            if (goals.length > 0) {
                const randomIndex = Math.floor(
                    Math.random() * goals.length
                );

                setSelectedGoalId(
                    goals[randomIndex].goalId
                );
            }

            setTopCardMode('personalized');
        } else {
            setTopCardMode('finalGoal');
        }
    }; */

    // 최종 목표 수정 팝업 열기
    const handleOpenFinalGoalEditPopup = () => {
        setFinalGoalInput(dashboard.finalGoal ?? '');
        setIsFinalGoalEditModalOpen(true);
    };

    // 최종 목표 수정 팝업 닫기
    const handleCloseFinalGoalEditPopup = () => {
        setFinalGoalInput('');
        setIsFinalGoalEditModalOpen(false);
    };

    // 최종 목표 수정
    const handleConfirmFinalGoal = async () => {
        const trimmedValue = finalGoalInput.trim();

        // 빈 값이면 기존 값 유지하고 팝업만 닫기
        if (!trimmedValue) {
            setFinalGoalInput('');
            setIsFinalGoalEditModalOpen(false);
            return;
        }

        // 데모 모드
        if (isDemo) {
            updateDemoFinalGoal(trimmedValue);
            refreshDemoDashboard();

            setFinalGoalInput('');
            setIsFinalGoalEditModalOpen(false);
            return;
        }

        try {
            const updated = await updateFinalGoal(trimmedValue);

            setDashboard((prev) => ({
                ...prev,
                finalGoal: updated.finalGoal,
            }));

            setFinalGoalInput('');
            setIsFinalGoalEditModalOpen(false);
        } catch (error) {
            if (handleApiError(error)) return;
            console.error(error);
        }
    };

    // 태스크 완료
    const handleCheckTask = async (taskId, isCompleted) => {
        // 데모 모드
        if (isDemo) {
            updateDemoTaskCompletion(taskId, !isCompleted);
            refreshDemoDashboard();

            trackGuestAction({
                action: !isCompleted ? 'task_completed' : 'taskcompletion_canceled',
                page_name: 'DashboardPage'
            });

            return;
        }

        try {
            const data = await updateTaskCompletion(
                taskId,
                !isCompleted
            );

            if (data.isNewlyCompleted) {
                trackTaskCompleted(data);
            } else if (data.isNewlyCanceled) {
                trackTaskCompletedCanceled(data);
            }

            setDashboard((prev) => {
                // 태스크 완료 상태 업데이트
                const updatedGoals = prev.goals.map((goal) => ({
                    ...goal,
                    tasks: goal.tasks.map((task) =>
                        task.taskId === data.taskId
                            ? { ...task, isCompleted: data.isCompleted }
                            : task
                    ),
                }));

                // 선택한 날짜에 완료된 태스크가 하나라도 있는지 확인
                const hasCompletedTask = updatedGoals.some((goal) =>
                    goal.tasks.some((task) => task.isCompleted)
                );

                // 달성 날짜 업데이트
                const achievedDates = new Set(prev.achievedDates ?? []);

                if (hasCompletedTask) {
                    achievedDates.add(prev.selectedDate);
                } else {
                    achievedDates.delete(prev.selectedDate);
                }

                return {
                    ...prev,
                    weeklyProgress: data.weeklyProgress,
                    goalProgress: data.goalProgress,
                    achievedDates: [...achievedDates],
                    goals: updatedGoals,
                };
            });
        } catch (error) {
            trackApiRequestFailed({
                requestName: 'task_complete',
                statusCode: error.status ?? null,
                errorCode: error.errorCode ?? null
            });
            if (handleApiError(error)) return;
            console.error(error);
        }
    };

    // 태스크 수정
    const handleEditTask = async (taskId, content, taskDate) => {
        const originalTask = dashboard.goals
            .flatMap(goal => goal.tasks)
            .find(task => task.taskId === taskId);

        if (!originalTask) {
            return false; 
        }

         // 변경된 필드만 전달
        const updatedContent =
            content !== originalTask.content ? content : null;

        const updatedTaskDate =
            taskDate !== dashboard.selectedDate ? taskDate : null;

        // 변경 사항이 없으면 API 호출 없이 모달 닫기
        if (updatedContent === null && updatedTaskDate === null) {
            return true;
        }

        // 데모 모드
        if (isDemo) {
            updateDemoTask(taskId, updatedContent, updatedTaskDate);
            refreshDemoDashboard();

            trackGuestAction({
                action: 'task_updated',
                page_name: 'DashboardPage'
            });

            return true;
        }

        try {
            const data = await updateTask(taskId, updatedContent, updatedTaskDate);

            trackTaskUpdated(data);

            await loadDashboard(dashboard.selectedDate);

            return true;
        } catch (error) {
            if (handleApiError(error)) return false;

            console.error(error);
            return false;
        }
    };

    // 태스크 삭제
    const handleDeleteTask = async (taskId) => {
        // 데모 모드
        if (isDemo) {
            deleteDemoTask(taskId);
            refreshDemoDashboard();

            trackGuestAction({
                action: 'task_deleted',
                page_name: 'DashboardPage'
            });

            return true;
        }

        try {
            const data = await deleteTask(taskId);

            trackTaskDeleted(data);

            setDashboard((prev) => ({
                ...prev,

                // 달성률 갱신
                weeklyProgress: data.weeklyProgress,
                goalProgress: data.goalProgress,

                // 태스크 삭제
                goals: prev.goals.map((goal) => ({
                    ...goal,
                    tasks: goal.tasks.filter(
                        (task) => task.taskId !== taskId
                    ),
                })),
            }));

            return true;
        } catch (error) {
            if (handleApiError(error)) return;
            console.error(error);
            return false;
        }
    };

    // 태스크 추가
    const handleCreateTask = async (
        goalId,
        taskDate,
        content
    ) => {
        // 데모 모드
        if (isDemo) {
            createDemoTask(goalId, taskDate, content);
            refreshDemoDashboard();

            trackGuestAction({
                action: 'task_created',
                page_name: 'DashboardPage'
            });

            return true;
        }

        try {
            const data = await createTask(
                goalId,
                taskDate,
                content
            );

            trackTaskCreated(data);

            setDashboard((prev) => ({
                ...prev,

                // 달성률 갱신
                weeklyProgress: data.weeklyProgress,
                goalProgress: data.goalProgress,

                // 태스크 추가
                goals: prev.goals.map((goal) =>
                    goal.goalId === data.goalId
                        ? {
                            ...goal,
                            tasks: [
                                data,
                                ...goal.tasks,
                            ],
                        }
                        : goal
                ),
            }));

            return true;
        } catch (error) {
            if (handleApiError(error)) return;
            console.error(error);
            return false;
        }
    };

    // 세부 목표 생성
    const handleCreateGoal = async (category, goalName) => {
        // 데모 모드
        if (isDemo) {
            createDemoGoal(category, goalName);
            refreshDemoDashboard();

            trackGuestAction({
                action: 'tgoal_created',
                page_name: 'DashboardPage'
            });

            return true;
        }

        try {
            const createdGoal = await createGoal(category,goalName);

            const goalCategories = [
                ...dashboard.goals.map(goal => goal.category),
                createdGoal.category
            ];

            trackGoalCreated(createdGoal, goalCategories);

            setDashboard((prev) => ({
                ...prev,

                goals: [
                    {
                        ...createdGoal,
                        tasks: [],
                    },
                    ...prev.goals,
                ],

                goalProgress: [
                    {
                        goalId: createdGoal.goalId,
                        goalName: createdGoal.goalName,
                        category: createdGoal.category,
                        achievementRate: null,
                    },
                    ...prev.goalProgress,
                ],
            }));

            return true;
        } catch (error) {
            trackApiRequestFailed({
                requestName: 'goal_create',
                statusCode: error.status ?? null,
                errorCode: error.errorCode ?? null
            });
            if (handleApiError(error)) return;
            console.error(error);
            return false;
        }
    };

    // 세부 목표 수정
    const handleUpdateGoal = async (
        goalId,
        category,
        goalName
    ) => {
        // 데모 모드
        if (isDemo) {
            updateDemoGoal(goalId, category, goalName);
            refreshDemoDashboard();

            trackGuestAction({
                action: 'goal_updated',
                page_name: 'DashboardPage'
            });

            return true;
        }

        try {
            const updatedGoal = await updateGoal(
                goalId, {
                category,
                goalName,
            });

            const goalCategories = dashboard.goals.map(goal => 
                goal.goalId === goalId 
                ? updatedGoal.category
                : goal.category
            );

            trackGoalUpdated(updatedGoal, goalCategories);

            setDashboard((prev) => ({
                ...prev,

                goals: prev.goals.map((goal) =>
                    goal.goalId === goalId
                        ? {
                            ...goal,
                            category: updatedGoal.category,
                            goalName: updatedGoal.goalName,
                        }
                        : goal
                ),

                goalProgress: prev.goalProgress.map((goal) =>
                    goal.goalId === goalId
                        ? {
                            ...goal,
                            category: updatedGoal.category,
                            goalName: updatedGoal.goalName,
                        }
                        : goal
                ),
            }));

            return true;
        } catch (error) {
            if (handleApiError(error)) return;
            console.error(error);
            return false;
        }
    };

    // 세부 목표 삭제
    const handleDeleteGoal = async (goalId) => {
        // 데모 모드
        if (isDemo) {
            deleteDemoGoal(goalId);
            refreshDemoDashboard();

            trackGuestAction({
                action: 'goal_deleted',
                page_name: 'DashboardPage'
            });

            return true;
        }
        
        try {
            const data = await deleteGoal(goalId);

            const remainingGoals = dashboard.goals.filter(
                goal => goal.goalId !== goalId
            );

            trackGoalDeleted(data, remainingGoals.map(goal => goal.category));

            setDashboard((prev) => ({
                ...prev,

                goals: prev.goals.filter(
                    (goal) => goal.goalId !== goalId
                ),

                goalProgress: prev.goalProgress.filter(
                    (goal) => goal.goalId !== goalId
                ),
            }));

            return true;
        } catch (error) {
            if (handleApiError(error)) return;
            console.error(error);
            return false;
        }
    };

    if (error) {
        return <div claassName="dashboard-error">{error}</div>;
    }

    if (!dashboard) {
        return <div className="dashboard-loading">대시보드를 불러오는 중입니다...</div>;
    }

    return (
        <>
            <UserHeader />
       
            <div className="dashboard-page">
                <div className="dashboard-container">

                    <main className="dashboard-content">
                        {/*
                        <button
                            type="button"
                            className="dashboard-more-button"
                            onClick={handleClickMore}
                        >
                            더보기

                            <img
                                src={vectorIcon}
                                alt=""
                                className="dashboard-more-icon"
                            />
                        </button>

                        {topCardMode === 'finalGoal' ? (
                            <GoalSummaryCard
                                finalGoal={dashboard.finalGoal}
                                weeklyProgress={dashboard.weeklyProgress}
                                onClickEditIcon={
                                    handleOpenFinalGoalEditPopup
                                }
                            />
                        ) : (
                            <PersonalizedProgressCard
                                nickname={dashboard.nickname}
                                goalProgress={dashboard.goalProgress}
                                selectedGoalId={selectedGoalId}
                            />
                        )} */}

                        <MissionCard/>

                        <WeekCalendar
                            selectedDate={dashboard.selectedDate}
                            achievedDates={dashboard.achievedDates ?? []}
                            onSelectDate={handleSelectDate}
                        />

                        <button
                            type="button"
                            className="goal-manage-button"
                            onClick={() => setIsGoalManagementOpen(true)}
                        >
                            <img src={goalIcon} alt="" className="goal-manage-icon" />
                            <span>세부목표 관리</span>
                        </button>

                        <TaskListCard
                            selectedDate={dashboard.selectedDate}
                            goals={dashboard.goals}
                            onCheckTask={handleCheckTask}
                            onEditTask={handleEditTask}
                            onDeleteTask={handleDeleteTask}
                            onCreateTask={handleCreateTask}
                        />
                    </main>

                    {isFinalGoalEditModalOpen && (
                        <FinalGoalEditModal
                            value={finalGoalInput}
                            onChangeText={setFinalGoalInput}
                            onConfirm={handleConfirmFinalGoal}
                            onClose={handleCloseFinalGoalEditPopup}
                        />
                    )}

                    {isGoalManagementOpen && (
                        <GoalManagementModal
                            goals={dashboard.goals}
                            onCreate={handleCreateGoal}
                            onUpdate={handleUpdateGoal}
                            onDelete={handleDeleteGoal}
                            onClose={() => setIsGoalManagementOpen(false)}
                        />
                    )}
                </div>
            </div>
        </>
    );
}

export default DashboardPage;