# Сборка сайта и раздача готовых файлов через nginx (используется в docker-compose.prod.yml бэкенда)
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# Адрес API и ключ карт «вшиваются» в сборку
ARG VITE_API_URL=/api/v1
ARG VITE_YANDEX_MAPS_API_KEY=
ARG VITE_VKID_APP_ID=
ENV VITE_API_URL=$VITE_API_URL \
    VITE_YANDEX_MAPS_API_KEY=$VITE_YANDEX_MAPS_API_KEY \
    VITE_VKID_APP_ID=$VITE_VKID_APP_ID
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
