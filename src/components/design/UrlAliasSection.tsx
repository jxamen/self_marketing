"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";

const ALIASABLE_CLIENT = [
    { canonical: "dashboard", label: "대시보드" },
    { canonical: "products", label: "상품" },
    { canonical: "orders", label: "주문" },
    { canonical: "wallet", label: "포인트" },
    { canonical: "charge", label: "충전" },
    { canonical: "profile", label: "내 정보" },
    { canonical: "notices", label: "공지" },
    { canonical: "faqs", label: "FAQ" },
];

type AliasRow = {
    id: number;
    distributorId: number;
    section: string;
    canonical: string;
    alias: string;
    isActive: number;
};

/** 클라이언트측 입력 정리: 소문자 + 영문·숫자·하이픈·언더스코어만 남김 */
function sanitizeAliasInput(value: string): string {
    return value
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "");  // HTML, 공백, 한글, 특수문자 모두 제거
}

type Props = {
    /** API prefix — HQ: "/api/v1/hq/distributors/{id}", 총판: "/api/v1/distributor" */
    listEndpoint: string;
    upsertEndpoint: string;
    deleteEndpoint: (aliasId: number) => string;
};

export function UrlAliasSection({ listEndpoint, upsertEndpoint, deleteEndpoint }: Props) {
    const [aliases, setAliases] = useState<AliasRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState<Record<string, string>>({});  // canonical → alias 입력값
    const [saving, setSaving] = useState<string | null>(null);
    const [msg, setMsg] = useState("");
    const [errorMsg, setErrorMsg] = useState("");

    const fetchAliases = useCallback(async () => {
        setLoading(true);
        try {
            const res = await apiFetch(`${listEndpoint}?section=client`);
            const json = await res.json() as { data?: AliasRow[] };
            if (json.data) {
                setAliases(json.data);
                const map: Record<string, string> = {};
                for (const row of json.data) {
                    map[row.canonical] = row.alias;
                }
                setEditing(map);
            }
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [listEndpoint]);

    useEffect(() => { fetchAliases(); }, [fetchAliases]);

    const handleSave = async (canonical: string) => {
        const raw = editing[canonical] ?? "";
        const alias = sanitizeAliasInput(raw);
        if (!alias) { setErrorMsg("별칭을 입력하세요"); return; }
        if (alias.length < 2) { setErrorMsg("별칭은 2자 이상이어야 합니다"); return; }
        setSaving(canonical);
        setErrorMsg(""); setMsg("");
        try {
            const res = await apiFetch(upsertEndpoint, {
                method: "POST",
                body: JSON.stringify({ section: "client", canonical, alias }),
            });
            const json = await res.json() as { data?: AliasRow; error?: { message: string } };
            if (!res.ok) { setErrorMsg(json.error?.message ?? "저장 실패"); return; }
            setMsg(`"${canonical}" → "${alias}" 저장됨`);
            setTimeout(() => setMsg(""), 2500);
            fetchAliases();
        } catch { setErrorMsg("네트워크 오류"); }
        finally { setSaving(null); }
    };

    const handleDelete = async (row: AliasRow) => {
        if (!confirm(`"${row.canonical}" 별칭을 삭제하시겠습니까?`)) return;
        const res = await apiFetch(deleteEndpoint(row.id), { method: "DELETE" });
        if (res.ok) {
            setEditing((p) => { const next = { ...p }; delete next[row.canonical]; return next; });
            fetchAliases();
            setMsg("삭제되었습니다");
            setTimeout(() => setMsg(""), 2500);
        }
    };

    const getExisting = (canonical: string) => aliases.find((a) => a.canonical === canonical);

    return (
        <div className="rounded-xl border border-border bg-background">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
                <div>
                    <h2 className="text-[15px] font-semibold text-heading">URL 별칭</h2>
                    <p className="mt-0.5 text-[13px] text-muted">
                        내부 경로를 노출용 별칭으로 바꿉니다. 예: <code className="rounded bg-background-secondary px-1.5 py-0.5 text-[12px]">/products</code> → <code className="rounded bg-background-secondary px-1.5 py-0.5 text-[12px]">/shop</code>
                    </p>
                </div>
            </div>

            {msg && <div className="mx-6 mt-4 rounded-lg bg-success/10 px-4 py-2.5 text-[13px] text-success">{msg}</div>}
            {errorMsg && <div className="mx-6 mt-4 rounded-lg bg-error/10 px-4 py-2.5 text-[13px] text-error">{errorMsg}</div>}

            <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-[14px]">
                    <thead>
                        <tr className="border-b border-border bg-background-secondary">
                            <th className="px-6 py-3 text-left font-medium text-foreground-secondary">메뉴</th>
                            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">내부 경로</th>
                            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">노출 별칭</th>
                            <th className="px-4 py-3 text-left font-medium text-foreground-secondary">미리보기</th>
                            <th className="px-6 py-3 text-center font-medium text-foreground-secondary">관리</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-light">
                        {loading ? (
                            <tr><td colSpan={5} className="px-6 py-8 text-center text-muted">로딩 중...</td></tr>
                        ) : ALIASABLE_CLIENT.map(({ canonical, label }) => {
                            const existing = getExisting(canonical);
                            const aliasInput = editing[canonical] ?? "";
                            const isDirty = (existing?.alias ?? "") !== aliasInput;
                            return (
                                <tr key={canonical} className="hover:bg-background-secondary">
                                    <td className="px-6 py-3 font-medium text-heading">{label}</td>
                                    <td className="px-4 py-3 font-mono text-[13px] text-foreground">/{canonical}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center">
                                            <span className="mr-1 text-muted">/</span>
                                            <input
                                                type="text"
                                                value={aliasInput}
                                                onChange={(e) => setEditing((p) => ({ ...p, [canonical]: sanitizeAliasInput(e.target.value) }))}
                                                onPaste={(e) => {
                                                    e.preventDefault();
                                                    const pasted = e.clipboardData.getData("text");
                                                    setEditing((p) => ({ ...p, [canonical]: sanitizeAliasInput(pasted).slice(0, 40) }));
                                                }}
                                                placeholder={canonical}
                                                maxLength={40}
                                                autoComplete="off"
                                                autoCapitalize="none"
                                                spellCheck={false}
                                                inputMode="url"
                                                pattern="[a-z][a-z0-9_-]*"
                                                title="영문 소문자/숫자/하이픈(-)/언더스코어(_)만 입력 가능"
                                                className="w-40 rounded-lg border border-border bg-background px-3 py-1.5 text-[14px] text-foreground outline-none focus:border-primary"
                                            />
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 font-mono text-[13px] text-muted">
                                        {aliasInput ? `/${aliasInput}` : "-"}
                                    </td>
                                    <td className="px-6 py-3 text-center">
                                        <div className="flex items-center justify-center gap-1">
                                            <button onClick={() => handleSave(canonical)}
                                                disabled={!isDirty || saving === canonical}
                                                className="rounded px-2 py-1 text-[14px] text-primary hover:bg-primary/5 disabled:opacity-40">
                                                {saving === canonical ? "저장 중..." : "저장"}
                                            </button>
                                            {existing && (
                                                <button onClick={() => handleDelete(existing)}
                                                    className="rounded px-2 py-1 text-[14px] text-error hover:bg-error/5">삭제</button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <div className="border-t border-border bg-background-secondary px-6 py-3 text-[12px] text-foreground-secondary">
                <p className="mb-1 font-medium text-heading">규칙</p>
                <ul className="list-disc space-y-0.5 pl-5">
                    <li>영문 소문자로 시작, 영문/숫자/하이픈(-)/언더스코어(_)만 허용 (2~40자)</li>
                    <li>한글, 공백, 특수문자(<code>&lt;&gt;&amp;&quot;&#39;/?#</code>), HTML 태그 모두 자동 차단</li>
                    <li>연속된 기호(<code>--</code>, <code>__</code>) 사용 불가, 숫자/기호로 시작·끝 불가</li>
                    <li><code>api</code>·<code>login</code>·<code>_next</code> 등 예약어 사용 불가</li>
                    <li>저장 후 60초 이내 반영 (KV 캐시)</li>
                </ul>
            </div>
        </div>
    );
}
