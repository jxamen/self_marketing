"use client";

import { useState, useEffect } from "react";

export type FaqDraft = {
    id?: number;
    category: string;
    question: string;
    answer: string;
    sortOrder: number;
    isPublished: boolean;
};

type Props = {
    open: boolean;
    initial?: FaqDraft | null;
    onClose: () => void;
    onSubmit: (draft: FaqDraft) => Promise<void>;
};

export function FaqEditorModal({ open, initial, onClose, onSubmit }: Props) {
    const [category, setCategory] = useState("");
    const [question, setQuestion] = useState("");
    const [answer, setAnswer] = useState("");
    const [sortOrder, setSortOrder] = useState(0);
    const [isPublished, setIsPublished] = useState(true);
    const [saving, setSaving] = useState(false);
    const [err, setErr] = useState("");

    useEffect(() => {
        if (!open) return;
        setCategory(initial?.category ?? "");
        setQuestion(initial?.question ?? "");
        setAnswer(initial?.answer ?? "");
        setSortOrder(initial?.sortOrder ?? 0);
        setIsPublished(initial?.isPublished ?? true);
        setErr("");
    }, [open, initial]);

    if (!open) return null;

    const handleSubmit = async () => {
        if (!question.trim() || !answer.trim()) {
            setErr("질문과 답변을 입력하세요");
            return;
        }
        setSaving(true);
        setErr("");
        try {
            await onSubmit({ id: initial?.id, category: category.trim(), question: question.trim(), answer, sortOrder, isPublished });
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
                    <h3 className="text-[16px] font-semibold text-heading">{initial?.id ? "FAQ 수정" : "FAQ 작성"}</h3>
                    <button onClick={onClose} className="text-muted hover:text-foreground">✕</button>
                </div>

                <div className="space-y-4 px-5 py-4">
                    {err && <div className="rounded-lg bg-error/10 px-3 py-2 text-[13px] text-error">{err}</div>}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div className="md:col-span-2">
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">분류 (선택)</label>
                            <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="예: 결제, 이용방법"
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-[14px] text-foreground-secondary">순서</label>
                            <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} min={0}
                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                        </div>
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[14px] text-foreground-secondary">질문</label>
                        <input type="text" value={question} onChange={(e) => setQuestion(e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-[14px] text-foreground-secondary">답변</label>
                        <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={8}
                            className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-[14px] text-foreground outline-none focus:border-primary" />
                    </div>
                    <label className="flex items-center gap-2 text-[14px] text-foreground">
                        <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)}
                            className="h-4 w-4 rounded border-border" />
                        발행
                    </label>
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
