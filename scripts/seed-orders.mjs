/**
 * 주문 시드 스크립트
 * 사용법: node scripts/seed-orders.mjs
 *
 * 선행: 회원 시드(seed-members.mjs) 및 상품 데이터가 존재해야 한다.
 * 1. client1(id=8), client2(id=9) 에 크레딧 충전
 * 2. 다양한 상태의 주문 10건 삽입
 * 3. 주문에 대한 동적 필드값 일부 삽입
 */

import { execSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";

function ulid() {
    const t = Date.now().toString(36).toUpperCase().padStart(10, "0");
    const r = Array.from({ length: 16 }, () =>
        "0123456789ABCDEFGHJKMNPQRSTVWXYZ"[Math.floor(Math.random() * 32)]
    ).join("");
    return t + r;
}

const now = new Date().toISOString();

// ─── 1. 크레딧 시드 (잔액 + 원장) ───

const balanceSql = `
-- 클라이언트 잔액 시드
INSERT OR REPLACE INTO client_balances (client_id, client_type, available, total_charged, total_used, total_refunded, updated_at) VALUES
('8', 'client', 5000000, 5000000, 0, 0, '${now}'),
('9', 'client', 3000000, 3000000, 0, 0, '${now}');

-- 충전 원장 기록
INSERT OR IGNORE INTO client_credit_ledger (id, client_id, client_type, type, amount, balance_after, reference_type, reference_id, description, created_by, created_at) VALUES
('${ulid()}', '8', 'client', 'CHARGE', 5000000, 5000000, 'charge_request', 'SEED', '시드 충전: 5,000,000원', '1', '${now}'),
('${ulid()}', '9', 'client', 'CHARGE', 3000000, 3000000, 'charge_request', 'SEED', '시드 충전: 3,000,000원', '1', '${now}');
`;

// ─── 2. 주문 시드 ───

const pastDate = (daysAgo) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString();
};

const orders = [
    // client1 (id=8, distributor_id=1) 주문들
    { distributorId: 1, clientId: "8", productId: 1, quantity: 100, unitPrice: 150, status: "pending",   track: "standard", createdAt: pastDate(0) },
    { distributorId: 1, clientId: "8", productId: 2, quantity: 200, unitPrice: 300, status: "pending",   track: "standard", createdAt: pastDate(1) },
    { distributorId: 1, clientId: "8", productId: 1, quantity: 500, unitPrice: 150, status: "running",   track: "standard", createdAt: pastDate(3) },
    { distributorId: 1, clientId: "8", productId: 3, quantity: 50,  unitPrice: 500, status: "running",   track: "standard", createdAt: pastDate(5) },
    { distributorId: 1, clientId: "8", productId: 1, quantity: 300, unitPrice: 150, status: "completed", track: "standard", createdAt: pastDate(10), completedAt: pastDate(7) },
    { distributorId: 1, clientId: "8", productId: 2, quantity: 100, unitPrice: 300, status: "completed", track: "standard", createdAt: pastDate(14), completedAt: pastDate(11) },
    { distributorId: 1, clientId: "8", productId: 1, quantity: 80,  unitPrice: 150, status: "canceled",  track: "standard", createdAt: pastDate(8), canceledAt: pastDate(7), cancelReason: "클라이언트 요청으로 취소" },

    // client2 (id=9, distributor_id=2) 주문들
    { distributorId: 2, clientId: "9", productId: 1, quantity: 150, unitPrice: 200, status: "pending",   track: "standard", createdAt: pastDate(0) },
    { distributorId: 2, clientId: "9", productId: 3, quantity: 30,  unitPrice: 500, status: "running",   track: "reviewer", createdAt: pastDate(2) },
    { distributorId: 2, clientId: "9", productId: 2, quantity: 250, unitPrice: 300, status: "completed", track: "standard", createdAt: pastDate(12), completedAt: pastDate(9) },
];

const orderValues = orders.map((o) => {
    const total = o.quantity * o.unitPrice;
    const completed = o.completedAt ? `'${o.completedAt}'` : "NULL";
    const canceled = o.canceledAt ? `'${o.canceledAt}'` : "NULL";
    const reason = o.cancelReason ? `'${o.cancelReason}'` : "NULL";
    return `(${o.distributorId}, '${o.clientId}', ${o.productId}, ${o.quantity}, ${o.unitPrice}, ${total}, '${o.status}', '${o.track}', ${completed}, ${canceled}, ${reason}, '1', '${o.createdAt}', '${o.createdAt}')`;
});

const ordersSql = `
INSERT INTO orders (distributor_id, client_id, product_id, quantity, unit_price, total_price, status, track, completed_at, canceled_at, cancel_reason, created_by, created_at, updated_at) VALUES
${orderValues.join(",\n")};
`;

// ─── 3. 동적 필드값 시드 ───

// 주문 1~3에 대해 샘플 필드값 삽입 (order_id는 AUTO_INCREMENT 기준 1, 2, 3)
const fieldValuesSql = `
INSERT OR IGNORE INTO order_field_values (order_id, field_key, field_value, created_at) VALUES
(1, 'target_url', 'https://example.com/product/123', '${now}'),
(1, 'keyword', '테스트 키워드', '${now}'),
(2, 'target_url', 'https://example.com/product/456', '${now}'),
(2, 'keyword', '네이버 쇼핑 검색어', '${now}'),
(2, 'memo', '오후 시간대에 집중 부탁', '${now}'),
(3, 'target_url', 'https://example.com/product/789', '${now}'),
(3, 'keyword', '리워드 테스트', '${now}');
`;

// ─── 4. 잔액 업데이트 (주문 차감 반영) ───

// client1 총 사용: 100*150 + 200*300 + 500*150 + 50*500 + 300*150 + 100*300 + 80*150
//                = 15000 + 60000 + 75000 + 25000 + 45000 + 30000 + 12000 = 262,000
// 취소 환불: 80*150 = 12,000
// 순 사용: 262000 - 12000 = 250,000
// client2 총 사용: 150*200 + 30*500 + 250*300 = 30000 + 15000 + 75000 = 120,000

const updateBalanceSql = `
UPDATE client_balances SET
    available = 5000000 - 250000,
    total_used = 250000,
    total_refunded = 12000,
    updated_at = '${now}'
WHERE client_id = '8' AND client_type = 'client';

UPDATE client_balances SET
    available = 3000000 - 120000,
    total_used = 120000,
    updated_at = '${now}'
WHERE client_id = '9' AND client_type = 'client';
`;

// ─── 실행 ───

const fullSql = balanceSql + ordersSql + fieldValuesSql + updateBalanceSql;
const tmpFile = "scripts/_seed-orders.sql";

writeFileSync(tmpFile, fullSql, "utf-8");

console.log("=== 주문 시드 시작 ===\n");

try {
    execSync(
        `npx wrangler d1 execute self-marketing-db --local --file=${tmpFile}`,
        { cwd: process.cwd(), stdio: "inherit" },
    );
    unlinkSync(tmpFile);
    console.log("\n=== 시드 완료 ===");
    console.log(`크레딧: client1(id=8) 5,000,000원, client2(id=9) 3,000,000원`);
    console.log(`주문: ${orders.length}건 (pending 3, running 3, completed 3, canceled 1)`);
    console.log(`동적 필드값: 7건`);
} catch (e) {
    console.error("시드 실패:", e.message);
    process.exit(1);
}
