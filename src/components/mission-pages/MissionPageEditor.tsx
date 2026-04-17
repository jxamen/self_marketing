"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/utils/api-client";
import { MissionPageRenderer } from "./MissionPageRenderer";
import { StartMethodTab, type StartMethodRatio } from "./StartMethodTab";

type EditorTab = "content" | "start-methods";

type SlotDef = {
    key: string;
    label: string;
    type: "TEXT" | "TEXTAREA" | "URL" | "NUMBER" | "IMAGE_LIST" | "STRING_LIST" | "COLOR" | "SELECT";
    required: number;
    placeholder?: string;
    helpText?: string;
    options?: { value: string; label: string }[];
    group?: string;
};

type Template = {
    id: number; code: string; missionType: "QUIZ" | "CAPTURE_VERIFY";
    name: string; description: string | null; slotSchemaJson: string;
    supportedThemesJson: string | null;
};

type Theme = {
    id: number; code: string; name: string; description: string | null;
    supportedMissionTypesJson: string; configJson: string | null;
};

type Page = {
    id: number; productId: number | null; templateCode: string; themeCode: string;
    missionType: "QUIZ" | "CAPTURE_VERIFY"; title: string;
    slotsJson: string; themeOverrideJson: string | null;
    startMethodRatios: string | null;
    status: string; currentVersion: number;
    template?: Template | null; theme?: Theme | null;
};

type Props = { pageId?: number };

