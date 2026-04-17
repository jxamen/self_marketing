"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/utils/api-client";

type PayloadField = {
    fieldKey: string;
    label: string;
    fieldType: string;
    isRequired: number;
    valueSource: "static" | "computed" | "from_product_field";
    staticValue: string | null;
    computedKey: string | null;
    productFieldKey: string | null;
    transform: string | null;
    sortOrder: number;
};

const FIELD_TYPES = [
    { value: "TEXT", label: "텍스트" },
    { value: "TEXTAREA", label: "장문" },
    { value: "URL", label: "URL" },
    { value: "NUMBER", label: "숫자" },
    { value: "DATE", label: "날짜" },
    { value: "JSON", label: "JSON" },
    { value: "SELECT", label: "Select" },
    { value: "MULTI_SELECT", label: "다중 선택" },
    { value: "TOGGLE", label: "토글" },
];

const COMPUTED_KEYS = [
    { value: "order_id", label: "주문 ID" },
    { value: "participation_id", label: "참여 ID" },
    { value: "user_id", label: "사용자 ID" },
    { value: "campaign_id", label: "캠페인 ID" },
    { value: "now_iso", label: "현재 시각 (ISO)" },
    { value: "now_unix", label: "현재 시각 (Unix)" },
    { value: "today_ymd", label: "오늘 (YYYY-MM-DD)" },
    { value: "hmac_sig", label: "HMAC 서명" },
    { value: "result_code", label: "결과 코드" },
    { value: "status", label: "상태값" },
];

const TRANSFORMS = [
    { value: "", label: "변환 없음" },
    { value: "uppercase", label: "대문자" },
    { value: "lowercase", label: "소문자" },
    { value: "trim", label: "공백 제거" },
    { value: "format_date_ymd", label: "날짜 → YYYY-MM-DD" },
    { value: "format_date_iso", label: "날짜 → ISO" },
    { value: "json_array_first", label: "JSON 배열 → 첫 요소" },
    { value: "to_string", label: "문자열 변환" },
    { value: "to_number", label: "숫자 변환" },
];

function emptyField(sortOrder: number): PayloadField {
    return {
        fieldKey: "",
        label: "",
        fieldType: "TEXT",
        isRequired: 0,
        valueSource: "static",
        staticValue: "",
        computedKey: null,
        productFieldKey: null,
        transform: null,
        sortOrder,
    };
}

type Props = {
    mediaId: number;
    productId: number;
    productFieldOptions?: { key: string; label: string }[];
};

type TestResult = {
    request: { url: string; method: string; headers: Record<string, string>; payload: Record<string, unknown>; body: string | null };
    response: { status: number; statusText: string; headers: Record<string, string>; body: string } | null;
    error: string | null;
    latencyMs: number;
};

