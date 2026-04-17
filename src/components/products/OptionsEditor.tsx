"use client";

import { parseOptionsValue, stringifyOptions } from "./field-helpers";

type Props = {
    value: string;
    onChange: (v: string) => void;
    defaultValue: string;
    onDefaultChange: (v: string) => void;
};

export function OptionsEditor({ value, onChange, defaultValue, onDefaultChange }: Props) {
    const rows = parseOptionsValue(value);

    const save = (next: string[]) => {
        onChange(stringifyOptions(next));
        if (defaultValue && !next.includes(defaultValue)) onDefaultChange("");
    };

    const addRow = () => save([...rows, ""]);
    const removeRow = (idx: number) => save(rows.filter((_, i) => i !== idx));
    const updateRow = (idx: number, label: string) => {
        const prev = rows[idx];
        const next = rows.map((r, i) => (i === idx ? label : r));
        save(next);
        if (defaultValue === prev) onDefaultChange(label);
    };
    const move = (idx: number, dir: -1 | 1) => {
        const j = idx + dir;
        if (j < 0 || j >= rows.length) return;
        const next = [...rows];
        [next[idx], next[j]] = [next[j], next[idx]];
        save(next);
    };

    return (
        <div className="rounded-lg border border-border-light bg-background-secondary/40 p-3">
            <div className="mb-2 flex items-center justify-between">
                <label className="text-[13px] font-medium text-foreground">선택 옵션</label>
                {defaultValue && (
                    <button type="button" onClick={() => onDefaultChange("")}
                        className="text-[11px] text-foreground-secondary hover:text-error">기본값 해제</button>
                )}
            </div>
            {rows.length === 0 ? (
                <p className="mb-2 text-[12px] text-muted">옵션이 없습니다. 아래 버튼으로 추가하세요.</p>
            ) : (
                <div className="space-y-1.5">
                    {rows.map((label, i) => {
                        const isDefault = !!label && defaultValue === label;
                        return (
                            <div key={i} className="flex items-center gap-2">
                                <label className="flex items-center gap-1.5" title="기본값으로 설정">
                                    <input type="radio" name="opt-default"
                                        checked={isDefault}
                                        disabled={!label.trim()}
                                        onChange={() => onDefaultChange(label)}
                                        className="h-3.5 w-3.5 accent-primary disabled:opacity-40" />
                                </label>
                                <span className="w-5 shrink-0 text-center text-[11px] tabular-nums text-muted">{i + 1}</span>
                                <input type="text" value={label}
                                    onChange={(e) => updateRow(i, e.target.value)}
                                    placeholder="옵션 이름"
                                    className="flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-[13px] outline-none focus:border-primary" />
                                {isDefault && (
                                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">기본값</span>
                                )}
                                <div className="flex items-center">
                                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0}
                                        className="rounded p-1 text-muted hover:bg-background-secondary disabled:opacity-30">
                                        <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 9L7 6L10 9" /></svg>
                                    </button>
                                    <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1}
                                        className="rounded p-1 text-muted hover:bg-background-secondary disabled:opacity-30">
                                        <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 5L7 8L10 5" /></svg>
                                    </button>
                                    <button type="button" onClick={() => removeRow(i)}
                                        className="rounded p-1 text-muted hover:bg-error/5 hover:text-error">
                                        <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5" /></svg>
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
            <button type="button" onClick={addRow}
                className="mt-2 w-full rounded-lg border border-dashed border-border py-1.5 text-[12px] text-muted hover:border-primary hover:text-primary">
                + 옵션 추가
            </button>
            <p className="mt-2 text-[11px] text-muted">
                왼쪽 라디오 버튼으로 기본 선택값을 지정할 수 있습니다.
            </p>
        </div>
    );
}
