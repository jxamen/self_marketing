"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";

type MissionPage = {
    id: number;
    productId: number | null;
    templateCode: string;
    themeCode: string;
    missionType: "QUIZ" | "CAPTURE_VERIFY";
    title: string;
    status: "draft" | "published" | "archived";
    currentVersion: number;
    updatedAt: string;
};

export default function MissionPagesList() {
    const [rows, setRows] = useState<MissionPage[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<"" | "QUIZ" | "CAPTURE_VERIFY">("");

    const load = async () => {
        setLoading(true);
        const url = `/api/v1/hq/mission-pages${filter ? `?missionType=${filter}` : ""}`;
        const res = await apiFetch(url);
        const json = await res.json() as { data?: MissionPage[] };
        setRows(json.data ?? []);
        setLoading(false);
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { load(); }, [filter]);

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <h1 className="text-2xl text-heading">미션 페이지</h1>
                <p className="mt-1 text-[14px] text-muted">퀴즈/캡쳐 미션용 랜딩 페이지 관리. 미션 시작 방식은 각 페이지 편집 화면의 탭에서 설정합니다.</p>
            </div>

            <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
                <select value={filter} onChange={(e) => setFilter(e.target.value as "" | "QUIZ" | "CAPTURE_VERIFY")}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px]">
                    <option value="">전체 유형</option>
                    <option value="QUIZ">퀴즈</option>
                    <option value="CAPTURE_VERIFY">캡쳐 인증</option>
                </select>
                <Link href="/mission-pages/new"
                    className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                    + 새 페이지
                </Link>
            </div>

            {loading ? (
                <p className="py-12 text-center text-[14px] text-muted">로딩 중...</p>
            ) : rows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-12 text-center">
                    <p className="text-[14px] text-muted">등록된 미션 페이지가 없습니다.</p>
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-border bg-background">
                    <table className="w-full min-w-[700px] text-[14px]">
                        <thead className="border-b border-border bg-background-secondary text-[13px] text-foreground-secondary">
                            <tr>
                                <th className="px-4 py-3 text-left">ID</th>
                                <th className="px-4 py-3 text-left">제목</th>
                                <th className="px-4 py-3 text-left">유형</th>
                                <th className="px-4 py-3 text-left">템플릿</th>
                                <th className="px-4 py-3 text-left">테마</th>
                                <th className="px-4 py-3 text-left">상태</th>
                                <th className="px-4 py-3 text-right">수정일</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r) => (
                                <tr key={r.id} className="border-b border-border last:border-b-0 hover:bg-background-secondary/40">
                                    <td className="px-4 py-3 text-muted">{r.id}</td>
                                    <td className="px-4 py-3 text-foreground">
                                        <Link href={`/mission-pages/${r.id}`} className="hover:text-primary">{r.title}</Link>
                                    </td>
                                    <td className="px-4 py-3">{r.missionType === "QUIZ" ? "퀴즈" : "캡쳐 인증"}</td>
                                    <td className="px-4 py-3 text-muted">{r.templateCode}</td>
                                    <td className="px-4 py-3 text-muted">{r.themeCode}</td>
                                    <td className="px-4 py-3">
                                        <span className={`rounded px-2 py-0.5 text-[12px] font-medium ${
                                            r.status === "published" ? "bg-success/10 text-success"
                                                : r.status === "draft" ? "bg-background-secondary text-foreground-secondary"
                                                : "bg-error/10 text-error"
                                        }`}>{r.status}{r.currentVersion > 0 ? ` v${r.currentVersion}` : ""}</span>
                                    </td>
                                    <td className="px-4 py-3 text-right text-muted">
                                        <div className="flex items-center justify-end gap-2">
                                            <a href={`/preview/mission-pages/${r.id}`} target="_blank" rel="noreferrer"
                                                className="rounded border border-border px-2 py-1 text-[12px] text-foreground-secondary hover:bg-background-secondary">
                                                미리보기
                                            </a>
                                            <span>{r.updatedAt?.slice(0, 16)}</span>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
