FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

# Build context = project root (see docker-compose.yml):
#   docker build -f backend/Dockerfile .
# Knowledge sources are NOT baked in; compose bind-mounts ./resource →
# /srv/resource (read-only), keeping this image ~220 MB and rebuild-free.
WORKDIR /srv

ARG PIP_INDEX_URL=https://mirrors.aliyun.com/pypi/simple

COPY backend/pyproject.toml ./backend/
COPY backend/app ./backend/app
COPY backend/scripts ./backend/scripts
COPY backend/entrypoint.sh /entrypoint.sh

RUN pip install --upgrade pip -i ${PIP_INDEX_URL} \
 && pip install -i ${PIP_INDEX_URL} fastapi "uvicorn[standard]" sqlmodel \
 && chmod +x /entrypoint.sh

EXPOSE 8000
VOLUME ["/srv/backend/data"]
ENTRYPOINT ["/entrypoint.sh"]
