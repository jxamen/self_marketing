"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";
import { CreateDistributorModal } from "@/components/distributors/CreateDistributorModal";
import { DistributorDetailModal } from "@/components/distributors/DistributorDetailModal";

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
    active: { label: "활성", className: "bg-success/10 text-success" },
    suspended: { label: "정지", className: "bg-error/10 text-error" },
};

type Distributor = {
    id: number;
    name: string;
    domain: string | null;
    status: string;
    commissionRate: number;
    contactName: string | null;
    contactEmail: string | null;
    businessNumber: string | null;
    createdAt: string;
};

type Pagination = { total: number; page: number; per_page: number; total_pages: number };

export default function DistributorsPage() {
    const [distributors, setDistributors] = useState<Distributor[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({ status: "", search: "" });
    const [searchInput, setSearchInput] = useState("");
    const [createOpen, setCreateOpen] = useState(false);
    const [detailId, setDetailId] = useState<number | null>(null);

    const fetchDistributors = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), perPage: "20" });
            if (filters.status) params.set("status", filters.status);
            if (filters.search) params.set("search", filters.search);

            const res = await apiFetch(`/api/v1/hq/distributors?${params}`);
            const json = await res.json() as { data?: Distributor[]; pagination?: Pagination };
            if (json.data) {
                setDistributors(json.data);
                if (json.pagination) setPagination(json.pagination);
            }
        } catch (e) {
            console.error("총판 목록 로드 실패:", e);
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => { fetchDistributors(); }, [fetchDistributors]);

    const handleSearch = () => setFilters((prev) => ({ ...prev, search: searchInput }));

    const handleToggleStatus = async (id: number, currentStatus: string) => {
        const newStatus = currentStatus === "active" ? "suspended" : "active";
        const msg = newStatus === "suspended" ? "이 총판을 정지하시겠습니까?" : "이 총판을 활성화하시겠습니까?";
        if (!confirm(msg)) return;
        await apiFetch(`/api/v1/hq/distributors/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ status: newStatus }),
        });
        fetchDistributors(pagination.page);
    };

    const formatDate = (d: string) => new Date(d).toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl text-heading">총판 관리</h1>
                    <p className="mt-1 text-[14px] text-foreground-secondary">총판을 등록하고 관리합니다</p>
                </div>
                <button onClick={() => setCreateOpen(true)}
                    className="rounded-lg bg-primary px-4 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                    + 총판 등록
                </button>
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                <select value={filters.status} onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                    <option value="">전체 상태</option>
                    <option value="active">활성</option>
                    <option value="suspended">정지</option>
                </select>
                <div className="ml-auto flex items-center gap-2">
                    <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()} placeholder="총판명 또는 도메인 검색..."
                        className="w-56 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <button onClick={handleSearch}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
                </div>
            </div>

            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1152px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">총판명</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">도메인</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">담당자</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">등록일</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">관리</th>
                                <th className="px-5 py-3 text-center font-medium text-foreground-secondary">상태</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={7} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                            ) : distributors.length === 0 ? (
                                <tr><td colSpan={7} className="px-5 py-12 text-center text-muted">등록된 총판이 없습니다</td></tr>
                            ) : distributors.map((d) => {
                                const statusInfo = STATUS_LABELS[d.status] ?? { label: d.status, className: "bg-muted/10 text-muted" };
                                return (
                                    <tr key={d.id} className="transition-colors hover:bg-background-secondary">
                                        <td className="px-5 py-3 tabular-nums text-muted">{d.id}</td>
                                        <td className="px-4 py-3 font-medium text-heading">
                                            <button onClick={() => setDetailId(d.id)} className="hover:text-primary">{d.name}</button>
                                        </td>
                                        <td className="px-4 py-3 text-foreground">{d.domain ?? "-"}</td>
                                        <td className="px-4 py-3 text-foreground">{d.contactName ?? "-"}</td>
                                        <td className="px-4 py-3 text-center tabular-nums text-foreground">{formatDate(d.createdAt)}</td>
                                        <td className="px-4 py-3 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <Link href={`/distributors/${d.id}`} className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">상품 단가</Link>
                                                <Link href={`/distributors/${d.id}/design`} className="rounded px-2 py-1 text-[14px] text-foreground-secondary hover:bg-background-secondary">디자인</Link>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                            <button onClick={() => handleToggleStatus(d.id, d.status)}
                                                className={`rounded-full px-3 py-1 text-[13px] font-semibold transition-colors ${d.status === "active" ? "bg-success/10 text-success hover:bg-success/20" : "bg-error/10 text-error hover:bg-error/20"}`}>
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
                            <button disabled={pagination.page <= 1} onClick={() => fetchDistributors(pagination.page - 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">이전</button>
                            {Array.from({ length: Math.min(pagination.total_pages, 5) }, (_, i) => {
                                const s = Math.max(1, pagination.page - 2); const n = s + i;
                                if (n > pagination.total_pages) return null;
                                return <button key={n} onClick={() => fetchDistributors(n)} className={`rounded-md px-3 py-1.5 text-[14px] transition-colors ${n === pagination.page ? "bg-primary text-primary-foreground" : "border border-border text-foreground hover:bg-background-secondary"}`}>{n}</button>;
                            })}
                            <button disabled={pagination.page >= pagination.total_pages} onClick={() => fetchDistributors(pagination.page + 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">다음</button>
                        </div>
                    </div>
                )}
            </div>
            <CreateDistributorModal
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                onCreated={() => fetchDistributors(1)}
            />
            <DistributorDetailModal
                distributorId={detailId}
                onClose={() => setDetailId(null)}
                onUpdated={() => fetchDistributors(pagination.page)}
            />
        </div>
    );
}
