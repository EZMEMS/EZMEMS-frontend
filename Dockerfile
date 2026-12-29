FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY docs/averaging-defaults.json ./docs/
COPY cfg ./cfg
COPY public ./public
COPY resources ./resources
COPY src ./src
COPY index.html tsconfig.json vite.config.ts ./
ARG BUILD_PROFILE=build_onprem
ARG APP_BRAND=default
ARG ROOT_PLACE_NAME=Root
ARG CONNECTIVITY_POLL_MS=10000
ARG CONNECTIVITY_OFFLINE_MS=120000
ARG LIVE_TIMELINE_MODE=continuous
ARG LIVE_TIMELINE_DELAY_MS=3000
ARG OPTICAL_PERSISTENCE_MS=180000
ARG ALERT_HIGHLIGHT_MS=15000
RUN case "$BUILD_PROFILE" in build_onprem|build_onprem_abs) ;; *) exit 1 ;; esac && \
    npm run build -- --mode "$BUILD_PROFILE"

FROM nginx:alpine
COPY --from=build /app/dist/ /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
