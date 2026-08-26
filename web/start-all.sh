#!/bin/bash

echo "========================================"
echo "  社团报名系统 - 一键启动脚本"
echo "========================================"
echo ""

echo "[1/3] 启动后端服务..."
cd backend
gnome-terminal --title="后端服务" -- bash -c "npm run dev; exec bash" &
cd ..

sleep 2

echo "[2/3] 启动前端服务..."
cd frontend
gnome-terminal --title="前端服务" -- bash -c "npm run dev; exec bash" &
cd ..

echo ""
echo "========================================"
echo "  启动完成！"
echo "========================================"
echo "  后端服务: http://localhost:3000"
echo "  前端服务: http://localhost:5173"
echo ""
echo "  请确保MySQL数据库已启动"
echo "  数据库名: club_registration"
echo "========================================"
echo ""





