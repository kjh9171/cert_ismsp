import { useState, type FormEvent } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { ShieldCheck, Mail, Lock, Loader2, AlertTriangle, KeyRound, ArrowRight } from "lucide-react";
import { useAuth } from "../auth";

const DEMO_EMAIL = "admin@certlab.work";
const DEMO_PASSWORD = "ChangeMe!2027#";
// 프로덕션 빌드(공개 도메인)에서는 기본 계정/비밀번호를 미리 채우거나 노출하지 않는다.
const SHOW_DEMO_HINT = import.meta.env.DEV;

export default function Login() {
  const { user, loading, login } = useAuth();
  const [params] = useSearchParams();
  const expired = params.get("expired") === "1";
  const rawNext = params.get("next") || "/";
  // 오픈 리다이렉트 방지: 단일 슬래시로 시작하는 내부 경로만 허용
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  const [email, setEmail] = useState(SHOW_DEMO_HINT ? DEMO_EMAIL : "");
  const [password, setPassword] = useState(SHOW_DEMO_HINT ? DEMO_PASSWORD : "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <Loader2 className="animate-spin text-brand-600" size={32} />
      </div>
    );
  }
  if (user) return <Navigate to={next} replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim().toLowerCase(), password);
      window.location.assign(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "로그인에 실패했습니다.");
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-900 p-4">
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, #3B82F6 0, transparent 42%), radial-gradient(circle at 82% 78%, #2563EB 0, transparent 45%)",
        }}
      />
      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-pop lg:grid-cols-2">
        {/* 브랜드 패널 */}
        <div className="relative hidden flex-col justify-between bg-navy-800 p-10 text-white lg:flex">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600">
              <ShieldCheck size={24} />
            </span>
            <div>
              <div className="text-xl font-black tracking-tight">CertLab</div>
              <div className="text-[11px] font-semibold text-navy-100/80">
                구독형 vCISO 통합 인증 관리
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <h1 className="text-[28px] font-black leading-snug">
              ISMS-P · ISO 27001
              <br />
              인증 여정의 모든 것을
              <br />
              한 화면에서.
            </h1>
            <ul className="space-y-2.5 text-[13.5px] font-medium text-navy-100/90">
              {[
                "16주 표준 WBS · 동적 간트 차트",
                "ISMS-P 101개 통제항목 운영명세서(SoA)",
                "붙임1 인증신청서 자동 생성 · 인증특례 반영",
                "제출서류 체크리스트 · 보안 문서함",
                "테넌트 격리 · 감사 로그 · 역할 기반 접근통제",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-white/5 p-4 text-[11.5px] leading-relaxed text-navy-100/75 ring-1 ring-white/10">
            DB와 Backend는 프론트엔드 내부 네트워크에서만 통신하고 외부 포트로 노출되지 않으며,
            주요 변경 이력은 감사 로그에 기록됩니다.
          </div>
        </div>

        {/* 로그인 폼 */}
        <div className="p-7 sm:p-10">
          <div className="mb-7 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600">
              <ShieldCheck size={22} className="text-white" />
            </span>
            <div className="text-lg font-black text-navy-900">CertLab</div>
          </div>

          <h2 className="text-2xl font-black tracking-tight text-navy-900">로그인</h2>
          <p className="mt-1.5 text-[13px] text-slate-500">
            CertLab vCISO 플랫폼 계정으로 접속합니다.
          </p>

          {expired && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-800">
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              세션이 만료되었습니다. 다시 로그인해 주세요.
            </div>
          )}
          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700">
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="label">
                이메일
              </label>
              <div className="relative">
                <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  className="input pl-9"
                  placeholder="admin@certlab.work"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="label">
                비밀번호
              </label>
              <div className="relative">
                <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  className="input pl-9"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn-primary w-full py-2.5 text-[15px]" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  로그인 중…
                </>
              ) : (
                <>
                  로그인
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          {SHOW_DEMO_HINT && (
            <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-slate-500">
                <KeyRound size={13} />
                개발용 기본 시드 계정
              </div>
              <div className="mt-2 space-y-1 text-[12.5px]">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">이메일</span>
                  <code className="font-bold text-navy-800">{DEMO_EMAIL}</code>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">비밀번호</span>
                  <code className="font-bold text-navy-800">{DEMO_PASSWORD}</code>
                </div>
              </div>
              <p className="mt-2 text-[10.5px] leading-relaxed text-slate-400">
                `.env`의 SEED_ADMIN_* 값으로 변경할 수 있으며, 최초 DB 볼륨 생성 시에만
                적용됩니다. (프로덕션 빌드에서는 표시되지 않음)
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
