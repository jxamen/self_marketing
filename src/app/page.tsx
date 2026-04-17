import { redirect } from "next/navigation";

// 미들웨어에서 도메인별 리다이렉트 처리.
// 이 페이지는 미들웨어를 거치지 않는 예외 케이스용 fallback.
export default function RootPage() {
    redirect("/dashboard");
}
