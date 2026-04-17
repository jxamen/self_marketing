"use client";

import { useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/utils/api-client";
import { DesignPanel, type DesignPanelApi } from "@/components/design/DesignPanel";
import { UrlAliasSection } from "@/components/design/UrlAliasSection";

type Distributor = { id: number; name: string; domain: string | null; themeJson: string | null };

export default function DistributorDesignPage() {
    const { id } = useParams<{ id: string }>();

    const api = useMemo<DesignPanelApi>(() => ({
        async fetchDistributor() {
            const res = await apiFetch(`/api/v1/hq/distributors/${id}`);
            const json = await res.json() as { data?: Distributor };
            return json.data ?? null;
        },
        async saveTheme(themeJson) {
            const res = await apiFetch(`/api/v1/hq/distributors/${id}`, {
                method: "PATCH",
                body: JSON.stringify({ themeJson }),
            });
            if (!res.ok) {
                const json = await res.json() as { error?: { message: string } };
                return { ok: false, errorMessage: json.error?.message };
            }
            return { ok: true };
        },
        async uploadFile(file, type) {
            const form = new FormData();
            form.append("file", file);
            form.append("type", type);
            const res = await apiFetch(`/api/v1/hq/distributors/${id}/design-upload`, { method: "POST", body: form });
            if (!res.ok) return null;
            const json = await res.json() as { data?: { key: string } };
            return json.data?.key ?? null;
        },
        getImageUrl(key) {
            return `/api/v1/hq/distributors/${id}/design-upload?key=${encodeURIComponent(key)}`;
        },
    }), [id]);

    return (
        <DesignPanel
            api={api}
            breadcrumb={(
                <div className="flex items-center gap-2 text-[14px] text-muted">
                    <Link href="/distributors" className="hover:text-foreground">총판 관리</Link>
                    <span>/</span>
                    <span className="text-foreground">디자인 설정</span>
                </div>
            )}
            menuTabExtra={
                <UrlAliasSection
                    listEndpoint={`/api/v1/hq/distributors/${id}/url-aliases`}
                    upsertEndpoint={`/api/v1/hq/distributors/${id}/url-aliases`}
                    deleteEndpoint={(aliasId) => `/api/v1/hq/distributors/${id}/url-aliases/${aliasId}`}
                />
            }
        />
    );
}
