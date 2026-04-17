/**
 * 회원 시드 스크립트
 * 사용법: node scripts/seed-members.mjs
 *
 * 로컬 D1에 테스트용 hq_admin 1명 + 다양한 역할 회원 10명을 삽입한다.
 * 이미 존재하는 이메일은 건너뛴다 (INSERT OR IGNORE).
 */

import { execSync } from "node:child_process";
import { webcrypto } from "node:crypto";

// Node.js 환경에서 Web Crypto API 사용
const crypto = webcrypto;

// ─── PBKDF2 해싱 (password.ts 와 동일 로직) ───

const ITERATIONS = 100_000;
const KEY_LENGTH = 32;
const SALT_LENGTH = 16;

function bytesToHex(bytes) {
    return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password) {
    const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
    const encoded = new TextEncoder().encode(password);
    const baseKey = await crypto.subtle.importKey("raw", encoded, "PBKDF2", false, ["deriveBits", "deriveKey"]);
    const key = await crypto.subtle.deriveKey(
        { name: "PBKDF2", salt: salt.buffer, iterations: ITERATIONS, hash: "SHA-256" },
        baseKey,
        { name: "AES-GCM", length: KEY_LENGTH * 8 },
        true,
        ["encrypt"],
    );
    const hash = await crypto.subtle.exportKey("raw", key);
    return `${bytesToHex(salt)}:${bytesToHex(new Uint8Array(hash))}`;
}

// ─── 시드 데이터 ───

const SEED_PASSWORD = "test1234!";

const members = [
    { email: "admin@selfmarketing.kr", name: "HQ 관리자", role: "hq_admin", status: "active" },
    { email: "ops@selfmarketing.kr", name: "운영팀 김철수", role: "hq_ops", status: "active" },
    { email: "finance@selfmarketing.kr", name: "재무팀 이영희", role: "finance_ops", status: "active" },
    { email: "rv.manager@selfmarketing.kr", name: "리뷰어 매니저 박지훈", role: "rv_ops", status: "active" },
    { email: "ds1@partner.com", name: "서울총판 대표", role: "ds_admin", status: "active", distributorId: 1 },
    { email: "ds2@partner.com", name: "부산총판 대표", role: "ds_admin", status: "active", distributorId: 2 },
    { email: "client1@brand.com", name: "A브랜드 담당자", role: "client", status: "active", distributorId: 1 },
    { email: "client2@brand.com", name: "B브랜드 담당자", role: "client", status: "pending_verification", distributorId: 2 },
    { email: "media1@blog.com", name: "매체 운영자", role: "media_user", status: "active", mediaId: 1 },
    { email: "reviewer1@gmail.com", name: "리뷰어 홍길동", role: "reviewer", status: "active" },
    { email: "suspended@test.com", name: "정지된 회원", role: "client", status: "suspended", distributorId: 1 },
];

// ─── 실행 ───

async function main() {
    console.log("=== 회원 시드 시작 ===\n");
    console.log(`공통 비밀번호: ${SEED_PASSWORD}\n`);

    const passwordHash = await hashPassword(SEED_PASSWORD);
    const now = new Date().toISOString();

    const values = members.map((m) => {
        const dist = m.distributorId ?? "NULL";
        const media = m.mediaId ?? "NULL";
        const verified = m.status === "active" ? `'${now}'` : "NULL";
        return `('${m.email}', '${passwordHash}', '${m.role}', '${m.name}', '${m.status}', ${verified}, ${dist}, ${media}, '${now}', '${now}')`;
    });

    const sql = `INSERT OR IGNORE INTO users (email, password_hash, role, name, status, email_verified_at, distributor_id, media_id, created_at, updated_at) VALUES\n${values.join(",\n")};`;

    // SQL을 임시 파일로 저장 후 --file 로 실행
    const tmpFile = "scripts/_seed-members.sql";
    const { writeFileSync, unlinkSync } = await import("node:fs");
    writeFileSync(tmpFile, sql, "utf-8");

    console.log("SQL 실행 중...\n");

    try {
        execSync(
            `npx wrangler d1 execute self-marketing-db --local --file=${tmpFile}`,
            { cwd: process.cwd(), stdio: "inherit" },
        );
        unlinkSync(tmpFile);
        console.log("\n=== 시드 완료 ===");
        console.log(`${members.length}명 삽입 시도 (이미 존재하는 이메일은 건너뜀)`);
        console.log(`\n로그인 테스트: admin@selfmarketing.kr / ${SEED_PASSWORD}`);
    } catch (e) {
        console.error("시드 실패:", e.message);
        process.exit(1);
    }
}

main();