export function MissionPageEditor({ pageId }: Props) {
    const router = useRouter();
    const [templates, setTemplates] = useState<Template[]>([]);
    const [themes, setThemes] = useState<Theme[]>([]);
    const [missionType, setMissionType] = useState<"QUIZ" | "CAPTURE_VERIFY">("QUIZ");
    const [templateCode, setTemplateCode] = useState("");
    const [themeCode, setThemeCode] = useState("default");
    const [title, setTitle] = useState("");
    const [slots, setSlots] = useState<Record<string, unknown>>({});
    const [themeOverride, setThemeOverride] = useState<Record<string, string> | null>(null);
    const [page, setPage] = useState<Page | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [tab, setTab] = useState<EditorTab>("content");
    const [startMethodRatios, setStartMethodRatios] = useState<StartMethodRatio[]>([]);

    useEffect(() => {
        (async () => {
            setLoading(true);
            try {
                const [tplRes, themeRes] = await Promise.all([
                    apiFetch(`/api/v1/hq/mission-pages/templates`),
                    apiFetch(`/api/v1/hq/mission-pages/themes`),
                ]);
                const tplJson = await tplRes.json() as { data?: Template[] };
                const themeJson = await themeRes.json() as { data?: Theme[] };
                setTemplates(tplJson.data ?? []);
                setThemes(themeJson.data ?? []);

                if (pageId) {
                    const res = await apiFetch(`/api/v1/hq/mission-pages/${pageId}`);
                    const json = await res.json() as { data?: Page };
                    if (json.data) {
                        const p = json.data;
                        setPage(p);
                        setMissionType(p.missionType);
                        setTemplateCode(p.templateCode);
                        setThemeCode(p.themeCode);
                        setTitle(p.title);
                        try { setSlots(JSON.parse(p.slotsJson)); } catch { setSlots({}); }
                        try { setThemeOverride(p.themeOverrideJson ? JSON.parse(p.themeOverrideJson) : null); } catch { setThemeOverride(null); }
                        try {
                            setStartMethodRatios(p.startMethodRatios ? JSON.parse(p.startMethodRatios) as StartMethodRatio[] : []);
                        } catch { setStartMethodRatios([]); }
                    }
                } else {
                    const firstTpl = (tplJson.data ?? []).find((t) => t.missionType === "QUIZ");
                    if (firstTpl) setTemplateCode(firstTpl.code);
                }
            } finally { setLoading(false); }
        })();
    }, [pageId]);

    const currentTemplate = useMemo(() => templates.find((t) => t.code === templateCode) ?? null, [templates, templateCode]);
    const currentTheme = useMemo(() => themes.find((t) => t.code === themeCode) ?? null, [themes, themeCode]);

    const slotSchema: SlotDef[] = useMemo(() => {
        if (!currentTemplate) return [];
        try { return JSON.parse(currentTemplate.slotSchemaJson); } catch { return []; }
    }, [currentTemplate]);

    const baseThemeConfig = useMemo(() => {
        if (!currentTheme?.configJson) return {};
        try { return JSON.parse(currentTheme.configJson); } catch { return {}; }
    }, [currentTheme]);

    // 테마 + 페이지 오버라이드 머지. null/빈값 오버라이드는 무시.
    const themeConfig = useMemo(() => {
        if (!themeOverride) return baseThemeConfig;
        const merged: Record<string, unknown> = { ...baseThemeConfig };
        for (const [k, v] of Object.entries(themeOverride)) {
            if (v !== "" && v != null) merged[k] = v;
        }
        return merged;
    }, [baseThemeConfig, themeOverride]);

    const filteredTemplates = templates.filter((t) => !pageId ? t.missionType === missionType : true);
    const filteredThemes = themes.filter((t) => {
        try {
            const mts = JSON.parse(t.supportedMissionTypesJson) as string[];
            return mts.includes(missionType);
        } catch { return true; }
    });

    const updateSlot = (key: string, value: unknown) => {
        setSlots((prev) => ({ ...prev, [key]: value }));
    };

    const handleSave = async () => {
        setErrorMsg(""); setSuccessMsg("");
        if (!title) { setErrorMsg("제목을 입력해주세요"); return; }
        if (!templateCode) { setErrorMsg("템플릿을 선택해주세요"); return; }

        // 시작 방식 가중치 검증: 빈 배열은 통과, 아니면 합계 100
        if (startMethodRatios.length > 0) {
            const sum = startMethodRatios.reduce((a, r) => a + r.weight, 0);
            if (sum !== 100) {
                setErrorMsg(`미션 시작 방식 가중치 합계가 100 이어야 합니다 (현재 ${sum})`);
                setTab("start-methods");
                return;
            }
        }

        setSaving(true);
        try {
            // 빈 오버라이드는 null 로 저장
            const cleanOverride = themeOverride && Object.entries(themeOverride).some(([, v]) => v !== "" && v != null)
                ? Object.fromEntries(Object.entries(themeOverride).filter(([, v]) => v !== "" && v != null))
                : null;

            const ratiosPayload = startMethodRatios.length > 0 ? startMethodRatios : null;

            if (pageId) {
                const res = await apiFetch(`/api/v1/hq/mission-pages/${pageId}`, {
                    method: "PATCH",
                    body: JSON.stringify({ themeCode, title, slots, themeOverride: cleanOverride, startMethodRatios: ratiosPayload }),
                });
                if (!res.ok) {
                    const j = await res.json() as { error?: { message: string } };
                    setErrorMsg(j.error?.message ?? "저장 실패"); return;
                }
                setSuccessMsg("저장되었습니다");
                setTimeout(() => setSuccessMsg(""), 2500);
            } else {
                const res = await apiFetch(`/api/v1/hq/mission-pages`, {
                    method: "POST",
                    body: JSON.stringify({ templateCode, themeCode, title, slots, themeOverride: cleanOverride, startMethodRatios: ratiosPayload }),
                });
                const json = await res.json() as { data?: { id: number }; error?: { message: string } };
                if (!res.ok) { setErrorMsg(json.error?.message ?? "생성 실패"); return; }
                if (json.data) router.push(`/mission-pages/${json.data.id}`);
            }
        } finally { setSaving(false); }
    };

    const handlePublish = async () => {
        if (!pageId) return;
        setSaving(true);
        try {
            const res = await apiFetch(`/api/v1/hq/mission-pages/${pageId}/publish`, { method: "POST" });
            if (!res.ok) {
                const j = await res.json() as { error?: { message: string } };
                setErrorMsg(j.error?.message ?? "발행 실패"); return;
            }
            setSuccessMsg("발행되었습니다");
            setTimeout(() => setSuccessMsg(""), 2500);
        } finally { setSaving(false); }
    };

    if (loading) return <p className="py-12 text-center text-[14px] text-muted">로딩 중...</p>;

    return (
        <div className="-m-6 min-h-[calc(100vh-3.5rem)] bg-background px-4 py-6 md:px-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl text-heading">{pageId ? "미션 페이지 편집" : "새 미션 페이지"}</h1>
                    {page && <p className="mt-1 text-[13px] text-muted">상태: {page.status} / v{page.currentVersion}</p>}
                </div>
                <div className="flex items-center gap-2">
                    {errorMsg && <span className="text-[13px] text-error">{errorMsg}</span>}
                    {successMsg && <span className="text-[13px] text-success">{successMsg}</span>}
                    {pageId && (
                        <a href={`/preview/mission-pages/${pageId}`} target="_blank" rel="noreferrer"
                            className="rounded-lg border border-border bg-background px-4 py-2 text-[14px] font-medium hover:bg-background-secondary">
                            미리보기
                        </a>
                    )}
                    <button onClick={handleSave} disabled={saving}
                        className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {saving ? "저장 중..." : "저장"}
                    </button>
                    {pageId && (
                        <button onClick={handlePublish} disabled={saving}
                            className="rounded-lg border border-border bg-background px-4 py-2 text-[14px] font-medium hover:bg-background-secondary disabled:opacity-50">
                            발행
                        </button>
                    )}
                </div>
            </div>

            {/* 탭 네비게이션 */}
            <div className="mb-5 flex flex-wrap gap-1 border-b border-border">
                {([
                    ["content", "콘텐츠"],
                    ["start-methods", "미션 시작 방식"],
                ] as const).map(([key, label]) => (
                    <button key={key} type="button" onClick={() => setTab(key)}
                        className={`-mb-px border-b-2 px-4 py-2.5 text-[14px] font-medium transition-colors ${
                            tab === key ? "border-primary text-primary" : "border-transparent text-foreground-secondary hover:text-heading"
                        }`}>
                        {label}
                    </button>
                ))}
            </div>

            {tab === "start-methods" && pageId && (
                <div className="rounded-xl border border-border bg-background p-5">
                    <StartMethodTab value={startMethodRatios} onChange={setStartMethodRatios} />
                </div>
            )}
            {tab === "start-methods" && !pageId && (
                <div className="rounded-xl border border-border bg-background-secondary p-8 text-center text-[13px] text-muted">
                    미션 페이지를 먼저 저장하면 시작 방식을 설정할 수 있습니다.
                </div>
            )}

            {tab === "content" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
                {/* 좌: 설정 + 슬롯 입력 */}
                <div className="space-y-5">
                    <div className="rounded-xl border border-border bg-background p-5">
                        <h2 className="mb-4 text-[14px] font-semibold text-heading">기본 설정</h2>
                        <div className="space-y-3">
                            <Field label="제목">
                                <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
                                    placeholder="예: 강남점 플레이스 저장 미션"
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary" />
                            </Field>

                            {!pageId && (
                                <Field label="미션 타입">
                                    <div className="flex gap-1 rounded-lg border border-border bg-background-secondary p-1">
                                        {(["QUIZ", "CAPTURE_VERIFY"] as const).map((t) => (
                                            <button key={t} type="button"
                                                onClick={() => {
                                                    setMissionType(t);
                                                    const firstTpl = templates.find((x) => x.missionType === t);
                                                    if (firstTpl) setTemplateCode(firstTpl.code);
                                                }}
                                                className={`flex-1 rounded-md px-3 py-1.5 text-[13px] font-medium ${
                                                    missionType === t ? "bg-background text-foreground shadow-sm" : "text-muted hover:text-foreground"
                                                }`}>
                                                {t === "QUIZ" ? "퀴즈 정답 제출" : "캡쳐 업로드 인증"}
                                            </button>
                                        ))}
                                    </div>
                                </Field>
                            )}

                            <Field label="템플릿 (콘텐츠 구조)" help="입력할 슬롯이 결정됩니다. 페이지 생성 후엔 변경 불가.">
                                <select value={templateCode} onChange={(e) => setTemplateCode(e.target.value)}
                                    disabled={!!pageId}
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary disabled:opacity-60">
                                    <option value="">선택...</option>
                                    {filteredTemplates.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
                                </select>
                                {currentTemplate?.description && <p className="mt-1 text-[12px] text-muted">{currentTemplate.description}</p>}
                            </Field>

                            <Field label="디자인 테마" help="블록 교체 없이 디자인만 변경됩니다.">
                                <div className="flex flex-wrap gap-2">
                                    {filteredThemes.map((t) => (
                                        <button key={t.code} type="button" onClick={() => setThemeCode(t.code)}
                                            className={`rounded-lg border px-3 py-2 text-[13px] font-medium transition-colors ${
                                                themeCode === t.code
                                                    ? "border-primary bg-primary/10 text-primary"
                                                    : "border-border bg-background text-foreground hover:bg-background-secondary"
                                            }`}>
                                            {t.name}
                                        </button>
                                    ))}
                                </div>
                                {currentTheme?.description && <p className="mt-1 text-[12px] text-muted">{currentTheme.description}</p>}
                            </Field>

                            <ThemeOverridePanel base={baseThemeConfig} override={themeOverride} onChange={setThemeOverride} />
                        </div>
                    </div>

                    {slotSchema.length > 0 && (
                        <SlotGroupedSection schema={slotSchema} slots={slots} updateSlot={updateSlot} />
                    )}
                </div>

                {/* 우: 미리보기 */}
                <div className="lg:sticky lg:top-4 lg:self-start">
                    <div className="rounded-xl border border-border bg-background-secondary p-4">
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-[14px] font-semibold text-heading">미리보기</h2>
                            <span className="text-[11px] text-muted">{themeCode}</span>
                        </div>
                        <div className="rounded-lg bg-white p-3">
                            <MissionPageRenderer
                                missionType={missionType}
                                themeCode={themeCode}
                                themeConfig={themeConfig}
                                slots={slots}
                                preview
                            />
                        </div>
                    </div>
                </div>
            </div>
            )}
        </div>
    );
}

