export const CATEGORIES = [
    { value: 'CERTIFICATE', label: '어학·자격증', placeholder: '토익, 컴활 등 입력'},
    { value: 'PORTFOLIO', label: '자소서·포폴', placeholder: '자기소개서, 포트폴리오 등 입력' },
    { value: 'PROJECT', label: '프로젝트', placeholder: '공모전, 팀 프로젝트 등 입력' },
    { value: 'STUDY', label: '공부', placeholder: '공부 내용 입력' },
];

export function getGoalColors(goals) {
    const categoryCounts = new Map();
    const colors = new Map();
    const variants = ['', '-dark', '-light'];

    goals.forEach((goal) => {
        const category = goal.category?.toLowerCase();
        const index = categoryCounts.get(category) ?? 0;
        categoryCounts.set(category, index + 1);
        colors.set(goal.goalId, `var(--category-${category}-color${variants[index % variants.length]}, #9461ff)`);
    });

    return colors;
}
