"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
    active: { label: "활성", className: "bg-success/10 text-success" },
    inactive: { label: "비활성", className: "bg-warning/10 text-warning" },
    suspended: { label: "정지", className: "bg-error/10 text-error" },
};

const ADAPTER_LABELS: Record<string, string> = {
    PULL: "PULL",
    PUSH: "PUSH",
    HYBRID: "HYBRID",
};

type Media = {
    id: number;
    name: string;
    code: string;
    adapterType: string;
    offerwall: number;
    status: string;
    killSwitch: number;
    healthStatus: string;
    createdAt: string;
};

type Pagination = { total: number; page: number; per_page: number; total_pages: number };

export default function MediaPage() {
    const [mediaList, setMediaList] = useState<Media[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ status: "", adapterType: "", search: "" });
    const [searchInput, setSearchInput] = useState("");
    const [dragId, setDragId] = useState<number | null>(null);
    const [dragOverId, setDragOverId] = useState<number | null>(null);
    const [savingOrder, setSavingOrder] = useState(false);
    const snapshotRef = useRef<Media[] | null>(null);

    const filterActive = Boolean(filters.status || filters.adapterType || filters.search);
    const dndEnabled = !filterActive && !loading;

    const fetchMedia = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), perPage: "20" });
            if (filters.status) params.set("status", filters.status);
            if (filters.adapterType) params.set("adapterType", filters.adapterType);
            if (filters.search) params.set("search", filters.search);

            const res = await apiFetch(`/api/v1/hq/media-sources?${params}`);
            const json = await res.json() as { data?: Media[]; pagination?: Pagination };
            if (json.data) {
                setMediaList(json.data);
                if (json.pagination) setPagination(json.pagination);
            }
        } catch (e) {
            console.error("매체 목록 로드 실패:", e);
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => { fetchMedia(); }, [fetchMedia]);

    const handleSearch = () => setFilters((prev) => ({ ...prev, search: searchInput }));

    const handleToggleStatus = async (id: number, currentStatus: string) => {
        const newStatus = currentStatus === "active" ? "suspended" : "active";
        const msg = newStatus === "suspended" ? "이 매체를 정지하시겠습니까?" : "이 매체를 활성화하시겠습니까?";
        if (!confirm(msg)) return;
        await apiFetch(`/api/v1/hq/media-sources/${id}`, { method: "PATCH", body: JSON.stringify({ status: newStatus }) });
        fetchMedia(pagination.page);
    };

    const handleKillSwitch = async (id: number, current: number) => {
        const msg = current ? "Kill-switch를 해제하시겠습니까?" : "Kill-switch를 활성화하시겠습니까? 신규 참여가 차단됩니다.";
        if (!confirm(msg)) return;
        await apiFetch(`/api/v1/hq/media-sources/${id}/kill-switch`, { method: "POST" });
        fetchMedia(pagination.page);
    };

    const persistOrder = async (list: Media[]) => {
        setSavingOrder(true);
        try {
            const res = await apiFetch(`/api/v1/hq/media-sources/reorder`, {
                method: "POST",
                body: JSON.stringify({ orderedIds: list.map((m) => m.id) }),
            });
            if (!res.ok) throw new Error("reorder failed");
        } catch (e) {
            console.error("순서 저장 실패:", e);
            if (snapshotRef.current) setMediaList(snapshotRef.current);
            alert("순서 저장에 실패했습니다. 원래 순서로 되돌립니다.");
        } finally {
            setSavingOrder(false);
            snapshotRef.current = null;
        }
    };

    const handleDragStart = (id: number) => {
        if (!dndEnabled) return;
        snapshotRef.current = mediaList;
        setDragId(id);
    };

    const handleDragOver = (e: React.DragEvent, overId: number) => {
        if (!dndEnabled || dragId == null || dragId === overId) return;
        e.preventDefault();
        setDragOverId(overId);
    };

    const handleDrop = (e: React.DragEvent, targetId: number) => {
        if (!dndEnabled || dragId == null) return;
        e.preventDefault();
        setDragOverId(null);
        if (dragId === targetId) { setDragId(null); return; }

        const fromIdx = mediaList.findIndex((m) => m.id === dragId);
        const toIdx = mediaList.findIndex((m) => m.id === targetId);
        if (fromIdx < 0 || toIdx < 0) { setDragId(null); return; }

        const next = [...mediaList];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        setMediaList(next);
        setDragId(null);
        persistOrder(next);
    };

    const handleDragEnd = () => {
        setDragId(null);
        setDragOverId(null);
    };

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl text-heading">매체 관리</h1>
                    <p className="mt-1 text-[14px] text-foreground-secondary">외부 미션 공급 매체를 관리합니다</p>
                </div>
                <Link href="/media/new"
                    className="rounded-lg bg-primary px-4 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                    + 매체 등록
                </Link>
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                <select value={filters.status} onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 상태</option>
                    <option value="active">활성</option>
                    <option value="inactive">비활성</option>
                    <option value="suspended">정지</option>
                </select>
                <select value={filters.adapterType} onChange={(e) => setFilters((prev) => ({ ...prev, adapterType: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 유형</option>
                    <option value="PULL">PULL</option>
                    <option value="PUSH">PUSH</option>
                    <option value="HYBRID">HYBRID</option>
                </select>
                <div className="ml-auto flex items-center gap-2">
                    <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()} placeholder="매체명 또는 코드 검색..."
                        className="w-56 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <button onClick={handleSearch}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
                </div>
            </div>

            {filterActive && (
                <div className="mb-3 rounded-lg border border-warning/30 bg-warning/5 px-4 py-2 text-[13px] text-warning">
                    필터/검색 중에는 드래그 순서 변경이 비활성화됩니다. 전체 목록에서 순서를 변경하세요.
                </div>
            )}
            {savingOrder && (
                <div className="mb-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-2 text-[13px] text-primary">
                    순서 저장 중...
                </div>
            )}

            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1024px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="w-10 px-2 py-3"></th>
                                <th className="px-5 py-3 text-left text-[13px] font-medium text-foreground-secondary">ID</th>
                                <th className="px-4 py-3 text-left text-[13px] font-medium text-foreground-secondary">매체명 / 코드</th>
                                <th className="px-4 py-3 text-center text-[13px] font-medium text-foreground-secondary">유형</th>
                                <th className="px-4 py-3 text-center text-[13px] font-medium text-foreground-secondary">Kill Switch</th>
                                <th className="px-4 py-3 text-center text-[13px] font-medium text-foreground-secondary">관리</th>
                                <th className="px-5 py-3 text-center text-[13px] font-medium text-foreground-secondary">상태</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={7} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                            ) : mediaList.length === 0 ? (
                                <tr><td colSpan={7} className="px-5 py-12 text-center text-muted">등록된 매체가 없습니다</td></tr>
                            ) : mediaList.map((m) => {
                                const statusInfo = STATUS_LABELS[m.status] ?? { label: m.status, className: "bg-muted/10 text-muted" };
                                const isDragging = dragId === m.id;
                                const isOver = dragOverId === m.id && dragId !== m.id;
                                return (
                                    <tr
                                        key={m.id}
                                        draggable={dndEnabled}
                                        onDragStart={() => handleDragStart(m.id)}
                                        onDragOver={(e) => handleDragOver(e, m.id)}
                                        onDragLeave={() => setDragOverId((cur) => (cur === m.id ? null : cur))}
                                        onDrop={(e) => handleDrop(e, m.id)}
                                        onDragEnd={handleDragEnd}
                                        className={`transition-colors hover:bg-background-secondary ${isDragging ? "opacity-40" : ""} ${isOver ? "bg-primary/5 outline outline-2 outline-primary/40" : ""}`}
                                    >
                                        <td className="px-2 py-3 text-center">
                                            <span
                                                className={`inline-flex h-6 w-6 items-center justify-center text-muted ${dndEnabled ? "cursor-grab active:cursor-grabbing" : "cursor-not-allowed opacity-40"}`}
                                                title={dndEnabled ? "드래그하여 순서 변경" : "필터 해제 후 사용 가능"}
                                            >
                                                <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                                                    <circle cx="5" cy="3" r="1.2" /><circle cx="9" cy="3" r="1.2" />
                                                    <circle cx="5" cy="7" r="1.2" /><circle cx="9" cy="7" r="1.2" />
                                                    <circle cx="5" cy="11" r="1.2" /><circle cx="9" cy="11" r="1.2" />
                                                </svg>
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 tabular-nums text-muted">{m.id}</td>
                                        <td className="px-4 py-3">
                                            <Link href={`/media/${m.id}`} className="font-medium text-heading hover:text-primary">{m.name}</Link>
                                            <div className="text-[12px] text-muted">{m.code}</div>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className="rounded-md bg-background-secondary px-2 py-1 text-[12px] font-medium text-foreground">
                                                {ADAPTER_LABELS[m.adapterType] ?? m.adapterType}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <button onClick={() => handleKillSwitch(m.id, m.killSwitch)}
                                                className={`rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${m.killSwitch ? "bg-error/10 text-error hover:bg-error/20" : "bg-success/10 text-success hover:bg-success/20"}`}>
                                                {m.killSwitch ? "ON" : "OFF"}
                                            </button>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Link href={`/media/${m.id}`} className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">상세</Link>
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                            <button onClick={() => handleToggleStatus(m.id, m.status)}
                                                className={`rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${statusInfo.className} hover:opacity-80`}>
                                                {statusInfo.label}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {pagination.total_pages > 1 && (
                    <div className="flex items-center justify-between border-t border-border px-5 py-3">
                        <p className="text-[14px] text-muted">전체 {pagination.total}개</p>
                        <div className="flex items-center gap-1">
                            <button disabled={pagination.page <= 1} onClick={() => fetchMedia(pagination.page - 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">이전</button>
                            {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => {
                                const s = Math.max(1, pagination.page - 2); const n = s + i;
                                if (n > pagination.total_pages) return null;
                                return <button key={n} onClick={() => fetchMedia(n)} className={`rounded-md px-3 py-1.5 text-[14px] transition-colors ${n === pagination.page ? "bg-primary text-primary-foreground" : "border border-border text-foreground hover:bg-background-secondary"}`}>{n}</button>;
                            })}
                            <button disabled={pagination.page >= pagination.total_pages} onClick={() => fetchMedia(pagination.page + 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">다음</button>
                        </div>
                    </div>
                )}
            </div>

        </div>
    );
}
