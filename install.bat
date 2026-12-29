@echo off
rem ── BME 知识库 · 依赖安装 ─────────────────────────────
cd /d "%~dp0backend"
python -m pip install -e .

cd /d "%~dp0frontend"
call npm install --no-audit --no-fund
echo 依赖安装完成，可运行 start-dev.bat 启动。
