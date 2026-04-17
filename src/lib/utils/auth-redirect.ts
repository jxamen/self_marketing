/**
 * 로그인 페이지 경로에 returnTo 쿼리를 붙여 반환.
 * 로그인 성공 후 원래 페이지로 복귀할 수 있도록 현재 path+search 를 보존.
 * 이미 로그인 페이지에 있거나 SSR 환경이면 원본 경로를 반환.
 */
export function loginRedirectPath(loginPath: string): string {
    if (typeof window === "undefined") return loginPath;
    const current = window.location.pathname + window.location.search;
    if (current === loginPath || current.endsWith("/login")) return loginPath;
    return `${loginPath}?returnTo=${encodeURIComponent(current)}`;
}
