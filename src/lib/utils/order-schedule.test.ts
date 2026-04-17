import { describe, expect, test } from "vitest";
import { calcDaysBetween, computeEarliestStartDate } from "./order-schedule";

describe("calcDaysBetween", () => {
    test("같은 날짜는 1일", () => {
        expect(calcDaysBetween("2026-04-01", "2026-04-01")).toBe(1);
    });

    test("3일 차이면 3일 (양 끝 포함)", () => {
        expect(calcDaysBetween("2026-04-01", "2026-04-03")).toBe(3);
    });

    test("null 입력은 1 반환", () => {
        expect(calcDaysBetween(null, "2026-04-01")).toBe(1);
        expect(calcDaysBetween("2026-04-01", null)).toBe(1);
        expect(calcDaysBetween(null, null)).toBe(1);
    });

    test("종료일이 시작일보다 이전이면 1 반환", () => {
        expect(calcDaysBetween("2026-04-10", "2026-04-01")).toBe(1);
    });

    test("잘못된 ISO 문자열은 1 반환", () => {
        expect(calcDaysBetween("not-a-date", "2026-04-01")).toBe(1);
    });

    test("월 경계를 넘나드는 기간", () => {
        // 2026-03-30 ~ 2026-04-02 = 4일
        expect(calcDaysBetween("2026-03-30", "2026-04-02")).toBe(4);
    });
});

describe("computeEarliestStartDate", () => {
    test("processingLagDays=0 이면 접수일 당일 반환 (주말/마감 영향 없을 때)", () => {
        // 2026-04-13 = 월요일 10:00
        const now = new Date("2026-04-13T10:00:00");
        const cfg = { dailyCutoffHour: null, processWeekends: 1, processHolidays: 1, processingLagDays: 0 };
        expect(computeEarliestStartDate(cfg, now)).toBe("2026-04-13");
    });

    test("마감 시간 이후면 다음 날로 넘어감", () => {
        // 2026-04-13 15:00, 마감 14시 → 다음 날
        const now = new Date("2026-04-13T15:00:00");
        const cfg = { dailyCutoffHour: 14, processWeekends: 1, processHolidays: 1, processingLagDays: 0 };
        expect(computeEarliestStartDate(cfg, now)).toBe("2026-04-14");
    });

    test("processWeekends=0 이면 토요일 접수 → 월요일로 이동", () => {
        // 2026-04-18 = 토요일 10:00
        const now = new Date("2026-04-18T10:00:00");
        const cfg = { dailyCutoffHour: null, processWeekends: 0, processHolidays: 1, processingLagDays: 0 };
        expect(computeEarliestStartDate(cfg, now)).toBe("2026-04-20"); // 월요일
    });

    test("processingLagDays=2 이면 영업일 기준 2일 뒤", () => {
        // 2026-04-13 = 월요일 → +2 영업일 = 수요일
        const now = new Date("2026-04-13T10:00:00");
        const cfg = { dailyCutoffHour: null, processWeekends: 0, processHolidays: 1, processingLagDays: 2 };
        expect(computeEarliestStartDate(cfg, now)).toBe("2026-04-15"); // 수요일
    });

    test("processingLagDays=2 + 금요일 접수 → 화요일 (주말 건너뜀)", () => {
        // 2026-04-17 = 금요일 → +2 영업일 = 월, 화
        const now = new Date("2026-04-17T10:00:00");
        const cfg = { dailyCutoffHour: null, processWeekends: 0, processHolidays: 1, processingLagDays: 2 };
        expect(computeEarliestStartDate(cfg, now)).toBe("2026-04-21"); // 화요일
    });
});
