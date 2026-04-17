"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type Method = {
    id: number;
    code: string;
    label: string;
    description: string | null;
    schemeTemplate: string | null;
    fallbackUrlTemplate: string;
    targetUrlTemplate: string | null;
    defaultWeight: number;
    isSystem: number;
    isActive: number;
    sortOrder: number;
};

type FormState = Omit<Method, "id" | "isSystem"> & { id?: number };

const emptyForm: FormState = {
    code: "", label: "", description: "",
    schemeTemplate: "", fallbackUrlTemplate: "", targetUrlTemplate: "",
    defaultWeight: 0, isActive: 1, sortOrder: 0,
};

export function MissionEntryMethodsManager() {
    const [rows, setRows] = useState<Method[]>([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState<FormState | null>(null);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const load = async () => {
        setLoading(true);
        const res = await apiFetch("/api/v1/hq/mission-entry-methods");
        const json = await res.json() as { data?: Method[] };
        setRows(json.data ?? []);
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const handleToggleActive = async (m: Method) => {
        await apiFetch(`/api/v1/hq/mission-entry-methods/${m.id}`, {
            method: "PATCH",
            body: JSON.stringify({ isActive: m.isActive === 1 ? 0 : 1 }),
        });
        await load();
    };

    const handleInlineWeight = async (m: Method, next: number) => {
        // 낙관적 업데이트
        setRows((prev) => prev.map((x) => x.id === m.id ? { ...x, defaultWeight: next } : x));
        await apiFetch(`/api/v1/hq/mission-entry-methods/${m.id}`, {
            method: "PATCH",
            body: JSON.stringify({ defaultWeight: next }),
        });
    };

    const distributeEvenly = async () => {
        const active = rows.filter((r) => r.isActive === 1);
        if (active.length === 0) return;
        const base = Math.floor(100 / active.length);
        const remainder = 100 - base * active.length;
        const updates = active.map((r, i) => ({ ...r, defaultWeight: base + (i < remainder ? 1 : 0) }));
        setRows((prev) => prev.map((r) => updates.find((u) => u.id === r.id) ?? r));
        await Promise.all(updates.map((u) => apiFetch(`/api/v1/hq/mission-entry-methods/${u.id}`, {
            method: "PATCH",
            body: JSON.stringify({ defaultWeight: u.defaultWeight }),
        })));
    };

    const handleDelete = async (m: Method) => {
        if (!confirm(`"${m.label}" 을 삭제하시겠습니까?`)) return;
        const res = await apiFetch(`/api/v1/hq/mission-entry-methods/${m.id}`, { method: "DELETE" });
        if (!res.ok) {
            const j = await res.json() as { error?: { message: string } };
            alert(j.error?.message ?? "삭제 실패");
            return;
        }
        await load();
    };

    const handleSave = async () => {
        if (!editing) return;
        setErrorMsg("");
        setSaving(true);
        try {
            const payload = {
                code: editing.code,
                label: editing.label,
                description: editing.description || null,
                schemeTemplate: editing.schemeTemplate || null,
                fallbackUrlTemplate: editing.fallbackUrlTemplate,
                targetUrlTemplate: editing.targetUrlTemplate || null,
                defaultWeight: editing.defaultWeight,
                sortOrder: editing.sortOrder,
                isActive: editing.isActive,
            };
            const url = editing.id
                ? `/api/v1/hq/mission-entry-methods/${editing.id}`
                : `/api/v1/hq/mission-entry-methods`;
            const res = await apiFetch(url, {
                method: editing.id ? "PATCH" : "POST",
                body: JSON.stringify(payload),
            });
            if (!res.ok) {
                const j = await res.json() as { error?: { message: string } };
                setErrorMsg(j.error?.message ?? "저장 실패");
                return;
            }
            setEditing(null);
            await load();
        } finally { setSaving(false); }
    };

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-[13px] text-muted">
                        &ldquo;미션 시작하기&rdquo; 클릭 시 열리는 딥링크/URL 카탈로그입니다. 아래 <strong>기본 비율</strong>은 상품별 override가 없을 때 사용됩니다.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={distributeEvenly}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[13px] hover:bg-background-secondary">
                        활성 방식에 균등 분배
                    </button>
                    <button onClick={() => setEditing(emptyForm)}
                        className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover">
                        + 새 방식
                    </button>
                </div>
            </div>

            <div className="mb-4 rounded-lg border border-border bg-background-secondary p-4 text-[12.5px] text-foreground-secondary">
                <p className="mb-2 font-semibold">템플릿 변수</p>
                <ul className="list-disc space-y-1 pl-5">
                    <li><code>{"{keyword}"}</code> — 주문별 수집된 랜덤 검색 키워드</li>
                    <li><code>{"{product_name}"}</code> — 플레이스/상품명</li>
                    <li><code>{"{oquery}"}</code> — 이전 검색어 (이전 세션)</li>
                    <li><code>{"{encoded_target}"}</code> — target_url_template 값을 URL 인코딩한 문자열 (scheme 안에 삽입)</li>
                </ul>
                <p className="mt-2 text-[12px] text-muted">scheme 열기 실패 시 자동으로 fallback URL 로 이동합니다.</p>
            </div>

            {loading ? (
                <p className="py-12 text-center text-[14px] text-muted">로딩 중...</p>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-border bg-background">
                    <table className="w-full min-w-[900px]">
                        <thead className="border-b border-border bg-background-secondary text-[12px] text-foreground-secondary">
                            <tr>
                                <th className="px-4 py-2.5 text-left">순서</th>
                                <th className="px-4 py-2.5 text-left">코드</th>
                                <th className="px-4 py-2.5 text-left">라벨</th>
                                <th className="px-4 py-2.5 text-left">URL</th>
                                <th className="w-28 px-4 py-2.5 text-right">기본 비율 (%)</th>
                                <th className="px-4 py-2.5 text-left">활성</th>
                                <th className="px-4 py-2.5 text-right">작업</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((m) => (
                                <tr key={m.id} className="border-b border-border last:border-b-0">
                                    <td className="px-4 py-2.5 text-[13px] text-muted">{m.sortOrder}</td>
                                    <td className="px-4 py-2.5 text-[13px] font-mono text-foreground">
                                        {m.code}
                                        {m.isSystem === 1 && (
                                            <span className="ml-2 rounded bg-background-secondary px-1.5 py-0.5 text-[10px] text-muted">SYSTEM</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-2.5 text-[13px] text-foreground">{m.label}</td>
                                    <td className="px-4 py-2.5 text-[12px] text-muted">
                                        <div className="max-w-[320px] space-y-0.5">
                                            <div className="flex gap-2">
                                                <span className="w-14 shrink-0 text-[10px] font-semibold uppercase tracking-wide text-foreground-secondary">scheme</span>
                                                <span className="truncate" title={m.schemeTemplate ?? ""}>{m.schemeTemplate ?? "—"}</span>
                                            </div>
                                            <div className="flex gap-2">
                                                <span className="w-14 shrink-0 text-[10px] font-semibold uppercase tracking-wide text-foreground-secondary">fallback</span>
                                                <span className="truncate" title={m.fallbackUrlTemplate}>{m.fallbackUrlTemplate}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-2.5 text-right">
                                        <input type="number" min={0} max={100} value={m.defaultWeight}
                                            disabled={m.isActive !== 1}
                                            onChange={(e) => handleInlineWeight(m, Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                                            className="w-20 rounded-lg border border-border bg-background px-2 py-1 text-right text-[13px] tabular-nums outline-none focus:border-primary disabled:opacity-40" />
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <button onClick={() => handleToggleActive(m)}
                                            className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                                                m.isActive === 1 ? "bg-success/10 text-success" : "bg-background-secondary text-muted"
                                            }`}>
                                            {m.isActive === 1 ? "활성" : "비활성"}
                                        </button>
                                    </td>
                                    <td className="px-4 py-2.5 text-right">
                                        <div className="flex justify-end gap-1">
                                            <button onClick={() => setEditing({
                                                id: m.id, code: m.code, label: m.label,
                                                description: m.description ?? "",
                                                schemeTemplate: m.schemeTemplate ?? "",
                                                fallbackUrlTemplate: m.fallbackUrlTemplate,
                                                targetUrlTemplate: m.targetUrlTemplate ?? "",
                                                defaultWeight: m.defaultWeight,
                                                isActive: m.isActive, sortOrder: m.sortOrder,
                                            })}
                                                className="rounded border border-border px-2 py-0.5 text-[11px] hover:bg-background-secondary">
                                                편집
                                            </button>
                                            {m.isSystem !== 1 && (
                                                <button onClick={() => handleDelete(m)}
                                                    className="rounded border border-error/30 px-2 py-0.5 text-[11px] text-error hover:bg-error/10">
                                                    삭제
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="border-t border-border bg-background-secondary text-[12.5px]">
                            <tr>
                                <td colSpan={4} className="px-4 py-2.5 text-right font-medium text-foreground-secondary">활성 방식 합계</td>
                                <td className={`px-4 py-2.5 text-right font-semibold tabular-nums ${
                                    (() => {
                                        const sum = rows.filter((r) => r.isActive === 1).reduce((a, r) => a + r.defaultWeight, 0);
                                        return sum === 100 ? "text-foreground" : sum === 0 ? "text-muted" : "text-warning";
                                    })()
                                }`}>
                                    {(() => {
                                        const sum = rows.filter((r) => r.isActive === 1).reduce((a, r) => a + r.defaultWeight, 0);
                                        return sum === 100 ? "100 ✓" : sum === 0 ? "미설정 (첫 활성 방식 사용)" : `${sum} / 100`;
                                    })()}
                                </td>
                                <td colSpan={2}></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            )}

            {editing && (
                <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" onClick={() => setEditing(null)}>
                    <div className="w-[calc(100%-2rem)] max-w-2xl max-h-[calc(100vh-4rem)] overflow-y-auto rounded-xl bg-background p-6"
                        onClick={(e) => e.stopPropagation()}>
                        <h2 className="mb-4 text-[17px] font-semibold text-heading">
                            {editing.id ? "엔트리 방식 편집" : "새 엔트리 방식"}
                        </h2>
                        <div className="space-y-3">
                            <Field label="코드 *" help="소문자/숫자/_ 만. 저장 후 고유 식별자로 사용.">
                                <input type="text" value={editing.code}
                                    onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                                    placeholder="예: naver_app_random"
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px]" />
                            </Field>
                            <Field label="라벨 *">
                                <input type="text" value={editing.label}
                                    onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                                    placeholder="예: 네이버앱 · 랜덤 검색"
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px]" />
                            </Field>
                            <Field label="설명">
                                <textarea value={editing.description ?? ""}
                                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                                    rows={2}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px]" />
                            </Field>
                            <Field label="앱 스킴 (선택)" help="앱 딥링크. 없으면 웹 URL만 열림. {encoded_target} 사용 가능.">
                                <input type="text" value={editing.schemeTemplate ?? ""}
                                    onChange={(e) => setEditing({ ...editing, schemeTemplate: e.target.value })}
                                    placeholder="naversearchapp://inappbrowser?url={encoded_target}&version=6"
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] font-mono" />
                            </Field>
                            <Field label="Fallback URL *" help="스킴 실패 시 열리는 웹 URL.">
                                <input type="text" value={editing.fallbackUrlTemplate}
                                    onChange={(e) => setEditing({ ...editing, fallbackUrlTemplate: e.target.value })}
                                    placeholder="https://m.search.naver.com/search.naver?query={keyword}"
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] font-mono" />
                            </Field>
                            <Field label="Target URL (스킴 내부용)" help="scheme_template 내 {encoded_target} 에 들어갈 대상 URL.">
                                <input type="text" value={editing.targetUrlTemplate ?? ""}
                                    onChange={(e) => setEditing({ ...editing, targetUrlTemplate: e.target.value })}
                                    placeholder="https://m.search.naver.com/search.naver?query={keyword}"
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] font-mono" />
                            </Field>
                            <div className="grid grid-cols-3 gap-3">
                                <Field label="기본 비율 (%)" help="상품 override 없을 때 사용">
                                    <input type="number" value={editing.defaultWeight} min={0} max={100}
                                        onChange={(e) => setEditing({ ...editing, defaultWeight: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
                                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] tabular-nums" />
                                </Field>
                                <Field label="정렬 순서">
                                    <input type="number" value={editing.sortOrder} min={0}
                                        onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px]" />
                                </Field>
                                <Field label="활성">
                                    <select value={editing.isActive}
                                        onChange={(e) => setEditing({ ...editing, isActive: Number(e.target.value) })}
                                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px]">
                                        <option value={1}>활성</option>
                                        <option value={0}>비활성</option>
                                    </select>
                                </Field>
                            </div>
                        </div>
                        {errorMsg && <p className="mt-3 text-[13px] text-error">{errorMsg}</p>}
                        <div className="mt-5 flex justify-end gap-2">
                            <button onClick={() => setEditing(null)}
                                className="rounded-lg border border-border bg-background px-4 py-2 text-[14px] hover:bg-background-secondary">
                                취소
                            </button>
                            <button onClick={handleSave} disabled={saving || !editing.code || !editing.label || !editing.fallbackUrlTemplate}
                                className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                {saving ? "저장 중..." : "저장"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function Field({ label, help, children }: { label: string; help?: string; children: React.ReactNode }) {
    return (
        <div>
            <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">{label}</label>
            {children}
            {help && <p className="mt-1 text-[11px] text-muted">{help}</p>}
        </div>
    );
}
