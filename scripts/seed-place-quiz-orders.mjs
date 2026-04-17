/**
 * 플레이스 퀴즈 주문 50건 시드
 *   - 10건 완료 (all consumed)
 *   - 20건 50% 참여
 *   - 20건 미참여
 *
 * 각 주문:
 *   - distributor_id=1, client_id=8, product_id=1 (네이버 플레이스 퀴즈)
 *   - 매체 매핑: gravity 50% (unit_cost 15), adpopcon 50% (unit_cost 20)
 *   - allocation 2건 (weighted), media_participations 는 consumed 수량 만큼 생성
 *
 * 사용: node scripts/seed-place-quiz-orders.mjs > seed-place-quiz-orders.sql
 *       npx wrangler d1 execute self-marketing-db --local --file=seed-place-quiz-orders.sql
 */

const KEYWORDS = [
    "강남 맛집", "홍대 카페", "이태원 브런치", "성수동 파스타", "연남동 와인바",
    "부산 해운대 횟집", "제주 흑돼지", "여의도 술집", "건대 일식", "신촌 양식",
    "압구정 디저트", "명동 칼국수", "잠실 초밥", "한남동 바", "강릉 커피",
    "가로수길 레스토랑", "종로 삼겹살", "북촌 한정식", "수유 감자탕", "양재 중식",
    "판교 테라스", "분당 한우", "일산 이탈리안", "해방촌 비스트로", "청담 스테이크",
];

const BRANDS = ["강남점", "홍대점", "성수점", "여의도점", "이태원점", "부산본점"];

function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

// 가중치 분배: floor + remainder 를 weight 큰 쪽에
function allocate(quantity, weights) {
    const sum = weights.reduce((a, w) => a + w, 0);
    const base = weights.map((w) => Math.floor(quantity * w / sum));
    let remainder = quantity - base.reduce((a, x) => a + x, 0);
    // weight 큰 순으로 remainder 1씩 배분
    const order = weights.map((w, i) => ({ i, w })).sort((a, b) => b.w - a.w);
    for (let k = 0; k < remainder; k++) {
        base[order[k % order.length].i]++;
    }
    return base;
}

const now = new Date();
const nowIso = now.toISOString();
const startDate = "2026-04-01";
const endDate = "2026-04-30";

// 상품/매체 설정
const PRODUCT_ID = 1;
const DISTRIBUTOR_ID = 1;
const CLIENT_ID = "8";
const UNIT_PRICE = 300;
const FULFILLMENT_RATIO = 50; // 제품 기본 실참여율 (%)
const MEDIA = [
    { id: 1, code: "gravity", weight: 50, unitCost: 15 },
    { id: 2, code: "adpopcon", weight: 50, unitCost: 20 },
];

// 50건 준비 — 일수량 랜덤(10~50, 5 단위), 기간 30일, 총수량 = daily × days
const DAYS = 30;
const orders = [];
function makeOrder(idx, mode) {
    const daily = 10 + Math.floor(Math.random() * 9) * 5; // 10, 15, 20, ..., 50
    const qty = daily * DAYS;
    const keyword = pickRandom(KEYWORDS);
    const brand = pickRandom(BRANDS);
    return { idx, mode, qty, daily, keyword, brand };
}
for (let i = 0; i < 10; i++) orders.push(makeOrder(i, "completed"));
for (let i = 0; i < 20; i++) orders.push(makeOrder(i + 10, "half"));
for (let i = 0; i < 20; i++) orders.push(makeOrder(i + 30, "none"));

// SQL 생성
const parts = [];
parts.push(`-- 플레이스 퀴즈 주문 50건 시드 (seed-place-quiz-orders.mjs 생성)\n`);
parts.push(`-- 기존 시드 주문 삭제(id 47 이상만 — 안전 라인)`);
parts.push(`DELETE FROM media_participations WHERE order_id IN (SELECT id FROM orders WHERE id >= 100 AND product_id=${PRODUCT_ID});`);
parts.push(`DELETE FROM order_media_allocations WHERE order_id IN (SELECT id FROM orders WHERE id >= 100 AND product_id=${PRODUCT_ID});`);
parts.push(`DELETE FROM order_field_values WHERE order_id IN (SELECT id FROM orders WHERE id >= 100 AND product_id=${PRODUCT_ID});`);
parts.push(`DELETE FROM orders WHERE id >= 100 AND product_id=${PRODUCT_ID};`);
parts.push("");

// 주문 ID 고정 (100부터 시작)
const ORDER_ID_BASE = 100;

