# 社团报名系统 Web版

基于 Vue3 + Node.js + MySQL 的社团报名管理系统。

## 功能特点

### 学生端
- 浏览社团信息和部门介绍
- 在线报名（社员/干事）
- 上传个人照片和填写个人信息
- 查看申请状态和消息通知
- 管理个人资料

### 管理员端
- 审核学生申请（通过/拒绝/面试）
- 发送面试通知
- 查看申请数据统计
- 社团信息管理（仅超级管理员）
- 用户权限管理（仅超级管理员）

### 系统特色
- 社员申请自动通过
- 干事申请需要审核
- 完整的消息通知系统
- 权限分级管理（学生/管理员/超级管理员）
- 响应式设计，支持移动端访问

## 技术栈

**前端：**
- Vue 3.3 - 渐进式JavaScript框架
- Vite 4.4 - 下一代前端构建工具
- Element Plus 2.3 - Vue 3 组件库
- Vue Router 4.2 - 官方路由管理器
- Pinia 2.1 - Vue 状态管理
- Axios 1.5 - HTTP客户端

**后端：**
- Node.js 14+ - JavaScript运行环境
- Express 4.18 - Web应用框架
- Sequelize 6.33 - ORM框架
- MySQL 2 - MySQL驱动
- JWT - 身份认证
- Multer - 文件上传

**数据库：**
- MySQL 5.7+ / 8.0+

## 环境要求

- Node.js 14.0 或更高版本
- MySQL 5.7 或更高版本
- npm 或 yarn 包管理器

## 快速开始

### 1. 安装MySQL数据库

确保MySQL已安装并启动，默认配置：
- 主机：localhost
- 端口：3306
- 用户：root
- 密码：（空或自行设置）

### 2. 初始化数据库

```bash
# 方式一：使用MySQL命令行
mysql -u root -p < database.sql

# 方式二：使用MySQL客户端工具
# 打开database.sql文件并执行其中的SQL语句
```

### 3. 安装依赖

```bash
# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ../frontend
npm install
```

### 4. 配置环境变量

编辑 `backend/.env` 文件（已创建），根据实际情况修改：

```env
# 服务器配置
PORT=3000
NODE_ENV=development

# MySQL数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_NAME=club_registration
DB_USER=root
DB_PASSWORD=你的MySQL密码

# JWT密钥（生产环境请修改）
JWT_SECRET=club-registration-secret-key-2024

# 文件上传路径
UPLOAD_PATH=./uploads
```

### 5. 启动服务

#### 方式一：使用一键启动脚本（推荐）

**Windows系统：**
```bash
# 双击运行 start-all.bat
# 或在命令行中执行：
start-all.bat
```

**Linux/Mac系统：**
```bash
# 添加执行权限
chmod +x start-all.sh

# 运行脚本
./start-all.sh
```

#### 方式二：手动启动

```bash
# 启动后端服务（开发模式）
cd backend
npm run dev
# 后端服务运行在 http://localhost:3000

# 新开一个终端，启动前端服务
cd frontend
npm run dev
# 前端服务运行在 http://localhost:5173
```

### 6. 访问系统

打开浏览器访问：http://localhost:5173

## 默认账号

系统初始化后会创建以下测试账号：

**超级管理员：**
- 用户名：admin
- 密码：admin123
- 权限：管理所有社团、用户和数据

**测试学生：**
- 用户名：student01
- 密码：123456
- 权限：学生权限

## 项目结构

