"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/utils/api-client";
import { UserSearchSelect } from "@/components/common/UserSearchSelect";

export default function NewMediaPage() {
    const router = useRouter();
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [managerUserId, setManagerUserId] = useState<number | null>(null);
    const [form, setForm] = useState({
        name: "", code: "", adapterType: "PULL",
        apiEndpoint: "", apiKey: "", apiSecret: "",
        webhookUrl: "", hmacSecret: "",
        fetchInterval: "300",
        operationMode: "self", allowedIps: "",
    });

    const handleChange = (field: string, value: string) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        setErrorMsg("");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setErrorMsg("");

        try {
            const payload: Record<string, unknown> = {
                name: form.name,
                code: form.code,
                adapterType: form.adapterType,
                fetchInterval: Number(form.fetchInterval),
                operationMode: form.operationMode,
            };
            if (form.apiEndpoint) payload.apiEndpoint = form.apiEndpoint;
            if (form.apiKey) payload.apiKey = form.apiKey;
            if (form.apiSecret) payload.apiSecret = form.apiSecret;
            if (form.webhookUrl) payload.webhookUrl = form.webhookUrl;
            if (form.hmacSecret) payload.hmacSecret = form.hmacSecret;
            if (form.allowedIps) payload.allowedIps = form.allowedIps;
            if (managerUserId) payload.managerUserId = managerUserId;

            const res = await apiFetch("/api/v1/hq/media-sources", { method: "POST", body: JSON.stringify(payload) });
            const json = await res.json() as { data?: { id: number }; error?: { message: string } };
            if (!res.ok) { setErrorMsg(json.error?.message ?? "매체 생성에 실패했습니다"); return; }
            const newId = json.data?.id;
            router.push(newId ? `/media/${newId}` : "/media");
        } catch { setErrorMsg("네트워크 오류가 발생했습니다"); }
        finally { setSaving(false); }
    };

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <Link href="/media" className="text-[14px] text-primary hover:underline">&larr; 매체 목록</Link>
                <h1 className="mt-2 text-2xl text-heading">매체 등록</h1>
                <p className="mt-1 text-[14px] text-foreground-secondary">외부 미션 공급 매체를 등록합니다</p>
            </div>

            <form onSubmit={handleSubmit} className="max-w-3xl rounded-xl border border-border bg-background p-6">
                {errorMsg && <div className="mb-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{errorMsg}</div>}

                <p className="mb-3 text-[14px] font-medium text-foreground-secondary">기본 정보</p>
                <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">매체명 *</label>
                        <input type="text" required value={form.name} onChange={(e) => handleChange("name", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" placeholder="네이버 플레이스" />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">코드 *</label>
                        <input type="text" required value={form.code} onChange={(e) => handleChange("code", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" placeholder="naver_place" />
                        <p className="mt-1 text-[12px] text-muted">영문/숫자/-/_ 사용 가능</p>
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">어댑터 유형 *</label>
                        <select value={form.adapterType} onChange={(e) => handleChange("adapterType", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary">
                            <option value="PULL">PULL (미션 가져오기)</option>
                            <option value="PUSH">PUSH (미션 받기)</option>
                            <option value="HYBRID">HYBRID (양방향)</option>
                        </select>
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">폴링 간격 (초)</label>
                        <input type="number" value={form.fetchInterval} onChange={(e) => handleChange("fetchInterval", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" min="10" />
                    </div>
                </div>

                <p className="mb-3 text-[14px] font-medium text-foreground-secondary">연결 정보</p>
                <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="md:col-span-2">
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">API Endpoint</label>
                        <input type="url" value={form.apiEndpoint} onChange={(e) => handleChange("apiEndpoint", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" placeholder="https://api.example.com/v1" />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">API Key</label>
                        <input type="text" value={form.apiKey} onChange={(e) => handleChange("apiKey", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">API Secret</label>
                        <input type="password" value={form.apiSecret} onChange={(e) => handleChange("apiSecret", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                    <div className="md:col-span-2">
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">Webhook URL</label>
                        <input type="url" value={form.webhookUrl} onChange={(e) => handleChange("webhookUrl", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" placeholder="https://example.com/webhook" />
                    </div>
                    <div className="md:col-span-2">
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">HMAC Secret</label>
                        <input type="password" value={form.hmacSecret} onChange={(e) => handleChange("hmacSecret", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                </div>

                <p className="mb-3 text-[14px] font-medium text-foreground-secondary">기타 설정</p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">운영 모드</label>
                        <select value={form.operationMode} onChange={(e) => handleChange("operationMode", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary">
                            <option value="self">자체 운영 (우리 랜딩)</option>
                            <option value="partner">매체사 운영</option>
                        </select>
                        <p className="mt-1 text-[12px] text-muted">self: 우리 랜딩 + 월말 정산 / partner: 매체사 직접 운영 + 사전 충전</p>
                    </div>
                    <div className="md:col-span-2">
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">허용 IP</label>
                        <input type="text" value={form.allowedIps} onChange={(e) => handleChange("allowedIps", e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary"
                            placeholder="1.2.3.4, 5.6.7.8 (콤마 또는 | 로 구분, 비우면 제한 없음)" />
                    </div>
                    <div className="md:col-span-2">
                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">담당자</label>
                        <UserSearchSelect value={managerUserId} onChange={setManagerUserId} placeholder="이름/이메일로 검색..." />
                        <p className="mt-1 text-[12px] text-muted">매체 통계/비용 청구 시 사용됩니다. 전체 회원 중에서 검색해 선택.</p>
                    </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
                    <Link href="/media" className="rounded-lg border border-border px-4 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">취소</Link>
                    <button type="submit" disabled={saving} className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {saving ? "생성 중..." : "등록하기"}
                    </button>
                </div>
            </form>
        </div>
    );
}
