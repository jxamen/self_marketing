"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/utils/api-client";

export type ParticipationLogEntry = {
    id: number;
    allocationId: number;
    orderId: number;
    mediaId: number;
    mediaName?: string | null;
    mediaCode?: string | null;
    externalUserKey: string | null;
    externalTransactionId: string | null;
    unitCost: number;
    status: string;
    ipAddress: string | null;
    createdAt: string;
};

type Props = {
    /** 기본 엔드포인트 (page/perPage 자동 추가) */
    endpoint: string;
    title: string;
    subtitle?: string;
    /** media 컬럼 표시 여부 (주문 전체 로그일 때 true) */
    showMedia?: boolean;
    onClose: () => void;
};

function formatTs(iso: string) {
    const d = new Date(iso);
    return `${String(d.getFullYear()).slice(-2)}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
}

export function ParticipationLogModal({ endpoint, title, subtitle, showMedia, onClose }: Props) {
    const [rows, setRows] = useState<ParticipationLogEntry[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [perPage] = useState(50);
    const [total, setTotal] = useState(0);
    const [downloading, setDownloading] = useState(false);

    const totalPages = Math.max(1, Math.ceil(total / perPage));

    const load = useCallback(async (p: number) => {
        setLoading(true);
        try {
            const sep = endpoint.includes("?") ? "&" : "?";
            const res = await apiFetch(`${endpoint}${sep}page=${p}&perPage=${perPage}`);
            const json = await res.json() as { data?: ParticipationLogEntry[]; pagination?: { total: number; page: number; per_page: number } };
            setRows(json.data ?? []);
            setTotal(json.pagination?.total ?? 0);
            setPage(json.pagination?.page ?? p);
        } catch {
            setRows([]);
            setTotal(0);
        } finally {
            setLoading(false);
        }
    }, [endpoint, perPage]);

    useEffect(() => { load(1); }, [load]);

    const handleDownload = async () => {
        setDownloading(true);
        try {
            const sep = endpoint.includes("?") ? "&" : "?";
            // apiFetch 로 내려받으면 blob 변환 필요. 토큰 헤더 직접 세팅 후 요청.
            const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
            const res = await fetch(`${endpoint}${sep}format=csv`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (!res.ok) { alert("다운로드 실패"); return; }
            const blob = await res.blob();
            const disposition = res.headers.get("Content-Disposition") ?? "";
            const match = /filename="([^"]+)"/.exec(disposition);
            const filename = match?.[1] ?? "participations.csv";
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);
        } finally { setDownloading(false); }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
            <div className="flex max-h-[calc(100vh-4rem)] w-[calc(100%-2rem)] max-w-5xl flex-col overflow-hidden rounded-xl bg-background"
                onClick={(e) => e.stopPropagation()}>
                {/* 헤더 */}
                <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <div>
                        <h2 className="text-[16px] font-semibold text-heading">{title}</h2>
                        {subtitle && <p className="mt-0.5 text-[12px] text-muted">{subtitle}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-[12px] text-muted tabular-nums">총 {total.toLocaleString()}건</span>
                        <button onClick={handleDownload} disabled={downloading || total === 0}
                            className="rounded-lg border border-border bg-background px-3 py-1.5 text-[13px] font-medium hover:bg-background-secondary disabled:opacity-50">
                            {downloading ? "다운로드 중..." : "CSV 다운로드"}
                        </button>
                        <button onClick={onClose}
                            className="rounded-lg border border-border px-3 py-1.5 text-[13px] hover:bg-background-secondary">
                            닫기
                        </button>
                    </div>
                </div>

                {/* 내용 */}
                <div className="flex-1 overflow-auto px-5 py-4">
                    {loading ? (
                        <div className="py-12 text-center text-[14px] text-muted">불러오는 중...</div>
                    ) : rows.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-border py-12 text-center text-[14px] text-muted">참여 기록이 없습니다.</div>
                    ) : (
                        <div className="overflow-x-auto rounded-lg border border-border">
                            <table className="w-full text-[14px]" style={{ minWidth: showMedia ? "720px" : "600px" }}>
                                <thead className="border-b border-border bg-background-secondary text-[14px] text-foreground-secondary">
                                    <tr>
                                        <th className="px-3 py-2.5 text-right">순번</th>
                                        <th className="px-3 py-2.5 text-left">시각</th>
                                        {showMedia && <th className="px-3 py-2.5 text-left">매체</th>}
                                        <th className="px-3 py-2.5 text-left">유저키</th>
                                        <th className="px-3 py-2.5 text-left">IP</th>
                                        <th className="px-3 py-2.5 text-center">상태</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((p, idx) => {
                                        // 누적 순번: 가장 오래된 참여=1, 최신=total (DESC 정렬이므로 역산)
                                        const seq = total - (page - 1) * perPage - idx;
                                        return (
                                        <tr key={p.id} className="border-b border-border last:border-0 hover:bg-background-secondary/40">
                                            <td className="px-3 py-2 text-right tabular-nums text-muted">{seq.toLocaleString()}</td>
                                            <td className="px-3 py-2 tabular-nums text-foreground">{formatTs(p.createdAt)}</td>
                                            {showMedia && (
                                                <td className="px-3 py-2 text-foreground">
                                                    {p.mediaName ?? `#${p.mediaId}`}
                                                    {p.mediaCode && <span className="ml-1 text-muted">({p.mediaCode})</span>}
                                                </td>
                                            )}
                                            <td className="px-3 py-2 font-mono text-foreground-secondary">{p.externalUserKey ?? "-"}</td>
                                            <td className="px-3 py-2 font-mono text-muted">{p.ipAddress ?? "-"}</td>
                                            <td className="px-3 py-2 text-center">
                                                <span className={`rounded px-2 py-0.5 font-medium ${
                                                    p.status === "confirmed" ? "bg-success/10 text-success"
                                                        : p.status === "pending" ? "bg-warning/10 text-warning"
                                                        : "bg-error/10 text-error"
                                                }`}>{p.status}</span>
                                            </td>
                                        </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* 페이지네이션 */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-end gap-1 border-t border-border px-5 py-3">
                        <button type="button" disabled={page <= 1} onClick={() => load(page - 1)}
                            className="rounded border border-border px-2 py-1 text-[12px] hover:bg-background-secondary disabled:opacity-40">이전</button>
                        <span className="px-2 text-[12px] tabular-nums text-muted">{page} / {totalPages}</span>
                        <button type="button" disabled={page >= totalPages} onClick={() => load(page + 1)}
                            className="rounded border border-border px-2 py-1 text-[12px] hover:bg-background-secondary disabled:opacity-40">다음</button>
                    </div>
                )}
            </div>
        </div>
    );
}
