# CertLab — 구독형 vCISO 기반 ISMS-P · ISO/IEC 27001 통합 인증 관리 플랫폼

로컬 macOS + Docker Compose에서 **프론트엔드(React 19) · 백엔드(Node.js 22 / Express / Prisma) · PostgreSQL 16**가
한 번에 기동되는 풀스택 인증 관리 플랫폼입니다.

- **M1** 인증/JWT(HttpOnly 쿠키) + 3역할 + 테넌트 격리(`tenant_id` 강제)
- **M2** 경영진 대시보드(WBS·SoA·체크리스트·문서함 KPI + 감사 로그 타임라인)
- **M3** 16주 표준 WBS + 동적 간트 차트(인라인 편집·CSV UTF-8 BOM 내보내기)
- **M4** 붙임1 인증신청서 자동 생성/인쇄, 단일/다수인증 분할 계산기, 인증특례 문구 자동 삽입, 제출서류 체크리스트
- **M5** ISMS-P **101개** 통제항목 운영명세서(SoA) — 관리체계 16 · 보호대책 64 · 개인정보 21, 필터/검색/인라인 저장/CSV
- **M6** 보안 문서함(5분류, 버전·검토일, 화이트리스트 업로드/다운로드, UUID 저장)

> 101개 통제항목과 16개 WBS는 `docs/`에 있는 실제 「ISMS-P 운영명세서 양식 v2.3」과
> 「CertLab WBS 일정표」에서 추출해 시드로 적재했습니다(공식 인증기준과 코드·명칭 대조 검증 완료).

---

## 1. 프로젝트 구조

```
cert_ismsp/
├── docker-compose.yml          # db / backend / frontend 3서비스, 내부 브리지 네트워크
├── .env.example                # 환경변수 템플릿(비밀번호·JWT·시드 계정)
├── .env                        # 실제 로컬 값(자동 생성 가능, Git 미추적)
├── README.md
├── docs/                       # 원본 양식/일정표(참고 자료, 컨테이너에 미포함)
│
├── backend/
│   ├── Dockerfile              # node:22-alpine + openssl, 빌드 후 엔트리포인트 실행
│   ├── docker-entrypoint.sh    # prisma db push → seed → server (자동 마이그레이션/시드)
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   ├── schema.prisma       # Tenant~AuditLog 8개 모델 + Enum, 테넌트 복합 유니크
│   │   ├── seed.ts             # 테넌트/관리자/신청서 + WBS16 + SoA101 + 체크리스트
│   │   └── data/
│   │       ├── wbs_tasks.json      # docs WBS xlsx에서 추출한 16개 작업
│   │       └── soa_controls.json   # docs 운영명세서에서 추출한 101개 항목(상세내용 포함)
│   └── src/
│       ├── server.ts           # HTTP 서버 + Graceful shutdown
│       ├── app.ts              # Express 앱(보안헤더/CORS/쿠키/라우트/에러핸들러)
│       ├── config.ts           # 환경변수 + 업로드 확장자 화이트리스트
│       ├── types (middleware)
│       ├── middleware/
│       │   ├── auth.ts         # JWT 검증 + DB 재조회 + AUDITOR 쓰기 차단
│       │   └── validate.ts     # Zod 검증
│       ├── lib/
│       │   ├── prisma.ts  auth.ts  audit.ts  csv.ts
│       │   ├── upload.ts       # multer: UUID 파일명·확장자 화이트리스트·용량 제한
│       │   ├── schedule.ts      # 시작일/주차/기간 → 종료주차·시작/종료일 계산
│       │   ├── date.ts  http.ts
│       └── routes/
│           ├── auth.routes.ts
│           ├── dashboard.routes.ts
│           ├── wbs.routes.ts
│           ├── application.routes.ts
│           ├── checklist.routes.ts
│           ├── soa.routes.ts
│           └── document.routes.ts
│
└── frontend/
    ├── Dockerfile              # 빌드 → nginx:1.27-alpine 정적 서빙
    ├── nginx.conf              # SPA fallback + /api → backend:4000 프록시 + 25MB
    ├── package.json  vite.config.ts  tailwind.config.js  postcss.config.js
    ├── index.html
    └── src/
        ├── main.tsx  App.tsx   # 라우터 + RequireAuth
        ├── auth.tsx            # AuthProvider(/auth/me, login, logout)
        ├── types.ts
        ├── index.css           # Tailwind + 인쇄 스타일(.print-area) + 간트 스타일
        ├── lib/ (api.ts, format.ts)
        ├── components/ (Layout, Modal, Toast, ui)
        └── pages/ (Login, Dashboard, Wbs, Application, Soa, Documents)
```

