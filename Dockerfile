# Image aplikasi untuk VPS. Dipakai oleh docker-compose.yml.
FROM node:22-bookworm
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci --no-audit --no-fund
COPY . .
RUN npx prisma generate && npm run build
ENV NODE_ENV=production
EXPOSE 3000
# Migrasi database dijalankan setiap kali aplikasi menyala; aman diulang.
CMD ["sh", "-c", "npx prisma migrate deploy && exec npx next start -p 3000"]
