# 네블 (NEBL)

차량용 네뷸라이저 디퓨저 쇼핑몰 — Next.js(App Router) + Prisma(**MySQL**) + TypeScript.

이 폴더는 부분 업로드 소스를 재구성하고, Foundry/Serion 잔재 제거·MySQL 스키마 동기화·로컬 셋업 문서를 반영한 **패치 트리**입니다. 전체 `src/lib`·API·상품/결제 UI는 Desktop/`네블`에 있는 원본을 기준으로 맞춰 주세요.

## 로컬 시작 (MySQL)

1. MySQL에 데이터베이스 생성 (예: `CREATE DATABASE nebl CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`)
2. 의존성·환경변수·스키마 반영:

```bash
npm install
cp .env.example .env.local
# .env.local 에 DATABASE_URL·JWT_SECRET 등 본인 값 입력
npx prisma generate
npx prisma db push
npm run dev
```

3. 브라우저에서 `http://localhost:3000` — 관리자는 `/admin` (최초 비밀번호·시드 절차는 로컬 `src/lib` 기준).

### MySQL 스키마 주의

- `provider = "mysql"`
- `@db.Text` 컬럼에는 `@default(...)` 를 두지 않습니다 (MySQL TEXT/BLOB 기본값 불가). 생성 시 앱 코드에서 `""` 등을 넘기세요.
- 업로드본이 PostgreSQL이거나 TEXT 기본값이 남아 있으면 `prisma/schema.prisma`를 이 패치본으로 교체한 뒤 `db push` 하세요.

## 스크립트

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` | `prisma generate` + Next 빌드 |
| `npm start` | 프로덕션 서버 |
| `npm run db:generate` | Prisma Client 생성 |
| `npm run db:push` | 스키마를 DB에 반영 (로컬) |

## 패치에서 한 일 / 하지 않은 일

**적용:** Serion `foundry-*.js` 제거, NEBL 브랜드 `error`/`not-found`, MySQL 스키마, `.env.example`, README(MySQL), `next.config` 가벼운 보안 헤더.

**미적용(소스·사업 정보 부족):** 사업자·고객센터 실데이터, 결제 웹훅/실키, 게스트 장바구니(스키마·앱 코드 동시 변경 필요), 상품 실사진·샘플 제거, 배포(Dockerfile/CI), 미업로드 `lib`/`api`/회원·카트·체크아웃 페이지.