---

## 2. 빠른 시작 (Docker)

```bash
cd cert_ismsp

# 1) 환경변수 준비 (이미 .env가 있다면 생략)
cp .env.example .env
#    → POSTGRES_PASSWORD, JWT_SECRET을 강력한 값으로 교체하는 것을 권장
#      JWT_SECRET 생성: openssl rand -hex 32

# 2) 빌드 + 기동 (최초 1회, 이미지 빌드 포함 수 분 소요)
docker compose up -d --build

# 3) 상태 확인
docker compose ps
docker compose logs -f backend
```

컨테이너가 뜨면 엔트리포인트가 자동으로 아래를 수행합니다.

1. `prisma db push` — 스키마를 PostgreSQL에 반영
2. `node dist/prisma/seed.js` — 기본 데이터 시드(**멱등**: 기존 행/사용자 편집을 덮어쓰지 않음)
3. API 서버 기동

### 접속 정보

| 항목 | 값 |
|---|---|
| **프론트엔드(로컬)** | http://localhost:3000 |
| **공개 도메인** | **https://vciso.certlab.work** (Cloudflare Tunnel → localhost:3000) |
| Backend API | 컨테이너 내부 `http://backend:4000` (호스트 미노출) |
| DB | 컨테이너 내부 `db:5432` (호스트 미노출) |
| 초기 시드 계정 | `admin@certlab.work` / `ChangeMe!2027#` (`.env.example` 기준) |

> ⚠️ 공개 도메인 배포를 위해 운영 관리자 비밀번호는 랜덤 값으로 교체되어 **현재 값은 `.env`의
> `SEED_ADMIN_PASSWORD`에만 저장**되어 있습니다(DB에도 반영). 시드 계정은 **최초 DB 볼륨 생성 시에만**
> 생성되므로, 비밀번호를 잊은 경우 README 9.4 절로 DB를 직접 교체하세요.

---

## 3. 설치·기동 검증

### 3.1 헬스체크

```bash
# 프론트엔드
curl -I http://localhost:3000

# API 헬스(nginx 프록시 경유)
curl -s http://localhost:3000/api/v1/health
# {"status":"ok","service":"certlab-ismsp-backend", ...}

# Backend 컨테이너 직접 확인(도커 네트워크 내부)
docker compose exec backend wget -qO- http://127.0.0.1:4000/api/v1/health
```

### 3.2 로그인 API 및 인증 쿠키 확인

```bash
curl -i -c /tmp/certlab.cookies -X POST http://localhost:3000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@certlab.work","password":"ChangeMe!2027#"}'

# 쿠키로 인증 API 호출
curl -s -b /tmp/certlab.cookies http://localhost:3000/api/v1/dashboard/summary | jq '.wbs, .soa.total, .checklist'
```

### 3.3 DB 시드 건수 확인

```bash
docker compose exec db psql -U certlab -d certlab_ismsp -c \
"select (select count(*) from wbs_tasks) as wbs,
        (select count(*) from soa_controls) as soa,
        (select count(*) from submission_checklists) as checklist,
        (select count(*) from users) as users;"
#  wbs | soa | checklist | users
# -----+-----+-----------+------
#   16 | 101 |        11 |     1
```

### 3.4 화면 검증 시나리오

1. http://localhost:3000 접속 → 로그인(폼에 기본 계정 자동 입력됨)
2. **대시보드**: WBS 34% 내외, SoA 101개(Y/N/NA), 체크리스트·문서함 KPI, 감사 로그 확인
3. **WBS 일정표**: 시작일/주차/기간/상태/진행률 변경 → 간트 막대·종료일 즉시 반영, CSV 다운로드
4. **인증신청·체크리스트**: 다수인증 전환 → 분할 계산기, 인증특례 토글 → 미리보기 문구 삽입, **인쇄/PDF**
5. **운영명세서**: 상태 Y/N/NA 클릭 즉시 저장, 행 편집 모달에서 운영현황·관련문서·증적 입력, CSV 내보내기
6. **문서함**: PDF/DOCX/XLSX/HWP/PNG/JPG 업로드(20MB 이하) → 다운로드/삭제

---

## 4. REST API 요약 (Prefix `/api/v1`)