function SlotGroupedSection({ schema, slots, updateSlot }: {
    schema: SlotDef[];
    slots: Record<string, unknown>;
    updateSlot: (key: string, value: unknown) => void;
}) {
    const groups: { name: string; items: SlotDef[] }[] = [];
    const indexByName = new Map<string, number>();

    for (const def of schema) {
        const name = def.group || "기타";
        let idx = indexByName.get(name);
        if (idx === undefined) {
            idx = groups.length;
            indexByName.set(name, idx);
            groups.push({ name, items: [] });
        }
        groups[idx].items.push(def);
    }

    const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
    const toggle = (name: string) => setCollapsed((prev) => {
        const next = new Set(prev);
        if (next.has(name)) next.delete(name); else next.add(name);
        return next;
    });

    // 버튼 그룹(시작/정답 입력 등) — label + style + color 3개 필드를 한 줄로 렌더
    const isButtonGroup = (g: { name: string; items: SlotDef[] }) =>
        g.items.length === 3
        && g.items.some((s) => s.key.endsWith("Label"))
        && g.items.some((s) => s.key.endsWith("Style") && s.type === "SELECT")
        && g.items.some((s) => s.key.endsWith("Color") && s.type === "COLOR");

    return (
        <div className="space-y-3">
            {groups.map((g) => {
                const isCollapsed = collapsed.has(g.name);
                const buttonRow = isButtonGroup(g);
                return (
                    <div key={g.name} className="rounded-xl border border-border bg-background">
                        <button type="button" onClick={() => toggle(g.name)}
                            className="flex w-full items-center justify-between px-5 py-3 text-left hover:bg-background-secondary/50">
                            <h2 className="text-[14px] font-semibold text-heading">{g.name}
                                <span className="ml-2 text-[11px] font-normal text-muted">({g.items.length})</span>
                            </h2>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className={`transition-transform ${isCollapsed ? "-rotate-90" : ""}`}>
                                <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                        {!isCollapsed && (
                            <div className="border-t border-border p-5">
                                {buttonRow ? (
                                    <ButtonRowEditor items={g.items} slots={slots} updateSlot={updateSlot} />
                                ) : (
                                    <div className="space-y-3">
                                        {g.items.map((def) => (
                                            <SlotField key={def.key} def={def} value={slots[def.key]} onChange={(v) => updateSlot(def.key, v)} />
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

function ButtonRowEditor({ items, slots, updateSlot }: {
    items: SlotDef[];
    slots: Record<string, unknown>;
    updateSlot: (key: string, value: unknown) => void;
}) {
    const labelDef = items.find((s) => s.key.endsWith("Label"))!;
    const styleDef = items.find((s) => s.key.endsWith("Style"))!;
    const colorDef = items.find((s) => s.key.endsWith("Color"))!;

    const labelVal = String(slots[labelDef.key] ?? "");
    const styleVal = String(slots[styleDef.key] ?? "");
    const colorVal = String(slots[colorDef.key] ?? "");
    const hasColor = colorVal.length > 0;

    const commonInput = "w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] outline-none focus:border-primary";

    return (
        <div className="flex flex-wrap items-end gap-3 md:flex-nowrap">
            <div className="min-w-0 flex-1">
                <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">
                    {labelDef.label}{labelDef.required ? " *" : ""}
                </label>
                <input type="text" value={labelVal}
                    onChange={(e) => updateSlot(labelDef.key, e.target.value)}
                    placeholder={labelDef.placeholder}
                    className={commonInput} />
            </div>
            <div className="w-32 shrink-0">
                <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">{styleDef.label}</label>
                <select value={styleVal} onChange={(e) => updateSlot(styleDef.key, e.target.value)} className={commonInput}>
                    <option value="">기본</option>
                    {(styleDef.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
            </div>
            <div className="shrink-0">
                <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">{colorDef.label}</label>
                {!hasColor ? (
                    <button type="button" onClick={() => updateSlot(colorDef.key, "#533afd")}
                        className="flex h-[38px] items-center gap-2 rounded-lg border border-dashed border-border bg-background px-3 text-[12px] text-muted hover:border-primary hover:text-foreground">
                        <span className="h-3 w-3 rounded-full bg-[var(--mp-primary,#533afd)] ring-1 ring-border" />
                        테마 색상 따름 · 직접 지정
                    </button>
                ) : (
                    <div className="flex items-center gap-1.5">
                        <input type="color" value={colorVal}
                            onChange={(e) => updateSlot(colorDef.key, e.target.value)}
                            className="h-[38px] w-12 cursor-pointer rounded-lg border border-border bg-background p-1" />
                        <input type="text" value={colorVal}
                            onChange={(e) => updateSlot(colorDef.key, e.target.value)}
                            placeholder="#hex"
                            className="w-24 rounded-lg border border-border bg-background px-2 py-2 text-[12px] font-mono outline-none focus:border-primary" />
                        <button type="button" onClick={() => updateSlot(colorDef.key, "")}
                            title="테마 색상으로 되돌리기"
                            className="rounded-md border border-border px-2 py-2 text-[11px] text-muted hover:bg-background-secondary">
                            테마
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

const MISSION_COLOR_PRESETS: { name: string; colors: Record<string, string> }[] = [
    { name: "퍼플 (기본)",   colors: { primary: "#533afd", background: "#ffffff", surface: "#f6f8fa" } },
    { name: "블루",         colors: { primary: "#3182f6", background: "#ffffff", surface: "#f3f7ff" } },
    { name: "딥 네이비",      colors: { primary: "#061b31", background: "#ffffff", surface: "#f0f2f5" } },
    { name: "에메랄드",       colors: { primary: "#10b981", background: "#ffffff", surface: "#ecfdf5" } },
    { name: "그린",         colors: { primary: "#22c55e", background: "#ffffff", surface: "#f0fdf4" } },
    { name: "틸",          colors: { primary: "#14b8a6", background: "#ffffff", surface: "#f0fdfa" } },
    { name: "스카이",        colors: { primary: "#0ea5e9", background: "#f4f6fa", surface: "#ffffff" } },
    { name: "오렌지",        colors: { primary: "#f97316", background: "#ffffff", surface: "#fff7ed" } },
    { name: "앰버",         colors: { primary: "#f59e0b", background: "#ffffff", surface: "#fffbeb" } },
    { name: "레드",         colors: { primary: "#ef4444", background: "#ffffff", surface: "#fef2f2" } },
    { name: "로즈",         colors: { primary: "#e11d48", background: "#ffffff", surface: "#fff1f2" } },
    { name: "핑크",         colors: { primary: "#ec4899", background: "#ffffff", surface: "#fdf2f8" } },
    { name: "바이올렛",       colors: { primary: "#8b5cf6", background: "#ffffff", surface: "#f5f3ff" } },
    { name: "인디고",        colors: { primary: "#6366f1", background: "#ffffff", surface: "#eef2ff" } },
    { name: "슬레이트",       colors: { primary: "#475569", background: "#ffffff", surface: "#f1f5f9" } },
    { name: "차콜",         colors: { primary: "#1f2937", background: "#ffffff", surface: "#f3f4f6" } },
    { name: "다크 퍼플",      colors: { primary: "#a78bfa", background: "#18122b", surface: "#241b42" } },
    { name: "다크 블루",      colors: { primary: "#60a5fa", background: "#0f172a", surface: "#1e293b" } },
];

function ThemeOverridePanel({ base, override, onChange }: {
    base: Record<string, unknown>;
    override: Record<string, string> | null;
    onChange: (next: Record<string, string> | null) => void;
}) {
    const [open, setOpen] = useState<boolean>(!!override && Object.keys(override).length > 0);
    const cur = override ?? {};
    const baseStr = (k: string) => (base[k] == null ? "" : String(base[k]));

    const applyPreset = (preset: { name: string; colors: Record<string, string> }) => {
        // 기존 override 유지 + preset 덮어쓰기
        onChange({ ...cur, ...preset.colors });
    };

    const matchesPreset = (preset: { colors: Record<string, string> }) => {
        const effective = { ...base, ...cur } as Record<string, unknown>;
        return Object.entries(preset.colors).every(([k, v]) => String(effective[k] ?? "").toLowerCase() === v.toLowerCase());
    };

    return (
        <div className="rounded-lg border border-border bg-background-secondary/40">
            <button type="button" onClick={() => setOpen(!open)}
                className="flex w-full items-center justify-between px-3 py-2 text-[13px] font-medium text-foreground-secondary hover:bg-background-secondary">
                <span>테마 색상 프리셋
                    {override && Object.keys(override).length > 0 && (
                        <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">
                            커스텀 적용 중
                        </span>
                    )}
                </span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className={`transition-transform ${open ? "" : "-rotate-90"}`}>
                    <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </button>
            {open && (
                <div className="border-t border-border p-3">
                    <p className="mb-2 text-[11.5px] text-muted">원하는 색상 조합을 선택하세요. 클릭 즉시 미리보기에 반영됩니다.</p>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                        {MISSION_COLOR_PRESETS.map((preset) => {
                            const active = matchesPreset(preset);
                            return (
                                <button key={preset.name} type="button" onClick={() => applyPreset(preset)}
                                    className={`group rounded-lg border p-2 text-center transition-all ${
                                        active ? "border-primary bg-primary/5 shadow-sm" : "border-border bg-background hover:border-primary/50 hover:shadow-sm"
                                    }`}>
                                    <div className="mb-1.5 flex items-center justify-center gap-1">
                                        <div className="h-4 w-4 rounded-full" style={{ backgroundColor: preset.colors.primary }} />
                                        <div className="h-4 w-4 rounded-full border border-neutral-200" style={{ backgroundColor: preset.colors.background }} />
                                        <div className="h-4 w-4 rounded-full" style={{ backgroundColor: preset.colors.surface }} />
                                    </div>
                                    <p className={`text-[11px] ${active ? "text-primary font-medium" : "text-muted group-hover:text-foreground"}`}>{preset.name}</p>
                                </button>
                            );
                        })}
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                        <p className="text-[11px] text-muted">
                            현재 primary: <span className="font-mono">{cur.primary || baseStr("primary") || "—"}</span>
                        </p>
                        {override && Object.keys(override).length > 0 && (
                            <button type="button" onClick={() => onChange(null)}
                                className="text-[11.5px] text-error hover:underline">
                                테마 기본값 복원
                            </button>
                        )}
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

function SlotField({ def, value, onChange }: { def: SlotDef; value: unknown; onChange: (v: unknown) => void }) {
    const common = "w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-primary";
    const label = <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">{def.label}{def.required ? " *" : ""}</label>;

    if (def.type === "TEXTAREA") {
        return (
            <div>{label}
                <textarea value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}
                    placeholder={def.placeholder} rows={3} className={common} />
                {def.helpText && <p className="mt-1 text-[11px] text-muted">{def.helpText}</p>}
            </div>
        );
    }
    if (def.type === "NUMBER") {
        return (
            <div>{label}
                <input type="number" value={value == null ? "" : Number(value)}
                    onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
                    placeholder={def.placeholder} className={common} />
                {def.helpText && <p className="mt-1 text-[11px] text-muted">{def.helpText}</p>}
            </div>
        );
    }
    if (def.type === "COLOR") {
        const v = typeof value === "string" && value ? value : "#533afd";
        return (
            <div>{label}
                <div className="flex items-center gap-2">
                    <input type="color" value={v} onChange={(e) => onChange(e.target.value)}
                        className="h-10 w-14 cursor-pointer rounded-lg border border-border bg-background p-1" />
                    <input type="text" value={typeof value === "string" ? value : ""}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder="#533afd (비워두면 테마 기본색 사용)"
                        className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-mono" />
                    {typeof value === "string" && value.length > 0 && (
                        <button type="button" onClick={() => onChange("")}
                            className="rounded-md border border-border px-2 py-1 text-[12px] text-muted hover:bg-background-secondary">
                            초기화
                        </button>
                    )}
                </div>
                {def.helpText && <p className="mt-1 text-[11px] text-muted">{def.helpText}</p>}
            </div>
        );
    }
    if (def.type === "SELECT") {
        const opts = def.options ?? [];
        return (
            <div>{label}
                <select value={typeof value === "string" ? value : ""}
                    onChange={(e) => onChange(e.target.value)}
                    className={common}>
                    <option value="">선택...</option>
                    {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                {def.helpText && <p className="mt-1 text-[11px] text-muted">{def.helpText}</p>}
            </div>
        );
    }
    if (def.type === "IMAGE_LIST") {
        const arr = Array.isArray(value) ? (value as string[]) : [];
        return (
            <div>{label}
                <div className="space-y-2">
                    {arr.map((v, i) => (
                        <ImageListItem key={i} value={v}
                            onChange={(next) => onChange(arr.map((x, j) => j === i ? next : x))}
                            onRemove={() => onChange(arr.filter((_, j) => j !== i))} />
                    ))}
                    <button type="button" onClick={() => onChange([...arr, ""])}
                        className="rounded-md border border-border bg-background px-3 py-1.5 text-[12px] font-medium hover:bg-background-secondary">
                        + 이미지 추가
                    </button>
                </div>
                {def.helpText && <p className="mt-1 text-[11px] text-muted">{def.helpText}</p>}
            </div>
        );
    }
    if (def.type === "STRING_LIST") {
        const arr = Array.isArray(value) ? (value as string[]) : [];
        return (
            <div>{label}
                <div className="space-y-1">
                    {arr.map((v, i) => (
                        <div key={i} className="flex gap-2">
                            <input type="text" value={v}
                                onChange={(e) => onChange(arr.map((x, j) => j === i ? e.target.value : x))}
                                placeholder="항목"
                                className={common} />
                            <button type="button" onClick={() => onChange(arr.filter((_, j) => j !== i))}
                                className="rounded-md px-2 text-[12px] text-error hover:bg-error/10">✕</button>
                        </div>
                    ))}
                    <button type="button" onClick={() => onChange([...arr, ""])}
                        className="rounded-md border border-border bg-background px-3 py-1.5 text-[12px] font-medium hover:bg-background-secondary">
                        + 항목 추가
                    </button>
                </div>
                {def.helpText && <p className="mt-1 text-[11px] text-muted">{def.helpText}</p>}
            </div>
        );
    }
    return (
        <div>{label}
            <input type={def.type === "URL" ? "url" : "text"} value={String(value ?? "")}
                onChange={(e) => onChange(e.target.value)} placeholder={def.placeholder} className={common} />
            {def.helpText && <p className="mt-1 text-[11px] text-muted">{def.helpText}</p>}
        </div>
    );
}

function ImageListItem({ value, onChange, onRemove }: { value: string; onChange: (v: string) => void; onRemove: () => void }) {
    const [mode, setMode] = useState<"url" | "upload">(value && !value.startsWith("/api/") ? "url" : "url");
    const [uploading, setUploading] = useState(false);
    const [err, setErr] = useState("");

    const handleUpload = async (file: File) => {
        setErr(""); setUploading(true);
        try {
            const fd = new FormData();
            fd.append("file", file);
            const res = await apiFetch("/api/v1/hq/mission-pages/upload-image", { method: "POST", body: fd });
            const json = await res.json() as { data?: { url: string }; error?: { message: string } };
            if (!res.ok || !json.data) { setErr(json.error?.message ?? "업로드 실패"); return; }
            onChange(json.data.url);
        } finally { setUploading(false); }
    };

    return (
        <div className="flex items-center gap-2">
            {/* 썸네일 */}
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded border border-border bg-background-secondary">
                {value
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={value} alt="" className="h-full w-full object-cover" />
                    : <div className="flex h-full w-full items-center justify-center text-[18px] text-muted">+</div>
                }
            </div>
            {/* 모드 토글 */}
            <div className="flex shrink-0 gap-0.5 rounded-md border border-border bg-background-secondary p-0.5">
                <button type="button" onClick={() => setMode("url")}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${mode === "url" ? "bg-background text-foreground shadow-sm" : "text-muted"}`}>URL</button>
                <button type="button" onClick={() => setMode("upload")}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${mode === "upload" ? "bg-background text-foreground shadow-sm" : "text-muted"}`}>업로드</button>
            </div>
            {/* 입력 */}
            {mode === "url" ? (
                <input type="url" value={value} onChange={(e) => onChange(e.target.value)}
                    placeholder="이미지 URL"
                    className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2 py-1.5 text-[12.5px] outline-none focus:border-primary" />
            ) : (
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploading}
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); }}
                    className="min-w-0 flex-1 text-[11.5px]" />
            )}
            {uploading && <span className="shrink-0 text-[11px] text-muted">업로드 중...</span>}
            {err && <span className="shrink-0 text-[11px] text-error" title={err}>오류</span>}
            <button type="button" onClick={onRemove}
                className="shrink-0 rounded-md px-2 py-1 text-[12px] text-error hover:bg-error/10">✕</button>
        </div>
    );
}
