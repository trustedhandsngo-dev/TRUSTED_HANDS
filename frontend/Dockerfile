# Website image: builds the React application and serves it with nginx, which also forwards
# /api, /sitemap.xml and /robots.txt to the API so that everything shares one origin.
ARG NODE_IMAGE=node:22-bookworm-slim
ARG NGINX_IMAGE=nginx:stable-alpine

FROM ${NODE_IMAGE} AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
# Public values only: they are written into the files every visitor downloads.
ARG VITE_API_URL=/api/v1
ARG VITE_SITE_URL=http://localhost:8080
ENV VITE_API_URL=${VITE_API_URL} VITE_SITE_URL=${VITE_SITE_URL}
RUN npm run build

FROM ${NGINX_IMAGE} AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY security-headers.conf /etc/nginx/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["sh", "-c", "wget -q -O /dev/null http://127.0.0.1/ || curl -fsS -o /dev/null http://127.0.0.1/"]
