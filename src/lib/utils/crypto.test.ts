import { describe, expect, test } from "vitest";
import { encrypt, decrypt, sha256, hmacSha256, verifyHmacSha256, mask } from "./crypto";

// 64 hex chars = 32 bytes = AES-256 key
const TEST_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

describe("AES-256-GCM encrypt/decrypt", () => {
    test("왕복 복호화 성공", async () => {
        const plaintext = "홍길동";
        const encrypted = await encrypt(plaintext, TEST_KEY);
        const decrypted = await decrypt(encrypted, TEST_KEY);
        expect(decrypted).toBe(plaintext);
    });

    test("IV 재사용 방지 — 같은 평문을 두 번 암호화해도 결과 다름", async () => {
        const plaintext = "동일 평문";
        const a = await encrypt(plaintext, TEST_KEY);
        const b = await encrypt(plaintext, TEST_KEY);
        expect(a).not.toBe(b);
    });

    test("잘못된 키로 복호화 시 throw", async () => {
        const plaintext = "비밀";
        const encrypted = await encrypt(plaintext, TEST_KEY);
        const wrongKey = "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff";
        await expect(decrypt(encrypted, wrongKey)).rejects.toThrow();
    });

    test("빈 문자열도 정상 암/복호화", async () => {
        const encrypted = await encrypt("", TEST_KEY);
        const decrypted = await decrypt(encrypted, TEST_KEY);
        expect(decrypted).toBe("");
    });
});

describe("sha256", () => {
    test("결정적 해시 (같은 입력 → 같은 출력)", async () => {
        const a = await sha256("01012345678");
        const b = await sha256("01012345678");
        expect(a).toBe(b);
    });

    test("64자 hex 문자열 반환", async () => {
        const hash = await sha256("test");
        expect(hash).toMatch(/^[0-9a-f]{64}$/);
    });

    test("다른 입력은 다른 해시", async () => {
        const a = await sha256("input-a");
        const b = await sha256("input-b");
        expect(a).not.toBe(b);
    });
});

describe("hmacSha256", () => {
    test("같은 secret+message → 같은 서명", async () => {
        const a = await hmacSha256("secret", "hello");
        const b = await hmacSha256("secret", "hello");
        expect(a).toBe(b);
    });

    test("다른 secret → 다른 서명", async () => {
        const a = await hmacSha256("secret-a", "hello");
        const b = await hmacSha256("secret-b", "hello");
        expect(a).not.toBe(b);
    });

    test("64자 hex 문자열 반환", async () => {
        const sig = await hmacSha256("k", "m");
        expect(sig).toMatch(/^[0-9a-f]{64}$/);
    });
});

describe("verifyHmacSha256", () => {
    test("유효한 서명은 true", async () => {
        const sig = await hmacSha256("secret", "message");
        expect(await verifyHmacSha256("secret", "message", sig)).toBe(true);
    });

    test("잘못된 서명은 false", async () => {
        expect(await verifyHmacSha256("secret", "message", "0".repeat(64))).toBe(false);
    });

    test("길이 다른 서명은 false (short-circuit)", async () => {
        expect(await verifyHmacSha256("secret", "message", "abc")).toBe(false);
    });

    test("다른 secret 으로 생성된 서명은 false", async () => {
        const sig = await hmacSha256("secret-a", "message");
        expect(await verifyHmacSha256("secret-b", "message", sig)).toBe(false);
    });
});

describe("mask", () => {
    test("뒤 4자 만 노출", () => {
        expect(mask("01012345678")).toBe("***5678");
    });

    test("길이가 visibleChars 이하면 전체 마스킹", () => {
        expect(mask("abc", 4)).toBe("***");
        expect(mask("abcd", 4)).toBe("***");
    });

    test("visibleChars 커스터마이즈", () => {
        expect(mask("1234567890", 2)).toBe("***90");
    });
});
