# 本地电脑作为服务器 - 完整配置指南

本指南教你如何将本地电脑作为服务器，让微信小程序、Web端、管理后台都能访问。

## 📋 目录

1. [核心概念](#核心概念)
2. [方案选择](#方案选择)
3. [详细配置步骤](#详细配置步骤)
4. [微信小程序配置](#微信小程序配置)
5. [注意事项](#注意事项)
6. [常见问题](#常见问题)

## 核心概念

### 为什么本地服务器外网访问不了？

```
你的电脑 (内网IP: 192.168.1.100)
    ↓
路由器 (NAT转换)
    ↓
公网IP (动态，经常变化)
    ↓
互联网 ❌ 无法直接访问
```

**问题：**
1. 🏠 **内网IP**: 你的电脑在局域网内，外网无法直接访问
2. 🔄 **动态IP**: 运营商分配的公网IP经常变化
3. 🔒 **防火墙**: 路由器默认阻止外网访问

### 解决方案：内网穿透

```
你的电脑 (localhost:3000)
    ↓
内网穿透工具
    ↓
穿透服务器 (公网域名)
    ↓
互联网 ✅ 可以访问
```

## 方案选择

### 方案对比

| 方案 | 优点 | 缺点 | 适用场景 | 推荐度 |
|-----|------|------|---------|--------|
| **花生壳** | 免费版可用、稳定 | 免费版流量限制 | 开发测试 | ⭐⭐⭐⭐ |
| **ngrok** | 国外流行、功能强大 | 国内速度慢 | 国外访问 | ⭐⭐⭐ |
| **frp** | 免费、速度快 | 需要有公网服务器 | 有VPS | ⭐⭐⭐⭐⭐ |
| **natapp** | 速度快、稳定 | 需付费 | 生产环境 | ⭐⭐⭐⭐ |
| **cpolar** | 国内稳定 | 免费版限制 | 开发测试 | ⭐⭐⭐⭐ |

### 推荐方案

**开发测试阶段**: **cpolar** 或 **花生壳**
- ✅ 免费
- ✅ 配置简单
- ✅ 提供HTTPS
- ✅ 国内访问快

**生产环境**: **购买云服务器 + frp**
- ✅ 稳定可靠
- ✅ 速度快
- ✅ 可自定义域名

## 详细配置步骤

### 方案一：使用 cpolar（推荐新手）

#### 1. 安装 cpolar

**Windows:**
```bash
# 下载安装包
https://www.cpolar.com/download

# 或使用命令行安装
# 下载后双击安装即可
```

**Linux:**
```bash
curl -L https://www.cpolar.com/static/downloads/install-release-cpolar.sh | sudo bash
```

**Mac:**
```bash
brew install cpolar
```

#### 2. 注册账号

访问 https://www.cpolar.com 注册账号（免费）

#### 3. 配置认证

```bash
# 复制控制台的authtoken
cpolar authtoken your-auth-token-here
```

#### 4. 启动隧道

**启动后端服务（3000端口）:**
```bash
cpolar http 3000
```

**启动前端服务（5173端口）:**
```bash
cpolar http 5173
```

**启动管理后台（5174端口）:**
```bash
# 如果前端在5173，管理后台改用其他端口
cpolar http 5174
```

#### 5. 获取公网地址

启动后会显示：
```
Forwarding  https://xxxx-xxxx.r10.cpolar.top -> http://localhost:3000

公网地址: https://xxxx-xxxx.r10.cpolar.top
本地地址: http://localhost:3000
```

**✅ 现在外网可以通过 `https://xxxx-xxxx.r10.cpolar.top` 访问你的本地服务器了！**

#### 6. 配置多个隧道

创建配置文件 `cpolar.yml`:

```yaml
# cpolar.yml
tunnels:
  backend:
    proto: http
    addr: 3000
    region: cn
  
  frontend:
    proto: http
    addr: 5173
    region: cn
  
  admin:
    proto: http
    addr: 5174
    region: cn
```

启动所有隧道：
```bash
cpolar start-all
```

---

### 方案二：使用花生壳（老牌工具）

#### 1. 下载安装

访问 https://hsk.oray.com/ 下载客户端

#### 2. 注册登录

注册花生壳账号并登录

#### 3. 添加映射

```
内网端口: 3000
外网端口: 80
协议: HTTP
```

#### 4. 获取域名

免费版会分配一个临时域名，如：
```
http://xxxxx.vaiwan.com
```

---

### 方案三：使用 frp（自建方案）

**前提：需要一台有公网IP的服务器（如阿里云、腾讯云）**

#### 服务器端（VPS）

**1. 下载 frp**
```bash
wget https://github.com/fatedier/frp/releases/download/v0.52.0/frp_0.52.0_linux_amd64.tar.gz
tar -zxvf frp_0.52.0_linux_amd64.tar.gz
cd frp_0.52.0_linux_amd64
```

**2. 配置 frps.ini**
```ini
[common]
bind_port = 7000
dashboard_port = 7500
dashboard_user = admin
dashboard_pwd = admin123

vhost_http_port = 8080
vhost_https_port = 8443
```

**3. 启动服务**
```bash
./frps -c frps.ini
```

#### 客户端（你的电脑）

**1. 下载 frp 客户端**
```bash
# Windows下载 frp_windows_amd64.zip
# 解压后编辑 frpc.ini
```

**2. 配置 frpc.ini**
```ini
[common]
server_addr = 你的VPS公网IP
server_port = 7000

[backend]
type = http
local_ip = 127.0.0.1
local_port = 3000
custom_domains = api.yourdomain.com

[frontend]
type = http
local_ip = 127.0.0.1
local_port = 5173
custom_domains = app.yourdomain.com

[admin]
type = http
local_ip = 127.0.0.1
local_port = 5174
custom_domains = admin.yourdomain.com
```

**3. 启动客户端**
```bash
# Windows
frpc.exe -c frpc.ini

# Linux/Mac
./frpc -c frpc.ini
```

**4. 配置域名解析**

在域名DNS管理中添加A记录：
```
api.yourdomain.com    → VPS公网IP
app.yourdomain.com    → VPS公网IP
admin.yourdomain.com  → VPS公网IP
```

---

## 配置各端访问地址

### 1. 后端API配置

假设通过cpolar获得的地址是：`https://backend-xxxx.r10.cpolar.top`

**后端 `.env` 配置：**
```env
PORT=3000
NODE_ENV=production

# 允许的跨域来源
CORS_ORIGIN=*
```

### 2. 学生端（uniapp）配置

**修改 `uniapp-student/utils/request.js`:**

```javascript
const BASE_URL = 'https://backend-xxxx.r10.cpolar.top/api'
// 替换为你的cpolar后端地址
```

**修改 `uniapp-student/manifest.json`:**

```json
{
  "h5": {
    "devServer": {
      "proxy": {
        "/api": {
          "target": "https://backend-xxxx.r10.cpolar.top",
          "changeOrigin": true,
          "secure": false
        }
      }
    }
  }
}
```

### 3. 管理后台（Vue3）配置

**修改 `frontend/vite.config.js`:**

```javascript
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'https://backend-xxxx.r10.cpolar.top',
        changeOrigin: true,
        secure: false
      }
    }
  }
})
```

### 4. 前端页面直接调用

**如果前端也通过cpolar部署，修改API调用：**

```javascript
// 前端 src/utils/request.js
const BASE_URL = 'https://backend-xxxx.r10.cpolar.top/api'
```

---

## 微信小程序配置

### ⚠️ 关键要求

微信小程序要求：
1. ✅ **必须使用HTTPS**
2. ✅ **域名必须备案**（如使用cpolar，其域名已备案）
3. ✅ **需要在微信公众平台配置服务器域名**

### 配置步骤

#### 1. 登录微信公众平台

访问：https://mp.weixin.qq.com/

#### 2. 配置服务器域名

```
开发管理 → 开发设置 → 服务器域名
```

**添加以下域名：**

```
request合法域名:
https://backend-xxxx.r10.cpolar.top

uploadFile合法域名:
https://backend-xxxx.r10.cpolar.top

downloadFile合法域名:
https://backend-xxxx.r10.cpolar.top
```

#### 3. 修改小程序代码

**修改 `uniapp-student/utils/request.js`:**

```javascript
// 生产环境使用cpolar地址
const BASE_URL = 'https://backend-xxxx.r10.cpolar.top/api'
```

#### 4. 开发阶段调试

在微信开发者工具中：
```
详情 → 本地设置 → ✅ 不校验合法域名
```

**⚠️ 注意：正式发布前必须配置合法域名！**

---

## 完整配置示例

### 假设获得的cpolar地址

- 后端API: `https://backend-abc123.r10.cpolar.top`
- 学生端: `https://student-def456.r10.cpolar.top`
- 管理后台: `https://admin-ghi789.r10.cpolar.top`

### 各文件配置

**1. 后端 `backend/.env`:**
```env
PORT=3000
NODE_ENV=production
CORS_ORIGIN=*

DB_HOST=localhost
DB_PORT=3306
DB_NAME=club_registration
DB_USER=root
DB_PASSWORD=your_password

JWT_SECRET=your-secret-key
```

**2. uniapp `uniapp-student/utils/request.js`:**
```javascript
const BASE_URL = 'https://backend-abc123.r10.cpolar.top/api'
```

**3. 管理后台 `frontend/src/utils/request.js`:**
```javascript
const BASE_URL = 'https://backend-abc123.r10.cpolar.top/api'
```

**4. 微信小程序域名配置:**
```
request合法域名: https://backend-abc123.r10.cpolar.top
```

---

## 启动流程

### 方案：使用 cpolar

#### 步骤1：启动本地服务

**终端1 - 启动MySQL:**
```bash
# Windows
net start MySQL80

# Linux/Mac
sudo service mysql start
```

**终端2 - 启动后端:**
```bash
cd backend
npm run dev
# 后端运行在 http://localhost:3000
```

**终端3 - 启动学生端:**
```bash
cd uniapp-student
npm run dev:h5
# 学生端运行在 http://localhost:5173
```

**终端4 - 启动管理后台:**
```bash
cd frontend
npm run dev
# 管理后台运行在 http://localhost:5174
```

#### 步骤2：启动 cpolar 隧道

**终端5 - 后端穿透:**
```bash
cpolar http 3000
# 获得：https://backend-xxxx.r10.cpolar.top
```

**终端6 - 学生端穿透:**
```bash
cpolar http 5173
# 获得：https://student-xxxx.r10.cpolar.top
```

**终端7 - 管理后台穿透:**
```bash
cpolar http 5174
# 获得：https://admin-xxxx.r10.cpolar.top
```

#### 步骤3：配置各端地址

根据获得的cpolar地址，修改各端配置文件（见上文）

#### 步骤4：访问测试

- 学生端H5: `https://student-xxxx.r10.cpolar.top`
- 管理后台: `https://admin-xxxx.r10.cpolar.top`
- API测试: `https://backend-xxxx.r10.cpolar.top/api/health`

---

## 自动化脚本

### Windows 一键启动脚本

创建 `start-with-cpolar.bat`:

```batch
@echo off
echo 启动社团报名系统（cpolar版本）

echo [1/4] 启动后端服务...
cd backend
start "后端服务" cmd /k "npm run dev"
cd ..

timeout /t 3

echo [2/4] 启动cpolar后端隧道...
start "cpolar-backend" cmd /k "cpolar http 3000"

timeout /t 3

echo [3/4] 启动学生端...
cd uniapp-student
start "学生端" cmd /k "npm run dev:h5"
cd ..

echo [4/4] 启动cpolar学生端隧道...
start "cpolar-student" cmd /k "cpolar http 5173"

echo.
echo ============================================
echo   所有服务已启动！
echo   请在cpolar窗口查看公网地址
echo ============================================
pause
```

### Linux/Mac 启动脚本

创建 `start-with-cpolar.sh`:

```bash
#!/bin/bash

echo "启动社团报名系统（cpolar版本）"

echo "[1/4] 启动后端服务..."
cd backend
gnome-terminal -- bash -c "npm run dev; exec bash" &
cd ..

sleep 3

echo "[2/4] 启动cpolar后端隧道..."
gnome-terminal -- bash -c "cpolar http 3000; exec bash" &

sleep 3

echo "[3/4] 启动学生端..."
cd uniapp-student
gnome-terminal -- bash -c "npm run dev:h5; exec bash" &
cd ..

echo "[4/4] 启动cpolar学生端隧道..."
gnome-terminal -- bash -c "cpolar http 5173; exec bash" &

echo "============================================"
echo "  所有服务已启动！"
echo "  请在cpolar窗口查看公网地址"
echo "============================================"
```

---

## 注意事项

### 1. 安全性

⚠️ **重要提醒：**

- 🔒 修改默认管理员密码
- 🔒 配置防火墙规则
- 🔒 定期更新系统
- 🔒 不要暴露敏感信息

### 2. 稳定性

⚠️ **本地服务器限制：**

- 💻 电脑必须一直开机
- 🌐 网络必须稳定
- ⚡ 断电会导致服务中断
- 🏠 家用网络速度有限

**建议：**
- 开发测试用本地服务器
- 正式上线使用云服务器

### 3. 性能

- 📊 监控资源使用
- 🔄 定期重启服务
- 📝 查看日志文件
- 🗑️ 清理无用数据

### 4. 备份

⚠️ **定期备份数据库：**

```bash
# 备份数据库
mysqldump -u root -p club_registration > backup_$(date +%Y%m%d).sql

# 恢复数据库
mysql -u root -p club_registration < backup_20240101.sql
```

---

## 常见问题

### Q1: cpolar地址每次启动都变化？

**A:** 免费版每次启动都会分配新地址

**解决方案：**
1. 升级付费版获得固定域名
2. 使用frp自建
3. 每次启动后更新配置文件

### Q2: 微信小程序提示不在合法域名列表？

**A:** 
1. 检查是否配置了服务器域名
2. 确保使用HTTPS
3. 开发阶段勾选"不校验合法域名"

### Q3: 访问速度很慢？

**A:**
1. 检查网络带宽
2. 优化数据库查询
3. 考虑使用CDN
4. 升级到更快的穿透服务

### Q4: 经常断线重连？

**A:**
1. 检查网络稳定性
2. 升级宽带套餐
3. 使用更稳定的穿透服务
4. 考虑购买云服务器

### Q5: 数据库连接失败？

**A:**
```bash
# 检查MySQL是否启动
mysql --version

# 启动MySQL
# Windows
net start MySQL80

# Linux
sudo service mysql start
```

### Q6: 跨域问题？

**A:** 后端添加CORS配置：

```javascript
// backend/server.js
const cors = require('cors');
app.use(cors({
  origin: '*',  // 开发环境
  // origin: 'https://your-domain.com',  // 生产环境
  credentials: true
}));
```

---

## 推荐配置方案

### 🎯 开发测试（免费）

```
本地电脑
  ↓
cpolar（免费版）
  ↓
临时HTTPS域名
```

**优点：** 免费、简单、快速
**缺点：** 地址不固定、有流量限制

### 🚀 正式上线（推荐）

```
云服务器（阿里云/腾讯云）
  ↓
固定公网IP + 域名
  ↓
HTTPS证书
```

**成本：** 约 ¥100-300/年
**优点：** 稳定、快速、专业

---

## 总结

### 快速开始（推荐新手）

1. ✅ 下载安装 **cpolar**
2. ✅ 启动本地服务（后端3000、前端5173）
3. ✅ 启动cpolar隧道
4. ✅ 复制获得的HTTPS地址
5. ✅ 修改各端配置文件
6. ✅ 微信小程序配置服务器域名
7. ✅ 访问测试

### 长期使用（推荐生产）

1. 🌐 购买云服务器
2. 🔒 配置域名和HTTPS证书
3. 📦 部署应用到服务器
4. 🚀 上线运行

---

**建议：** 开发测试用cpolar，正式上线购买云服务器！

如有问题，查看详细日志：
```bash
# 后端日志
cd backend
npm run dev

# cpolar日志
cpolar http 3000 --log=stdout --log-level=debug
```





