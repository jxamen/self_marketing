"use client";

import { useState } from "react";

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

type Props = {
    base: Record<string, unknown>;
    override: Record<string, string> | null;
    onChange: (next: Record<string, string> | null) => void;
};

export function ThemeOverridePanel({ base, override, onChange }: Props) {
    const [open, setOpen] = useState<boolean>(!!override && Object.keys(override).length > 0);
    const cur = override ?? {};
    const baseStr = (k: string) => (base[k] == null ? "" : String(base[k]));

    const applyPreset = (preset: { name: string; colors: Record<string, string> }) => {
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
