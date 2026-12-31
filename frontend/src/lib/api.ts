import axios from "axios";

export const api = axios.create({
  baseURL: "/api/v1",
  withCredentials: true,
  timeout: 30_000,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const message =
      error?.response?.data?.error?.message ||
      error?.message ||
      "요청 처리 중 오류가 발생했습니다.";

    // 세션 만료 시 로그인으로.
    // /auth/me(최초 세션 확인)과 /auth/login(자격 증명 오류)은
    // AuthProvider/Login 화면이 직접 처리하므로 강제 리다이렉트하지 않는다.
    const requestUrl: string = error?.config?.url ?? "";
    const isAuthRequest = requestUrl.includes("/auth/me") || requestUrl.includes("/auth/login");
    if (status === 401 && typeof window !== "undefined" && !isAuthRequest) {
      const path = window.location.pathname;
      if (!path.startsWith("/login")) {
        const next = encodeURIComponent(path + window.location.search);
        window.location.assign(`/login?expired=1&next=${next}`);
      }
    }
    return Promise.reject(new Error(message));
  },
);

/** 쿠키 인증 기반 파일 다운로드/CSV 링크 */
export function apiUrl(path: string): string {
  return `/api/v1${path}`;
}

export function getErrorMessage(e: unknown, fallback = "요청 처리 중 오류가 발생했습니다."): string {
  if (e instanceof Error && e.message) return e.message;
  if (typeof e === "string") return e;
  return fallback;
}
