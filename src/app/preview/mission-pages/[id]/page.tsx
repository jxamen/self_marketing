"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/utils/api-client";
import { MissionPageRenderer } from "@/components/mission-pages/MissionPageRenderer";
import type { EntryMethod, StartMethodRatio } from "@/lib/utils/mission-start-url";

type Page = {
    id: number; productId: number | null; templateCode: string; themeCode: string;
    missionType: "QUIZ" | "CAPTURE_VERIFY"; title: string;
    slotsJson: string; themeOverrideJson: string | null;
    startMethodRatios: string | null;
    verificationRuleCode: string | null;
    status: string; currentVersion: number;
    theme?: { configJson: string | null } | null;
};

function inputTypeForCode(code: string | null): "text" | "url" | "image" | null {
    if (!code) return null;
    if (code === "image_upload") return "image";
    if (code === "url_contains_all") return "url";
    return "text";
}

type Product = { id: number; title: string; startMethodRatios: string | null };

export default function MissionPagePreview() {
    const { id } = useParams<{ id: string }>();
    const [page, setPage] = useState<Page | null>(null);
    const [product, setProduct] = useState<Product | null>(null);
    const [entryMethods, setEntryMethods] = useState<EntryMethod[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");

    useEffect(() => {
        (async () => {
            try {
                const [pageRes, methodsRes] = await Promise.all([
                    apiFetch(`/api/v1/hq/mission-pages/${id}`),
                    apiFetch(`/api/v1/hq/mission-entry-methods?activeOnly=1`),
                ]);
                if (!pageRes.ok) {
                    const j = await pageRes.json() as { error?: { message: string } };
                    setErrorMsg(j.error?.message ?? "로드 실패");
                    return;
                }
                const pageJson = await pageRes.json() as { data?: Page };
                const methodsJson = await methodsRes.json() as { data?: EntryMethod[] };
                if (pageJson.data) {
                    setPage(pageJson.data);
                    if (pageJson.data.productId) {
                        const prodRes = await apiFetch(`/api/v1/hq/products/${pageJson.data.productId}`);
                        if (prodRes.ok) {
                            const prodJson = await prodRes.json() as { data?: Product };
                            if (prodJson.data) setProduct(prodJson.data);
                        }
                    }
                }
                setEntryMethods(methodsJson.data ?? []);
            } finally { setLoading(false); }
        })();
    }, [id]);

    if (loading) return <div className="min-h-screen bg-background-secondary py-20 text-center text-[14px] text-muted">로딩 중...</div>;
    if (errorMsg || !page) return <div className="min-h-screen bg-background-secondary py-20 text-center text-[14px] text-error">{errorMsg || "페이지 없음"}</div>;

    const slots = (() => { try { return JSON.parse(page.slotsJson); } catch { return {}; } })();
    const themeConfig = (() => {
        try {
            if (page.themeOverrideJson) return JSON.parse(page.themeOverrideJson);
            return page.theme?.configJson ? JSON.parse(page.theme.configJson) : null;
        } catch { return null; }
    })();
    // 미션 페이지의 시작 방식 우선, 없으면 상품 레벨 fallback
    const startRatios: StartMethodRatio[] = (() => {
        const raw = page.startMethodRatios ?? product?.startMethodRatios ?? null;
        if (!raw) return [];
        try { return JSON.parse(raw) as StartMethodRatio[]; } catch { return []; }
    })();

    return (
        <div className="min-h-screen bg-neutral-200 py-6">
            <div className="mx-auto max-w-[420px]">
                <div className="mb-3 flex items-center justify-between px-2 text-[12px] text-neutral-600">
                    <span>미리보기 · {page.status}{page.currentVersion > 0 ? ` v${page.currentVersion}` : ""}</span>
                    <span className="rounded-full bg-neutral-800 px-2 py-0.5 text-[11px] text-white">{page.missionType}</span>
                </div>
                <div className="overflow-hidden rounded-[28px] bg-white shadow-xl ring-1 ring-black/10">
                    <div className="h-7 w-full bg-neutral-900" />
                    <MissionPageRenderer
                        missionType={page.missionType}
                        themeCode={page.themeCode}
                        themeConfig={themeConfig}
                        slots={slots}
                        preview
                        fixedBottom
                        entryMethods={entryMethods}
                        startRatios={startRatios}
                        sampleKeyword="맛집"
                        productName={product?.title}
                        verificationInputType={inputTypeForCode(page.verificationRuleCode)}
                    />
                </div>
                <p className="mt-4 text-center text-[11px] text-neutral-500">
                    제목: {page.title}
                    {product && ` · 연결 상품: ${product.title}`}
                    {!product && page.productId == null && " · (상품 미연결 — 기본 엔트리 방식 사용)"}
                </p>
            </div>
        </div>
    );
}
