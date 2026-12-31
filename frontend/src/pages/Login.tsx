import { useState, type FormEvent } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import {
  ShieldCheck,
  Mail,
  Lock,
  Loader2,
  AlertTriangle,
  KeyRound,
  ArrowRight,
  LockKeyhole,
  Building2,
  ScrollText,
  LineChart,
} from "lucide-react";
import { useAuth } from "../auth";

const DEMO_EMAIL = "admin@certlab.work";
const DEMO_PASSWORD = "ChangeMe!2027#";
// 프로덕션 빌드(공개 도메인)에서는 기본 계정/비밀번호를 미리 채우거나 노출하지 않는다.
const SHOW_DEMO_HINT = import.meta.env.DEV;

const TRUST_POINTS = [
  { icon: Building2, text: "테넌트 단위 데이터 격리 · IDOR 차단" },
  { icon: ScrollText, text: "모든 변경은 감사 로그에 자동 기록" },
  { icon: LockKeyhole, text: "HttpOnly · SameSite 쿠키 · bcrypt(cost 12)" },
  { icon: LineChart, text: "ISMS-P 101개 통제 · 16주 WBS · 붙임1 자동생성" },
];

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
        <Loader2 className="animate-spin text-brand-600" size={34} />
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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-navy-950 p-4">
      {/* 배경 레이어 */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div
          className="absolute inset-0 opacity-[0.55]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(148,177,216,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(148,177,216,0.07) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            maskImage: "radial-gradient(ellipse 90% 80% at 30% 20%, black, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse 90% 80% at 30% 20%, black, transparent 75%)",
          }}
        />
        <div className="absolute -left-32 -top-32 h-[480px] w-[480px] rounded-full bg-brand-600/25 blur-[120px]" />
        <div className="absolute -bottom-40 -right-24 h-[520px] w-[520px] rounded-full bg-navy-500/30 blur-[130px]" />
      </div>

      <div className="relative grid w-full max-w-[440px] overflow-hidden rounded-[24px] bg-white shadow-pop animate-fade-up sm:max-w-[480px] lg:max-w-[1040px] lg:grid-cols-[1.05fr_1fr]">
        {/* 브랜드 패널 */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-navy-800 via-navy-900 to-navy-950 p-11 text-white lg:flex">
          <div
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                "radial-gradient(circle at 82% 12%, rgba(61,107,240,0.35), transparent 42%), radial-gradient(circle at 8% 92%, rgba(37,99,235,0.22), transparent 46%)",
            }}
          />
          <div className="relative flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-[15px] bg-gradient-to-br from-brand-400 via-brand-600 to-brand-800 shadow-brand-sm">
              <ShieldCheck size={26} strokeWidth={2.3} />
            </span>
            <div>
              <div className="text-[22px] font-black leading-none tracking-[-0.03em]">CertLab</div>
              <div className="mt-1.5 text-[10.5px] font-black uppercase tracking-[0.2em] text-navy-200/70">
                Security Compliance Cloud
              </div>
            </div>
          </div>

          <div className="relative space-y-7 py-10">
            <div>
              <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-[10.5px] font-black uppercase tracking-[0.16em] text-brand-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot" />
                vCISO · ISMS-P · ISO 27001
              </div>
              <h1 className="text-[34px] font-black leading-[1.22] tracking-[-0.035em]">
                인증 심사 여정의
                <br />
                모든 증적을
                <br />
                <span className="bg-gradient-to-r from-brand-300 via-brand-200 to-white bg-clip-text text-transparent">
                  하나의 콘솔에서.
                </span>
              </h1>
              <p className="mt-4 max-w-[400px] text-[13.5px] font-medium leading-relaxed text-navy-100/75">
                16주 WBS 간트, 101개 통제항목 운영명세서, 붙임1 신청서 자동생성, 제출서류와
                증적 문서함까지 — 구독형 vCISO가 설계한 통합 인증 관리 플랫폼.
              </p>
            </div>

            <ul className="space-y-3">
              {TRUST_POINTS.map((p) => {
                const Icon = p.icon;
                return (
                  <li key={p.text} className="flex items-center gap-3 text-[12.5px] font-bold text-navy-100/90">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-white/10 bg-white/[0.07] text-brand-200">
                      <Icon size={15} strokeWidth={2.2} />
                    </span>
                    {p.text}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="relative grid grid-cols-3 gap-3 border-t border-white/10 pt-6">
            {[
              ["101", "ISMS-P 통제항목"],
              ["16주", "표준 WBS"],
              ["6종", "제출 붙임서류"],
            ].map(([v, l]) => (
              <div key={l}>
                <div className="text-[22px] font-black tracking-tight text-white">{v}</div>
                <div className="mt-0.5 text-[10.5px] font-bold text-navy-200/60">{l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 로그인 폼 */}
        <div className="flex flex-col justify-center px-7 py-10 sm:px-12 sm:py-14">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-gradient-to-br from-brand-400 to-brand-700 shadow-brand-sm">
              <ShieldCheck size={23} className="text-white" />
            </span>
            <div>
              <div className="text-[20px] font-black tracking-tight text-navy-950">CertLab</div>
              <div className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">
                Security Compliance
              </div>
            </div>
          </div>

          <div className="mb-7">
            <h2 className="text-[26px] font-black tracking-[-0.03em] text-navy-950">다시 오신 것을 환영합니다</h2>
            <p className="mt-2 text-[13px] font-medium leading-relaxed text-slate-500">
              CertLab vCISO 플랫폼 계정으로 로그인하세요.
            </p>
          </div>

          {expired && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50 px-3.5 py-3 text-[12px] font-bold leading-relaxed text-amber-800 animate-fade-up">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              세션이 만료되었습니다. 보안을 위해 다시 로그인해 주세요.
            </div>
          )}
          {error && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200/90 bg-red-50 px-3.5 py-3 text-[12px] font-bold leading-relaxed text-red-700 animate-fade-up">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-[18px]">
            <div>
              <label htmlFor="email" className="label">
                이메일
              </label>
              <div className="group relative">
                <Mail
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-brand-600"
                />
                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  className="input !py-[11px] pl-10"
                  placeholder="name@company.com"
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
              <div className="group relative">
                <Lock
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-brand-600"
                />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  className="input !py-[11px] pl-10"
                  placeholder="비밀번호를 입력하세요"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary mt-1 w-full !py-[13px] text-[15px]"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  안전하게 로그인 중…
                </>
              ) : (
                <>
                  로그인
                  <ArrowRight size={18} strokeWidth={2.5} />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-center gap-2 text-[10.5px] font-bold text-slate-400">
            <LockKeyhole size={12.5} className="text-emerald-600" />
            모든 세션은 암호화된 쿠키와 감사 로그로 보호됩니다
          </div>

          {SHOW_DEMO_HINT && (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50/90 p-4">
              <div className="flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-[0.14em] text-slate-500">
                <KeyRound size={13} />
                개발용 기본 시드 계정
              </div>
              <div className="mt-2.5 space-y-1.5 text-[12px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-400">이메일</span>
                  <code className="rounded-md bg-white px-2 py-0.5 font-mono text-[11.5px] font-bold text-navy-800 ring-1 ring-slate-200">
                    {DEMO_EMAIL}
                  </code>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-400">비밀번호</span>
                  <code className="rounded-md bg-white px-2 py-0.5 font-mono text-[11.5px] font-bold text-navy-800 ring-1 ring-slate-200">
                    {DEMO_PASSWORD}
                  </code>
                </div>
              </div>
              <p className="mt-2.5 text-[10.5px] font-medium leading-relaxed text-slate-400">
                `.env`의 SEED_ADMIN_* 값으로 변경할 수 있으며, 최초 DB 볼륨 생성 시에만 적용됩니다.
              </p>
            </div>
          )}

          <p className="mt-8 text-center text-[10.5px] font-semibold text-slate-300">
            © 2026 CertLab · ISMS-P · ISO/IEC 27001 Compliance Console
          </p>
        </div>
      </div>
    </div>
  );
}
