@echo off
rem ── BME 知识库 · 一键启动 ─────────────────────────────
rem 需要：Python 3.10+（fastapi/sqlmodel/uvicorn）、Node 20+
rem 首次运行请先执行 start-dev.bat 同目录下的 install.bat

cd /d "%~dp0backend"
start "bme-api" /min python -m uvicorn app.main:app --host 127.0.0.1 --port 8000

cd /d "%~dp0frontend"
start "bme-web" /min cmd /c "npm run dev"

echo API   : http://127.0.0.1:8000  (health: /health, docs: /docs)
echo 站点  : http://localhost:5173
echo 关闭对应命令行窗口即可停止服务。
