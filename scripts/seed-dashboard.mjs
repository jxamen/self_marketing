/**
 * 대시보드용 시드 스크립트
 * 사용법: node scripts/seed-dashboard.mjs
 *
 * 오늘 날짜 기준으로 주문/회원 데이터를 추가하여 대시보드를 채운다.
 */

import { execSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";

const now = new Date();
const today = (h, m) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
    return d.toISOString();
};
const daysAgo = (days, h = 12) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, h);
    return d.toISOString();
};

const sql = [];

// ─── 오늘 주문 8건 ───
const todayOrders = [
    { distId: 1, clientId: "8", productId: 1, qty: 100, unitPrice: 300, status: "pending", h: 9, m: 15 },
    { distId: 1, clientId: "8", productId: 2, qty: 200, unitPrice: 200, status: "running", h: 9, m: 30 },
    { distId: 1, clientId: "8", productId: 3, qty: 50, unitPrice: 500, status: "running", h: 10, m: 0 },
    { distId: 2, clientId: "9", productId: 1, qty: 150, unitPrice: 300, status: "completed", h: 10, m: 30 },
    { distId: 2, clientId: "9", productId: 2, qty: 80, unitPrice: 200, status: "completed", h: 11, m: 0 },
    { distId: 1, clientId: "8", productId: 1, qty: 300, unitPrice: 300, status: "pending", h: 13, m: 15 },
    { distId: 2, clientId: "9", productId: 3, qty: 100, unitPrice: 500, status: "running", h: 14, m: 0 },
    { distId: 1, clientId: "8", productId: 2, qty: 500, unitPrice: 200, status: "canceled", h: 15, m: 30 },
];

for (const o of todayOrders) {
    const total = o.qty * o.unitPrice;
    const created = today(o.h, o.m);
    const completed = o.status === "completed" ? created : "NULL";
    const canceled = o.status === "canceled" ? created : "NULL";
    sql.push(`INSERT INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, completed_at, canceled_at, created_by, created_at, updated_at) VALUES (${o.distId}, '${o.clientId}', ${o.productId}, ${o.qty}, ${o.unitPrice}, ${total}, '${o.status}', 'organic', ${completed === "NULL" ? "NULL" : `'${completed}'`}, ${canceled === "NULL" ? "NULL" : `'${canceled}'`}, '${o.clientId}', '${created}', '${created}');`);
}

// ─── 이번 주 추가 주문 (어제~3일전) ───
const weekOrders = [
    { distId: 1, clientId: "8", productId: 1, qty: 200, unitPrice: 300, status: "completed", days: 1, h: 10 },
    { distId: 2, clientId: "9", productId: 2, qty: 100, unitPrice: 200, status: "completed", days: 1, h: 14 },
    { distId: 1, clientId: "8", productId: 3, qty: 60, unitPrice: 500, status: "running", days: 2, h: 11 },
    { distId: 2, clientId: "9", productId: 1, qty: 80, unitPrice: 300, status: "completed", days: 2, h: 15 },
    { distId: 1, clientId: "8", productId: 2, qty: 150, unitPrice: 200, status: "canceled", days: 3, h: 9 },
];

for (const o of weekOrders) {
    const total = o.qty * o.unitPrice;
    const created = daysAgo(o.days, o.h);
    const completed = o.status === "completed" ? created : "NULL";
    const canceled = o.status === "canceled" ? created : "NULL";
    sql.push(`INSERT INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, completed_at, canceled_at, created_by, created_at, updated_at) VALUES (${o.distId}, '${o.clientId}', ${o.productId}, ${o.qty}, ${o.unitPrice}, ${total}, '${o.status}', 'organic', ${completed === "NULL" ? "NULL" : `'${completed}'`}, ${canceled === "NULL" ? "NULL" : `'${canceled}'`}, '${o.clientId}', '${created}', '${created}');`);
}

// ─── 오늘 신규 가입 5명 ───
const newUsers = [
    { email: "user_today1@test.com", name: "오늘가입자1", h: 8 },
    { email: "user_today2@test.com", name: "오늘가입자2", h: 10 },
    { email: "user_today3@test.com", name: "오늘가입자3", h: 12 },
    { email: "user_today4@test.com", name: "오늘가입자4", h: 14 },
    { email: "user_today5@test.com", name: "오늘가입자5", h: 16 },
];

for (const u of newUsers) {
    const created = today(u.h, 0);
    sql.push(`INSERT OR IGNORE INTO users (email, password_hash, role, name, status, created_at, updated_at) VALUES ('${u.email}', 'seed:seed', 'end_user', '${u.name}', 'active', '${created}', '${created}');`);
}

// ─── 최근 7일 신규 가입 (부족한 날짜 채우기) ───
for (let d = 1; d <= 6; d++) {
    const cnt = Math.floor(Math.random() * 5) + 1;
    for (let j = 0; j < cnt; j++) {
        const created = daysAgo(d, 10 + j);
        const email = `user_d${d}_${j}@test.com`;
        sql.push(`INSERT OR IGNORE INTO users (email, password_hash, role, name, status, created_at, updated_at) VALUES ('${email}', 'seed:seed', 'end_user', '가입자${d}-${j}', 'active', '${created}', '${created}');`);
    }
}

// ─── 오늘 충전 요청 2건 추가 ───
const ENCODING = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
let ulidCounter = 0;
function ulid() {
    ulidCounter++;
    let str = "";
    let t = Date.now() + ulidCounter;
    for (let i = 10; i > 0; i--) { str = ENCODING[t % 32] + str; t = (t - t % 32) / 32; }
    for (let i = 0; i < 16; i++) str += ENCODING[Math.floor(Math.random() * 32)];
    return str;
}

const todayCharges = [
    { clientId: "8", clientType: "client", supply: 2000000, h: 9 },
    { clientId: "9", clientType: "client", supply: 1500000, h: 11 },
];

for (const c of todayCharges) {
    const id = ulid();
    const vat = Math.round(c.supply * 0.1);
    const total = c.supply + vat;
    const created = today(c.h, 0);
    sql.push(`INSERT OR IGNORE INTO charge_requests (id, client_id, client_type, supply_amount, vat_amount, total_amount, status, payment_confirmed, invoice_issued, approved, memo, created_by, created_at, updated_at) VALUES ('${id}', '${c.clientId}', '${c.clientType}', ${c.supply}, ${vat}, ${total}, 'pending', 0, 0, 0, '오늘 충전 요청', '${c.clientId}', '${created}', '${created}');`);
    sql.push(`INSERT OR IGNORE INTO charge_request_logs (id, charge_request_id, action, performed_by, detail, created_at) VALUES ('${ulid()}', '${id}', 'created', '${c.clientId}', NULL, '${created}');`);
}

// ─── 실행 ───
console.log("=== 대시보드 시드 시작 ===\n");

const tmpFile = "scripts/_seed-dashboard.sql";
writeFileSync(tmpFile, sql.join("\n"), "utf-8");

try {
    execSync(
        `npx wrangler d1 execute self-marketing-db --local --file=${tmpFile}`,
        { cwd: process.cwd(), stdio: "inherit" },
    );
    unlinkSync(tmpFile);
    console.log(`\n=== 대시보드 시드 완료 ===`);
    console.log(`오늘 주문 ${todayOrders.length}건, 이번주 주문 ${weekOrders.length}건`);
    console.log(`오늘 가입 ${newUsers.length}명, 오늘 충전 ${todayCharges.length}건`);
    console.log(`최근 7일 가입자 추가`);
} catch (e) {
    console.error("시드 실패:", e.message);
    process.exit(1);
}
