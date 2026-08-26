@echo off
chcp 65001
cls

echo ========================================
echo   社团报名系统 - cpolar配置助手
echo ========================================
echo.

echo 📌 本脚本将帮助你配置cpolar内网穿透
echo.
echo 前置条件：
echo   1. 已安装Node.js
echo   2. 已安装MySQL
echo   3. 已下载cpolar (https://www.cpolar.com)
echo.
pause

echo.
echo ========================================
echo   步骤1: 检查环境
echo ========================================

echo 检查Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未检测到Node.js，请先安装！
    pause
    exit
)
echo ✅ Node.js 已安装

echo 检查MySQL...
mysql --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  未检测到MySQL命令行工具
    echo    如果已安装MySQL，请忽略此警告
) else (
    echo ✅ MySQL 已安装
)

echo.
echo ========================================
echo   步骤2: 安装依赖
echo ========================================

echo 正在安装后端依赖...
cd backend
if not exist "node_modules" (
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ 后端依赖安装失败！
        pause
        exit
    )
)
echo ✅ 后端依赖已安装
cd ..

echo.
echo 正在安装学生端依赖...
cd uniapp-student
if not exist "node_modules" (
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ 学生端依赖安装失败！
        pause
        exit
    )
)
echo ✅ 学生端依赖已安装
cd ..

echo.
echo 正在安装管理后台依赖...
cd frontend
if not exist "node_modules" (
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ 管理后台依赖安装失败！
        pause
        exit
    )
)
echo ✅ 管理后台依赖已安装
cd ..

echo.
echo ========================================
echo   步骤3: 配置说明
echo ========================================
echo.
echo 接下来你需要：
echo.
echo 1️⃣  启动MySQL数据库
echo    Windows: net start MySQL80
echo.
echo 2️⃣  导入数据库
echo    mysql -u root -p ^< database.sql
echo.
echo 3️⃣  配置后端环境变量
echo    编辑 backend/.env 文件
echo    设置MySQL密码
echo.
echo 4️⃣  注册cpolar账号
echo    访问 https://www.cpolar.com
echo    复制你的authtoken
echo.
echo 5️⃣  配置cpolar
echo    cpolar authtoken [你的token]
echo.
pause

echo.
echo ========================================
echo   步骤4: 启动服务
echo ========================================
echo.
echo 即将启动以下服务：
echo   - 后端API (端口3000)
echo   - 学生端H5 (端口5173)
echo   - cpolar后端隧道
echo   - cpolar学生端隧道
echo.
echo 启动后请：
echo   1. 在cpolar窗口复制HTTPS地址
echo   2. 修改 uniapp-student/utils/request.js 中的API地址
echo   3. 刷新浏览器测试
echo.

set /p start="是否立即启动？(Y/N): "
if /i "%start%"=="Y" (
    echo.
    echo 🚀 启动中...
    echo.
    
    echo [1/4] 启动后端服务...
    cd backend
    start "后端服务 - 端口3000" cmd /k "npm run dev"
    cd ..
    
    timeout /t 3 /nobreak >nul
    
    echo [2/4] 启动cpolar后端隧道...
    start "cpolar后端 - 穿透3000" cmd /k "cpolar http 3000"
    
    timeout /t 3 /nobreak >nul
    
    echo [3/4] 启动学生端...
    cd uniapp-student
    start "学生端H5 - 端口5173" cmd /k "npm run dev:h5"
    cd ..
    
    timeout /t 2 /nobreak >nul
    
    echo [4/4] 启动cpolar学生端隧道...
    start "cpolar学生端 - 穿透5173" cmd /k "cpolar http 5173"
    
    echo.
    echo ========================================
    echo   ✅ 所有服务已启动！
    echo ========================================
    echo.
    echo 📋 下一步操作：
    echo.
    echo 1. 查看cpolar窗口，找到类似这样的地址：
    echo    后端: https://backend-xxxx.r10.cpolar.top
    echo    学生端: https://student-xxxx.r10.cpolar.top
    echo.
    echo 2. 复制后端地址，修改这些文件：
    echo    - uniapp-student/utils/request.js
    echo    - frontend/src/utils/request.js
    echo.
    echo 3. 将后端地址的 BASE_URL 改为：
    echo    const BASE_URL = 'https://backend-xxxx.r10.cpolar.top/api'
    echo.
    echo 4. 在微信公众平台配置服务器域名：
    echo    https://mp.weixin.qq.com
    echo    开发管理 → 开发设置 → 服务器域名
    echo    添加你的cpolar后端地址
    echo.
    echo 5. 访问学生端测试：
    echo    在浏览器打开cpolar学生端地址
    echo    或在HBuilderX中运行小程序
    echo.
    echo ========================================
    echo.
    echo 📖 详细文档：
    echo    查看 LOCAL_SERVER_GUIDE.md
    echo.
    echo ⚠️  注意：
    echo    - 免费版cpolar地址每次启动会变化
    echo    - 需要重新修改配置文件
    echo    - 电脑必须保持运行
    echo.
)

pause





