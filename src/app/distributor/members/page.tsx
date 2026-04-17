"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
    active: { label: "활성", className: "bg-success/10 text-success" },
    pending_verification: { label: "인증 대기", className: "bg-warning/10 text-warning" },
    suspended: { label: "정지", className: "bg-error/10 text-error" },
    blocked: { label: "차단", className: "bg-muted/10 text-muted" },
};

type Member = {
    id: number; email: string; name: string; phone: string | null;
    role: string; status: string; lastLoginAt: string | null; createdAt: string;
    balance: number | null;
};

type MemberDetail = {
    id: number; email: string; name: string; phone: string | null;
    role: string; status: string;
    emailVerifiedAt: string | null; lastLoginAt: string | null;
    createdAt: string; updatedAt: string;
};

type Pagination = { total: number; page: number; per_page: number; total_pages: number };
export default function DistributorMembersPage() {
    const [members, setMembers] = useState<Member[]>([]);
    const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, per_page: 20, total_pages: 0 });
    const [loading, setLoading] = useState(true);
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");

    // 상세 모달
    const [detailMember, setDetailMember] = useState<MemberDetail | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailOpen, setDetailOpen] = useState(false);

    const openDetail = async (id: number) => {
        setDetailOpen(true);
        setDetailLoading(true);
        setDetailMember(null);
        try {
            const res = await apiFetch(`/api/v1/distributor/members/${id}`);
            const json = await res.json() as { data?: MemberDetail };
            if (json.data) setDetailMember(json.data);
        } catch (e) { console.error("회원 상세 로드 실패:", e); }
        finally { setDetailLoading(false); }
    };

    const closeDetail = () => { setDetailOpen(false); setDetailMember(null); };

    const formatDateTime = (d: string | null) => {
        if (!d) return "-";
        const dt = new Date(d);
        const yy = String(dt.getFullYear()).slice(2);
        const mm = String(dt.getMonth() + 1).padStart(2, "0");
        const dd = String(dt.getDate()).padStart(2, "0");
        const hh = String(dt.getHours()).padStart(2, "0");
        const mi = String(dt.getMinutes()).padStart(2, "0");
        return `${yy}.${mm}.${dd} ${hh}:${mi}`;
    };

    const fetchMembers = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({ page: String(page), perPage: "20" });
            if (search) params.set("search", search);
            const res = await apiFetch(`/api/v1/distributor/members?${params}`);
            const json = await res.json() as { data?: Member[]; pagination?: Pagination };
            if (json.data) { setMembers(json.data); if (json.pagination) setPagination(json.pagination); }
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [search]);

    useEffect(() => { fetchMembers(); }, [fetchMembers]);

    const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" }) : "-";
    const formatNumber = (n: number) => n.toLocaleString("ko-KR");

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <h1 className="text-2xl text-heading">회원 관리</h1>
                <p className="mt-1 text-[14px] text-foreground-secondary">소속 클라이언트를 관리합니다</p>
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 md:px-5">
                <div className="ml-auto flex items-center gap-2">
                    <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && setSearch(searchInput)}
                        placeholder="이름 또는 이메일 검색..."
                        className="w-56 rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                    <button onClick={() => setSearch(searchInput)}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground hover:bg-background-secondary">검색</button>
                </div>
            </div>

            <div className="rounded-xl border border-border bg-background">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-[14px]">
                        <thead>
                            <tr className="border-b border-border bg-background-secondary">
                                <th className="px-5 py-3 text-left font-medium text-foreground-secondary">ID</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">이름</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">연락처</th>
                                <th className="px-4 py-3 text-left font-medium text-foreground-secondary">이메일</th>
                                <th className="px-4 py-3 text-right font-medium text-foreground-secondary">포인트</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">가입일</th>
                                <th className="px-4 py-3 text-center font-medium text-foreground-secondary">상태</th>
                                <th className="px-5 py-3 text-center font-medium text-foreground-secondary">관리</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border-light">
                            {loading ? (
                                <tr><td colSpan={8} className="px-5 py-12 text-center text-muted">로딩 중...</td></tr>
                            ) : members.length === 0 ? (
                                <tr><td colSpan={8} className="px-5 py-12 text-center text-muted">소속 클라이언트가 없습니다</td></tr>
                            ) : members.map((m) => {
                                const st = STATUS_LABELS[m.status] ?? { label: m.status, className: "bg-muted/10 text-muted" };
                                return (
                                    <tr key={m.id} className="transition-colors hover:bg-background-secondary">
                                        <td className="px-5 py-3 tabular-nums text-muted">{m.id}</td>
                                        <td className="px-4 py-3 font-medium text-heading">{m.name}</td>
                                        <td className="px-4 py-3 text-foreground">{m.phone ?? "-"}</td>
                                        <td className="px-4 py-3 text-foreground">{m.email}</td>
                                        <td className="px-4 py-3 text-right tabular-nums font-medium text-primary">
                                            {m.balance != null ? `${formatNumber(m.balance)}P` : "0P"}
                                        </td>
                                        <td className="px-4 py-3 text-center tabular-nums text-foreground">{formatDate(m.createdAt)}</td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`rounded-full px-2.5 py-1 text-[14px] font-semibold ${st.className}`}>{st.label}</span>
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <button onClick={() => openDetail(m.id)}
                                                    className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5">상세</button>
                                                <Link href={`/distributor/members/${m.id}/pricing`}
                                                    className="rounded px-2 py-1 text-[14px] text-foreground-secondary hover:bg-background-secondary">단가</Link>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {pagination.total_pages > 1 && (
                    <div className="flex items-center justify-between border-t border-border px-5 py-3">
                        <p className="text-[14px] text-muted">전체 {pagination.total}명</p>
                        <div className="flex items-center gap-1">
                            <button disabled={pagination.page <= 1} onClick={() => fetchMembers(pagination.page - 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">이전</button>
                            <button disabled={pagination.page >= pagination.total_pages} onClick={() => fetchMembers(pagination.page + 1)}
                                className="rounded-md border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-40">다음</button>
                        </div>
                    </div>
                )}
            </div>

            {/* 회원 상세 모달 */}
            {detailOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="fixed inset-0 bg-black/40" onClick={closeDetail} />
                    <div className="relative z-10 w-[calc(100%-2rem)] max-w-lg rounded-xl border border-border bg-background shadow-xl">
                        <div className="flex items-center justify-between border-b border-border px-6 py-4">
                            <h2 className="text-lg font-medium text-heading">회원 상세</h2>
                            <button onClick={closeDetail} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
                            </button>
                        </div>
                        <div className="p-6">
                            {detailLoading ? (
                                <p className="py-8 text-center text-[14px] text-muted">로딩 중...</p>
                            ) : !detailMember ? (
                                <p className="py-8 text-center text-[14px] text-muted">회원을 찾을 수 없습니다</p>
                            ) : (
                                <div className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-[14px] font-semibold text-primary-foreground">
                                            {detailMember.name.charAt(0)}
                                        </div>
                                        <div>
                                            <p className="font-medium text-heading">{detailMember.name}</p>
                                            <p className="text-[13px] text-muted">{detailMember.email}</p>
                                        </div>
                                        <span className={`ml-auto rounded-full px-2.5 py-1 text-[12px] font-semibold ${STATUS_LABELS[detailMember.status]?.className ?? "bg-muted/10 text-muted"}`}>
                                            {STATUS_LABELS[detailMember.status]?.label ?? detailMember.status}
                                        </span>
                                    </div>

                                    <div className="rounded-lg border border-border-light bg-background-secondary p-4">
                                        <div className="grid grid-cols-2 gap-y-3 text-[14px]">
                                            <div>
                                                <p className="text-foreground-secondary">연락처</p>
                                                <p className="font-medium text-foreground">{detailMember.phone ?? "-"}</p>
                                            </div>
                                            <div>
                                                <p className="text-foreground-secondary">포인트</p>
                                                <p className="font-medium text-primary tabular-nums">
                                                    {members.find((m) => m.id === detailMember.id)?.balance != null
                                                        ? `${members.find((m) => m.id === detailMember.id)!.balance!.toLocaleString()}P`
                                                        : "0P"}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-foreground-secondary">이메일 인증</p>
                                                <p className="font-medium text-foreground">{formatDateTime(detailMember.emailVerifiedAt)}</p>
                                            </div>
                                            <div>
                                                <p className="text-foreground-secondary">마지막 로그인</p>
                                                <p className="font-medium text-foreground">{formatDateTime(detailMember.lastLoginAt)}</p>
                                            </div>
                                            <div>
                                                <p className="text-foreground-secondary">가입일</p>
                                                <p className="font-medium text-foreground">{formatDateTime(detailMember.createdAt)}</p>
                                            </div>
                                            <div>
                                                <p className="text-foreground-secondary">최종 수정</p>
                                                <p className="font-medium text-foreground">{formatDateTime(detailMember.updatedAt)}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex justify-end gap-2 pt-2">
                                        <Link href={`/distributor/members/${detailMember.id}/pricing`}
                                            className="rounded-lg border border-border px-4 py-2 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                                            단가 설정
                                        </Link>
                                        <button onClick={closeDetail}
                                            className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                                            닫기
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