```
web/
├── backend/                 # 后端服务
│   ├── config/             # 配置文件
│   │   └── database.js     # 数据库配置
│   ├── models/             # 数据模型
│   │   ├── User.js         # 用户模型
│   │   ├── Club.js         # 社团模型
│   │   ├── Application.js  # 申请模型
│   │   └── Message.js      # 消息模型
│   ├── routes/             # 路由
│   │   ├── auth.js         # 认证路由
│   │   ├── users.js        # 用户路由
│   │   ├── clubs.js        # 社团路由
│   │   ├── applications.js # 申请路由
│   │   ├── messages.js     # 消息路由
│   │   ├── statistics.js   # 统计路由
│   │   └── upload.js       # 上传路由
│   ├── middleware/         # 中间件
│   │   └── auth.js         # 认证中间件
│   ├── scripts/            # 脚本
│   │   └── init-db.js      # 数据库初始化脚本
│   ├── uploads/            # 上传文件目录
│   ├── .env                # 环境变量配置
│   ├── server.js           # 服务入口
│   └── package.json        # 依赖配置
│
├── frontend/               # 前端应用
│   ├── src/
│   │   ├── api/           # API接口
│   │   ├── assets/        # 静态资源
│   │   ├── components/    # 公共组件
│   │   ├── layouts/       # 布局组件
│   │   ├── router/        # 路由配置
│   │   ├── stores/        # 状态管理
│   │   ├── utils/         # 工具函数
│   │   ├── views/         # 页面组件
│   │   ├── App.vue        # 根组件
│   │   └── main.js        # 入口文件
│   ├── index.html         # HTML模板
│   ├── vite.config.js     # Vite配置
│   └── package.json       # 依赖配置
│
├── database.sql           # 数据库初始化脚本
├── start-all.bat          # Windows启动脚本
├── start-all.sh           # Linux/Mac启动脚本
└── README.md              # 项目说明
```

## 主要功能模块

### 1. 用户认证
- 用户注册/登录
- JWT Token认证
- 密码加密存储
- 权限验证

### 2. 社团管理
- 社团列表展示
- 社团详情查看
- 社团创建/编辑/删除（管理员）
- 部门设置管理

### 3. 申请管理
- 在线提交申请
- 申请列表查看
- 申请审核（通过/拒绝）
- 面试通知发送
- 申请详情查看

### 4. 消息通知
- 消息列表
- 未读消息提醒
- 消息已读标记
- 消息删除

### 5. 数据统计
- 申请数据统计
- 社团热度排行
- 部门申请分析
- 可视化图表展示

### 6. 用户管理
- 用户列表
- 角色设置
- 权限管理

## 生产部署

### 1. 构建前端

```bash
cd frontend
npm run build
```

构建产物在 `frontend/dist` 目录

### 2. 配置后端

修改 `backend/.env`：
```env
NODE_ENV=production
PORT=3000
```

### 3. 启动后端服务

```bash
cd backend
npm start
```

### 4. 使用Nginx反向代理

配置示例：
```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    location / {
        root /path/to/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # 后端API代理
    location /api {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # 上传文件
    location /uploads {
        proxy_pass http://localhost:3000;
    }
}
```

## 常见问题

### 1. 无法连接数据库

检查：
- MySQL服务是否启动
- 数据库配置是否正确（用户名、密码、端口）
- 数据库 club_registration 是否已创建

### 2. 文件上传失败

检查：
- `backend/uploads` 目录是否存在
- 目录是否有写入权限
- 文件大小是否超过限制（默认5MB）

### 3. 前端无法访问后端API

检查：
- 后端服务是否正常启动
- 前端 vite.config.js 中的代理配置
- 浏览器控制台是否有跨域错误

### 4. 登录后Token过期

JWT Token默认有效期为7天，可在 `backend/routes/auth.js` 中修改：
```javascript
const token = jwt.sign(
  { userId: user.id, role: user.role },
  process.env.JWT_SECRET,
  { expiresIn: '7d' } // 修改此处
);
```

## 开发说明

### 添加新的API接口

1. 在 `backend/routes/` 目录下创建或修改路由文件
2. 在 `backend/server.js` 中注册路由
3. 在 `frontend/src/api/` 中添加对应的API函数

### 添加新的页面

1. 在 `frontend/src/views/` 中创建Vue组件
2. 在 `frontend/src/router/index.js` 中添加路由配置

### 数据库迁移

使用Sequelize的sync方法：
```javascript
// 开发环境重建表（会删除数据）
await sequelize.sync({ force: true });

// 生产环境只同步结构
await sequelize.sync({ alter: true });
```

或使用migrations：
```bash
npx sequelize-cli migration:generate --name create-users
npx sequelize-cli db:migrate
```

## 许可证

MIT License

## 联系方式

如有问题或建议，欢迎联系开发团队。





