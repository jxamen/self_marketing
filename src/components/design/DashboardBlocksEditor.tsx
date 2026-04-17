"use client";

import {
    DASHBOARD_BLOCK_META, DEFAULT_DASHBOARD_BLOCKS, mergeDashboardBlocks,
    BLOCK_VARIANTS, resolveBlockVariant, COLORABLE_BLOCKS,
    type DashboardBlock, type DashboardBlockId,
} from "@/lib/templates/dashboard-blocks";
import { BlockVariantThumbnail } from "./BlockVariantThumbnail";
import { TextField } from "./ui";

export type DashboardTextKeys =
    | "dashboardTitle" | "dashboardSubtitle"
    | "dashboardBannerBrand" | "dashboardBannerTitle" | "dashboardBannerSubtitle" | "dashboardBannerCta";

type Props = {
    blocks: DashboardBlock[];
    onChange: (next: DashboardBlock[]) => void;
    onSave: () => void;
    saving: boolean;
    previewHost: string;
    texts: {
        title: string; subtitle: string;
        bannerBrand: string; bannerTitle: string; bannerSubtitle: string; bannerCta: string;
    };
    onTextChange: (key: DashboardTextKeys, value: string) => void;
};

export function DashboardBlocksEditor({
    blocks, onChange, onSave, saving, previewHost, texts, onTextChange,
}: Props) {
    const merged = mergeDashboardBlocks(blocks);
    const metaById = new Map(DASHBOARD_BLOCK_META.map((m) => [m.id, m]));

    const update = (id: DashboardBlockId, patch: Partial<DashboardBlock>) => {
        onChange(merged.map((b) => b.id === id ? { ...b, ...patch } : b));
    };
    const move = (id: DashboardBlockId, dir: -1 | 1) => {
        const idx = merged.findIndex((b) => b.id === id);
        if (idx < 0) return;
        const target = idx + dir;
        if (target < 0 || target >= merged.length) return;
        const next = [...merged];
        [next[idx], next[target]] = [next[target], next[idx]];
        // order 재계산 (10, 20, 30 ...)
        const reordered = next.map((b, i) => ({ ...b, order: (i + 1) * 10 }));
        onChange(reordered);
    };
    const resetDefaults = () => onChange([...DEFAULT_DASHBOARD_BLOCKS]);

    return (
        <div className="space-y-5">
            {/* 텍스트 설정 */}
            <div className="rounded-xl border border-border bg-background">
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <div>
                        <h2 className="text-[15px] font-semibold text-heading">대시보드 텍스트</h2>
                        <p className="mt-0.5 text-[13px] text-muted">타이틀/서브타이틀/히어로 배너에 표시될 문구를 설정합니다 (빈 값이면 기본값 사용)</p>
                    </div>
                    <button onClick={onSave} disabled={saving}
                        className="rounded-md bg-primary px-3 py-1 text-[12px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {saving ? "저장 중..." : "저장"}
                    </button>
                </div>
                <div className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2">
                    <TextField label="타이틀"           value={texts.title}          placeholder="대시보드"
                        onChange={(v) => onTextChange("dashboardTitle", v)} />
                    <TextField label="서브타이틀"       value={texts.subtitle}       placeholder="주문 현황과 잔액을 확인합니다"
                        onChange={(v) => onTextChange("dashboardSubtitle", v)} />
                    <TextField label="배너 브랜드명"    value={texts.bannerBrand}    placeholder="(빈값이면 총판명 사용)"
                        onChange={(v) => onTextChange("dashboardBannerBrand", v)} />
                    <TextField label="배너 제목"        value={texts.bannerTitle}    placeholder="환영합니다"
                        onChange={(v) => onTextChange("dashboardBannerTitle", v)} />
                    <TextField label="배너 설명"        value={texts.bannerSubtitle} placeholder="쉽고 빠른 리워드 마케팅을 시작해보세요"
                        onChange={(v) => onTextChange("dashboardBannerSubtitle", v)} />
                    <TextField label="배너 CTA 버튼"    value={texts.bannerCta}      placeholder="새 주문 만들기"
                        onChange={(v) => onTextChange("dashboardBannerCta", v)} />
                </div>
            </div>

            <div className="rounded-xl border border-border bg-background px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                    <p className="text-[14px] text-foreground-secondary">
                        대시보드 블록별 노출 여부 · 순서 · 너비 · 템플릿을 설정합니다.
                        전체 너비는 1열, 반 너비는 2열로 배치됩니다.
                    </p>
                    <div className="flex items-center gap-2 flex-shrink-0">
                        <a href={`http://${previewHost}/dashboard`} target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-[12px] text-foreground-secondary hover:bg-background-secondary hover:text-primary">
                            <svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M8 3H5C3.9 3 3 3.9 3 5V15C3 16.1 3.9 17 5 17H15C16.1 17 17 16.1 17 15V12" /><path d="M12 3H17V8" /><path d="M9 11L17 3" /></svg>
                            프리뷰
                        </a>
                        <button onClick={resetDefaults}
                            className="rounded-md border border-border px-3 py-1 text-[12px] text-foreground-secondary hover:bg-background-secondary">
                            기본값으로
                        </button>
                    </div>
                </div>
            </div>

            {/* 각 블록을 슬롯 카드처럼 */}
            {merged.map((b, idx) => {
                const meta = metaById.get(b.id);
                if (!meta) return null;
                const variants = BLOCK_VARIANTS[b.id];
                const currentVariant = resolveBlockVariant(b.id, b.variant);
                return (
                    <div key={b.id} className={`rounded-xl border bg-background transition-opacity ${b.enabled ? "border-border" : "border-border opacity-60"}`}>
                        {/* 카드 헤더 */}
                        <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-3">
                            <span className="rounded bg-background-secondary px-1.5 py-0.5 text-[11px] font-medium text-foreground-secondary">{meta.category}</span>
                            <h2 className="text-[15px] font-semibold text-heading">{meta.label}</h2>
                            <p className="text-[12px] text-muted hidden sm:block">{meta.description}</p>

                            <div className="ml-auto flex items-center gap-2">
                                {/* 순서 이동 */}
                                <div className="flex items-center gap-0.5 rounded-md border border-border p-0.5">
                                    <button disabled={idx === 0} onClick={() => move(b.id, -1)}
                                        className="rounded p-1 text-muted hover:bg-background-secondary hover:text-foreground disabled:opacity-30" title="위로">
                                        <svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12L10 7L15 12" /></svg>
                                    </button>
                                    <button disabled={idx === merged.length - 1} onClick={() => move(b.id, 1)}
                                        className="rounded p-1 text-muted hover:bg-background-secondary hover:text-foreground disabled:opacity-30" title="아래로">
                                        <svg width="12" height="12" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 8L10 13L15 8" /></svg>
                                    </button>
                                </div>

                                {/* 너비 토글 */}
                                <div className="flex items-center gap-1 rounded-lg border border-border p-0.5">
                                    <button onClick={() => update(b.id, { colSpan: 2 })}
                                        className={`rounded px-2.5 py-1 text-[12px] font-medium transition-colors ${b.colSpan === 2 ? "bg-primary text-primary-foreground" : "text-foreground-secondary hover:bg-background-secondary"}`}>
                                        전체
                                    </button>
                                    <button onClick={() => update(b.id, { colSpan: 1 })}
                                        className={`rounded px-2.5 py-1 text-[12px] font-medium transition-colors ${b.colSpan === 1 ? "bg-primary text-primary-foreground" : "text-foreground-secondary hover:bg-background-secondary"}`}>
                                        반
                                    </button>
                                </div>

                                {/* 컬러 피커 (컬러형 블록만) */}
                                {COLORABLE_BLOCKS.includes(b.id) && (
                                    <div className="flex items-center gap-1 rounded-lg border border-border px-2 py-1">
                                        <span className="text-[11px] text-muted">컬러</span>
                                        <label
                                            className="relative inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded border border-border"
                                            style={{ backgroundColor: b.color ?? "transparent" }}
                                            title="컬러 선택"
                                        >
                                            <input type="color" value={b.color ?? "#533afd"}
                                                onChange={(e) => update(b.id, { color: e.target.value })}
                                                className="absolute inset-0 cursor-pointer opacity-0" />
                                            {!b.color && (
                                                <svg width="10" height="10" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-muted"><circle cx="10" cy="10" r="6" /></svg>
                                            )}
                                        </label>
                                        {b.color && (
                                            <button onClick={() => update(b.id, { color: undefined })}
                                                className="rounded px-1 text-[12px] text-muted hover:bg-background-secondary" title="기본 컬러로">×</button>
                                        )}
                                    </div>
                                )}

                                {/* 노출 토글 */}
                                <label className="inline-flex cursor-pointer items-center gap-2">
                                    <input type="checkbox" checked={b.enabled}
                                        onChange={(e) => update(b.id, { enabled: e.target.checked })}
                                        className="h-4 w-4 accent-primary" />
                                    <span className={`text-[12px] ${b.enabled ? "font-semibold text-primary" : "text-muted"}`}>
                                        {b.enabled ? "노출" : "숨김"}
                                    </span>
                                </label>

                                <button onClick={onSave} disabled={saving}
                                    className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1 text-[12px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                    {saving ? "저장 중..." : "저장"}
                                </button>
                            </div>
                        </div>

                        {/* 카드 본문 — variant 선택 */}
                        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
                            {variants.map((v) => {
                                const active = currentVariant === v.id;
                                return (
                                    <button key={v.id} onClick={() => update(b.id, { variant: v.id })}
                                        className={`relative rounded-xl border-2 p-4 text-left transition-all ${
                                            active
                                                ? "border-primary bg-primary/5 shadow-sm"
                                                : "border-border bg-background hover:border-primary/40 hover:shadow-sm"
                                        }`}
                                    >
                                        {active && (
                                            <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">✓</span>
                                        )}
                                        <BlockVariantThumbnail blockId={b.id} variantId={v.id} />
                                        <p className="mt-3 text-[14px] font-semibold text-heading">{v.name}</p>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
