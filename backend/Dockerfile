# syntax=docker/dockerfile:1
FROM node:22-alpine

# Prisma 엔진/OpenSSL 및 헬스체크용 wget
RUN apk add --no-cache openssl wget

WORKDIR /app

# 의존성 설치 (prisma CLI는 dependencies에 포함)
COPY package.json ./
RUN npm install --no-audit --no-fund

# Prisma 스키마/시드 + 클라이언트 생성
COPY prisma ./prisma
RUN npx prisma generate

# 소스 빌드 (tsc + 시드 JSON 복사)
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# 컨테이너 시작 스크립트
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh && mkdir -p /app/uploads

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

CMD ["sh", "./docker-entrypoint.sh"]
