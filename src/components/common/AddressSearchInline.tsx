"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 카카오(다음) 주소 검색 — **새 창 없이 inline embed** + 우편번호 + 상세주소
 *
 * 저장 포맷 (JSON 문자열):
 *   {"zip":"06292","addr":"서울 강남구 테헤란로 123","detail":"101동 202호"}
 *
 * 레거시 호환: 평문 문자열이면 addr 로만 흡수.
 *
 * 사용:
 *   <AddressSearchInline value={value} onChange={(json) => setVal(json)} />
 */

const SCRIPT_SRC = "//t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";

type DaumPostcodeData = {
    address: string;
    roadAddress: string;
    jibunAddress: string;
    zonecode: string;
    buildingName?: string;
};

declare global {
    interface Window {
        daum?: {
            Postcode: new (options: {
                oncomplete: (data: DaumPostcodeData) => void;
                onresize?: (size: { height: number }) => void;
                width?: string;
                height?: string | number;
            }) => { embed: (el: HTMLElement, options?: { autoClose?: boolean }) => void };
        };
    }
}

export type AddressValue = { zip: string; addr: string; detail: string };

export function parseAddressValue(raw: string): AddressValue {
    if (!raw) return { zip: "", addr: "", detail: "" };
    try {
        const o = JSON.parse(raw) as Partial<AddressValue>;
        if (o && typeof o === "object" && (o.addr !== undefined || o.zip !== undefined || o.detail !== undefined)) {
            return { zip: o.zip ?? "", addr: o.addr ?? "", detail: o.detail ?? "" };
        }
    } catch { /* legacy plain string */ }
    return { zip: "", addr: raw, detail: "" };
}

export function stringifyAddressValue(v: AddressValue): string {
    if (!v.zip && !v.addr && !v.detail) return "";
    return JSON.stringify({ zip: v.zip, addr: v.addr, detail: v.detail });
}

export function formatAddressDisplay(raw: string): string {
    const { zip, addr, detail } = parseAddressValue(raw);
    const parts: string[] = [];
    if (zip) parts.push(`(${zip})`);
    if (addr) parts.push(addr);
    if (detail) parts.push(detail);
    return parts.join(" ");
}

function loadScript(): Promise<void> {
    if (typeof window === "undefined") return Promise.reject();
    if (window.daum?.Postcode) return Promise.resolve();
    return new Promise((resolve, reject) => {
        const exist = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
        if (exist) {
            exist.addEventListener("load", () => resolve());
            exist.addEventListener("error", () => reject());
            return;
        }
        const s = document.createElement("script");
        s.src = SCRIPT_SRC;
        s.async = true;
        s.onload = () => resolve();
        s.onerror = () => reject();
        document.head.appendChild(s);
    });
}

export function AddressSearchInline({
    value,
    onChange,
    placeholder = "도로명/지번 주소",
}: {
    value: string;
    onChange: (jsonValue: string) => void;
    placeholder?: string;
}) {
    const parsed = parseAddressValue(value);
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const update = (patch: Partial<AddressValue>) => {
        onChange(stringifyAddressValue({ ...parsed, ...patch }));
    };

    const handleToggle = async () => {
        if (open) { setOpen(false); return; }
        setOpen(true);
        setLoading(true);
        try {
            await loadScript();
            if (!window.daum?.Postcode || !containerRef.current) return;
            containerRef.current.innerHTML = "";
            new window.daum.Postcode({
                oncomplete: (data) => {
                    const addr = data.roadAddress || data.jibunAddress || data.address;
                    update({ addr, zip: data.zonecode });
                    setOpen(false);
                },
                width: "100%",
                height: 420,
            }).embed(containerRef.current, { autoClose: false });
        } catch {
            setOpen(false);
        } finally { setLoading(false); }
    };

    useEffect(() => {
        return () => {
            // eslint-disable-next-line react-hooks/exhaustive-deps
            if (containerRef.current) containerRef.current.innerHTML = "";
        };
    }, []);

    const baseInput = "rounded-lg border border-border px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary";

    return (
        <div className="space-y-2">
            <div className="flex items-center gap-2">
                <input type="text" value={parsed.zip} readOnly placeholder="우편번호"
                    className={`${baseInput} w-24 bg-background-secondary tabular-nums text-[13px]`} />
                <input type="text" value={parsed.addr} readOnly placeholder={placeholder}
                    className={`${baseInput} flex-1 bg-background-secondary`} />
                <button type="button" onClick={handleToggle}
                    className="shrink-0 rounded-lg bg-primary px-4 py-2.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover">
                    {open ? "닫기" : "주소 검색"}
                </button>
            </div>
            <input type="text" value={parsed.detail}
                onChange={(e) => update({ detail: e.target.value })}
                placeholder="상세 주소 (동/호수, 건물명 등)"
                className={`${baseInput} w-full bg-background`} />
            {open && (
                <div className="rounded-xl border border-border bg-background p-1">
                    {loading && <p className="py-8 text-center text-[13px] text-muted">주소 검색 로딩 중...</p>}
                    <div ref={containerRef} />
                </div>
            )}
        </div>
    );
}
