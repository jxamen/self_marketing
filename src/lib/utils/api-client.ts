/**
 * 인증 토큰을 자동으로 포함하는 API 클라이언트
 * 브라우저(클라이언트 컴포넌트)에서만 사용
 */

export async function apiFetch(
    input: string | URL,
    init?: RequestInit,
): Promise<Response> {
    const headers = new Headers(init?.headers);

    // localStorage에서 accessToken 읽기
    const token = typeof window !== "undefined"
        ? localStorage.getItem("accessToken")
        : null;

    if (token && !headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    if (!headers.has("Content-Type") && init?.body && !(init.body instanceof FormData)) {
        headers.set("Content-Type", "application/json");
    }

    const res = await fetch(input, { ...init, headers });

    // 401이면 해당 포탈 로그인으로 리다이렉트 (returnTo 쿼리로 복귀 경로 전달)
    if (res.status === 401 && typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        const path = window.location.pathname;
        const returnTo = encodeURIComponent(path + window.location.search);

        let loginPath = "/login";
        if (path.startsWith("/distributor")) loginPath = "/distributor/login";
        else if (path.startsWith("/reviewer")) loginPath = "/reviewer/login";
        else if (path.startsWith("/client")) loginPath = "/distributor/login";
        else if (path.startsWith("/media-portal")) loginPath = "/media-portal/login";

        // 이미 로그인 페이지면 리다이렉트 루프 방지
        if (!path.endsWith("/login")) {
            window.location.href = `${loginPath}?returnTo=${returnTo}`;
        }
    }

    return res;
}
