/// <reference types="@opennextjs/cloudflare/runtime" />

// Cloudflare 바인딩 타입
// wrangler.jsonc에 선언된 바인딩과 일치해야 함
interface CloudflareEnv {
    // D1 데이터베이스
    DB: D1Database;
    // KV 네임스페이스
    CACHE: KVNamespace;
    // R2 버킷
    FILES: R2Bucket;

    // 환경 변수 (Workers Secrets)
    JWT_SECRET: string;
    ENCRYPTION_KEY: string;
    NCP_API_KEY: string;
    NCP_SECRET_KEY: string;
    APP_BASE_URL: string;
}
