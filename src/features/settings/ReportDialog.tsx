import { useEffect, useRef, useState } from 'react';
import { fetchReportReasons, reportContent, type ReportTarget } from '../../api';
import { SettingsDialog } from './SettingsDialog';

export function ReportDialog({
    target,
    onClose,
    onReported,
}: {
    target: ReportTarget;
    onClose: () => void;
    onReported: () => void;
}) {
    const [reasons, setReasons] = useState<Awaited<ReturnType<typeof fetchReportReasons>>>([]);
    const [attempt, setAttempt] = useState(0);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const submitting = useRef(false);
    const [reason, setReason] = useState('');
    const [other, setOther] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        void fetchReportReasons(controller.signal)
            .then((items) => {
                if (controller.signal.aborted) return;
                setReasons(items);
                if (!items.length) setError('暂时没有可选的举报理由');
            })
            .catch((failure: unknown) => {
                if (!controller.signal.aborted)
                    setError(failure instanceof Error ? failure.message : '加载举报理由失败');
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [attempt]);

    async function submit() {
        if (submitting.current || !reasons.some((item) => String(item.id) === reason)) return;
        submitting.current = true;
        setBusy(true);
        setError('');
        try {
            await reportContent(target, Number(reason), other.trim());
            onReported();
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : '举报提交失败');
        } finally {
            submitting.current = false;
            setBusy(false);
        }
    }

    return (
        <SettingsDialog
            title={target.cid === undefined ? '举报帖子' : '举报回复'}
            titleId="report-title"
            closeLabel="关闭举报"
            onClose={onClose}
            dismissible={!busy}
            footer={
                <button
                    type="submit"
                    form="report-form"
                    className="primary-button"
                    disabled={!reason || busy || loading}
                >
                    {busy ? '正在提交…' : '提交举报'}
                </button>
            }
        >
            <form
                id="report-form"
                className="report-fields"
                onSubmit={(event) => {
                    event.preventDefault();
                    void submit();
                }}
            >
                <p>{target.cid === undefined ? `#${target.pid}` : `#${target.pid} · 回复 ${target.cid}`}</p>
                <label>
                    举报理由
                    <select
                        required
                        disabled={busy || loading || !reasons.length}
                        value={reason}
                        onChange={(event) => setReason(event.currentTarget.value)}
                    >
                        <option value="">{loading ? '正在加载…' : '请选择'}</option>
                        {reasons.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.contents}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    补充说明（选填）
                    <textarea
                        rows={3}
                        value={other}
                        disabled={busy}
                        onChange={(event) => setOther(event.currentTarget.value)}
                    />
                </label>
                {error && <p role="alert">{error}</p>}
                {!loading && !reasons.length && (
                    <button
                        type="button"
                        className="secondary-button"
                        onClick={() => {
                            setError('');
                            setLoading(true);
                            setAttempt((value) => value + 1);
                        }}
                    >
                        重新加载
                    </button>
                )}
            </form>
        </SettingsDialog>
    );
}
