"use client";

import { useState, useCallback, useEffect } from "react";
import { apiFetch } from "@/lib/utils/api-client";

/**
 * 주문 동적 필드용 이미지 업로더
 *
 * value 형식: JSON 배열 문자열  예) '["order-field/5/abc.jpg","order-field/5/def.jpg"]'
 *   - 빈 값이면 "" 또는 "[]"
 *
 * 단일만 받고 싶으면 maxCount=1 설정.
 */

const DEFAULT_API = "/api/v1/client/order-files";

function parseKeys(value: string): string[] {
    if (!value) return [];
    try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) return parsed.filter((k): k is string => typeof k === "string");
        return [];
    } catch {
        // 단일 키 문자열로 저장된 경우도 호환
        return [value];
    }
}

export function ImageUploadField({
    value,
    onChange,
    maxCount = 10,
    apiBase = DEFAULT_API,
}: {
    value: string;
    onChange: (v: string) => void;
    maxCount?: number;
    apiBase?: string;
}) {
    const keys = parseKeys(value);
    const [uploading, setUploading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const thumbUrl = (key: string) => `${apiBase}?key=${encodeURIComponent(key)}`;

    const update = (next: string[]) => onChange(next.length ? JSON.stringify(next) : "");

    const uploadFile = useCallback(async (file: File): Promise<string | null> => {
        const fd = new FormData();
        fd.append("file", file);
        const res = await apiFetch(apiBase, { method: "POST", body: fd });
        if (!res.ok) {
            const json = await res.json() as { error?: { message: string } };
            setErrorMsg(json.error?.message ?? "업로드 실패");
            return null;
        }
        const json = await res.json() as { data?: { key: string } };
        return json.data?.key ?? null;
    }, [apiBase]);

    const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files ?? []);
        if (!files.length) return;
        const remaining = maxCount - keys.length;
        if (remaining <= 0) { setErrorMsg(`최대 ${maxCount}장까지 업로드 가능합니다`); e.target.value = ""; return; }
        setErrorMsg("");
        setUploading(true);
        const next = [...keys];
        for (const file of files.slice(0, remaining)) {
            const key = await uploadFile(file);
            if (key) next.push(key);
        }
        update(next);
        setUploading(false);
        e.target.value = "";
    };

    const remove = (idx: number) => update(keys.filter((_, i) => i !== idx));
    const move = (idx: number, dir: -1 | 1) => {
        const next = [...keys];
        const j = idx + dir;
        if (j < 0 || j >= next.length) return;
        [next[idx], next[j]] = [next[j], next[idx]];
        update(next);
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center gap-2">
                <label className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-[13px] ${uploading || keys.length >= maxCount ? "opacity-50 pointer-events-none" : "hover:bg-background-secondary"}`}>
                    {uploading ? "업로드 중..." : `+ 이미지 ${keys.length > 0 ? "추가" : "업로드"}`}
                    <input type="file" accept="image/*" multiple={maxCount > 1} onChange={handleFiles}
                        disabled={uploading || keys.length >= maxCount} className="hidden" />
                </label>
                <span className="text-[12px] text-muted tabular-nums">{keys.length} / {maxCount}</span>
            </div>

            {errorMsg && <p className="text-[12px] text-error">{errorMsg}</p>}

            {keys.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                    {keys.map((key, idx) => (
                        <div key={key + idx} className="group relative overflow-hidden rounded-lg border border-border bg-background-secondary">
                            <div className="aspect-square w-full">
                                <AuthedImage src={thumbUrl(key)} className="h-full w-full object-cover" />
                            </div>
                            <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                                <div className="flex items-center gap-0.5 rounded bg-black/60 text-white">
                                    <button type="button" onClick={() => move(idx, -1)} disabled={idx === 0}
                                        className="px-1.5 py-0.5 text-[11px] disabled:opacity-30">◀</button>
                                    <button type="button" onClick={() => move(idx, 1)} disabled={idx === keys.length - 1}
                                        className="px-1.5 py-0.5 text-[11px] disabled:opacity-30">▶</button>
                                </div>
                                <button type="button" onClick={() => remove(idx)}
                                    className="rounded bg-error/90 px-2 py-0.5 text-[11px] text-white">삭제</button>
                            </div>
                            <div className="absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">{idx + 1}</div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

/** Bearer 토큰으로 인증된 fetch → blob → object URL 로 이미지 표시 */
export function AuthedImage({ src, className, alt = "" }: { src: string; className?: string; alt?: string }) {
    const [url, setUrl] = useState<string>("");
    const [errored, setErrored] = useState(false);

    useEffect(() => {
        let revoked = false;
        let objectUrl = "";
        (async () => {
            try {
                const res = await apiFetch(src);
                if (!res.ok) { setErrored(true); return; }
                const blob = await res.blob();
                if (revoked) return;
                objectUrl = URL.createObjectURL(blob);
                setUrl(objectUrl);
            } catch { setErrored(true); }
        })();
        return () => {
            revoked = true;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [src]);

    if (errored) {
        return <div className={`flex items-center justify-center bg-error/10 text-[11px] text-error ${className ?? ""}`}>이미지 로드 실패</div>;
    }
    if (!url) {
        return <div className={`flex items-center justify-center bg-background-secondary text-[11px] text-muted ${className ?? ""}`}>로딩...</div>;
    }
    /* eslint-disable-next-line @next/next/no-img-element */
    return <img src={url} alt={alt} className={className} />;
}
