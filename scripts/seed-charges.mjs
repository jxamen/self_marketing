/**
 * 충전 시드 스크립트
 * 사용법: node scripts/seed-charges.mjs
 *
 * 로컬 D1에 테스트용 충전 요청 + 원장 + 잔액 데이터를 삽입한다.
 */

import { execSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";

// ─── ULID 생성 (ulid.ts 와 동일 로직) ───

const ENCODING = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function encodeTime(now, len) {
    let str = "";
    for (let i = len; i > 0; i--) {
        const mod = now % 32;
        str = ENCODING[mod] + str;
        now = (now - mod) / 32;
    }
    return str;
}

function encodeRandom(len) {
    let str = "";
    for (let i = 0; i < len; i++) {
        str += ENCODING[Math.floor(Math.random() * 32)];
    }
    return str;
}

let ulidCounter = 0;
function ulid() {
    ulidCounter++;
    return encodeTime(Date.now() - 100000 + ulidCounter * 1000, 10) + encodeRandom(16);
}

// ─── 시드 데이터 ───

const now = new Date().toISOString();
const hourAgo = new Date(Date.now() - 3600_000).toISOString();
const dayAgo = new Date(Date.now() - 86400_000).toISOString();
const threeDaysAgo = new Date(Date.now() - 86400_000 * 4).toISOString();

// clientId 8 = A브랜드 담당자 (client), clientId 9 = B브랜드 담당자 (client)
// clientId 6 = 서울총판 대표 (ds_admin → distributor)

const charges = [
    // 승인 완료
    { id: ulid(), clientId: "8", clientType: "client", supply: 5000000, status: "approved", pc: 1, ii: 1, ap: 1, memo: "첫 충전", createdAt: dayAgo },
    // 처리중 (입금만 확인)
    { id: ulid(), clientId: "8", clientType: "client", supply: 1000000, status: "processing", pc: 1, ii: 0, ap: 0, memo: null, createdAt: hourAgo },
    // 대기
    { id: ulid(), clientId: "9", clientType: "client", supply: 3000000, status: "pending", pc: 0, ii: 0, ap: 0, memo: "테스트 충전", createdAt: now },
    // 취소됨
    { id: ulid(), clientId: "9", clientType: "client", supply: 500000, status: "canceled", pc: 1, ii: 0, ap: 0, memo: null, createdAt: dayAgo, cancelReason: "고객 요청에 의한 취소" },
    // 총판 충전 - 승인 완료
    { id: ulid(), clientId: "6", clientType: "distributor", supply: 10000000, status: "approved", pc: 1, ii: 1, ap: 1, memo: "총판 초기 충전", createdAt: dayAgo },
    // 총판 - 처리중 (입금+계산서)
    { id: ulid(), clientId: "6", clientType: "distributor", supply: 5000000, status: "processing", pc: 1, ii: 1, ap: 0, memo: null, createdAt: hourAgo },
    // 장기 미처리 (4일 전)
    { id: ulid(), clientId: "8", clientType: "client", supply: 2000000, status: "pending", pc: 0, ii: 0, ap: 0, memo: "에스컬레이션 테스트", createdAt: threeDaysAgo },
];

const sql = [];

// 1. 충전 요청
for (const c of charges) {
    const vat = Math.round(c.supply * 0.1);
    const total = c.supply + vat;
    const cancel = c.cancelReason ? `'${c.cancelReason}'` : "NULL";
    const cancelAt = c.cancelReason ? `'${c.createdAt}'` : "NULL";
    const pcBy = c.pc ? "'2'" : "NULL";
    const pcAt = c.pc ? `'${c.createdAt}'` : "NULL";
    const iiBy = c.ii ? "'2'" : "NULL";
    const iiAt = c.ii ? `'${c.createdAt}'` : "NULL";
    const apBy = c.ap ? "'2'" : "NULL";
    const apAt = c.ap ? `'${c.createdAt}'` : "NULL";
    const memo = c.memo ? `'${c.memo}'` : "NULL";

    sql.push(`INSERT OR IGNORE INTO charge_requests (id, client_id, client_type, supply_amount, vat_amount, total_amount, status, payment_confirmed, payment_confirmed_by, payment_confirmed_at, invoice_issued, invoice_issued_by, invoice_issued_at, invoice_id, approved, approved_by, approved_at, memo, canceled_at, canceled_by, cancel_reason, created_by, created_at, updated_at) VALUES ('${c.id}', '${c.clientId}', '${c.clientType}', ${c.supply}, ${vat}, ${total}, '${c.status}', ${c.pc}, ${pcBy}, ${pcAt}, ${c.ii}, ${iiBy}, ${iiAt}, NULL, ${c.ap}, ${apBy}, ${apAt}, ${memo}, ${cancelAt}, ${c.cancelReason ? "'2'" : "NULL"}, ${cancel}, '2', '${c.createdAt}', '${c.createdAt}');`);

    // 로그
    sql.push(`INSERT OR IGNORE INTO charge_request_logs (id, charge_request_id, action, performed_by, detail, created_at) VALUES ('${ulid()}', '${c.id}', 'created', '2', NULL, '${c.createdAt}');`);
    if (c.pc) sql.push(`INSERT OR IGNORE INTO charge_request_logs (id, charge_request_id, action, performed_by, detail, created_at) VALUES ('${ulid()}', '${c.id}', 'payment_confirmed', '2', NULL, '${c.createdAt}');`);
    if (c.ii) sql.push(`INSERT OR IGNORE INTO charge_request_logs (id, charge_request_id, action, performed_by, detail, created_at) VALUES ('${ulid()}', '${c.id}', 'invoice_issued', '2', NULL, '${c.createdAt}');`);
    if (c.ap) sql.push(`INSERT OR IGNORE INTO charge_request_logs (id, charge_request_id, action, performed_by, detail, created_at) VALUES ('${ulid()}', '${c.id}', 'approved', '2', NULL, '${c.createdAt}');`);
    if (c.cancelReason) sql.push(`INSERT OR IGNORE INTO charge_request_logs (id, charge_request_id, action, performed_by, detail, created_at) VALUES ('${ulid()}', '${c.id}', 'canceled', '2', '${c.cancelReason}', '${c.createdAt}');`);
}

// 2. 잔액 캐시 (upsert)
sql.push(`INSERT OR REPLACE INTO client_balances (client_id, client_type, available, total_charged, total_used, total_refunded, updated_at) VALUES ('8', 'client', 4795000, 5000000, 265000, 60000, '${now}');`);
sql.push(`INSERT OR REPLACE INTO client_balances (client_id, client_type, available, total_charged, total_used, total_refunded, updated_at) VALUES ('9', 'client', 2880000, 3000000, 120000, 0, '${now}');`);
sql.push(`INSERT OR REPLACE INTO client_balances (client_id, client_type, available, total_charged, total_used, total_refunded, updated_at) VALUES ('6', 'distributor', 9500000, 10000000, 500000, 0, '${now}');`);

// 3. 원장 (append-only)
// client 8: 충전 5,000,000 → 환불 60,000 → 차감 265,000
sql.push(`INSERT OR IGNORE INTO client_credit_ledger (id, client_id, client_type, type, amount, balance_after, reference_type, reference_id, description, created_by, created_at) VALUES ('${ulid()}', '8', 'client', 'CHARGE', 5000000, 5000000, 'charge_request', '${charges[0].id}', '시드 충전: 5,000,000원', '2', '${dayAgo}');`);
sql.push(`INSERT OR IGNORE INTO client_credit_ledger (id, client_id, client_type, type, amount, balance_after, reference_type, reference_id, description, created_by, created_at) VALUES ('${ulid()}', '8', 'client', 'REFUND', 60000, 5060000, 'order', '1', '환불: +60,000원', '2', '${hourAgo}');`);
sql.push(`INSERT OR IGNORE INTO client_credit_ledger (id, client_id, client_type, type, amount, balance_after, reference_type, reference_id, description, created_by, created_at) VALUES ('${ulid()}', '8', 'client', 'ORDER_DEBIT', -265000, 4795000, 'order', 'pending', '주문 차감: -265,000원', '2', '${now}');`);

// client 9: 충전 3,000,000 → 차감 120,000
sql.push(`INSERT OR IGNORE INTO client_credit_ledger (id, client_id, client_type, type, amount, balance_after, reference_type, reference_id, description, created_by, created_at) VALUES ('${ulid()}', '9', 'client', 'CHARGE', 3000000, 3000000, 'charge_request', '${charges[3].id}', '시드 충전: 3,000,000원', '2', '${dayAgo}');`);
sql.push(`INSERT OR IGNORE INTO client_credit_ledger (id, client_id, client_type, type, amount, balance_after, reference_type, reference_id, description, created_by, created_at) VALUES ('${ulid()}', '9', 'client', 'ORDER_DEBIT', -120000, 2880000, 'order', '2', '주문 차감: -120,000원', '2', '${now}');`);

// distributor 6: 충전 10,000,000 → 차감 500,000
sql.push(`INSERT OR IGNORE INTO client_credit_ledger (id, client_id, client_type, type, amount, balance_after, reference_type, reference_id, description, created_by, created_at) VALUES ('${ulid()}', '6', 'distributor', 'CHARGE', 10000000, 10000000, 'charge_request', '${charges[4].id}', '시드 충전: 10,000,000원', '2', '${dayAgo}');`);
sql.push(`INSERT OR IGNORE INTO client_credit_ledger (id, client_id, client_type, type, amount, balance_after, reference_type, reference_id, description, created_by, created_at) VALUES ('${ulid()}', '6', 'distributor', 'ORDER_DEBIT', -500000, 9500000, 'order', '3', '주문 차감: -500,000원', '2', '${now}');`);

// ─── 실행 ───

console.log("=== 충전 시드 시작 ===\n");

const tmpFile = "scripts/_seed-charges.sql";
writeFileSync(tmpFile, sql.join("\n"), "utf-8");

try {
    execSync(
        `npx wrangler d1 execute self-marketing-db --local --file=${tmpFile}`,
        { cwd: process.cwd(), stdio: "inherit" },
    );
    unlinkSync(tmpFile);
    console.log(`\n=== 충전 시드 완료 ===`);
    console.log(`충전 요청 ${charges.length}건, 잔액 3건, 원장 8건 삽입`);
} catch (e) {
    console.error("시드 실패:", e.message);
    process.exit(1);
}