| 모듈 | 엔드포인트 |
|---|---|
| Auth | `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` |
| Dashboard | `GET /dashboard/summary` |
| WBS | `GET /wbs` · `PATCH /wbs/params` · `POST /wbs` · `PATCH /wbs/:id` · `DELETE /wbs/:id` · `GET /wbs/export/csv` |
| 신청서 | `GET /application` · `PUT /application` |
| 체크리스트 | `GET /checklist` · `PATCH /checklist/:id` |
| SoA | `GET /soa?domain=&scope=&status=&q=` · `PATCH /soa/:id` · `GET /soa/export/csv` |
| 문서 | `GET /documents?category=&q=` · `POST /documents`(multipart) · `GET /documents/:id/download` · `DELETE /documents/:id` |

- 모든 변경 API는 Zod 입력 검증 후 `AuditLog`를 기록합니다.
- CSV는 UTF-8 BOM + CRLF로 출력되어 Excel에서 한글이 깨지지 않습니다.

---

## 5. 보안 설계 (OWASP Top 10 / 멀티테넌시)

- **테넌트 격리**: 모든 조회/수정/삭제에 `tenant_id` 조건을 강제하고, 복합 유니크
  (`@@unique([tenantId, controlCode])`, `@@unique([tenantId, code])`)로 교차 테넌트 접근·IDOR 차단.
  체크리스트-문서 연결 시에도 문서 소속 테넌트를 재검증합니다.
- **인증**: JWT는 HttpOnly + SameSite=Strict 쿠키로 전달(JS 접근 불가). `Authorization: Bearer`도 지원.
  비밀번호는 bcrypt cost 12 해시. 로그인 실패 메시지·감사 로그로 계정 열거/무차별 대입에 대응.
- **인가**: `SUPER_ADMIN / TENANT_ADMIN / AUDITOR` 역할 기반. `AUDITOR`는 모든 변경 API에서 403.
- **업로드**: 확장자 화이트리스트(`.pdf .docx .xlsx .hwp .png .jpg .jpeg`), 20MB 제한,
  `path.basename` + UUID 파일명 저장, 다운로드 시 `Content-Disposition: attachment`,
  저장 경로가 업로드 디렉터리 내부인지 재검증(경로 탐색 방지).
- **인프라 격리**: DB(5432)·Backend(4000)는 `expose`만 사용하고 호스트에 포트를 열지 않으며,
  Frontend만 `127.0.0.1:3000:80`으로 바인딩됩니다.
- **기본 헤더**: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`,
  `Permissions-Policy` 설정. CORS는 환경변수 Origin만 허용(쿠키 자격 증명).
- **시크릿**: DB 비밀번호·JWT 시크릿은 `.env`(Git 미추적)와 Compose 변수로 주입되고,
  값이 없으면 Compose가 기동을 중단합니다(Fail-Closed).

> 운영 환경(HTTPS/터널)에서는 `.env`의 `COOKIE_SECURE=true`로 설정하세요.

---

## 6. 자주 쓰는 운영 명령

```bash
# 로그 확인
docker compose logs -f backend
docker compose logs -f frontend

# 재빌드(소스 변경 후)
docker compose up -d --build

# Backend만 재시작
docker compose restart backend

# 시드 재실행(멱등, 기존 데이터 유지)
docker compose exec backend node dist/prisma/seed.js

# DB 포함 전체 초기화(모든 데이터 삭제 후 재시드)  ※ 파괴적
docker compose down -v
docker compose up -d --build

# 업로드 파일 볼륨 확인
docker volume inspect cert_ismsp_uploads_data
```

### 로컬 개발 모드(선택)

```bash
# Backend (host에서 DB 접근이 필요하면 docker compose의 db 포트를 임시로 노출하거나,
# 별도 PostgreSQL을 사용하고 DATABASE_URL을 backend/.env에 설정)
cd backend
npm install
npx prisma generate
npx prisma db push
npm run dev          # http://localhost:4000

