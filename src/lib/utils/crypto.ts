/**
 * AES-256-GCM 암호화/복호화 유틸리티
 * Web Crypto API 사용 (Cloudflare Workers 호환)
 */

const ALGORITHM = "AES-GCM";
const IV_LENGTH = 12; // 96-bit IV

/** hex 문자열 → CryptoKey 변환 */
async function importKey(hexKey: string): Promise<CryptoKey> {
    const keyBytes = hexToBytes(hexKey);
    return crypto.subtle.importKey(
        "raw",
        keyBytes.buffer as ArrayBuffer,
        ALGORITHM,
        false,
        ["encrypt", "decrypt"],
    );
}

/** 평문 → 암호문 (hex 문자열) */
export async function encrypt(
    plaintext: string,
    hexKey: string,
): Promise<string> {
    const key = await importKey(hexKey);
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    const encoded = new TextEncoder().encode(plaintext);

    const ciphertext = await crypto.subtle.encrypt(
        { name: ALGORITHM, iv },
        key,
        encoded,
    );

    // iv + ciphertext 를 합쳐서 hex로 반환
    const combined = new Uint8Array(iv.length + ciphertext.byteLength);
    combined.set(iv);
    combined.set(new Uint8Array(ciphertext), iv.length);

    return bytesToHex(combined);
}

/** 암호문 (hex) → 평문 */
export async function decrypt(
    encryptedHex: string,
    hexKey: string,
): Promise<string> {
    const key = await importKey(hexKey);
    const combined = hexToBytes(encryptedHex);

    const iv = combined.slice(0, IV_LENGTH);
    const ciphertext = combined.slice(IV_LENGTH);

    const decrypted = await crypto.subtle.decrypt(
        { name: ALGORITHM, iv },
        key,
        ciphertext,
    );

    return new TextDecoder().decode(decrypted);
}

/** SHA-256 해시 (전화번호, ADID 등) */
export async function sha256(input: string): Promise<string> {
    const encoded = new TextEncoder().encode(input);
    const hash = await crypto.subtle.digest("SHA-256", encoded);
    return bytesToHex(new Uint8Array(hash));
}

/** HMAC-SHA256 서명 (매체 webhook 포스트백 서명 등) */
export async function hmacSha256(secret: string, message: string): Promise<string> {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
        "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
    );
    const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
    return bytesToHex(new Uint8Array(sig));
}

/**
 * HMAC-SHA256 서명 검증 (timing-safe). 수신 측 포스트백 서명 검증에 사용.
 * === 직접 비교 금지 — 반드시 이 함수를 사용할 것.
 */
export async function verifyHmacSha256(secret: string, message: string, expectedHex: string): Promise<boolean> {
    const actualHex = await hmacSha256(secret, message);
    const enc = new TextEncoder();
    const a = enc.encode(actualHex);
    const b = enc.encode(expectedHex);
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
    return diff === 0;
}

/** 마스킹 (예: "1234567890" → "***7890") */
export function mask(value: string, visibleChars = 4): string {
    if (value.length <= visibleChars) return "***";
    return "***" + value.slice(-visibleChars);
}

// ─── 내부 헬퍼 ───

function hexToBytes(hex: string): Uint8Array {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) {
        bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
    }
    return bytes;
}

function bytesToHex(bytes: Uint8Array): string {
    return Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
}