orders.forEach((o, idx) => {
    const orderId = ORDER_ID_BASE + idx;
    const totalPrice = o.qty * UNIT_PRICE;
    const dailyReal = Math.floor((o.daily * FULFILLMENT_RATIO) / 100);  // 일 실참여 수
    const realQuota = dailyReal * DAYS;
    const synthQuota = o.qty - realQuota;
    const status = o.mode === "none" ? "pending" : "running";
    // 약간씩 다른 시간 (오래된 주문부터)
    const createdOffset = (50 - idx) * 3600 * 1000; // idx 0이 가장 최근
    const created = new Date(now.getTime() - createdOffset).toISOString();

    parts.push(`-- Order #${orderId} (${o.mode}, qty=${o.qty}, daily=${o.daily}, dailyReal=${dailyReal}, keyword="${o.keyword}")`);
    parts.push(
        `INSERT INTO orders (id, distributor_id, client_id, product_id, quantity, unit_price, total_price, status, fulfillment_ratio, real_quota, synth_quota, track, created_by, created_at, updated_at, start_date, end_date${o.mode === "completed" ? ", completed_at" : ""})`
        + ` VALUES (${orderId}, ${DISTRIBUTOR_ID}, '${CLIENT_ID}', ${PRODUCT_ID}, ${o.qty}, ${UNIT_PRICE}, ${totalPrice}, '${status}', ${FULFILLMENT_RATIO}, ${realQuota}, ${synthQuota}, 'standard', '${CLIENT_ID}', '${created}', '${created}', '${startDate}', '${endDate}'${o.mode === "completed" ? `, '${nowIso}'` : ""});`
    );

    // 동적 필드
    parts.push(`INSERT INTO order_field_values (order_id, field_key, field_value) VALUES`);
    parts.push(`  (${orderId}, 'keyword', '${o.keyword.replace(/'/g, "''")}'),`);
    parts.push(`  (${orderId}, 'place_url', 'https://map.naver.com/v5/entry/place/${1000000 + orderId}'),`);
    parts.push(`  (${orderId}, 'daily_qty', '${o.daily}'),`);
    parts.push(`  (${orderId}, 'start_date', '${startDate}'),`);
    parts.push(`  (${orderId}, 'end_date', '${endDate}'),`);
    parts.push(`  (${orderId}, 'field_6', '${o.brand.replace(/'/g, "''")}');`);

    // allocation — 일수량 기준으로 매체 weight 배분
    const dailyAlloc = allocate(dailyReal, MEDIA.map((m) => m.weight));  // 매체별 일할당
    MEDIA.forEach((m, mi) => {
        const daily = dailyAlloc[mi];
        const allocated = daily * DAYS;  // 기간 전체 총 할당
        const consumed = o.mode === "completed" ? allocated : o.mode === "half" ? Math.floor(allocated / 2) : 0;
        const isActive = (o.mode === "completed") ? 0 : 1;
        parts.push(
            `INSERT INTO order_media_allocations (order_id, media_id, weight, daily_quantity, allocated_quantity, consumed_quantity, unit_cost, start_date, end_date, is_active, created_at, updated_at)`
            + ` VALUES (${orderId}, ${m.id}, ${m.weight}, ${daily}, ${allocated}, ${consumed}, ${m.unitCost}, '${startDate}', '${endDate}', ${isActive}, '${created}', '${nowIso}');`
        );
    });

    parts.push("");
});

// media_participations 일괄 INSERT — allocation_id 를 참조해야 하므로 subquery
parts.push(`-- media_participations (consumed 수량만큼)`);

orders.forEach((o, idx) => {
    if (o.mode === "none") return;
    const orderId = ORDER_ID_BASE + idx;
    const dailyReal = Math.floor((o.daily * FULFILLMENT_RATIO) / 100);
    const dailyAlloc = allocate(dailyReal, MEDIA.map((m) => m.weight));
    const allocated = dailyAlloc.map((d) => d * DAYS);

    MEDIA.forEach((m, mi) => {
        const alloc = allocated[mi];
        const consumed = o.mode === "completed" ? alloc : Math.floor(alloc / 2);
        if (consumed === 0) return;

        // 각 참여에 대해 생성 시간 분산 (주문 생성 ~ 현재 사이)
        const orderCreated = new Date(now.getTime() - (50 - idx) * 3600 * 1000);
        const spreadMs = now.getTime() - orderCreated.getTime();

        for (let p = 0; p < consumed; p++) {
            const pCreated = new Date(orderCreated.getTime() + (spreadMs * (p + 1)) / (consumed + 1));
            const txId = `${m.code}-${orderId}-${p + 1}`;
            const userKey = `u${Math.floor(Math.random() * 90000) + 10000}`;
            // allocation_id 는 subquery 로 찾기
            parts.push(
                `INSERT INTO media_participations (allocation_id, order_id, media_id, external_user_key, external_transaction_id, unit_cost, status, ip_address, created_at)`
                + ` VALUES ((SELECT id FROM order_media_allocations WHERE order_id=${orderId} AND media_id=${m.id}),`
                + ` ${orderId}, ${m.id}, '${userKey}', '${txId}', ${m.unitCost}, 'confirmed', '10.0.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}', '${pCreated.toISOString()}');`
            );
        }
    });
});

// 출력
console.log(parts.join("\n"));
