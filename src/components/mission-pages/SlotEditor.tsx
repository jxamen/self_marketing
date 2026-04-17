"use client";

import { useMemo, useState } from "react";
import { apiFetch } from "@/lib/utils/api-client";

export type SlotDef = {
    key: string;
    label: string;
    type: "TEXT" | "TEXTAREA" | "URL" | "NUMBER" | "IMAGE_LIST" | "STRING_LIST" | "COLOR" | "SELECT";
    required: number;
    placeholder?: string;
    helpText?: string;
    options?: { value: string; label: string }[];
    group?: string;
};

type SlotEditorProps = {
    schema: SlotDef[];
    slots: Record<string, unknown>;
    updateSlot: (key: string, value: unknown) => void;
};

export function SlotEditor({ schema, slots, updateSlot }: SlotEditorProps) {
    const groups = useMemo(() => {
        const result: { name: string; items: SlotDef[] }[] = [];
        const indexByName = new Map<string, number>();
        for (const def of schema) {
            const name = def.group || "기타";
            let idx = indexByName.get(name);
            if (idx === undefined) {
                idx = result.length;
                indexByName.set(name, idx);
                result.push({ name, items: [] });
            }
            result[idx].items.push(def);
        }
        return result;
    }, [schema]);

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
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded border border-border bg-background-secondary">
                {value
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={value} alt="" className="h-full w-full object-cover" />
                    : <div className="flex h-full w-full items-center justify-center text-[18px] text-muted">+</div>
                }
            </div>
            <div className="flex shrink-0 gap-0.5 rounded-md border border-border bg-background-secondary p-0.5">
                <button type="button" onClick={() => setMode("url")}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${mode === "url" ? "bg-background text-foreground shadow-sm" : "text-muted"}`}>URL</button>
                <button type="button" onClick={() => setMode("upload")}
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${mode === "upload" ? "bg-background text-foreground shadow-sm" : "text-muted"}`}>업로드</button>
            </div>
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
