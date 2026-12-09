FROM node:22-slim
WORKDIR /app/Codigo

COPY ["Fase 2/Codigo/frontend/package*.json", "frontend/"]
RUN cd frontend && npm ci
COPY ["Fase 2/Codigo/frontend/", "frontend/"]
RUN cd frontend && npm run build

COPY ["Fase 2/Codigo/backend/package*.json", "backend/"]
RUN cd backend && npm ci --omit=dev
COPY ["Fase 2/Codigo/backend/", "backend/"]

ENV NODE_ENV=production
WORKDIR /app/Codigo/backend
# Run server.js directly: the npm "prestart" hook would rebuild the frontend.
CMD ["node", "src/server.js"]
