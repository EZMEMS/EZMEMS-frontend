FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY cfg ./cfg
COPY public ./public
COPY resources ./resources
COPY src ./src
COPY index.html tsconfig.json vite.config.ts ./
ARG BUILD_PROFILE=build_onprem
ARG APP_BRAND=default
ARG ROOT_PLACE_NAME=Root
RUN case "$BUILD_PROFILE" in build_onprem|build_onprem_abs) ;; *) exit 1 ;; esac && \
    npm run build -- --mode "$BUILD_PROFILE"

FROM nginx:alpine
COPY --from=build /app/dist/ /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
