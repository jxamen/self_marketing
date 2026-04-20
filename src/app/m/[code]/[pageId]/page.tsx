"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { MissionPageRenderer, type SubmitInput, type SubmitResult } from "@/components/mission-pages/MissionPageRenderer";

type Context = {
    media: { id: number; code: string; name: string; status: string };
    page: {
        id: number;
        missionType: "QUIZ" | "CAPTURE_VERIFY";
        title: string;
        themeCode: string;
        templateCode: string;
        slots: Record<string, unknown>;
        themeConfig: Record<string, unknown>;
        verificationRuleCode: string | null;
    };
    allocation: { id: number; remainingQuantity: number } | null;
};

function inputTypeForRule(code: string | null): "text" | "url" | "image" | null {
    if (!code) return null;
    if (code === "image_upload") return "image";
    if (code === "url_contains_all") return "url";
    return "text";
}

export default function LandingPage() {
    const params = useParams<{ code: string; pageId: string }>();
    const search = useSearchParams();
    const code = params.code;
    const pageId = params.pageId;
    const allocationId = search.get("a");
    const externalUserKey = search.get("u");
    const externalTransactionId = search.get("t");

    const [ctx, setCtx] = useState<Context | null>(null);
    const [errorMsg, setErrorMsg] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        (async () => {
            try {
                const qs = allocationId ? `?a=${encodeURIComponent(allocationId)}` : "";
                const res = await fetch(`/api/v1/m/${encodeURIComponent(code)}/${encodeURIComponent(pageId)}${qs}`);
                const json = await res.json() as { data?: Context; error?: { message: string } };
                if (!res.ok) { setErrorMsg(json.error?.message ?? "미션을 불러올 수 없습니다"); return; }
                setCtx(json.data ?? null);
            } catch {
                setErrorMsg("네트워크 오류");
            } finally { setLoading(false); }
        })();
    }, [code, pageId, allocationId]);

    const handleSubmit = useCallback(async (input: SubmitInput): Promise<SubmitResult> => {
        if (!ctx?.allocation) {
            return { ok: false, message: "할당 정보가 없어 제출할 수 없습니다" };
        }
        try {
            // 이미지가 있으면 multipart, 아니면 JSON
            let res: Response;
            if (input.file) {
                const form = new FormData();
                form.set("allocationId", String(ctx.allocation.id));
                if (externalUserKey) form.set("externalUserKey", externalUserKey);
                if (externalTransactionId) form.set("externalTransactionId", externalTransactionId);
                if (input.answer) form.set("answer", input.answer);
                form.set("image", input.file);
                res = await fetch(`/api/v1/m/${encodeURIComponent(code)}/${encodeURIComponent(pageId)}/submit`, {
                    method: "POST",
                    body: form,
                });
            } else {
                res = await fetch(`/api/v1/m/${encodeURIComponent(code)}/${encodeURIComponent(pageId)}/submit`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        allocationId: ctx.allocation.id,
                        externalUserKey: externalUserKey || null,
                        externalTransactionId: externalTransactionId || null,
                        answer: input.answer,
                    }),
                });
            }
            const json = await res.json() as { data?: { ok: boolean; pending?: boolean; reason?: string }; error?: { message: string } };
            if (!res.ok) {
                return { ok: false, message: json.error?.message ?? "제출 실패" };
            }
            const d = json.data!;
            if (d.ok && d.pending) {
                return { ok: true, message: "제출 완료 (검수 대기중)" };
            }
            if (d.ok) {
                return { ok: true, message: "참여가 확정되었습니다" };
            }
            return { ok: false, message: d.reason ?? "검증 실패" };
        } catch {
            return { ok: false, message: "네트워크 오류" };
        }
    }, [ctx, code, pageId, externalUserKey, externalTransactionId]);

    if (loading) {
        return <CenteredMessage text="로딩 중..." />;
    }
    if (errorMsg || !ctx) {
        return <CenteredMessage text={errorMsg || "미션을 찾을 수 없습니다"} isError />;
    }
    if (!ctx.allocation) {
        return <CenteredMessage text="유효한 참여 링크가 아닙니다 (allocation 누락)" isError />;
    }

    return (
        <div className="min-h-screen bg-gray-50 py-6">
            <MissionPageRenderer
                missionType={ctx.page.missionType}
                themeCode={ctx.page.themeCode}
                themeConfig={ctx.page.themeConfig}
                slots={ctx.page.slots}
                preview={false}
                onSubmit={handleSubmit}
                verificationInputType={inputTypeForRule(ctx.page.verificationRuleCode)}
            />
        </div>
    );
}

function CenteredMessage({ text, isError }: { text: string; isError?: boolean }) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
            <div className={`rounded-lg bg-white px-6 py-8 text-center text-[14px] shadow ${isError ? "text-red-700" : "text-gray-700"}`}>
                {text}
            </div>
        </div>
    );
}
