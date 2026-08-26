# 快速入门指南

本指南将帮助你在5分钟内启动社团报名系统。

## 前置条件检查

在开始之前，确保已安装：

- ✅ Node.js 14+ （运行 `node --version` 检查）
- ✅ MySQL 5.7+ （运行 `mysql --version` 检查）
- ✅ npm 或 yarn （运行 `npm --version` 检查）

## 3步启动系统

### 步骤1️⃣ - 初始化数据库

```bash
# 进入项目目录
cd web

# 导入数据库（输入MySQL root密码）
mysql -u root -p < database.sql
```

### 步骤2️⃣ - 安装依赖

```bash
# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ../frontend
npm install
```

### 步骤3️⃣ - 配置并启动

**配置数据库密码：**

编辑 `backend/.env` 文件，修改MySQL密码：
```env
DB_PASSWORD=你的MySQL密码
```

**启动服务：**

**方式一：一键启动（推荐）**
```bash
# Windows
cd ..
start-all.bat

# Linux/Mac
cd ..
chmod +x start-all.sh
./start-all.sh
```

**方式二：手动启动**
```bash
# 终端1 - 启动后端
cd backend
npm run dev

# 终端2 - 启动前端
cd frontend
npm run dev
```

## 访问系统

打开浏览器访问：**http://localhost:5173**

## 默认账号

**超级管理员：**
- 用户名：`admin`
- 密码：`admin123`

**测试学生：**
- 用户名：`student01`
- 密码：`123456`

## 目录结构

```
web/
├── backend/           # 后端服务
├── frontend/          # 前端应用
├── database.sql       # 数据库脚本
├── start-all.bat      # Windows启动脚本
├── start-all.sh       # Linux/Mac启动脚本
└── README.md          # 项目说明
```

## 常见问题

### 数据库连接失败？

1. 确认MySQL服务已启动
2. 检查 `backend/.env` 中的数据库密码
3. 确认数据库 `club_registration` 已创建

### 端口被占用？

- 后端默认端口：3000
- 前端默认端口：5173

修改方法：
- 后端：编辑 `backend/.env` 的 `PORT`
- 前端：编辑 `frontend/vite.config.js` 的 `port`

### npm install 失败？

使用淘宝镜像：
```bash
npm config set registry https://registry.npmmirror.com
npm install
```

## 下一步

- 📖 阅读 [完整文档](README.md)
- 🚀 查看 [部署指南](DEPLOYMENT_GUIDE.md)
- 📚 学习 [使用手册](USER_MANUAL.md)

## 核心功能

### 学生端
- ✅ 浏览社团列表
- ✅ 在线提交申请
- ✅ 查看申请状态
- ✅ 消息通知

### 管理员端
- ✅ 审核申请
- ✅ 发送面试通知
- ✅ 数据统计
- ✅ 社团管理

## 技术支持

遇到问题？
1. 查看 [部署指南](DEPLOYMENT_GUIDE.md) 的常见问题部分
2. 检查浏览器控制台错误信息
3. 确认所有服务正常运行

---

祝你使用愉快！🎉





