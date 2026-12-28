import { apiFetch } from './apiFetch';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export async function getWeeklyReport(weekStart, month) {
    const params = new URLSearchParams();
    if (weekStart) params.set('weekStart', weekStart);
    if (month) params.set('month', month);
    const query = params.toString();
    const response = await apiFetch(`${API_BASE_URL}/report${query ? `?${query}` : ''}`, {
        method: 'GET',
    });

    if (!response.ok) {
        let message = '주간 리포트를 불러오지 못했습니다.';

        try {
            const data = await response.json();
            message = data.message || message;
        } catch {
            // 응답 본문이 없는 경우 기본 메시지를 사용한다.
        }

        throw new Error(message);
    }

    return response.json();
}
