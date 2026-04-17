"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ResponsiveContainer, ComposedChart, CartesianGrid, XAxis, YAxis,
    Tooltip, Legend, Bar, Line,
} from "recharts";
import { apiFetch } from "@/lib/utils/api-client";
import type { StatsDailyRow, StatsSummaryRow } from "@/lib/services/media/media-portal.service";

type ViewType = "daily" | "monthly";

// 차트용 카테고리 색상 팔레트 (recharts 는 SVG fill 만 지원 → hex 필요)
const CHART_COLORS = ["#533afd", "#3182f6", "#10b981", "#f97316", "#ef4444", "#f59e0b", "#14b8a6", "#ec4899"];

function todayYmd(): string {
    return new Date().toISOString().slice(0, 10);
}

function daysAgoYmd(n: number): string {
    return new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
}

function monthRange(year: number, month: number): { from: string; to: string } {
    const mm = String(month).padStart(2, "0");
    const from = `${year}-${mm}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const to = `${year}-${mm}-${String(lastDay).padStart(2, "0")}`;
    return { from, to };
}

function enumerateDates(from: string, to: string): string[] {
    const out: string[] = [];
    const start = new Date(from + "T00:00:00");
    const end = new Date(to + "T00:00:00");
    for (let d = start; d <= end; d.setDate(d.getDate() + 1)) {
        out.push(d.toISOString().slice(0, 10));
    }
    return out;
}

function getYoil(ymd: string): string {
    const names = ["일", "월", "화", "수", "목", "금", "토"];
    return names[new Date(ymd + "T00:00:00").getDay()];
}

function fmt(n: number): string {
    return n.toLocaleString("ko-KR");
}

export default function MediaReportPage() {
    const [viewType, setViewType] = useState<ViewType>("daily");
    const [frDate, setFrDate] = useState(daysAgoYmd(30));
    const [toDate, setToDate] = useState(todayYmd());
    const [year, setYear] = useState(new Date().getFullYear());
    const [month, setMonth] = useState(new Date().getMonth() + 1);

    const [summary, setSummary] = useState<StatsSummaryRow[]>([]);
    const [daily, setDaily] = useState<StatsDailyRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string>("");

    const { from, to } = useMemo(() => {
        return viewType === "daily" ? { from: frDate, to: toDate } : monthRange(year, month);
    }, [viewType, frDate, toDate, year, month]);

    const load = useCallback(async (f: string, t: string) => {
        setLoading(true);
        setError("");
        try {
            const res = await apiFetch(`/api/v1/media-portal/stats?from=${f}&to=${t}`);
            const json = await res.json() as {
                data?: { from: string; to: string; summary: StatsSummaryRow[]; daily: StatsDailyRow[] };
                error?: { message: string };
            };
            if (!res.ok) {
                setError(json.error?.message ?? "데이터를 불러오지 못했습니다");
                return;
            }
            setSummary(json.data?.summary ?? []);
            setDaily(json.data?.daily ?? []);
        } catch {
            setError("서버에 연결할 수 없습니다");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load(from, to);
    }, [load, from, to]);

    // 세부유형 집합 (subTypeCode → subTypeName 매핑)
    const subTypes = useMemo(() => {
        const map = new Map<string, string>();
        for (const row of summary) map.set(row.subTypeCode, row.subTypeName);
        for (const row of daily) {
            if (!map.has(row.subTypeCode)) map.set(row.subTypeCode, row.subTypeName);
        }
        return Array.from(map.entries())
            .map(([code, name]) => ({ code, name }))
            .sort((a, b) => a.name.localeCompare(b.name, "ko"));
    }, [summary, daily]);

    const totals = useMemo(() => {
        const count = summary.reduce((acc, r) => acc + r.count, 0);
        const cost = summary.reduce((acc, r) => acc + r.cost, 0);
        return { count, cost };
    }, [summary]);

    const dailyMatrix = useMemo(() => {
        const dates = enumerateDates(from, to);
        const map = new Map<string, Map<string, { count: number; cost: number }>>();
        for (const d of dates) map.set(d, new Map());
        for (const row of daily) {
            const inner = map.get(row.date);
            if (inner) inner.set(row.subTypeCode, { count: row.count, cost: row.cost });
        }
        return { dates, map };
    }, [daily, from, to]);

    // 차트 데이터 — 날짜별로 세부유형별 count + 총합 total
    const chartData = useMemo(() => {
        return dailyMatrix.dates.map((date) => {
            const inner = dailyMatrix.map.get(date)!;
            const row: Record<string, string | number> = { date: date.slice(5) };
            let total = 0;
            for (const st of subTypes) {
                const v = inner.get(st.code);
                const cnt = v?.count ?? 0;
                row[st.name] = cnt;
                total += cnt;
            }
            row.total = total;
            return row;
        });
    }, [dailyMatrix, subTypes]);

    const handleCsvDownload = useCallback(() => {
        const esc = (s: string | number) => {
            const str = String(s);
            return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
        };

        const header = [
            "날짜",
            ...subTypes.map((st) => `${st.name} 참여`),
            "총 참여",
            ...subTypes.map((st) => `${st.name} 비용`),
            "총 비용",
        ];

        const rows: string[][] = [];
        for (const date of dailyMatrix.dates) {
            const inner = dailyMatrix.map.get(date)!;
            let rowCount = 0;
            let rowCost = 0;
            const counts = subTypes.map((st) => {
                const v = inner.get(st.code);
                const c = v?.count ?? 0;
                rowCount += c;
                return c;
            });
            const costs = subTypes.map((st) => {
                const v = inner.get(st.code);
                const c = v?.cost ?? 0;
                rowCost += c;
                return c;
            });
            rows.push([`${date} (${getYoil(date)})`, ...counts.map(String), String(rowCount), ...costs.map(String), String(rowCost)]);
        }

        const totalRow = [
            "합계",
            ...subTypes.map((st) => String(summary.find((r) => r.subTypeCode === st.code)?.count ?? 0)),
            String(totals.count),
            ...subTypes.map((st) => String(summary.find((r) => r.subTypeCode === st.code)?.cost ?? 0)),
            String(totals.cost),
        ];

        // UTF-8 BOM 추가 (엑셀 한글 깨짐 방지)
        const csv = "\ufeff" + [header, ...rows, totalRow].map((r) => r.map(esc).join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `report_${from}_${to}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, [dailyMatrix, subTypes, summary, totals, from, to]);

    return (
        <div className="mx-auto max-w-[1400px] space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-[24px] font-bold text-heading">참여/정산 리포트</h1>
                    <p className="mt-1 text-[13px] text-foreground-secondary">
                        상품 유형별 참여 수와 비용 집계. 집계 기준 = 참여 확정(confirmed) 시점의 단가 스냅샷.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={handleCsvDownload}
                    disabled={daily.length === 0}
                    className="rounded-lg border border-border bg-background px-4 py-2 text-[14px] font-medium text-heading transition-colors hover:bg-background-secondary disabled:opacity-50"
                >
                    엑셀 다운로드 (CSV)
                </button>
            </div>

            {/* 탭 */}
            <div className="flex gap-2 border-b border-border">
                <button
                    type="button"
                    onClick={() => setViewType("daily")}
                    className={`px-4 py-2 text-[14px] font-medium transition-colors ${
                        viewType === "daily"
                            ? "border-b-2 border-primary text-primary"
                            : "text-foreground-secondary hover:text-heading"
                    }`}
                >
                    일별 통계
                </button>
                <button
                    type="button"
                    onClick={() => setViewType("monthly")}
                    className={`px-4 py-2 text-[14px] font-medium transition-colors ${
                        viewType === "monthly"
                            ? "border-b-2 border-primary text-primary"
                            : "text-foreground-secondary hover:text-heading"
                    }`}
                >
                    월별 통계
                </button>
            </div>

            {/* 필터 */}
            <div className="rounded-lg border border-border bg-background-secondary p-4">
                {viewType === "daily" ? (
                    <div className="flex flex-wrap items-end gap-3">
                        <div>
                            <label className="mb-1 block text-[12px] text-muted">시작일</label>
                            <input
                                type="date"
                                value={frDate}
                                onChange={(e) => setFrDate(e.target.value)}
                                className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-heading outline-none focus:border-primary"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-[12px] text-muted">종료일</label>
                            <input
                                type="date"
                                value={toDate}
                                onChange={(e) => setToDate(e.target.value)}
                                className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-heading outline-none focus:border-primary"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => load(frDate, toDate)}
                            className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover"
                        >
                            조회
                        </button>
                    </div>
                ) : (
                    <div className="flex flex-wrap items-end gap-3">
                        <div>
                            <label className="mb-1 block text-[12px] text-muted">연도</label>
                            <select
                                value={year}
                                onChange={(e) => setYear(Number(e.target.value))}
                                className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-heading outline-none focus:border-primary"
                            >
                                {[0, 1, 2, 3].map((off) => {
                                    const y = new Date().getFullYear() - off;
                                    return <option key={y} value={y}>{y}년</option>;
                                })}
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-[12px] text-muted">월</label>
                            <select
                                value={month}
                                onChange={(e) => setMonth(Number(e.target.value))}
                                className="rounded-lg border border-border bg-background px-3 py-2 text-[14px] text-heading outline-none focus:border-primary"
                            >
                                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                                    <option key={m} value={m}>{m}월</option>
                                ))}
                            </select>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                const r = monthRange(year, month);
                                load(r.from, r.to);
                            }}
                            className="rounded-lg bg-primary px-4 py-2 text-[14px] font-medium text-primary-foreground hover:bg-primary-hover"
                        >
                            조회
                        </button>
                    </div>
                )}
            </div>

            {error && (
                <div className="rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{error}</div>
            )}

            {/* 요약 카드 */}
            <div>
                <h2 className="mb-3 text-[14px] font-semibold text-heading">
                    기간: {from} ~ {to}
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-lg border border-border bg-background p-4">
                        <p className="text-[12px] text-muted">총 참여</p>
                        <p className="mt-1 text-[22px] font-semibold tabular-nums text-heading">
                            {fmt(totals.count)}<span className="ml-1 text-[14px] font-normal text-muted">회</span>
                        </p>
                    </div>
                    <div className="rounded-lg border border-border bg-background p-4">
                        <p className="text-[12px] text-muted">총 비용</p>
                        <p className="mt-1 text-[22px] font-semibold tabular-nums text-heading">
                            {fmt(totals.cost)}<span className="ml-1 text-[14px] font-normal text-muted">원</span>
                        </p>
                    </div>
                    <div className="rounded-lg border border-border bg-background p-4">
                        <p className="text-[12px] text-muted">세부유형 수</p>
                        <p className="mt-1 text-[22px] font-semibold tabular-nums text-heading">
                            {subTypes.length}<span className="ml-1 text-[14px] font-normal text-muted">종</span>
                        </p>
                    </div>
                    <div className="rounded-lg border border-border bg-background p-4">
                        <p className="text-[12px] text-muted">평균 단가</p>
                        <p className="mt-1 text-[22px] font-semibold tabular-nums text-heading">
                            {totals.count > 0 ? fmt(Math.round(totals.cost / totals.count)) : "-"}
                            <span className="ml-1 text-[14px] font-normal text-muted">원</span>
                        </p>
                    </div>
                </div>
            </div>

            {/* 세부유형별 요약 */}
            {subTypes.length > 0 && (
                <div>
                    <h2 className="mb-3 text-[14px] font-semibold text-heading">세부유형별 요약</h2>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {subTypes.map((st) => {
                            const row = summary.find((r) => r.subTypeCode === st.code);
                            return (
                                <div key={st.code} className="rounded-lg border border-border bg-background p-4">
                                    <p className="text-[12px] font-medium text-primary">{st.name}</p>
                                    <p className="mt-2 text-[15px] tabular-nums text-heading">
                                        참여 <span className="font-semibold">{fmt(row?.count ?? 0)}</span>회
                                    </p>
                                    <p className="text-[15px] tabular-nums text-heading">
                                        비용 <span className="font-semibold">{fmt(row?.cost ?? 0)}</span>원
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* 차트 */}
            {chartData.length > 0 && subTypes.length > 0 && (
                <div>
                    <h2 className="mb-3 text-[14px] font-semibold text-heading">일자별 추이</h2>
                    <div className="rounded-lg border border-border bg-background p-4">
                        <ResponsiveContainer width="100%" height={320}>
                            <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                                <YAxis tick={{ fontSize: 11 }} />
                                <Tooltip
                                    contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid #e5e7eb" }}
                                    formatter={(v) => fmt(typeof v === "number" ? v : Number(v) || 0)}
                                />
                                <Legend wrapperStyle={{ fontSize: 12 }} />
                                {subTypes.map((st, i) => (
                                    <Bar
                                        key={`bar-${st.code}`}
                                        dataKey={st.name}
                                        name={`${st.name} 참여`}
                                        fill={CHART_COLORS[i % CHART_COLORS.length]}
                                        fillOpacity={0.7}
                                    />
                                ))}
                                <Line
                                    type="monotone"
                                    dataKey="total"
                                    name="총 참여"
                                    stroke="#061b31"
                                    strokeWidth={2}
                                    dot={{ r: 3 }}
                                />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* 일자별 상세 테이블 */}
            <div>
                <h2 className="mb-3 text-[14px] font-semibold text-heading">일자별 상세</h2>
                <div className="overflow-x-auto rounded-lg border border-border bg-background">
                    <table className="w-full min-w-[720px] text-[13px] tabular-nums">
                        <thead className="border-b border-border bg-background-secondary text-left text-[12px] text-muted">
                            <tr>
                                <th className="px-3 py-2 font-medium">날짜</th>
                                {subTypes.map((st) => (
                                    <th key={`h-${st.code}`} className="px-3 py-2 text-right font-medium">{st.name} 참여</th>
                                ))}
                                <th className="px-3 py-2 text-right font-medium">총 참여</th>
                                {subTypes.map((st) => (
                                    <th key={`c-${st.code}`} className="px-3 py-2 text-right font-medium">{st.name} 비용</th>
                                ))}
                                <th className="px-3 py-2 text-right font-medium">총 비용</th>
                            </tr>
                        </thead>
                        <tbody className="text-heading">
                            {dailyMatrix.dates.map((date) => {
                                const inner = dailyMatrix.map.get(date)!;
                                let rowCount = 0;
                                let rowCost = 0;
                                for (const st of subTypes) {
                                    const v = inner.get(st.code);
                                    if (v) {
                                        rowCount += v.count;
                                        rowCost += v.cost;
                                    }
                                }
                                return (
                                    <tr key={date} className="border-b border-border last:border-0 hover:bg-background-secondary">
                                        <td className="px-3 py-2">{date} ({getYoil(date)})</td>
                                        {subTypes.map((st) => {
                                            const v = inner.get(st.code);
                                            return <td key={`cnt-${date}-${st.code}`} className="px-3 py-2 text-right">{fmt(v?.count ?? 0)}</td>;
                                        })}
                                        <td className="px-3 py-2 text-right font-semibold">{fmt(rowCount)}</td>
                                        {subTypes.map((st) => {
                                            const v = inner.get(st.code);
                                            return <td key={`cst-${date}-${st.code}`} className="px-3 py-2 text-right">{fmt(v?.cost ?? 0)}</td>;
                                        })}
                                        <td className="px-3 py-2 text-right font-semibold">{fmt(rowCost)}</td>
                                    </tr>
                                );
                            })}
                            <tr className="border-t-2 border-border bg-background-secondary font-semibold">
                                <td className="px-3 py-2">합계</td>
                                {subTypes.map((st) => {
                                    const row = summary.find((r) => r.subTypeCode === st.code);
                                    return <td key={`tc-${st.code}`} className="px-3 py-2 text-right">{fmt(row?.count ?? 0)}</td>;
                                })}
                                <td className="px-3 py-2 text-right">{fmt(totals.count)}</td>
                                {subTypes.map((st) => {
                                    const row = summary.find((r) => r.subTypeCode === st.code);
                                    return <td key={`tt-${st.code}`} className="px-3 py-2 text-right">{fmt(row?.cost ?? 0)}</td>;
                                })}
                                <td className="px-3 py-2 text-right">{fmt(totals.cost)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                {loading && <p className="mt-2 text-[12px] text-muted">불러오는 중...</p>}
                {!loading && daily.length === 0 && (
                    <p className="mt-2 text-[13px] text-muted">조회된 참여 데이터가 없습니다.</p>
                )}
            </div>
        </div>
    );
}
