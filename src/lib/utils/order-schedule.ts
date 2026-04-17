/**
 * 상품의 접수/진행 스케줄 설정에 따라
 * 주어진 주문 시점(now)에서 클라이언트가 선택 가능한 최소 시작일을 계산한다.
 *
 * 규칙:
 *   1) dailyCutoffHour 설정 시 현재 시각이 마감 시간 이상이면 다음 날로 이동하여 접수
 *   2) processWeekends=0 이면 토·일은 건너뜀 (월요일까지 전진)
 *   3) processHolidays=0 이면 공휴일도 건너뜀 (현재는 공휴일 소스 미연동 → Phase 3 확장)
 *   4) 접수일 기준으로 processingLagDays 만큼 영업일 전진
 * 반환: "YYYY-MM-DD" 형식 (로컬 KST 날짜)
 */
export type OrderScheduleConfig = {
    dailyCutoffHour: number | null;
    processWeekends: number;   // 0/1
    processHolidays: number;   // 0/1 (현재 사용되지 않음, 차후 확장)
    processingLagDays: number; // 영업일 지연
};

const DAY_MS = 86400000;

/**
 * 두 ISO 날짜 사이의 일수 (양 끝 포함). 유효하지 않으면 1 반환.
 * 예: ("2026-04-01", "2026-04-03") → 3
 */
export function calcDaysBetween(startIso: string | null, endIso: string | null): number {
    if (!startIso || !endIso) return 1;
    const diff = Math.floor((new Date(endIso).getTime() - new Date(startIso).getTime()) / DAY_MS) + 1;
    return Number.isFinite(diff) && diff > 0 ? diff : 1;
}

function toDateKey(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${dd}`;
}

function isBusinessDay(d: Date, cfg: OrderScheduleConfig): boolean {
    if (cfg.processWeekends === 0) {
        const dow = d.getDay();
        if (dow === 0 || dow === 6) return false;
    }
    // processHolidays: 공휴일 데이터 소스 연동 전까지는 always true
    return true;
}

function nextBusinessDay(d: Date, cfg: OrderScheduleConfig): Date {
    const next = new Date(d.getTime());
    do {
        next.setTime(next.getTime() + DAY_MS);
    } while (!isBusinessDay(next, cfg));
    return next;
}

/** 영업일 기준으로 n일 뒤 날짜 (n=0 이면 당일 그대로) */
function addBusinessDays(d: Date, n: number, cfg: OrderScheduleConfig): Date {
    let cur = new Date(d.getTime());
    for (let i = 0; i < n; i++) {
        cur = nextBusinessDay(cur, cfg);
    }
    return cur;
}

/**
 * 최소 주문 시작일 계산.
 * now: 기준 시각 (기본 현재)
 */
export function computeEarliestStartDate(cfg: OrderScheduleConfig, now: Date = new Date()): string {
    const intake = new Date(now.getTime());

    // 1) 마감 시간 체크 — 마감 이상이면 다음 날로
    if (cfg.dailyCutoffHour !== null && intake.getHours() >= cfg.dailyCutoffHour) {
        intake.setTime(intake.getTime() + DAY_MS);
        // 시간은 의미 없음 — 날짜만 사용
    }

    // 2) 접수일이 영업일이 아니면 다음 영업일로 이동
    while (!isBusinessDay(intake, cfg)) {
        intake.setTime(intake.getTime() + DAY_MS);
    }

    // 3) 진행 지연 (영업일 기준)
    const start = addBusinessDays(intake, cfg.processingLagDays, cfg);

    return toDateKey(start);
}