# Frontend
cd frontend
npm install
npm run dev          # http://localhost:5173 (/api → localhost:4000 프록시)
```

---

## 7. 문제 해결

| 증상 | 조치 |
|---|---|
| `JWT_SECRET is required` / `POSTGRES_PASSWORD is required` | 프로젝트 루트에 `.env`가 있는지 확인(`.env.example` 복사) |
| Backend가 DB 연결 재시도 후 종료 | `docker compose logs db`로 health 확인 후 `docker compose restart backend` |
| 로그인 후 401 반복 | `.env`의 `JWT_SECRET`을 바꾼 경우 기존 쿠키 삭제 후 재로그인 |
| 업로드가 413/실패 | Nginx `client_max_body_size 25m`, Backend `MAX_UPLOAD_MB=20` 확인 |
| CSV가 Excel에서 깨짐 | CSV가 UTF-8 BOM으로 생성되는지 확인(직접 저장 시 인코딩 UTF-8) |
| 시드 계정 비밀번호를 변경했는데 반영 안 됨 | 시드는 최초 생성만 수행. DB 볼륨 삭제 후 재기동하거나 앱에서 비밀번호 변경 |
| 3000 포트 충돌 | `docker-compose.yml`의 프론트 포트를 `127.0.0.1:3001:80` 등으로 변경 |

---

## 8. 데이터 출처 및 라이선스

- WBS 16개: `docs/CertLab_vCISO_ISMS-P_ISO27001_WBS_일정표.xlsx`
- SoA 101개: `docs/[별첨] 정보보호 및 개인정보보호 관리체계 운영명세서 양식_v2.3.xlsx`의 `ISMS-P` 시트
- 인증기준 명칭은 「정보보호 및 개인정보보호 관리체계 인증 등에 관한 고시」 별표 기준과 대조했습니다.
- 본 프로젝트는 사내/데모용 구현이며, 실제 심사 대응 시 최신 고시·인증기관 요구사항을 다시 확인하세요.

---

## 9. 공개 도메인(HTTPS / Cloudflare Tunnel) 운영

`https://vciso.certlab.work` 도메인이 Cloudflare Tunnel로 연결된 환경을 기준으로 앱 측 후속 설정이 반영되어 있습니다.

### 9.1 현재 트래픽 경로

```
브라우저(HTTPS) → Cloudflare Edge → cloudflared(host, token 방식)
              → http://localhost:3000 (frontend nginx 컨테이너)
              → http://backend:4000 (내부 브리지) → PostgreSQL
```

- Cloudflare Tunnel의 Public Hostname 서비스 주소는 `http://localhost:3000`(프론트 nginx)이어야 합니다.
- DB/Backend는 여전히 호스트에 포트가 노출되지 않습니다.

### 9.2 도메인 대응으로 변경된 설정

| 항목 | 내용 |
|---|---|
| CORS | `.env`의 `CORS_ORIGIN`에 `https://vciso.certlab.work` 포함(콤마로 로컬 주소 병행) |
| 인증 쿠키 | `X-Forwarded-Proto: https` 요청에서는 자동으로 `Secure` 쿠키 발급. 로컬 HTTP는 Secure 미적용 |
| nginx | Cloudflare가 보낸 `X-Forwarded-Proto`를 보존(없으면 `$scheme` 폴백), HSTS·`X-Content-Type-Options`·`Referrer-Policy`·`X-Frame-Options` 헤더 추가 |
| 레이트 리미트 | 로그인 IP+계정 기준 10분 12회, 전체 API IP 기준 10분 600회(인메모리, 단일 컨테이너) |
| 실제 방문자 IP | `CF-Connecting-IP` 우선 사용 |

> 도메인을 추가/변경하면 `.env`의 `CORS_ORIGIN`을 수정하고 `docker compose up -d`로 backend를 재생성하세요.

### 9.3 공개 도메인 최초 점검

```bash
curl -sS https://vciso.certlab.work/api/v1/health

# 로그인 응답에 Set-Cookie ... Secure 가 포함되는지 확인
curl -sS -i -X POST https://vciso.certlab.work/api/v1/auth/login \
  -H 'Origin: https://vciso.certlab.work' -H 'Content-Type: application/json' \
  -d '{"email":"admin@certlab.work","password":"<현재비밀번호>"}' | grep -i 'set-cookie'
```

### 9.4 ⚠️ 관리자 비밀번호 즉시 변경(공개 도메인)

공개 도메인에서는 `.env.example`/문서에 공개된 기본 비밀번호를 그대로 사용하면 안 됩니다.
현재 버전에 비밀번호 변경 UI가 없으므로 아래 명령으로 교체합니다(`<NEW_PASSWORD>`를 강력한 값으로 변경).

```bash
cd ~/Downloads/cert_ismsp
NEWPW='<NEW_PASSWORD>'

# 컨테이너 내부에서 bcrypt 해시 생성
HASH=$(docker compose exec -T backend node -e \
  "require('bcryptjs').hash(process.argv[1],12).then(h=>process.stdout.write(h))" "$NEWPW")

# DB 비밀번호 교체
docker compose exec -T db psql -U certlab -d certlab_ismsp -v h="$HASH" <<'SQL'
UPDATE users SET password_hash = :'h' WHERE email = 'admin@certlab.work';
SQL

# 향후 볼륨 재생성 시에도 새 비밀번호로 시드되도록 .env 갱신
# SEED_ADMIN_PASSWORD=<NEW_PASSWORD> 로 수정
```

비밀번호 분실 시에는 위 절차를 다시 실행하면 됩니다(기존 데이터 유지).
