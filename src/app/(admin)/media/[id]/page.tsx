"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";
import { BasicTab } from "./_tabs/BasicTab";
import { SettingsTab } from "./_tabs/SettingsTab";
import { LinkedProductsTab } from "./_tabs/LinkedProductsTab";
import { PayloadTab } from "./_tabs/PayloadTab";
import { MissionFieldsTab } from "./_tabs/MissionFieldsTab";
import { MissionsApiTab } from "./_tabs/MissionsApiTab";
import type {
    MediaSource,
    ProductType,
    ProductSetting,
    SubType,
    LinkedProduct,
    ProductField,
} from "./_types";

type Tab = "basic" | "settings" | "linked" | "payload" | "missionsApi" | "missionFields";

const TABS: readonly (readonly [Tab, string])[] = [
    ["basic", "기본 정보"],
    ["settings", "세부유형별 단가·설정"],
    ["linked", "연결된 상품"],
    ["missionsApi", "미션 리스트 API"],
    ["missionFields", "미션 리스트 필드"],
    ["payload", "포스트백 페이로드"],
] as const;

export default function MediaDetailPage() {
    const { id } = useParams<{ id: string }>();
    const mediaId = Number(id);
    const [tab, setTab] = useState<Tab>("basic");

    const [media, setMedia] = useState<MediaSource | null>(null);
    const [pTypes, setPTypes] = useState<ProductType[]>([]);
    const [subTypes, setSubTypes] = useState<SubType[]>([]);
    const [settings, setSettings] = useState<ProductSetting[]>([]);
    const [linkedProducts, setLinkedProducts] = useState<LinkedProduct[]>([]);
    const [loading, setLoading] = useState(true);

    // 페이로드/미션 필드 탭 공유: 선택된 상품 + 해당 상품의 필드 목록
    const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
    const [productFields, setProductFields] = useState<ProductField[]>([]);

    const loadAll = useCallback(async () => {
        setLoading(true);
        try {
            const [mRes, ptRes, stRes, sRes, lpRes] = await Promise.all([
                apiFetch(`/api/v1/hq/media-sources/${mediaId}`),
                apiFetch("/api/v1/hq/product-types"),
                apiFetch("/api/v1/hq/sub-types"),
                apiFetch(`/api/v1/hq/media-sources/${mediaId}/product-settings`),
                apiFetch(`/api/v1/hq/media-sources/${mediaId}/linked-products`),
            ]);
            const mJson = await mRes.json() as { data?: MediaSource };
            const ptJson = await ptRes.json() as { data?: ProductType[] };
            const stJson = await stRes.json() as { data?: SubType[] };
            const sJson = await sRes.json() as { data?: ProductSetting[] };
            const lpJson = await lpRes.json() as { data?: LinkedProduct[] };

            if (mJson.data) setMedia(mJson.data);
            if (ptJson.data) setPTypes(ptJson.data);
            if (stJson.data) setSubTypes(stJson.data);
            if (sJson.data) setSettings(sJson.data);
            if (lpJson.data) setLinkedProducts(lpJson.data);
        } catch { /* ignore */ }
        finally { setLoading(false); }
    }, [mediaId]);

    useEffect(() => { loadAll(); }, [loadAll]);

    useEffect(() => {
        if (!selectedProductId) { setProductFields([]); return; }
        (async () => {
            try {
                const res = await apiFetch(`/api/v1/hq/products/${selectedProductId}/fields`);
                const json = await res.json() as { data?: ProductField[] };
                setProductFields(json.data ?? []);
            } catch { setProductFields([]); }
        })();
    }, [selectedProductId]);

    if (loading) {
        return (
            <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background">
                <p className="text-[14px] text-muted">로딩 중...</p>
            </div>
        );
    }

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                <Link href="/media" className="text-[14px] text-primary hover:underline">&larr; 매체 목록</Link>
                <h1 className="mt-2 text-2xl text-heading">{media?.name ?? "매체"}</h1>
                <p className="mt-1 text-[14px] text-foreground-secondary">{media?.code}</p>
            </div>

            <div className="mb-5 flex flex-wrap gap-1 border-b border-border">
                {TABS.map(([key, label]) => (
                    <button key={key} onClick={() => setTab(key)}
                        className={`-mb-px border-b-2 px-4 py-2.5 text-[14px] font-medium transition-colors ${
                            tab === key ? "border-primary text-primary" : "border-transparent text-foreground-secondary hover:text-heading"
                        }`}>
                        {label}
                    </button>
                ))}
            </div>

            {tab === "basic" && media && (
                <BasicTab media={media} mediaId={mediaId} onMediaUpdated={setMedia} />
            )}
            {tab === "settings" && (
                <SettingsTab
                    mediaId={mediaId}
                    subTypes={subTypes}
                    pTypes={pTypes}
                    initialSettings={settings}
                />
            )}
            {tab === "linked" && <LinkedProductsTab linkedProducts={linkedProducts} />}
            {tab === "missionsApi" && (
                <MissionsApiTab mediaId={mediaId} mediaCode={media?.code ?? ""} apiKey={media?.apiKey ?? null} />
            )}
            {tab === "missionFields" && (
                <MissionFieldsTab
                    mediaId={mediaId}
                    linkedProducts={linkedProducts}
                    selectedProductId={selectedProductId}
                    onSelectProduct={setSelectedProductId}
                    productFields={productFields}
                />
            )}
            {tab === "payload" && (
                <PayloadTab
                    mediaId={mediaId}
                    linkedProducts={linkedProducts}
                    selectedProductId={selectedProductId}
                    onSelectProduct={setSelectedProductId}
                    productFields={productFields}
                />
            )}
        </div>
    );
}
