"use client";

import { useState, useEffect } from "react";

export type NoticeDraft = {
    id?: number;
    title: string;
    content: string;
    isPinned: boolean;
    isPublished: boolean;
};

type Props = {
    open: boolean;
    initial?: NoticeDraft | null;
    onClose: () => void;
    onSubmit: (draft: NoticeDraft) => Promise<void>;
};

export function NoticeEditorModal({ open, initial, onClose, onSubmit }: Props) {
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [isPinned, setIsPinned] = useState(false);
    const [isPublished, setIsPublished] = useState(true);
    const [saving, setSaving] = useState(false);
    const [err, setErr] = useState("");

    useEffect(() => {
        if (!open) return;
        setTitle(initial?.title ?? "");
        setContent(initial?.content ?? "");
        setIsPinned(initial?.isPinned ?? false);
        setIsPublished(initial?.isPublished ?? true);
        setErr("");
    }, [open, initial]);

    if (!open) return null;

    const handleSubmit = async () => {
        if (!title.trim() || !content.trim()) {
            setErr("제목과 내용을 입력하세요");
            return;
        }
        setSaving(true);
        setErr("");
        try {
            await onSubmit({ id: initial?.id, title: title.trim(), content, isPinned, isPublished });
            onClose();
        } catch (e) {
            setErr(e instanceof Error ? e.message : "저장 실패");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
            <div className="w-[calc(100%-2rem)] max-w-2xl rounded-xl bg-background shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <h3 className="text-[16px] font-semibold text-heading">{initial?.id ? "공지 수정" : "공지 작성"}</h3>
                    <button onClick={onClose} className="text-muted hover:text-foreground">✕</button>
                </div>

                <div className="space-y-4 px-5 py-4">
                    {err && <div className="rounded-lg bg-error/10 px-3 py-2 text-[13px] text-error">{err}</div>}
                    <div>
                        <label className="mb-1.5 block text-[14px] text-foreground-secondary">제목</label>
                        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[14px] text-foreground-secondary">내용</label>
                        <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={10}
                            className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                    <div className="flex items-center gap-5">
                        <label className="flex items-center gap-2 text-[14px] text-foreground">
                            <input type="checkbox" checked={isPinned} onChange={(e) => setIsPinned(e.target.checked)}
                                className="h-4 w-4 rounded border-border" />
                            상단 고정
                        </label>
                        <label className="flex items-center gap-2 text-[14px] text-foreground">
                            <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)}
                                className="h-4 w-4 rounded border-border" />
                            발행
                        </label>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
                    <button onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-[14px] text-foreground hover:bg-background-secondary">취소</button>
                    <button onClick={handleSubmit} disabled={saving}
                        className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {saving ? "저장 중..." : "저장"}
                    </button>
                </div>
            </div>
        </div>
    );
}
