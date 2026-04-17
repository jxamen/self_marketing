"use client";

import { useState, useEffect, useRef } from "react";
import { DEFAULT_TEMPLATES, type TemplateSlot } from "@/lib/templates/client-templates";
import { DEFAULT_MENU_CONFIG, mergeMenuConfig } from "@/lib/client-menu-config";
import { MenuConfigEditor } from "@/components/client-menu/MenuConfigEditor";
import { DEFAULT_DASHBOARD_BLOCKS, mergeDashboardBlocks } from "@/lib/templates/dashboard-blocks";
import { resolvePreviewHost } from "./utils";
import type { ThemeConfig, Distributor, TabKey, DesignPanelApi, DesignPanelProps } from "./types";
import { DEFAULT_THEME, COLOR_PRESETS, FONT_OPTIONS, WEIGHT_OPTIONS, COLOR_FIELDS } from "./constants";
import { TemplatePicker } from "./TemplatePicker";
import { CardSaveButton } from "./ui";
import { DashboardBlocksEditor } from "./DashboardBlocksEditor";

export type { DesignPanelApi, DesignPanelProps };



export function DesignPanel({ api, breadcrumb, titleSuffix = "— 디자인 설정", subtitle = "클라이언트 페이지의 컬러, 로고, 폰트를 설정합니다", menuTabExtra }: DesignPanelProps) {
    const [dist, setDist] = useState<Distributor | null>(null);
    const [theme, setTheme] = useState<ThemeConfig>(DEFAULT_THEME);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState({ type: "", text: "" });
    const [uploading, setUploading] = useState("");
    const [tab, setTab] = useState<TabKey>("brand");
    const logoRef = useRef<HTMLInputElement>(null);
    const faviconRef = useRef<HTMLInputElement>(null);

    const setTemplate = (slot: TemplateSlot, value: string) => {
        setTheme((p) => ({ ...p, templates: { ...DEFAULT_TEMPLATES, ...(p.templates ?? {}), [slot]: value } }));
    };

    const currentTemplates = { ...DEFAULT_TEMPLATES, ...(theme.templates ?? {}) };

    useEffect(() => {
        (async () => {
            try {
                const data = await api.fetchDistributor();
                if (data) {
                    setDist(data);
                    if (data.themeJson) {
                        try {
                            const parsed = JSON.parse(data.themeJson);
                            setTheme({
                                ...DEFAULT_THEME,
                                ...parsed,
                                menuConfig: parsed.menuConfig ? mergeMenuConfig(parsed.menuConfig) : DEFAULT_MENU_CONFIG,
                                dashboardBlocks: mergeDashboardBlocks(parsed.dashboardBlocks),
                            });
                        } catch { /* */ }
                    }
                }
            } catch { /* */ }
            finally { setLoading(false); }
        })();
    }, [api]);

    const handleUpload = async (file: File, type: "logo" | "favicon") => {
        setUploading(type);
        try {
            const key = await api.uploadFile(file, type);
            if (key) {
                setTheme((p) => ({ ...p, [type === "logo" ? "logoKey" : "faviconKey"]: key }));
            }
        } catch { /* */ }
        finally { setUploading(""); }
    };

    const handleSave = async () => {
        setSaving(true);
        setMsg({ type: "", text: "" });
        try {
            const result = await api.saveTheme(JSON.stringify(theme));
            if (!result.ok) {
                setMsg({ type: "error", text: result.errorMessage ?? "저장 실패" });
                return;
            }
            setMsg({ type: "success", text: "디자인 설정이 저장되었습니다" });
            setTimeout(() => setMsg({ type: "", text: "" }), 3000);
        } catch { setMsg({ type: "error", text: "네트워크 오류" }); }
        finally { setSaving(false); }
    };

    const getImageUrl = (key: string) => key ? api.getImageUrl(key) : "";

    if (loading) {
        return <div className="-m-6 flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-background"><p className="text-[14px] text-muted">로딩 중...</p></div>;
    }

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5">
                {breadcrumb}
                <h1 className="mt-2 text-2xl text-heading">{dist?.name ?? "총판"} {titleSuffix}</h1>
                <p className="mt-1 text-[14px] text-foreground-secondary">{subtitle}</p>
            </div>

            {msg.text && (
                <div className={`mb-4 rounded-lg px-4 py-3 text-[14px] ${msg.type === "error" ? "bg-error/10 text-error" : "bg-success/10 text-success"}`}>{msg.text}</div>
            )}

            {/* 탭 */}
            <div className="mb-5 flex items-center gap-1 border-b border-border">
                <button onClick={() => setTab("brand")}
                    className={`px-4 py-2.5 text-[14px] font-medium transition-colors ${tab === "brand" ? "border-b-2 border-primary text-primary" : "text-muted hover:text-foreground"}`}>
                    브랜드
                </button>
                <button onClick={() => setTab("templates")}
                    className={`px-4 py-2.5 text-[14px] font-medium transition-colors ${tab === "templates" ? "border-b-2 border-primary text-primary" : "text-muted hover:text-foreground"}`}>
                    페이지 템플릿
                </button>
                <button onClick={() => setTab("dashboard")}
                    className={`px-4 py-2.5 text-[14px] font-medium transition-colors ${tab === "dashboard" ? "border-b-2 border-primary text-primary" : "text-muted hover:text-foreground"}`}>
                    대시보드
                </button>
                <button onClick={() => setTab("branding")}
                    className={`px-4 py-2.5 text-[14px] font-medium transition-colors ${tab === "branding" ? "border-b-2 border-primary text-primary" : "text-muted hover:text-foreground"}`}>
                    컬러 · 폰트
                </button>
                <button onClick={() => setTab("menu")}
                    className={`px-4 py-2.5 text-[14px] font-medium transition-colors ${tab === "menu" ? "border-b-2 border-primary text-primary" : "text-muted hover:text-foreground"}`}>
                    메뉴
                </button>
                <div className="ml-auto flex items-center gap-2 pb-2">
                    {dist && (
                        <a href={`http://${resolvePreviewHost(dist)}/dashboard`} target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-[13px] text-foreground hover:bg-background-secondary">
                            <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M8 3H5C3.9 3 3 3.9 3 5V15C3 16.1 3.9 17 5 17H15C16.1 17 17 16.1 17 15V12" /><path d="M12 3H17V8" /><path d="M9 11L17 3" /></svg>
                            프리뷰 새 탭
                        </a>
                    )}
                </div>
            </div>

            {tab === "templates" ? (
                <TemplatePicker
                    currentTemplates={currentTemplates}
                    setTemplate={setTemplate}
                    onSave={handleSave}
                    saving={saving}
                    previewHost={resolvePreviewHost(dist)}
                    headerHeight={theme.headerHeight ?? 56}
                    sidebarWidth={theme.sidebarWidth ?? 224}
                    footerPadding={theme.footerPadding ?? 16}
                    menuPlacement={theme.menuPlacement ?? "lnb"}
                    menuTopPosition={theme.menuTopPosition ?? "below"}
                    menuTopAlign={theme.menuTopAlign ?? "center"}
                    dashboardShowNotices={theme.dashboardShowNotices !== false}
                    dashboardShowFaqs={theme.dashboardShowFaqs !== false}
                    setHeaderHeight={(n) => setTheme((p) => ({ ...p, headerHeight: n }))}
                    setSidebarWidth={(n) => setTheme((p) => ({ ...p, sidebarWidth: n }))}
                    setFooterPadding={(n) => setTheme((p) => ({ ...p, footerPadding: n }))}
                    setMenuPlacement={(v) => setTheme((p) => ({ ...p, menuPlacement: v }))}
                    setMenuTopPosition={(v) => setTheme((p) => ({ ...p, menuTopPosition: v }))}
                    setMenuTopAlign={(v) => setTheme((p) => ({ ...p, menuTopAlign: v }))}
                    setDashboardShowNotices={(v) => setTheme((p) => ({ ...p, dashboardShowNotices: v }))}
                    setDashboardShowFaqs={(v) => setTheme((p) => ({ ...p, dashboardShowFaqs: v }))}
                    headerWidgets={theme.headerWidgets ?? { points: { show: true, position: "header" }, user: { show: true, position: "header" } }}
                    setHeaderWidgets={(next) => setTheme((p) => ({ ...p, headerWidgets: next }))}
                    templateColors={theme.templateColors ?? {}}
                    setTemplateColor={(slot, color) => setTheme((p) => {
                        const next = { ...(p.templateColors ?? {}) };
                        if (color) next[slot] = color; else delete next[slot];
                        return { ...p, templateColors: next };
                    })}
                />
            ) : tab === "dashboard" ? (
                <DashboardBlocksEditor
                    blocks={theme.dashboardBlocks ?? DEFAULT_DASHBOARD_BLOCKS}
                    onChange={(next) => setTheme((p) => ({ ...p, dashboardBlocks: next }))}
                    onSave={handleSave}
                    saving={saving}
                    previewHost={resolvePreviewHost(dist)}
                    texts={{
                        title: theme.dashboardTitle ?? "",
                        subtitle: theme.dashboardSubtitle ?? "",
                        bannerBrand: theme.dashboardBannerBrand ?? "",
                        bannerTitle: theme.dashboardBannerTitle ?? "",
                        bannerSubtitle: theme.dashboardBannerSubtitle ?? "",
                        bannerCta: theme.dashboardBannerCta ?? "",
                    }}
                    onTextChange={(key, value) => setTheme((p) => ({ ...p, [key]: value } as ThemeConfig))}
                />
            ) : tab === "menu" ? (
                <div className="space-y-5">
                    <div className="rounded-xl border border-border bg-background p-5 md:p-6">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h2 className="text-[15px] font-semibold text-heading">LNB 메뉴 설정</h2>
                                <p className="mt-0.5 text-[13px] text-muted">클라이언트 사이드바에 표시되는 그룹과 메뉴를 편집합니다</p>
                            </div>
                            <button onClick={handleSave} disabled={saving}
                                className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                {saving ? "저장 중..." : "저장"}
                            </button>
                        </div>
                        <MenuConfigEditor value={theme.menuConfig ?? DEFAULT_MENU_CONFIG}
                            onChange={(next) => setTheme((p) => ({ ...p, menuConfig: next }))} />
                    </div>
                    {menuTabExtra}
                </div>
            ) : tab === "brand" ? (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="lg:col-span-2 space-y-6">
                        {/* 브랜딩 + 로고 */}
                        <div className="rounded-xl border border-border bg-background">
                            <div className="flex items-center justify-between border-b border-border px-6 py-4">
                                <h2 className="text-[15px] font-semibold text-heading">브랜드</h2>
                                <CardSaveButton onSave={handleSave} saving={saving} />
                            </div>
                            <div className="space-y-5 p-6">
                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                    <div>
                                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">브랜드명</label>
                                        <input type="text" value={theme.brandName}
                                            onChange={(e) => setTheme((p) => ({ ...p, brandName: e.target.value }))}
                                            placeholder={dist?.name ?? "브랜드명"}
                                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">사이트 타이틀 <span className="font-normal text-muted">(브라우저 탭)</span></label>
                                        <input type="text" value={theme.siteTitle}
                                            onChange={(e) => setTheme((p) => ({ ...p, siteTitle: e.target.value }))}
                                            placeholder="셀프마케팅"
                                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                                    </div>
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-[14px] font-medium text-foreground">사이트 설명 <span className="font-normal text-muted">(SEO meta description)</span></label>
                                    <input type="text" value={theme.siteDescription}
                                        onChange={(e) => setTheme((p) => ({ ...p, siteDescription: e.target.value }))}
                                        placeholder="리워드 마케팅 플랫폼"
                                        className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                                </div>
                                <div className="grid grid-cols-2 gap-5">
                                    <div>
                                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">로고</label>
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-border bg-background-secondary">
                                                {theme.logoKey ? (
                                                    // eslint-disable-next-line @next/next/no-img-element
                                                    <img src={getImageUrl(theme.logoKey)} alt="로고" className="h-10 w-10 object-contain" />
                                                ) : (
                                                    <span className="text-[12px] text-muted">없음</span>
                                                )}
                                            </div>
                                            <div>
                                                <input ref={logoRef} type="file" accept="image/*" className="hidden"
                                                    onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], "logo")} />
                                                <button onClick={() => logoRef.current?.click()} disabled={!!uploading}
                                                    className="rounded-lg border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-50">
                                                    {uploading === "logo" ? "업로드중..." : "업로드"}
                                                </button>
                                                {theme.logoKey && (
                                                    <button onClick={() => setTheme((p) => ({ ...p, logoKey: "" }))}
                                                        className="ml-2 text-[14px] text-muted hover:text-error">삭제</button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="mb-1.5 block text-[14px] font-medium text-foreground">파비콘</label>
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-border bg-background-secondary">
                                                {theme.faviconKey ? (
                                                    // eslint-disable-next-line @next/next/no-img-element
                                                    <img src={getImageUrl(theme.faviconKey)} alt="파비콘" className="h-8 w-8 object-contain" />
                                                ) : (
                                                    <span className="text-[12px] text-muted">없음</span>
                                                )}
                                            </div>
                                            <div>
                                                <input ref={faviconRef} type="file" accept="image/*,.ico" className="hidden"
                                                    onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], "favicon")} />
                                                <button onClick={() => faviconRef.current?.click()} disabled={!!uploading}
                                                    className="rounded-lg border border-border px-3 py-1.5 text-[14px] text-foreground hover:bg-background-secondary disabled:opacity-50">
                                                    {uploading === "favicon" ? "업로드중..." : "업로드"}
                                                </button>
                                                {theme.faviconKey && (
                                                    <button onClick={() => setTheme((p) => ({ ...p, faviconKey: "" }))}
                                                        className="ml-2 text-[14px] text-muted hover:text-error">삭제</button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-6">

                    {/* 컬러 프리셋 */}
                    <div className="rounded-xl border border-border bg-background">
                        <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-4">
                            <div>
                                <h2 className="text-[15px] font-semibold text-heading">컬러 프리셋</h2>
                                <p className="mt-0.5 text-[14px] text-muted">클릭하면 전체 컬러가 변경됩니다</p>
                            </div>
                            <CardSaveButton onSave={handleSave} saving={saving} />
                        </div>
                        <div className="grid grid-cols-3 gap-3 p-6 sm:grid-cols-5 lg:grid-cols-6">
                            {COLOR_PRESETS.map((preset) => (
                                <button key={preset.name} onClick={() => setTheme((p) => ({ ...p, ...preset.colors }))}
                                    className="group rounded-lg border border-border p-2 text-center transition-all hover:border-primary hover:shadow-sm">
                                    <div className="flex items-center justify-center gap-1 mb-1.5">
                                        <div className="h-4 w-4 rounded-full" style={{ backgroundColor: preset.colors.primaryColor }} />
                                        <div className="h-4 w-4 rounded-full" style={{ backgroundColor: preset.colors.headingColor }} />
                                        <div className="h-4 w-4 rounded-full border" style={{ backgroundColor: preset.colors.backgroundColor, borderColor: preset.colors.borderColor }} />
                                        <div className="h-4 w-4 rounded-full" style={{ backgroundColor: preset.colors.sidebarBackground, border: `1px solid ${preset.colors.borderColor}` }} />
                                    </div>
                                    <p className="text-[11px] text-muted group-hover:text-foreground">{preset.name}</p>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* 폰트 */}
                    <div className="rounded-xl border border-border bg-background">
                        <div className="flex items-center justify-between border-b border-border px-6 py-4">
                            <h2 className="text-[15px] font-semibold text-heading">폰트</h2>
                            <CardSaveButton onSave={handleSave} saving={saving} />
                        </div>
                        <div className="grid grid-cols-2 gap-5 p-6">
                            <div>
                                <label className="mb-1.5 block text-[14px] font-medium text-foreground">폰트 패밀리</label>
                                <select value={theme.fontFamily} onChange={(e) => setTheme((p) => ({ ...p, fontFamily: e.target.value }))}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary">
                                    {FONT_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="mb-1.5 block text-[14px] font-medium text-foreground">제목 굵기</label>
                                <select value={theme.fontHeadingWeight} onChange={(e) => setTheme((p) => ({ ...p, fontHeadingWeight: e.target.value }))}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary">
                                    {WEIGHT_OPTIONS.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* 컬러 */}
                    {["기본", "레이아웃", "상태"].map((group) => {
                        const fields = COLOR_FIELDS.filter((f) => f.group === group);
                        return (
                    <div key={group} className="rounded-xl border border-border bg-background">
                        <div className="flex items-center justify-between border-b border-border px-6 py-4">
                            <h2 className="text-[15px] font-semibold text-heading">컬러 — {group}</h2>
                            <CardSaveButton onSave={handleSave} saving={saving} />
                        </div>
                        <div className="grid grid-cols-2 gap-5 p-6 sm:grid-cols-3">
                            {fields.map((field) => (
                                <div key={field.key}>
                                    <label className="mb-1.5 block text-[14px] font-medium text-foreground">{field.label}</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" value={theme[field.key] as string}
                                            onChange={(e) => setTheme((p) => ({ ...p, [field.key]: e.target.value }))}
                                            className="h-10 w-10 cursor-pointer rounded-lg border border-border" />
                                        <input type="text" value={theme[field.key] as string}
                                            onChange={(e) => setTheme((p) => ({ ...p, [field.key]: e.target.value }))}
                                            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-mono text-foreground outline-none focus:border-primary" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                        );
                    })}

                    {/* 기타 */}
                    <div className="rounded-xl border border-border bg-background">
                        <div className="flex items-center justify-between border-b border-border px-6 py-4">
                            <h2 className="text-[15px] font-semibold text-heading">기타</h2>
                            <CardSaveButton onSave={handleSave} saving={saving} />
                        </div>
                        <div className="p-6">
                            <div>
                                <label className="mb-1.5 block text-[14px] font-medium text-foreground">모서리 (px)</label>
                                <input type="number" value={theme.borderRadius}
                                    onChange={(e) => setTheme((p) => ({ ...p, borderRadius: e.target.value }))}
                                    className="w-32 rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                            </div>
                        </div>
                    </div>

                    {/* 버튼 */}
                    <div className="flex items-center gap-3">
                        <button onClick={handleSave} disabled={saving}
                            className="rounded-lg bg-primary px-5 py-2.5 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                            {saving ? "저장 중..." : "저장"}
                        </button>
                        <button onClick={() => setTheme(DEFAULT_THEME)}
                            className="rounded-lg border border-border px-5 py-2.5 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                            기본값으로 초기화
                        </button>
                    </div>
                </div>

                {/* 미리보기 */}
                <div className="rounded-xl border border-border bg-background">
                    <div className="border-b border-border px-6 py-4">
                        <h2 className="text-[15px] font-semibold text-heading">미리보기</h2>
                    </div>
                    <div className="p-6">
                        <div className="overflow-hidden rounded-lg border" style={{ borderColor: theme.borderColor, borderRadius: `${theme.borderRadius}px`, fontFamily: theme.fontFamily }}>
                            {/* 헤더 */}
                            <div className="flex items-center gap-2 px-4 py-2.5" style={{ backgroundColor: theme.headerBackground }}>
                                {theme.logoKey ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={getImageUrl(theme.logoKey)} alt="" className="h-5 w-5 object-contain" />
                                ) : (
                                    <div className="h-5 w-5 rounded" style={{ backgroundColor: "rgba(255,255,255,0.3)" }} />
                                )}
                                <span className="text-[12px]" style={{ color: theme.headerText, fontWeight: Number(theme.fontHeadingWeight) }}>
                                    {theme.brandName || dist?.name || "브랜드명"}
                                </span>
                            </div>

                            {/* LNB + 콘텐츠 */}
                            <div className="flex" style={{ minHeight: 180 }}>
                                {/* LNB */}
                                <div className="w-24 border-r p-2 space-y-1" style={{ backgroundColor: theme.sidebarBackground, borderColor: theme.borderColor }}>
                                    <div className="rounded px-2 py-1.5 text-[9px]" style={{ backgroundColor: theme.sidebarActiveBackground, color: theme.primaryColor, fontWeight: 600 }}>대시보드</div>
                                    <div className="rounded px-2 py-1.5 text-[9px]" style={{ color: theme.sidebarText }}>상품 관리</div>
                                    <div className="rounded px-2 py-1.5 text-[9px]" style={{ color: theme.sidebarText }}>주문 관리</div>
                                    <div className="rounded px-2 py-1.5 text-[9px]" style={{ color: theme.sidebarText }}>충전 관리</div>
                                </div>

                                {/* 콘텐츠 */}
                                <div className="flex-1 p-3" style={{ backgroundColor: theme.contentBackground }}>
                                    <h3 className="text-[11px]" style={{ color: theme.headingColor, fontWeight: Number(theme.fontHeadingWeight) }}>상품 제목 예시</h3>
                                    <div className="mt-2 rounded p-2" style={{ backgroundColor: theme.backgroundColor, borderRadius: `${theme.borderRadius}px`, border: `1px solid ${theme.borderColor}` }}>
                                        <div className="flex items-center justify-between text-[10px]">
                                            <span style={{ color: theme.headingColor + "99" }}>가격</span>
                                            <span style={{ color: theme.headingColor, fontWeight: Number(theme.fontHeadingWeight) }}>300원</span>
                                        </div>
                                        <div className="mt-1 flex items-center justify-between text-[10px]">
                                            <span style={{ color: theme.headingColor + "99" }}>수량</span>
                                            <span style={{ color: theme.headingColor }}>100건</span>
                                        </div>
                                    </div>
                                    <button className="mt-2 w-full py-1.5 text-[10px] font-medium"
                                        style={{ backgroundColor: theme.primaryColor, color: "#fff", borderRadius: `${theme.borderRadius}px` }}>
                                        주문하기
                                    </button>
                                    <div className="mt-2 flex gap-1">
                                        <span className="rounded-full px-1.5 py-0.5 text-[8px] font-semibold" style={{ backgroundColor: theme.successColor + "20", color: theme.successColor }}>성공</span>
                                        <span className="rounded-full px-1.5 py-0.5 text-[8px] font-semibold" style={{ backgroundColor: theme.errorColor + "20", color: theme.errorColor }}>에러</span>
                                        <span className="rounded-full px-1.5 py-0.5 text-[8px] font-semibold" style={{ backgroundColor: theme.warningColor + "20", color: theme.warningColor }}>경고</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 폰트 미리보기 */}
                        <div className="mt-4 rounded-lg border border-border p-4" style={{ fontFamily: theme.fontFamily }}>
                            <p className="text-[12px] text-muted">폰트 미리보기</p>
                            <p className="mt-1 text-[16px]" style={{ color: theme.headingColor, fontWeight: Number(theme.fontHeadingWeight) }}>
                                {theme.fontFamily} — 제목 텍스트
                            </p>
                            <p className="mt-0.5 text-[14px]" style={{ color: theme.headingColor + "cc" }}>
                                본문 텍스트 가나다라 ABCD 1234
                            </p>
                        </div>
                    </div>
                </div>
            </div>
            )}
        </div>
    );
}
