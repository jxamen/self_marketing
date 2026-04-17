"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type User = { id: number; email: string; name: string; role: string };

type Props = {
    value: number | null;
    onChange: (userId: number | null) => void;
    placeholder?: string;
    disabled?: boolean;
};

const ROLE_LABELS: Record<string, string> = {
    hq_admin: "본사 관리자",
    hq_ops: "본사 운영자",
    finance_ops: "재무",
    rv_ops: "리뷰어 매니저",
    ds_admin: "총판 관리자",
    client: "클라이언트",
    end_user: "참여자",
    media_user: "매체 사용자",
    reviewer: "리뷰어",
};

export function UserSearchSelect({ value, onChange, placeholder = "이름 또는 이메일 검색...", disabled }: Props) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<User[]>([]);
    const [selected, setSelected] = useState<User | null>(null);
    const [open, setOpen] = useState(false);
    const [changing, setChanging] = useState(false);
    const [loading, setLoading] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // 선택된 유저 하이드레이션 (value가 변경되면 표시용 정보 로드)
    useEffect(() => {
        if (value == null) { setSelected(null); return; }
        if (selected?.id === value) return;
        (async () => {
            try {
                const res = await apiFetch(`/api/v1/hq/users/search?ids=${value}`);
                const json = await res.json() as { data?: User[] };
                if (json.data && json.data.length > 0) setSelected(json.data[0]);
            } catch { /* ignore */ }
        })();
    }, [value, selected?.id]);

    // 검색
    const doSearch = useCallback(async (q: string) => {
        if (q.trim().length < 2) { setResults([]); return; }
        setLoading(true);
        try {
            const res = await apiFetch(`/api/v1/hq/users/search?q=${encodeURIComponent(q)}&limit=20`);
            const json = await res.json() as { data?: User[] };
            setResults(json.data ?? []);
        } catch { setResults([]); }
        finally { setLoading(false); }
    }, []);

    // 디바운스된 검색 (2자 이상 + open 상태에서만)
    useEffect(() => {
        if (!open) return;
        if (query.trim().length < 2) { setResults([]); return; }
        const t = setTimeout(() => { doSearch(query); }, 250);
        return () => clearTimeout(t);
    }, [query, open, doSearch]);

    // 외부 클릭 닫기 (변경 모드도 취소)
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (!containerRef.current) return;
            if (!containerRef.current.contains(e.target as Node)) {
                setOpen(false);
                setChanging(false);
                setQuery("");
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    const handleSelect = (u: User) => {
        setSelected(u);
        setOpen(false);
        setChanging(false);
        setQuery("");
        onChange(u.id);
    };

    const handleClear = () => {
        setSelected(null);
        setChanging(false);
        setQuery("");
        onChange(null);
    };

    const handleStartChange = () => {
        setChanging(true);
        setOpen(true);
        setQuery("");
        setTimeout(() => inputRef.current?.focus(), 0);
    };

    return (
        <div ref={containerRef} className="relative">
            {selected && !changing ? (
                <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2">
                    <div className="flex-1 min-w-0">
                        <div className="truncate text-[14px] font-medium text-heading">{selected.name}</div>
                        <div className="truncate text-[12px] text-muted">{selected.email} · {ROLE_LABELS[selected.role] ?? selected.role}</div>
                    </div>
                    {!disabled && (
                        <>
                            <button type="button" onClick={handleStartChange}
                                className="rounded px-2 py-1 text-[13px] text-primary hover:bg-primary/5">변경</button>
                            <button type="button" onClick={handleClear}
                                className="rounded px-2 py-1 text-[13px] text-muted hover:bg-background-secondary">제거</button>
                        </>
                    )}
                </div>
            ) : (
                <input ref={inputRef} type="text"
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
                    onFocus={() => setOpen(true)}
                    disabled={disabled}
                    placeholder={placeholder}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary disabled:bg-background-secondary" />
            )}

            {open && !disabled && (
                <div className="absolute left-0 top-full z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-border bg-background shadow-xl">
                    {loading ? (
                        <p className="px-3 py-4 text-center text-[13px] text-muted">검색 중...</p>
                    ) : query.trim().length < 2 ? (
                        <p className="px-3 py-4 text-center text-[13px] text-muted">이름 또는 이메일 2자 이상 입력</p>
                    ) : results.length === 0 ? (
                        <p className="px-3 py-4 text-center text-[13px] text-muted">검색 결과 없음</p>
                    ) : (
                        results.map((u) => (
                            <button key={u.id} type="button" onClick={() => handleSelect(u)}
                                className="block w-full px-3 py-2 text-left hover:bg-background-secondary">
                                <div className="text-[14px] font-medium text-heading">{u.name}</div>
                                <div className="text-[12px] text-muted">{u.email} · {ROLE_LABELS[u.role] ?? u.role}</div>
                            </button>
                        ))
                    )}
                </div>
            )}
        </div>
    );
}
