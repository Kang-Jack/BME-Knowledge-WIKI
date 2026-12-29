# Build context = project root:
#   docker build -f frontend/Dockerfile .
FROM node:22-alpine AS build
WORKDIR /web
ARG NPM_REGISTRY=https://registry.npmmirror.com
COPY frontend/package.json ./
RUN npm install --no-audit --no-fund --registry=${NPM_REGISTRY}
COPY frontend/ ./
ARG VITE_API_BASE_URL=
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

FROM nginx:1.27-alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /web/dist /usr/share/nginx/html
EXPOSE 80