export function MediaPayloadFieldBuilder({ mediaId, productId, productFieldOptions = [] }: Props) {
    const [fields, setFields] = useState<PayloadField[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    const [testOpen, setTestOpen] = useState(false);
    const [testMethod, setTestMethod] = useState<"GET" | "POST">("POST");
    const [testOverrideUrl, setTestOverrideUrl] = useState("");
    const [testContextRows, setTestContextRows] = useState<{ key: string; value: string }[]>([
        { key: "order_id", value: "1001" },
        { key: "participation_id", value: "P-9999" },
        { key: "user_id", value: "U-1234" },
        { key: "campaign_id", value: "CAMP-01" },
        { key: "status", value: "completed" },
        { key: "result_code", value: "0" },
    ]);
    const [testing, setTesting] = useState(false);
    const [testResult, setTestResult] = useState<TestResult | null>(null);
    const [testError, setTestError] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await apiFetch(`/api/v1/hq/media-sources/${mediaId}/payload-fields?productId=${productId}`);
            const json = await res.json() as { data?: PayloadField[] };
            if (json.data) setFields(json.data);
            else setFields([]);
        } catch { /* ignore */ }
        finally { setLoading(false); }
    }, [mediaId, productId]);

    useEffect(() => { load(); }, [load]);

    const addField = () => {
        setFields((prev) => [...prev, emptyField(prev.length)]);
    };

    const removeField = (idx: number) => {
        setFields((prev) => prev.filter((_, i) => i !== idx).map((f, i) => ({ ...f, sortOrder: i })));
    };

    const moveUp = (idx: number) => {
        if (idx === 0) return;
        setFields((prev) => {
            const next = [...prev];
            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
            return next.map((f, i) => ({ ...f, sortOrder: i }));
        });
    };

    const moveDown = (idx: number) => {
        setFields((prev) => {
            if (idx === prev.length - 1) return prev;
            const next = [...prev];
            [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
            return next.map((f, i) => ({ ...f, sortOrder: i }));
        });
    };

    const updateField = <K extends keyof PayloadField,>(idx: number, key: K, value: PayloadField[K]) => {
        setFields((prev) => prev.map((f, i) => {
            if (i !== idx) return f;
            const updated = { ...f, [key]: value };
            // value_source 변경 시 다른 source 컬럼 초기화
            if (key === "valueSource") {
                updated.staticValue = value === "static" ? "" : null;
                updated.computedKey = value === "computed" ? "" : null;
                updated.productFieldKey = value === "from_product_field" ? "" : null;
            }
            return updated;
        }));
    };

    const openTest = () => {
        setTestResult(null);
        setTestError("");
        const rows = [...testContextRows];
        const keys = new Set(rows.map((r) => r.key));
        for (const f of fields) {
            if (f.valueSource === "from_product_field" && f.productFieldKey && !keys.has(f.productFieldKey)) {
                rows.push({ key: f.productFieldKey, value: "" });
                keys.add(f.productFieldKey);
            }
        }
        setTestContextRows(rows);
        setTestOpen(true);
    };

    const runTest = async (dryRun: boolean) => {
        setTestError("");
        setTestResult(null);
        setTesting(true);
        try {
            const context: Record<string, string> = {};
            for (const r of testContextRows) {
                if (r.key) context[r.key] = r.value;
            }
            const res = await apiFetch(`/api/v1/hq/media-sources/${mediaId}/payload-fields/test`, {
                method: "POST",
                body: JSON.stringify({
                    productId, method: testMethod, dryRun,
                    overrideUrl: testOverrideUrl || null,
                    context,
                    fieldsOverride: fields,
                }),
            });
            const json = await res.json() as { data?: TestResult; error?: { message: string } };
            if (!res.ok) { setTestError(json.error?.message ?? "테스트 실패"); return; }
            if (json.data) setTestResult(json.data);
        } catch { setTestError("네트워크 오류"); }
        finally { setTesting(false); }
    };

    const handleSave = async () => {
        setErrorMsg("");
        setSuccessMsg("");

        // 클라이언트 검증
        for (const f of fields) {
            if (!f.fieldKey || !f.label) {
                setErrorMsg("필드 키와 라벨은 필수입니다");
                return;
            }
            if (f.valueSource === "static" && !f.staticValue) {
                setErrorMsg(`'${f.fieldKey}': 고정값을 입력해주세요`);
                return;
            }
            if (f.valueSource === "computed" && !f.computedKey) {
                setErrorMsg(`'${f.fieldKey}': 계산값 키를 선택해주세요`);
                return;
            }
            if (f.valueSource === "from_product_field" && !f.productFieldKey) {
                setErrorMsg(`'${f.fieldKey}': 상품 필드 키를 입력해주세요`);
                return;
            }
        }

        setSaving(true);
        try {
            const res = await apiFetch(`/api/v1/hq/media-sources/${mediaId}/payload-fields`, {
                method: "PUT",
                body: JSON.stringify({ productId, fields }),
            });
            const json = await res.json() as { data?: PayloadField[]; error?: { message: string } };
            if (!res.ok) { setErrorMsg(json.error?.message ?? "저장 실패"); return; }
            if (json.data) setFields(json.data);
            setSuccessMsg("페이로드 필드가 저장되었습니다");
            setTimeout(() => setSuccessMsg(""), 3000);
        } catch { setErrorMsg("네트워크 오류"); }
        finally { setSaving(false); }
    };

    if (loading) {
        return <p className="py-12 text-center text-[14px] text-muted">로딩 중...</p>;
    }

    return (
        <div>
            {errorMsg && <div className="mb-4 rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{errorMsg}</div>}
            {successMsg && <div className="mb-4 rounded-lg bg-success/10 px-4 py-3 text-[14px] text-success">{successMsg}</div>}

            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="text-[13px] text-foreground-secondary">
                    매체 포스트백 시 송신할 페이로드 필드를 정의합니다. 값 출처별로 고정값/시스템 계산값/상품 동적 필드 중 선택.
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={addField}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-medium text-foreground hover:bg-background-secondary">
                        + 필드 추가
                    </button>
                    <button onClick={openTest} disabled={fields.length === 0}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-medium text-foreground hover:bg-background-secondary disabled:opacity-50">
                        테스트 발송
                    </button>
                    <button onClick={handleSave} disabled={saving}
                        className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                        {saving ? "저장 중..." : "저장"}
                    </button>
                </div>
            </div>

            {fields.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-background-secondary p-12 text-center">
                    <p className="text-[14px] text-muted">등록된 페이로드 필드가 없습니다. &ldquo;필드 추가&rdquo;로 시작하세요.</p>
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-border bg-background">
                    <div className="min-w-[1100px]">
                        <div className="grid items-center gap-2 border-b border-border bg-background-secondary px-3 py-2 text-[12px] font-medium text-foreground-secondary"
                            style={{ gridTemplateColumns: "40px 1.2fr 1.2fr 0.9fr 1.1fr 1.6fr 70px 90px" }}>
                            <div>#</div>
                            <div>필드 키 *</div>
                            <div>라벨 *</div>
                            <div>타입</div>
                            <div>값 출처</div>
                            <div>값 / 변환</div>
                            <div className="text-center">필수</div>
                            <div className="text-right">작업</div>
                        </div>
                        {fields.map((f, idx) => (
                            <div key={idx} className="grid items-center gap-2 border-b border-border px-3 py-2 last:border-b-0 hover:bg-background-secondary/30"
                                style={{ gridTemplateColumns: "40px 1.2fr 1.2fr 0.9fr 1.1fr 1.6fr 70px 90px" }}>
                                <div className="text-[12px] text-muted">{idx + 1}</div>
                                <input type="text" value={f.fieldKey} onChange={(e) => updateField(idx, "fieldKey", e.target.value)}
                                    placeholder="tid, point"
                                    className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[13px] text-foreground outline-none focus:border-primary" />
                                <input type="text" value={f.label} onChange={(e) => updateField(idx, "label", e.target.value)}
                                    placeholder="거래 ID"
                                    className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[13px] text-foreground outline-none focus:border-primary" />
                                <select value={f.fieldType} onChange={(e) => updateField(idx, "fieldType", e.target.value)}
                                    className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[13px] text-foreground outline-none focus:border-primary">
                                    {FIELD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                                </select>
                                <select value={f.valueSource} onChange={(e) => updateField(idx, "valueSource", e.target.value as PayloadField["valueSource"])}
                                    className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[13px] text-foreground outline-none focus:border-primary">
                                    <option value="static">고정값</option>
                                    <option value="computed">시스템 계산</option>
                                    <option value="from_product_field">상품 필드</option>
                                </select>
                                <div className="flex items-center gap-1">
                                    {f.valueSource === "static" ? (
                                        <input type="text" value={f.staticValue ?? ""} onChange={(e) => updateField(idx, "staticValue", e.target.value)}
                                            placeholder="고정값"
                                            className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[13px] text-foreground outline-none focus:border-primary" />
                                    ) : f.valueSource === "computed" ? (
                                        <select value={f.computedKey ?? ""} onChange={(e) => updateField(idx, "computedKey", e.target.value)}
                                            className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[13px] text-foreground outline-none focus:border-primary">
                                            <option value="">계산키 선택</option>
                                            {COMPUTED_KEYS.map((k) => <option key={k.value} value={k.value}>{k.value}</option>)}
                                        </select>
                                    ) : (
                                        <>
                                            {productFieldOptions.length > 0 ? (
                                                <select value={f.productFieldKey ?? ""} onChange={(e) => updateField(idx, "productFieldKey", e.target.value)}
                                                    className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[13px] text-foreground outline-none focus:border-primary">
                                                    <option value="">필드 선택</option>
                                                    {productFieldOptions.map((opt) => <option key={opt.key} value={opt.key}>{opt.key}</option>)}
                                                </select>
                                            ) : (
                                                <input type="text" value={f.productFieldKey ?? ""} onChange={(e) => updateField(idx, "productFieldKey", e.target.value)}
                                                    placeholder="place_pid"
                                                    className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-[13px] text-foreground outline-none focus:border-primary" />
                                            )}
                                            <select value={f.transform ?? ""} onChange={(e) => updateField(idx, "transform", e.target.value || null)}
                                                title="변환"
                                                className="w-28 shrink-0 rounded-md border border-border bg-background px-2 py-1.5 text-[12px] text-foreground outline-none focus:border-primary">
                                                {TRANSFORMS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                                            </select>
                                        </>
                                    )}
                                </div>
                                <div className="flex justify-center">
                                    <button onClick={() => updateField(idx, "isRequired", f.isRequired ? 0 : 1)}
                                        className={`rounded-md border px-2 py-1 text-[12px] font-medium transition-colors ${
                                            f.isRequired ? "border-primary bg-primary/10 text-primary" : "border-border bg-background text-foreground-secondary hover:bg-background-secondary"
                                        }`}>
                                        {f.isRequired ? "필수" : "선택"}
                                    </button>
                                </div>
                                <div className="flex items-center justify-end gap-0.5">
                                    <button onClick={() => moveUp(idx)} disabled={idx === 0}
                                        className="rounded p-1 text-muted hover:bg-background-secondary hover:text-foreground disabled:opacity-30">↑</button>
                                    <button onClick={() => moveDown(idx)} disabled={idx === fields.length - 1}
                                        className="rounded p-1 text-muted hover:bg-background-secondary hover:text-foreground disabled:opacity-30">↓</button>
                                    <button onClick={() => removeField(idx)}
                                        className="rounded p-1 text-[12px] text-error hover:bg-error/10">삭제</button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {testOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setTestOpen(false)}>
                    <div className="w-[calc(100%-2rem)] max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl bg-background shadow-xl" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between border-b border-border px-5 py-4">
                            <h3 className="text-[16px] font-semibold text-heading">포스트백 테스트 발송</h3>
                            <button onClick={() => setTestOpen(false)} className="rounded-md p-1 text-muted hover:bg-background-secondary hover:text-foreground">✕</button>
                        </div>

                        <div className="space-y-4 px-5 py-4">
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-[auto_1fr]">
                                <div>
                                    <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">HTTP 메서드</label>
                                    <select value={testMethod} onChange={(e) => setTestMethod(e.target.value as "GET" | "POST")}
                                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary">
                                        <option value="POST">POST</option>
                                        <option value="GET">GET</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-[12px] font-medium text-foreground-secondary">테스트 URL (비우면 매체 webhookUrl 사용)</label>
                                    <input type="url" value={testOverrideUrl} onChange={(e) => setTestOverrideUrl(e.target.value)}
                                        placeholder="https://webhook.site/..."
                                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-foreground outline-none focus:border-primary" />
                                </div>
                            </div>

                            <div>
                                <div className="mb-2 flex items-center justify-between">
                                    <label className="text-[12px] font-medium text-foreground-secondary">샘플 컨텍스트 (computed / 상품 필드 값)</label>
                                    <button onClick={() => setTestContextRows((p) => [...p, { key: "", value: "" }])}
                                        className="rounded-md border border-border bg-background px-2 py-1 text-[12px] text-foreground hover:bg-background-secondary">
                                        + 키 추가
                                    </button>
                                </div>
                                <div className="space-y-1">
                                    {testContextRows.map((r, i) => (
                                        <div key={i} className="flex items-center gap-2">
                                            <input type="text" value={r.key}
                                                onChange={(e) => setTestContextRows((p) => p.map((x, j) => j === i ? { ...x, key: e.target.value } : x))}
                                                placeholder="키 (예: order_id)"
                                                className="w-52 rounded-md border border-border bg-background px-2 py-1.5 text-[13px] text-foreground outline-none focus:border-primary" />
                                            <input type="text" value={r.value}
                                                onChange={(e) => setTestContextRows((p) => p.map((x, j) => j === i ? { ...x, value: e.target.value } : x))}
                                                placeholder="값"
                                                className="flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-[13px] text-foreground outline-none focus:border-primary" />
                                            <button onClick={() => setTestContextRows((p) => p.filter((_, j) => j !== i))}
                                                className="rounded-md p-1 text-error hover:bg-error/10 text-[12px]">✕</button>
                                        </div>
                                    ))}
                                </div>
                                <p className="mt-2 text-[11px] text-muted">
                                    자동 주입: now_iso, now_unix, today_ymd, hmac_sig(플레이스홀더). 나머지는 위에서 지정.
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                <button onClick={() => runTest(true)} disabled={testing}
                                    className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] font-medium text-foreground hover:bg-background-secondary disabled:opacity-50">
                                    {testing ? "생성 중..." : "페이로드 미리보기 (Dry Run)"}
                                </button>
                                <button onClick={() => runTest(false)} disabled={testing}
                                    className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50">
                                    {testing ? "발송 중..." : "실제 발송"}
                                </button>
                            </div>

                            {testError && <div className="rounded-lg bg-error/10 px-4 py-3 text-[13px] text-error">{testError}</div>}

                            {testResult && (
                                <div className="space-y-3">
                                    <div>
                                        <div className="mb-1 flex items-center gap-2">
                                            <span className="text-[12px] font-semibold text-foreground-secondary">REQUEST</span>
                                            <span className="rounded bg-background-secondary px-2 py-0.5 text-[11px] font-medium">{testResult.request.method}</span>
                                            <span className="text-[12px] text-muted break-all">{testResult.request.url}</span>
                                        </div>
                                        <div className="rounded-lg border border-border bg-background-secondary p-3">
                                            <div className="mb-2 text-[11px] font-medium text-foreground-secondary">Headers</div>
                                            <pre className="mb-3 overflow-x-auto text-[12px] text-foreground">{JSON.stringify(testResult.request.headers, null, 2)}</pre>
                                            <div className="mb-2 text-[11px] font-medium text-foreground-secondary">Payload</div>
                                            <pre className="overflow-x-auto text-[12px] text-foreground">{JSON.stringify(testResult.request.payload, null, 2)}</pre>
                                        </div>
                                    </div>

                                    {testResult.response && (
                                        <div>
                                            <div className="mb-1 flex items-center gap-2">
                                                <span className="text-[12px] font-semibold text-foreground-secondary">RESPONSE</span>
                                                <span className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                                                    testResult.response.status >= 200 && testResult.response.status < 300
                                                        ? "bg-success/10 text-success"
                                                        : "bg-error/10 text-error"
                                                }`}>
                                                    {testResult.response.status} {testResult.response.statusText}
                                                </span>
                                                <span className="text-[11px] text-muted">{testResult.latencyMs}ms</span>
                                            </div>
                                            <div className="rounded-lg border border-border bg-background-secondary p-3">
                                                <div className="mb-2 text-[11px] font-medium text-foreground-secondary">Headers</div>
                                                <pre className="mb-3 overflow-x-auto text-[12px] text-foreground">{JSON.stringify(testResult.response.headers, null, 2)}</pre>
                                                <div className="mb-2 text-[11px] font-medium text-foreground-secondary">Body</div>
                                                <pre className="overflow-x-auto whitespace-pre-wrap break-all text-[12px] text-foreground">{testResult.response.body || "(empty)"}</pre>
                                            </div>
                                        </div>
                                    )}

                                    {testResult.error && (
                                        <div className="rounded-lg bg-error/10 px-4 py-3 text-[13px] text-error">
                                            발송 실패: {testResult.error} ({testResult.latencyMs}ms)
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
