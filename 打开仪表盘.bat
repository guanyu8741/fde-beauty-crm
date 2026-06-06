@echo off
chcp 65001 >nul
echo 🚀 正在启动 FDE 学习仪表盘...
start "" "%~dp0dashboard.html"
echo ✅ 已在默认浏览器中打开！
pause
