# API do TechDiagnose. Contexto de build = raiz do monorepo (ver docker-compose.yml).
# Imagem completa (não "slim"): inclui as ferramentas de compilação que o bcrypt usa se não houver binário pronto.
FROM node:20-bookworm

WORKDIR /app

# Só os package.json primeiro: a camada de dependências é reaproveitada enquanto elas não mudarem.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm ci --workspace apps/api

COPY apps/api apps/api
RUN npx prisma generate --schema apps/api/prisma/schema.prisma

WORKDIR /app/apps/api
ENV NODE_ENV=production
EXPOSE 3000

# Aplica as migrations, cria os usuários de demonstração (se SEED_ON_START=true) e sobe a API.
CMD ["sh", "-c", "npx prisma migrate deploy && if [ \"$SEED_ON_START\" = \"true\" ]; then npx prisma db seed; fi && node src/server.js"]
