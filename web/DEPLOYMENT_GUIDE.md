# 社团报名系统 - 本地部署指南

本指南将详细说明如何在本地环境部署和运行社团报名系统。

## 目录

1. [环境准备](#环境准备)
2. [数据库配置](#数据库配置)
3. [后端部署](#后端部署)
4. [前端部署](#前端部署)
5. [验证部署](#验证部署)
6. [常见问题](#常见问题)

## 环境准备

### 1. 安装Node.js

**Windows：**
1. 访问 https://nodejs.org/
2. 下载并安装LTS版本（推荐14.x或更高）
3. 验证安装：
```bash
node --version
npm --version
```

**Linux (Ubuntu/Debian)：**
```bash
# 使用NodeSource仓库
curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
sudo apt-get install -y nodejs

# 验证安装
node --version
npm --version
```

**macOS：**
```bash
# 使用Homebrew
brew install node

# 验证安装
node --version
npm --version
```

### 2. 安装MySQL

**Windows：**
1. 下载MySQL安装程序：https://dev.mysql.com/downloads/installer/
2. 运行安装程序，选择"Developer Default"
3. 设置root密码（记住此密码）
4. 完成安装

**Linux (Ubuntu/Debian)：**
```bash
# 安装MySQL Server
sudo apt update
sudo apt install mysql-server

# 安全配置
sudo mysql_secure_installation

# 启动MySQL服务
sudo systemctl start mysql
sudo systemctl enable mysql
```

**macOS：**
```bash
# 使用Homebrew
brew install mysql

# 启动MySQL服务
brew services start mysql

# 安全配置
mysql_secure_installation
```

### 3. 验证MySQL安装

```bash
# 登录MySQL
mysql -u root -p

# 在MySQL命令行中
mysql> SELECT VERSION();
mysql> EXIT;
```

## 数据库配置

### 1. 创建数据库

**方式一：使用SQL脚本（推荐）**

```bash
# 进入项目web目录
cd web

# 执行SQL脚本
mysql -u root -p < database.sql
# 输入MySQL root密码
```

**方式二：手动创建**

```bash
# 登录MySQL
mysql -u root -p

# 在MySQL命令行中执行
mysql> CREATE DATABASE club_registration CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
mysql> USE club_registration;
mysql> SOURCE /path/to/web/database.sql;
mysql> EXIT;
```

### 2. 验证数据库

```bash
mysql -u root -p club_registration

# 查看表
mysql> SHOW TABLES;

# 应该看到以下表：
# +----------------------------+
# | Tables_in_club_registration|
# +----------------------------+
# | applications               |
# | clubs                      |
# | messages                   |
# | users                      |
# +----------------------------+

# 查看用户数据
mysql> SELECT username, role FROM users;
```

## 后端部署

### 1. 安装依赖

```bash
# 进入后端目录
cd web/backend

# 安装依赖包
npm install

# 等待安装完成（可能需要几分钟）
```

### 2. 配置环境变量

编辑 `backend/.env` 文件：

```env
# 服务器配置
PORT=3000
NODE_ENV=development

# MySQL数据库配置（根据实际情况修改）
DB_HOST=localhost
DB_PORT=3306
DB_NAME=club_registration
DB_USER=root
DB_PASSWORD=你的MySQL密码

# JWT密钥（生产环境建议修改）
JWT_SECRET=club-registration-secret-key-2024

# 文件上传路径
UPLOAD_PATH=./uploads
```

**重要配置项说明：**
- `DB_PASSWORD`：必须设置为你的MySQL root密码
- `DB_PORT`：MySQL端口，默认3306
- `JWT_SECRET`：生产环境务必修改为随机字符串

### 3. 创建上传目录

```bash
# 在backend目录下
mkdir uploads
```

### 4. 测试后端

```bash
# 开发模式启动
npm run dev

# 应该看到类似输出：
# ✅ MySQL数据库连接成功
# ╔═══════════════════════════════════════════╗
# ║   🎓 社团报名系统 API 服务已启动          ║
# ║   📡 端口: 3000                           ║
# ║   🌍 地址: http://localhost:3000         ║
# ╚═══════════════════════════════════════════╝
```

### 5. 测试API接口

打开浏览器访问：http://localhost:3000/api/health

应该看到：
```json
{
  "status": "ok",
  "message": "社团报名系统API服务运行中",
  "timestamp": "2024-xx-xx..."
}
```

## 前端部署

### 1. 安装依赖

```bash
# 新开一个终端，进入前端目录
cd web/frontend

# 安装依赖包
npm install

# 等待安装完成
```

### 2. 配置代理（已配置，无需修改）

`vite.config.js` 中的代理配置：
```javascript
server: {
  port: 5173,
  proxy: {
    '/api': {
      target: 'http://localhost:3000',
      changeOrigin: true
    },
    '/uploads': {
      target: 'http://localhost:3000',
      changeOrigin: true
    }
  }
}
```

### 3. 启动前端

```bash
# 开发模式启动
npm run dev

# 应该看到类似输出：
# VITE v4.x.x  ready in xxx ms
#
# ➜  Local:   http://localhost:5173/
# ➜  Network: use --host to expose
```

## 验证部署

### 1. 访问系统

打开浏览器访问：http://localhost:5173

### 2. 测试登录

使用默认账号登录：

**超级管理员：**
- 用户名：`admin`
- 密码：`admin123`

**测试学生：**
- 用户名：`student01`
- 密码：`123456`

### 3. 功能测试

**学生端测试：**
1. 登录学生账号
2. 浏览社团列表
3. 查看社团详情
4. 提交申请
5. 查看我的申请
6. 查看消息通知

**管理员端测试：**
1. 登录管理员账号
2. 进入管理后台
3. 查看申请列表
4. 审核申请
5. 发送面试通知
6. 查看数据统计

## 一键启动（推荐）

配置完成后，可以使用一键启动脚本：

**Windows：**
```bash
# 在web目录下，双击运行
start-all.bat

# 或在命令行执行
start-all.bat
```

**Linux/Mac：**
```bash
# 添加执行权限（首次）
chmod +x start-all.sh

# 运行
./start-all.sh
```

脚本会自动启动后端和前端服务。

## 停止服务

**Windows：**
- 在各个命令行窗口按 `Ctrl + C`
- 或直接关闭窗口

**Linux/Mac：**
- 在各个终端按 `Ctrl + C`

## 常见问题

### 1. 端口被占用

**错误信息：**
```
Error: listen EADDRINUSE: address already in use :::3000
```

**解决方案：**

**Windows：**
```bash
# 查找占用端口的进程
netstat -ano | findstr :3000

# 结束进程（PID为上一步查到的进程号）
taskkill /PID <进程号> /F
```

**Linux/Mac：**
```bash
# 查找占用端口的进程
lsof -i :3000

# 结束进程
kill -9 <PID>
```

或修改端口：
- 后端：编辑 `backend/.env` 中的 `PORT`
- 前端：编辑 `frontend/vite.config.js` 中的 `port`

### 2. 数据库连接失败

**错误信息：**
```
ER_ACCESS_DENIED_ERROR: Access denied for user 'root'@'localhost'
```

**解决方案：**
1. 检查 `backend/.env` 中的数据库密码是否正确
2. 确认MySQL服务是否启动
3. 尝试重置MySQL密码

**重置MySQL密码（Windows）：**
```bash
mysql -u root -p
# 输入旧密码

mysql> ALTER USER 'root'@'localhost' IDENTIFIED BY '新密码';
mysql> FLUSH PRIVILEGES;
```

### 3. npm安装依赖失败

**错误信息：**
```
npm ERR! network timeout
```

**解决方案：**

使用淘宝镜像：
```bash
# 设置淘宝镜像
npm config set registry https://registry.npmmirror.com

# 重新安装
npm install
```

或使用cnpm：
```bash
# 安装cnpm
npm install -g cnpm --registry=https://registry.npmmirror.com

# 使用cnpm安装依赖
cnpm install
```

### 4. MySQL服务未启动

**Windows：**
```bash
# 启动MySQL服务
net start MySQL80

# 或使用服务管理器
# Win+R -> services.msc -> 找到MySQL -> 启动
```

**Linux：**
```bash
# 启动MySQL
sudo systemctl start mysql

# 设置开机自启
sudo systemctl enable mysql

# 查看状态
sudo systemctl status mysql
```

**macOS：**
```bash
# 启动MySQL
brew services start mysql

# 查看状态
brew services list
```

### 5. 文件上传失败

**原因：** uploads目录不存在或无权限

**解决方案：**
```bash
# 在backend目录下
mkdir uploads

# Linux/Mac设置权限
chmod 755 uploads
```

### 6. 前端页面空白

**可能原因：**
1. 后端服务未启动
2. 代理配置错误
3. 浏览器缓存问题

**解决方案：**
1. 确认后端服务正常运行
2. 清除浏览器缓存（Ctrl+Shift+Delete）
3. 打开浏览器开发者工具（F12）查看控制台错误

## 生产环境部署

### 1. 构建前端

```bash
cd frontend
npm run build
```

构建产物在 `dist` 目录，可部署到任何静态文件服务器。

### 2. 后端生产配置

修改 `backend/.env`：
```env
NODE_ENV=production
# 修改JWT密钥
JWT_SECRET=生产环境随机密钥
```

### 3. 使用PM2管理进程

```bash
# 安装PM2
npm install -g pm2

# 启动后端
cd backend
pm2 start server.js --name club-backend

# 查看状态
pm2 status

# 查看日志
pm2 logs club-backend
```

### 4. 配置Nginx（可选）

示例配置见 README.md

## 技术支持

如遇到其他问题：

1. 查看日志文件
2. 检查浏览器开发者工具的Console和Network选项卡
3. 确认所有服务都已正常启动
4. 验证数据库连接和权限

## 下一步

部署成功后，你可以：

1. 修改初始管理员密码
2. 创建更多社团
3. 邀请用户注册
4. 自定义系统配置
5. 添加更多功能

祝你使用愉快！🎉





