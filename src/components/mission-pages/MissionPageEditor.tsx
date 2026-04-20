"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/utils/api-client";
import { MissionPageRenderer } from "./MissionPageRenderer";
import { StartMethodTab, type StartMethodRatio } from "./StartMethodTab";
import { SlotEditor, type SlotDef } from "./SlotEditor";
import { ThemeOverridePanel } from "./ThemeOverridePanel";
import { VerificationTab, type VerificationState } from "./VerificationTab";

function inputTypeForCode(code: string | null): "text" | "url" | "image" | null {
    if (!code) return null;
    if (code === "image_upload") return "image";
    if (code === "url_contains_all") return "url";
    return "text";
}

type EditorTab = "content" | "start-methods" | "verification";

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
    verificationRuleCode: string | null;
    verificationConfigJson: string | null;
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
    const [verification, setVerification] = useState<VerificationState>(null);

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
                        try {
                            if (p.verificationRuleCode) {
                                const cfg = p.verificationConfigJson ? JSON.parse(p.verificationConfigJson) : {};
                                setVerification({ code: p.verificationRuleCode, config: cfg });
                            } else {
                                setVerification(null);
                            }
                        } catch { setVerification(null); }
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

    const filteredTemplates = useMemo(
        () => templates.filter((t) => !pageId ? t.missionType === missionType : true),
        [templates, missionType, pageId],
    );
    const filteredThemes = useMemo(
        () => themes.filter((t) => {
            try {
                const mts = JSON.parse(t.supportedMissionTypesJson) as string[];
                return mts.includes(missionType);
            } catch { return true; }
        }),
        [themes, missionType],
    );

    const updateSlot = (key: string, value: unknown) => {
        setSlots((prev) => ({ ...prev, [key]: value }));
    };

    const handleSave = async () => {
        setErrorMsg(""); setSuccessMsg("");
        if (!title) { setErrorMsg("제목을 입력해주세요"); return; }
        if (!templateCode) { setErrorMsg("템플릿을 선택해주세요"); return; }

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
            const cleanOverride = themeOverride && Object.entries(themeOverride).some(([, v]) => v !== "" && v != null)
                ? Object.fromEntries(Object.entries(themeOverride).filter(([, v]) => v !== "" && v != null))
                : null;

            const ratiosPayload = startMethodRatios.length > 0 ? startMethodRatios : null;

            if (pageId) {
                const res = await apiFetch(`/api/v1/hq/mission-pages/${pageId}`, {
                    method: "PATCH",
                    body: JSON.stringify({ themeCode, title, slots, themeOverride: cleanOverride, startMethodRatios: ratiosPayload, verification }),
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
                    body: JSON.stringify({ templateCode, themeCode, title, slots, themeOverride: cleanOverride, startMethodRatios: ratiosPayload, verification }),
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

            <div className="mb-5 flex flex-wrap gap-1 border-b border-border">
                {([
                    ["content", "콘텐츠"],
                    ["verification", "정답 설정"],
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

            {tab === "verification" && (
                <VerificationTab value={verification} onChange={setVerification} />
            )}

            {tab === "content" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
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
                            <SlotEditor schema={slotSchema} slots={slots} updateSlot={updateSlot} />
                        )}
                    </div>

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
                                    verificationInputType={inputTypeForCode(verification?.code ?? null)}
                                />
                            </div>
                        </div>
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
