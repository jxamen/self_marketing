"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type Props = {
    mediaId: number;
    mediaCode: string;
    apiKey: string | null;
};

type PreviewMission = {
    allocationId: number;
    campaignId: number;
    campaignCode: string | null;
    productType: string | null;
    title: string;
    description: string | null;
    price: number | null;
    sortMethod: string | null;
    dailyMaxParticipation: number | null;
    rejoinLimitDays: number | null;
    weight: number;
    remainingQuantity: number;
    startDate: string | null;
    endDate: string | null;
    fields: Record<string, string>;
};

export function MissionsApiTab({ mediaId, mediaCode, apiKey }: Props) {
    const [preview, setPreview] = useState<PreviewMission[] | null>(null);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const endpoint = `${origin}/api/v1/media/${mediaCode}/missions`;
    const curlExample = `curl -H "X-API-KEY: ${apiKey ?? "<API_KEY>"}" \
  ${endpoint}`;

    const runPreview = async () => {
        setLoading(true);
        setErrorMsg("");
        try {
            const res = await apiFetch(`/api/v1/hq/media-sources/${mediaId}/missions-preview`);
            const json = await res.json() as { data?: PreviewMission[]; error?: { message: string } };
            if (!res.ok) { setErrorMsg(json.error?.message ?? "미리보기 실패"); return; }
            setPreview(json.data ?? []);
        } catch { setErrorMsg("네트워크 오류"); }
        finally { setLoading(false); }
    };

    const copyCurl = async () => {
        try { await navigator.clipboard.writeText(curlExample); } catch { /* ignore */ }
    };

    return (
        <section className="space-y-4">
            <div className="rounded-xl border border-border bg-background p-5 md:p-6">
                <h2 className="mb-3 text-[16px] font-medium text-heading">외부 매체용 미션 리스트 API</h2>
                <p className="mb-4 text-[13px] text-foreground-secondary">
                    매체가 이 엔드포인트로 현재 참여 가능한 미션(진행 중인 주문) 리스트를 가져갑니다. X-API-KEY 헤더로 인증.
                </p>

                <div className="space-y-3">
                    <div>
                        <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">Endpoint</label>
                        <div className="rounded-lg border border-border bg-background-secondary px-3 py-2 text-[13px] font-mono text-foreground">
                            GET {endpoint}
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">
                            Headers
                        </label>
                        <div className="rounded-lg border border-border bg-background-secondary px-3 py-2 text-[13px] font-mono text-foreground">
                            X-API-KEY: {apiKey ? <span className="text-foreground">{apiKey}</span> : <span className="text-error">(API 키 미설정 — 기본 정보 탭에서 설정)</span>}
                        </div>
                    </div>

                    <div>
                        <div className="mb-1 flex items-center justify-between">
                            <label className="block text-[12px] font-medium text-foreground-secondary">cURL 예시</label>
                            <button onClick={copyCurl}
                                className="text-[12px] text-primary hover:underline">복사</button>
                        </div>
                        <pre className="overflow-x-auto rounded-lg border border-border bg-background-secondary px-3 py-2 text-[12px] font-mono text-foreground">{curlExample}</pre>
                    </div>
                </div>
            </div>

            <div className="rounded-xl border border-border bg-background p-5 md:p-6">
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-[16px] font-medium text-heading">응답 미리보기</h2>
                    <button onClick={runPreview} disabled={loading}
                        className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {loading ? "조회 중..." : "실행"}
                    </button>
                </div>
                {errorMsg && <div className="mb-3 rounded-lg bg-error/10 px-3 py-2 text-[13px] text-error">{errorMsg}</div>}

                {preview === null ? (
                    <p className="text-[13px] text-muted">&ldquo;실행&rdquo; 버튼으로 응답을 확인하세요.</p>
                ) : preview.length === 0 ? (
                    <p className="text-[13px] text-muted">참여 가능한 미션이 없습니다. 진행 중(running) 주문 + 연결된 상품 + 세부유형 설정(apiEnabled=1) 을 확인하세요.</p>
                ) : (
                    <div className="space-y-3">
                        <p className="text-[13px] text-foreground-secondary">{preview.length}개 미션</p>
                        <div className="overflow-x-auto">
                            <table className="min-w-[700px] w-full border-collapse text-[13px]">
                                <thead>
                                    <tr className="border-b border-border text-left text-foreground-secondary">
                                        <th className="px-2 py-2 font-medium">campaignId</th>
                                        <th className="px-2 py-2 font-medium">code</th>
                                        <th className="px-2 py-2 font-medium">title</th>
                                        <th className="px-2 py-2 font-medium">단가</th>
                                        <th className="px-2 py-2 font-medium">잔여</th>
                                        <th className="px-2 py-2 font-medium">기간</th>
                                        <th className="px-2 py-2 font-medium">가중치</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {preview.map((p) => (
                                        <tr key={p.allocationId} className="border-b border-border/60">
                                            <td className="px-2 py-2 tabular-nums">{p.campaignId}</td>
                                            <td className="px-2 py-2 text-foreground-secondary">{p.campaignCode ?? "-"}</td>
                                            <td className="px-2 py-2 text-heading">{p.title}</td>
                                            <td className="px-2 py-2 tabular-nums">{p.price?.toLocaleString() ?? "-"}</td>
                                            <td className="px-2 py-2 tabular-nums">{p.remainingQuantity}</td>
                                            <td className="px-2 py-2 text-foreground-secondary text-[12px]">
                                                {p.startDate ?? "-"} ~ {p.endDate ?? "-"}
                                            </td>
                                            <td className="px-2 py-2 tabular-nums">{p.weight}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <details className="rounded-lg border border-border bg-background-secondary p-3">
                            <summary className="cursor-pointer text-[13px] font-medium text-foreground-secondary">전체 JSON 보기</summary>
                            <pre className="mt-2 max-h-96 overflow-auto text-[11px] text-foreground">{JSON.stringify(preview, null, 2)}</pre>
                        </details>
                    </div>
                )}
            </div>
        </section>
    );
}
