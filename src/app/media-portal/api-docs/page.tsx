"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/utils/api-client";
import type { MediaPortalMe } from "@/lib/services/media/media-portal.service";

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
    return (
        <section id={id} className="scroll-mt-20 space-y-3">
            <h2 className="text-[18px] font-semibold text-heading">{title}</h2>
            <div className="space-y-3 text-[14px] leading-relaxed text-foreground">{children}</div>
        </section>
    );
}

function Code({ children }: { children: string }) {
    const [copied, setCopied] = useState(false);
    return (
        <div className="relative">
            <pre className="overflow-x-auto rounded-lg border border-border bg-[#061b31] px-4 py-3 text-[12px] leading-relaxed text-white">
                <code>{children}</code>
            </pre>
            <button
                type="button"
                onClick={async () => {
                    try {
                        await navigator.clipboard.writeText(children);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1500);
                    } catch { /* skip */ }
                }}
                className="absolute right-2 top-2 rounded-md bg-white/10 px-2 py-1 text-[11px] text-white hover:bg-white/20"
            >
                {copied ? "복사됨" : "복사"}
            </button>
        </div>
    );
}

function KeyValue({ label, value, mask }: { label: string; value: string; mask?: boolean }) {
    const [show, setShow] = useState(!mask);
    const [copied, setCopied] = useState(false);
    return (
        <div className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1 min-w-0">
                <p className="text-[12px] font-medium text-muted">{label}</p>
                <p className="mt-1 break-all font-mono text-[13px] text-heading">
                    {show ? value : "•".repeat(Math.min(32, value.length))}
                </p>
            </div>
            <div className="flex gap-2">
                {mask && (
                    <button
                        type="button"
                        onClick={() => setShow((v) => !v)}
                        className="rounded-md border border-border px-2 py-1 text-[12px] text-foreground-secondary hover:bg-background-secondary"
                    >
                        {show ? "숨기기" : "보기"}
                    </button>
                )}
                <button
                    type="button"
                    onClick={async () => {
                        try {
                            await navigator.clipboard.writeText(value);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 1500);
                        } catch { /* skip */ }
                    }}
                    className="rounded-md bg-primary px-2 py-1 text-[12px] text-primary-foreground hover:bg-primary-hover"
                >
                    {copied ? "복사됨" : "복사"}
                </button>
            </div>
        </div>
    );
}

function ErrorRow({ status, code, desc }: { status: string; code: string; desc: string }) {
    return (
        <tr className="border-b border-border last:border-0">
            <td className="px-3 py-2 font-mono text-[12px]">{status}</td>
            <td className="px-3 py-2 font-mono text-[12px] text-primary">{code}</td>
            <td className="px-3 py-2 text-[13px]">{desc}</td>
        </tr>
    );
}

