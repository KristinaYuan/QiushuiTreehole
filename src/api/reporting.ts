import { isDemo } from './demo';
import { request } from './transport';

export type ReportTarget = { pid: number; cid?: number };

export async function fetchReportReasons(signal?: AbortSignal) {
    if (isDemo)
        return [
            { id: 1, contents: '骚扰或人身攻击' },
            { id: 2, contents: '广告或垃圾信息' },
            { id: 3, contents: '其他' },
        ];
    const reasons = await request<{ id: number; contents: string }[]>('/report_content', { signal });
    return Array.isArray(reasons) ? reasons : [];
}

export async function reportContent({ pid, cid }: ReportTarget, reason: number, other: string) {
    if (isDemo) return;
    await request(cid === undefined ? `/pku_report/${pid}` : '/pku_comment/report', {
        method: 'POST',
        body: JSON.stringify(cid === undefined ? { reason, other } : { cid, reason, other }),
    });
}
