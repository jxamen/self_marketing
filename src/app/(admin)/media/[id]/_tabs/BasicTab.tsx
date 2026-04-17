"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import { UserSearchSelect } from "@/components/common/UserSearchSelect";
import type { AdapterType, MediaStatus, OperationMode } from "@/lib/validators/media.validator";
import type { MediaSource, TabMsg } from "../_types";

type Props = {
    media: MediaSource;
    mediaId: number;
    onMediaUpdated: (media: MediaSource) => void;
};

const NULLABLE_KEYS: ReadonlySet<keyof MediaSource> = new Set([
    "apiEndpoint", "apiKey", "apiSecret", "webhookUrl", "hmacSecret", "allowedIps",
]);

export function BasicTab({ media, mediaId, onMediaUpdated }: Props) {
    const [form, setForm] = useState<Partial<MediaSource>>(media);
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState<TabMsg>(null);

    useEffect(() => { setForm(media); }, [media]);

    const handle = <K extends keyof MediaSource>(k: K, v: MediaSource[K] | null) => setForm((p) => ({ ...p, [k]: v }));

    const handleSave = async () => {
        setSaving(true);
        setMsg(null);

        const payload: Record<string, unknown> = {};
        const keys: (keyof MediaSource)[] = [
            "name", "code", "adapterType", "apiEndpoint", "apiKey", "apiSecret",
            "webhookUrl", "hmacSecret", "fetchInterval",
            "operationMode", "allowedIps", "managerUserId", "status",
        ];
        for (const k of keys) {
            const next = form[k];
            if (next !== media[k]) {
                if (k === "fetchInterval") payload[k] = Number(next);
                else if (k === "managerUserId") payload[k] = next === null || next === "" ? null : Number(next);
                else if (next === "" && NULLABLE_KEYS.has(k)) payload[k] = null;
                else payload[k] = next;
            }
        }

        if (Object.keys(payload).length === 0) {
            setMsg({ type: "error", text: "변경된 내용이 없습니다" });
            setSaving(false);
            return;
        }

        try {
            const res = await apiFetch(`/api/v1/hq/media-sources/${mediaId}`, {
                method: "PATCH",
                body: JSON.stringify(payload),
            });
            const json = await res.json() as { data?: MediaSource; error?: { message: string } };
            if (!res.ok) { setMsg({ type: "error", text: json.error?.message ?? "저장 실패" }); return; }
            if (json.data) onMediaUpdated(json.data);
            setMsg({ type: "success", text: "기본 정보가 저장되었습니다" });
            setTimeout(() => setMsg(null), 3000);
        } catch { setMsg({ type: "error", text: "네트워크 오류" }); }
        finally { setSaving(false); }
    };

    return (
        <section className="rounded-xl border border-border bg-background p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between">
                <h2 className="text-[16px] font-medium text-heading">기본 정보</h2>
                <button onClick={handleSave} disabled={saving}
                    className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                    {saving ? "저장 중..." : "기본정보 저장"}
                </button>
            </div>
            {msg && (
                <div className={`mb-4 rounded-lg px-4 py-2.5 text-[13px] ${
                    msg.type === "success" ? "bg-success/10 text-success" : "bg-error/10 text-error"
                }`}>{msg.text}</div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">매체명</label>
                    <input type="text" value={form.name ?? ""} onChange={(e) => handle("name", e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                </div>
                <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">코드</label>
                    <input type="text" value={form.code ?? ""} onChange={(e) => handle("code", e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-mono text-foreground outline-none focus:border-primary" />
                    <p className="mt-1 text-[11px] text-muted">영문/숫자/-/_ 사용 가능</p>
                </div>
                <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">어댑터 유형</label>
                    <select value={form.adapterType ?? ""} onChange={(e) => handle("adapterType", e.target.value as AdapterType)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                        <option value="PULL">PULL</option>
                        <option value="PUSH">PUSH</option>
                        <option value="HYBRID">HYBRID</option>
                    </select>
                </div>
                <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">폴링 간격 (초)</label>
                    <input type="number" value={form.fetchInterval ?? 300} onChange={(e) => handle("fetchInterval", Number(e.target.value))}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" min={10} />
                </div>
                <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">상태</label>
                    <select value={form.status ?? "inactive"} onChange={(e) => handle("status", e.target.value as MediaStatus)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                        <option value="active">활성</option>
                        <option value="inactive">비활성</option>
                        <option value="suspended">정지</option>
                    </select>
                </div>
                <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">운영 모드</label>
                    <select value={form.operationMode ?? "self"} onChange={(e) => handle("operationMode", e.target.value as OperationMode)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                        <option value="self">자체 운영 (우리 랜딩)</option>
                        <option value="partner">매체사 운영</option>
                    </select>
                </div>
                <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">허용 IP</label>
                    <input type="text" value={form.allowedIps ?? ""} onChange={(e) => handle("allowedIps", e.target.value)}
                        placeholder="1.2.3.4, 5.6.7.8"
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                </div>
                <div className="md:col-span-2">
                    <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">담당자</label>
                    <UserSearchSelect value={form.managerUserId ?? null} onChange={(id) => handle("managerUserId", id)} placeholder="이름/이메일로 검색..." />
                    <p className="mt-1 text-[12px] text-muted">전체 회원 중에서 검색해 선택. 매체 통계/비용 청구 시 사용됩니다.</p>
                </div>
                <div className="md:col-span-2">
                    <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">API Endpoint</label>
                    <input type="url" value={form.apiEndpoint ?? ""} onChange={(e) => handle("apiEndpoint", e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                </div>
                <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">API Key</label>
                    <input type="text" value={form.apiKey ?? ""} onChange={(e) => handle("apiKey", e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                </div>
                <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">API Secret</label>
                    <input type="password" value={form.apiSecret ?? ""} onChange={(e) => handle("apiSecret", e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                </div>
                <div className="md:col-span-2">
                    <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">Webhook URL</label>
                    <input type="url" value={form.webhookUrl ?? ""} onChange={(e) => handle("webhookUrl", e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                </div>
                <div className="md:col-span-2">
                    <label className="mb-1.5 block text-[13px] font-medium text-foreground-secondary">HMAC Secret</label>
                    <input type="password" value={form.hmacSecret ?? ""} onChange={(e) => handle("hmacSecret", e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                </div>
            </div>
        </section>
    );
}