export default function ApiDocsPage() {
    const [me, setMe] = useState<MediaPortalMe | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        (async () => {
            try {
                const res = await apiFetch("/api/v1/media-portal/me");
                const json = await res.json() as { data?: MediaPortalMe; error?: { message: string } };
                if (!res.ok) {
                    setError(json.error?.message ?? "매체 정보를 불러오지 못했습니다");
                    return;
                }
                setMe(json.data ?? null);
            } catch {
                setError("서버에 연결할 수 없습니다");
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const code = me?.code ?? "{code}";
    const apiKey = me?.apiKey ?? "{apiKey}";
    const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

    const missionCurl = `curl -sS \\
  -H "X-API-KEY: ${apiKey}" \\
  "${baseUrl}/api/v1/media/${code}/missions"`;

    const participationCurl = `curl -sS -X POST \\
  -H "X-API-KEY: ${apiKey}" \\
  -H "Content-Type: application/json" \\
  -H "X-Forwarded-For: 203.0.113.45" \\
  -d '{
    "allocationId": 10421,
    "externalUserKey": "your-user-key",
    "externalTransactionId": "your-tx-id-20260416-00001"
  }' \\
  "${baseUrl}/api/v1/media/${code}/participations"`;

    const missionResponse = `{
  "data": [
    {
      "allocationId": 10421,
      "campaignId": 3301,
      "campaignCode": "N_SHOP_KEYWORD_57",
      "subTypeCode": "N_SHOP_KEYWORD",
      "productId": 57,
      "productType": "NAVER",
      "title": "[네이버 쇼핑 키워드] 무선 이어폰 추천",
      "description": "지정 키워드로 검색 후 상품을 클릭해 주세요.",
      "price": 320,
      "sortMethod": "sequential",
      "dailyMaxParticipation": 5,
      "rejoinLimitDays": 1,
      "weight": 70,
      "remainingQuantity": 842,
      "startDate": "2026-04-16",
      "endDate": "2026-04-30",
      "fields": {
        "keyword": "무선 이어폰 추천",
        "landing_url": "https://smartstore.naver.com/..."
      }
    }
  ]
}`;

    const participationResponse = `{
  "data": {
    "id": 778211,
    "allocationId": 10421,
    "orderId": 3301,
    "mediaId": ${me?.id ?? 12},
    "unitCost": 320,
    "status": "confirmed",
    "createdAt": "2026-04-16T10:23:45.000Z"
  }
}`;

    return (
        <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-6 lg:grid-cols-[1fr_200px]">
            <div className="min-w-0 space-y-8">
                <div>
                    <h1 className="text-[24px] font-bold text-heading">API 연동 가이드</h1>
                    <p className="mt-1 text-[13px] text-foreground-secondary">
                        본 매체의 자격증명과 실제 호출 예시. 각 샘플에 로그인된 매체의 code/apiKey 가 주입되어 있으므로 바로 복사해서 사용 가능합니다.
                    </p>
                </div>

                {error && <div className="rounded-lg bg-error/10 px-4 py-3 text-[14px] text-error">{error}</div>}
                {loading && <p className="text-[13px] text-muted">불러오는 중...</p>}

                {me && (
                    <Section id="credential" title="1. 자격증명">
                        <p>아래 값을 서버 사이드 환경변수로 보관하세요. 클라이언트(앱/웹 브라우저)에 노출 금지.</p>
                        <KeyValue label="매체 코드 (code)" value={me.code} />
                        <KeyValue label="API 키 (X-API-KEY)" value={me.apiKey ?? "(미발급)"} mask />
                        {me.hmacSecret && <KeyValue label="HMAC Secret (포스트백 검증용)" value={me.hmacSecret} mask />}
                        {me.webhookUrl && <KeyValue label="등록된 Webhook URL" value={me.webhookUrl} />}
                        <div className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-[13px] text-warning">
                            <p className="font-semibold">⚠ 보안 안내</p>
                            <ul className="mt-2 list-disc space-y-1 pl-5">
                                <li>API 키는 서버에서만 사용. Client-side 노출 금지.</li>
                                <li>유출 의심 시 담당자에게 즉시 연락 — kill-switch 로 차단 가능.</li>
                                <li>IP Allowlist 필요 시 아웃바운드 고정 IP 를 담당자에 공유.</li>
                            </ul>
                        </div>
                    </Section>
                )}

                <Section id="overview" title="2. 연동 개요">
                    <p>두 가지 엔드포인트로 이루어집니다.</p>
                    <ol className="list-decimal space-y-2 pl-5">
                        <li>
                            <span className="font-semibold">미션 리스트 조회</span> — 30초 이상 간격으로 폴링하여 현재 노출 가능한 allocation 을 가져갑니다.
                            응답에 포함된 allocation = 지금 이 순간 참여 가능. 별도 is_active 체크 불필요.
                        </li>
                        <li>
                            <span className="font-semibold">참여 보고</span> — 유저가 미션을 완료하면 <code className="rounded bg-background-secondary px-1.5 py-0.5 text-[12px]">allocationId</code> 와 <code className="rounded bg-background-secondary px-1.5 py-0.5 text-[12px]">externalTransactionId</code>(멱등키) 로 보고.
                            201 = 정산 확정, 409 DUPLICATE_TX = 이미 처리됨 (멱등 성공으로 간주).
                        </li>
                    </ol>
                </Section>

                <Section id="missions" title="3. 미션 리스트 조회">
                    <div className="rounded-lg border border-border bg-background p-3">
                        <p className="font-mono text-[13px]">
                            <span className="mr-2 rounded bg-success/20 px-2 py-0.5 text-[11px] font-bold text-success">GET</span>
                            /api/v1/media/{code}/missions
                        </p>
                    </div>
                    <p className="font-semibold">요청 예시</p>
                    <Code>{missionCurl}</Code>
                    <p className="font-semibold">응답 예시 (200)</p>
                    <Code>{missionResponse}</Code>
                    <p className="font-semibold">주요 응답 필드</p>
                    <div className="overflow-x-auto rounded-lg border border-border">
                        <table className="w-full min-w-[600px] text-[13px]">
                            <thead className="bg-background-secondary text-left text-[12px] text-muted">
                                <tr>
                                    <th className="px-3 py-2 font-medium">필드</th>
                                    <th className="px-3 py-2 font-medium">타입</th>
                                    <th className="px-3 py-2 font-medium">설명</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="border-t border-border"><td className="px-3 py-2 font-mono text-[12px]">allocationId</td><td className="px-3 py-2">integer</td><td className="px-3 py-2"><b>핵심.</b> 참여 보고시 필수 전달</td></tr>
                                <tr className="border-t border-border"><td className="px-3 py-2 font-mono text-[12px]">campaignId</td><td className="px-3 py-2">integer</td><td className="px-3 py-2">캠페인(주문) 식별자</td></tr>
                                <tr className="border-t border-border"><td className="px-3 py-2 font-mono text-[12px]">campaignCode</td><td className="px-3 py-2">string</td><td className="px-3 py-2"><b>세부유형 코드 + 상품 id 조합</b>. 같은 세부유형이라도 상품별로 구분됨 (예: N_SHOP_KEYWORD_57, N_SHOP_KEYWORD_58)</td></tr>
                                <tr className="border-t border-border"><td className="px-3 py-2 font-mono text-[12px]">subTypeCode</td><td className="px-3 py-2">string</td><td className="px-3 py-2">세부유형 코드만 (예: N_SHOP_KEYWORD)</td></tr>
                                <tr className="border-t border-border"><td className="px-3 py-2 font-mono text-[12px]">productId</td><td className="px-3 py-2">integer</td><td className="px-3 py-2">상품 id (상품 단위 구분)</td></tr>
                                <tr className="border-t border-border"><td className="px-3 py-2 font-mono text-[12px]">productType</td><td className="px-3 py-2">string</td><td className="px-3 py-2">대분류 (NAVER, COUPANG 등)</td></tr>
                                <tr className="border-t border-border"><td className="px-3 py-2 font-mono text-[12px]">title / description</td><td className="px-3 py-2">string</td><td className="px-3 py-2">유저 노출용 제목/설명</td></tr>
                                <tr className="border-t border-border"><td className="px-3 py-2 font-mono text-[12px]">price</td><td className="px-3 py-2">number</td><td className="px-3 py-2">참여 1건 단가(원). 정산 기준</td></tr>
                                <tr className="border-t border-border"><td className="px-3 py-2 font-mono text-[12px]">remainingQuantity</td><td className="px-3 py-2">integer</td><td className="px-3 py-2">남은 수량. 0이면 자동 제외됨</td></tr>
                                <tr className="border-t border-border"><td className="px-3 py-2 font-mono text-[12px]">dailyMaxParticipation</td><td className="px-3 py-2">integer</td><td className="px-3 py-2">유저당 일일 최대 참여 횟수</td></tr>
                                <tr className="border-t border-border"><td className="px-3 py-2 font-mono text-[12px]">rejoinLimitDays</td><td className="px-3 py-2">integer</td><td className="px-3 py-2">동일 allocation 재참여 대기일</td></tr>
                                <tr className="border-t border-border"><td className="px-3 py-2 font-mono text-[12px]">startDate / endDate</td><td className="px-3 py-2">string | null</td><td className="px-3 py-2">실행 기간. null = 제한 없음</td></tr>
                                <tr className="border-t border-border"><td className="px-3 py-2 font-mono text-[12px]">fields</td><td className="px-3 py-2">object</td><td className="px-3 py-2">동적 필드 (keyword, landing_url 등)</td></tr>
                            </tbody>
                        </table>
                    </div>
                </Section>

                <Section id="participations" title="4. 참여 보고">
                    <div className="rounded-lg border border-border bg-background p-3">
                        <p className="font-mono text-[13px]">
                            <span className="mr-2 rounded bg-primary/20 px-2 py-0.5 text-[11px] font-bold text-primary">POST</span>
                            /api/v1/media/{code}/participations
                        </p>
                    </div>
                    <p className="font-semibold">요청 예시</p>
                    <Code>{participationCurl}</Code>
                    <p className="font-semibold">응답 예시 (201)</p>
                    <Code>{participationResponse}</Code>
                    <div className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-[13px]">
                        <p className="font-semibold text-primary">멱등성(idempotency) 권장</p>
                        <p className="mt-1 text-foreground">
                            <code className="rounded bg-white px-1">externalTransactionId</code> 에 매체 내부 거래번호를 그대로 넣으세요.
                            네트워크 타임아웃 시 동일 값으로 재전송하면 <code className="rounded bg-white px-1">409 DUPLICATE_TX</code> 가 떨어지는데, 이는 &ldquo;이미 처리됨 = 성공&rdquo; 으로 처리하면 됩니다.
                        </p>
                    </div>
                </Section>

                <Section id="errors" title="5. 에러 코드">
                    <div className="overflow-x-auto rounded-lg border border-border">
                        <table className="w-full min-w-[600px] text-[13px]">
                            <thead className="bg-background-secondary text-left text-[12px] text-muted">
                                <tr>
                                    <th className="px-3 py-2 font-medium">HTTP</th>
                                    <th className="px-3 py-2 font-medium">code</th>
                                    <th className="px-3 py-2 font-medium">설명</th>
                                </tr>
                            </thead>
                            <tbody>
                                <ErrorRow status="401" code="MISSING_API_KEY" desc="X-API-KEY 헤더 누락" />
                                <ErrorRow status="401" code="INVALID_API_KEY" desc="code/apiKey 불일치" />
                                <ErrorRow status="403" code="MEDIA_INACTIVE" desc="매체 상태가 active 가 아님" />
                                <ErrorRow status="400" code="VALIDATION" desc="요청 스키마 검증 실패" />
                                <ErrorRow status="400" code="ALLOCATION_INACTIVE" desc="비활성 할당에 참여 시도" />
                                <ErrorRow status="404" code="ALLOCATION_NOT_FOUND" desc="존재하지 않는 allocationId" />
                                <ErrorRow status="409" code="DUPLICATE_TX" desc="externalTransactionId 중복 — 멱등 성공으로 간주 가능" />
                                <ErrorRow status="409" code="ALLOCATION_EXHAUSTED" desc="잔여 수량 0" />
                                <ErrorRow status="429" code="LIMIT_EXCEEDED" desc="레이트 리미트 초과" />
                                <ErrorRow status="500" code="INTERNAL_ERROR" desc="서버 내부 오류 — 지수 백오프 재시도" />
                            </tbody>
                        </table>
                    </div>
                </Section>

                <Section id="best-practices" title="6. 연동 Best Practices">
                    <ul className="list-disc space-y-2 pl-5">
                        <li><b>폴링 주기</b> — `/missions` 는 30초 이상 간격 권장, 빈 응답도 정상.</li>
                        <li><b>멱등성</b> — 매 참여마다 유니크한 <code>externalTransactionId</code> 필수.</li>
                        <li><b>재시도</b> — 5xx/네트워크 에러는 지수 백오프(1s→2s→4s→8s, 최대 5회). 4xx 는 재시도 금지.</li>
                        <li><b>로그</b> — 요청/응답 본문 + X-Request-Id 헤더를 보관. 정산 불일치 시 빠른 조회 가능.</li>
                        <li><b>TLS</b> — TLS 1.2 이상 필수.</li>
                    </ul>
                </Section>

                <Section id="support" title="7. 문의">
                    <p>
                        기술 이슈는 응답 헤더의 <code className="rounded bg-background-secondary px-1.5 py-0.5 text-[12px]">X-Request-Id</code> 와 요청/응답 본문을 담아 담당자에게 전달해 주세요.
                        키 재발급·IP 화이트리스트·단가 협의는 담당자 이메일로 가능합니다.
                    </p>
                </Section>
            </div>

            {/* 우측 목차 (lg 이상) */}
            <nav className="hidden lg:block">
                <div className="sticky top-20 rounded-lg border border-border bg-background p-3 text-[13px]">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">목차</p>
                    <ul className="space-y-1.5">
                        <li><a href="#credential" className="text-foreground-secondary hover:text-primary">1. 자격증명</a></li>
                        <li><a href="#overview" className="text-foreground-secondary hover:text-primary">2. 연동 개요</a></li>
                        <li><a href="#missions" className="text-foreground-secondary hover:text-primary">3. 미션 리스트</a></li>
                        <li><a href="#participations" className="text-foreground-secondary hover:text-primary">4. 참여 보고</a></li>
                        <li><a href="#errors" className="text-foreground-secondary hover:text-primary">5. 에러 코드</a></li>
                        <li><a href="#best-practices" className="text-foreground-secondary hover:text-primary">6. Best Practices</a></li>
                        <li><a href="#support" className="text-foreground-secondary hover:text-primary">7. 문의</a></li>
                    </ul>
                </div>
            </nav>
        </div>
    );
}
