/**
 * 상품 동적 필드 시드 스크립트
 * 사용법: node scripts/seed-product-fields.mjs
 *
 * 선행: 상품 데이터가 존재해야 한다.
 * - 플레이스 상품 (id=1,2): 키워드, 플레이스 주소, 일수량, 시작일, 종료일
 * - 쇼핑 상품 (id=3,4): 키워드, 스마트스토어/가격비교 주소, 일수량, 시작일, 종료일
 */

import { execSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";

const now = new Date().toISOString();

// ─── 공통 필드 정의 ───

const commonFields = {
    keyword: {
        field_key: "keyword",
        field_type: "TEXT",
        label: "검색 키워드",
        placeholder: "예: 강남 맛집",
        help_text: "네이버에서 검색할 키워드를 입력하세요",
        is_required: 1,
        validation_json: JSON.stringify({ minLength: 1, maxLength: 50 }),
    },
    daily_qty: {
        field_key: "daily_qty",
        field_type: "NUMBER",
        label: "일수량",
        placeholder: "예: 100",
        help_text: "하루에 실행할 참여 수량",
        is_required: 1,
        validation_json: JSON.stringify({ min: 1, max: 10000 }),
    },
    start_date: {
        field_key: "start_date",
        field_type: "DATE",
        label: "시작일",
        placeholder: "",
        help_text: "미션 시작 날짜",
        is_required: 1,
        validation_json: null,
    },
    end_date: {
        field_key: "end_date",
        field_type: "DATE",
        label: "종료일",
        placeholder: "",
        help_text: "미션 종료 날짜",
        is_required: 1,
        validation_json: null,
    },
};

// ─── 플레이스 전용 필드 ───

const placeUrl = {
    field_key: "place_url",
    field_type: "URL",
    label: "플레이스 주소",
    placeholder: "https://map.naver.com/...",
    help_text: "네이버 지도 플레이스 링크를 입력하세요",
    is_required: 1,
    validation_json: JSON.stringify({ minLength: 10 }),
};

// ─── 쇼핑 전용 필드 ───

const shopUrl = {
    field_key: "shop_url",
    field_type: "URL",
    label: "스마트스토어/가격비교 주소",
    placeholder: "https://smartstore.naver.com/... 또는 https://search.shopping.naver.com/...",
    help_text: "스마트스토어 상품 URL 또는 네이버 쇼핑 가격비교 URL을 입력하세요",
    is_required: 1,
    validation_json: JSON.stringify({ minLength: 10 }),
};

// ─── 상품별 필드 매핑 ───

const productFields = {
    // 플레이스 퀴즈 (id=1)
    1: [commonFields.keyword, placeUrl, commonFields.daily_qty, commonFields.start_date, commonFields.end_date],
    // 플레이스 저장 (id=2)
    2: [commonFields.keyword, placeUrl, commonFields.daily_qty, commonFields.start_date, commonFields.end_date],
    // 쇼핑 방문 (id=3)
    3: [commonFields.keyword, shopUrl, commonFields.daily_qty, commonFields.start_date, commonFields.end_date],
    // 쇼핑 찜하기 (id=4)
    4: [commonFields.keyword, shopUrl, commonFields.daily_qty, commonFields.start_date, commonFields.end_date],
};

// ─── SQL 생성 ───

const escape = (v) => v === null || v === undefined ? "NULL" : `'${String(v).replace(/'/g, "''")}'`;

let sql = "-- 기존 필드 초기화\nDELETE FROM product_fields;\n\n";

for (const [productId, fields] of Object.entries(productFields)) {
    sql += `-- product_id = ${productId}\n`;
    for (let i = 0; i < fields.length; i++) {
        const f = fields[i];
        sql += `INSERT INTO product_fields (product_id, field_key, field_type, label, placeholder, help_text, is_required, default_value, options_json, validation_json, sort_order, is_active, created_at, updated_at) VALUES (${productId}, ${escape(f.field_key)}, ${escape(f.field_type)}, ${escape(f.label)}, ${escape(f.placeholder)}, ${escape(f.help_text)}, ${f.is_required}, NULL, NULL, ${escape(f.validation_json)}, ${i}, 1, '${now}', '${now}');\n`;
    }
    sql += "\n";
}

// ─── 실행 ───

const tmpFile = "scripts/_seed-product-fields.sql";
writeFileSync(tmpFile, sql, "utf-8");

console.log("=== 상품 동적 필드 시드 시작 ===\n");

try {
    execSync(
        `npx wrangler d1 execute self-marketing-db --local --file=${tmpFile}`,
        { cwd: process.cwd(), stdio: "inherit" },
    );
    unlinkSync(tmpFile);
    console.log("\n=== 시드 완료 ===");
    console.log("플레이스 상품 (id=1,2): 키워드, 플레이스 주소, 일수량, 시작일, 종료일");
    console.log("쇼핑 상품 (id=3,4): 키워드, 스마트스토어/가격비교 주소, 일수량, 시작일, 종료일");
    console.log(`총 ${Object.values(productFields).reduce((s, f) => s + f.length, 0)}개 필드 삽입`);
} catch (e) {
    console.error("시드 실패:", e.message);
    process.exit(1);
}
