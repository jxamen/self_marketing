"use client";

import { useState } from "react";

/**
 * 다중 텍스트 입력 (태그) — 엔터로 항목 추가, 칩으로 표시.
 *
 * value 형식: JSON 배열 문자열 예) '["사과","바나나"]'
 * 레거시: 콤마 구분 평문도 수용 → `a, b, c`
 */

export function parseTags(raw: string | null | undefined): string[] {
    const s = (raw ?? "").trim();
    if (!s) return [];
    if (s.startsWith("[")) {
        try {
            const parsed = JSON.parse(s);
            if (Array.isArray(parsed)) return parsed.filter((v): v is string => typeof v === "string" && v.trim() !== "");
        } catch { /* fall through */ }
    }
    return s.split(",").map((t) => t.trim()).filter(Boolean);
}

export function stringifyTags(tags: string[]): string {
    const clean = tags.map((t) => t.trim()).filter(Boolean);
    return clean.length === 0 ? "" : JSON.stringify(clean);
}

export function TagsInput({
    value,
    onChange,
    placeholder = "입력 후 Enter 또는 쉼표로 추가",
    maxCount = 50,
}: {
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    maxCount?: number;
}) {
    const tags = parseTags(value);
    const [draft, setDraft] = useState("");

    const commit = (text: string) => {
        const t = text.trim();
        if (!t) return;
        if (tags.includes(t)) return; // 중복 제외
        if (tags.length >= maxCount) return;
        onChange(stringifyTags([...tags, t]));
        setDraft("");
    };

    const remove = (idx: number) => {
        onChange(stringifyTags(tags.filter((_, i) => i !== idx)));
    };

    const handleKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            commit(draft);
        } else if (e.key === "Backspace" && draft === "" && tags.length > 0) {
            remove(tags.length - 1);
        }
    };

    return (
        <div className="rounded-lg border border-border bg-background px-2 py-1.5 focus-within:border-primary">
            <div className="flex flex-wrap items-center gap-1.5">
                {tags.map((t, i) => (
                    <span key={`${t}-${i}`}
                        className="inline-flex items-center gap-1 rounded-full bg-primary/10 pl-2.5 pr-1 py-0.5 text-[13px] text-primary">
                        <span>{t}</span>
                        <button type="button" onClick={() => remove(i)}
                            className="flex h-4 w-4 items-center justify-center rounded-full text-primary hover:bg-primary/20">
                            <svg width="10" height="10" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5" /></svg>
                        </button>
                    </span>
                ))}
                <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={handleKey}
                    onBlur={() => commit(draft)}
                    placeholder={tags.length === 0 ? placeholder : ""}
                    className="flex-1 min-w-[120px] bg-transparent px-1 py-1 text-[14px] text-foreground outline-none"
                />
            </div>
        </div>
    );
}
