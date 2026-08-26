# 社团招新系统 "百团大战"

## 📌 项目概述

这是一个完整的社团招新管理系统，包含**微信小程序端**和**Web管理后台**两个子系统，用于支持学生在线报名和管理员审核管理。

## 🏗️ 项目架构

本项目由两个独立的子系统组成：

### 1. 微信小程序端 (`shetuanbaoming/`)

**功能定位**：面向学生和社团管理员的移动端应用

**技术架构**：
- 前端：微信小程序原生开发
- 后端：微信云开发（云函数 + 云数据库 + 云存储）
- 数据库：微信云数据库
- 云环境ID：`mimo1314-0gp1aimk043b838e`

**主要功能**：
- 🎯 学生端：浏览社团、在线报名、查看申请状态、接收消息通知
- 👨‍💼 管理员端：审核申请、发送面试通知、查看数据统计
- 📁 云存储：照片上传和管理
- 💬 消息系统：完整的消息通知功能

**详细文档**：[shetuanbaoming/README.md](./shetuanbaoming/README.md)

---

### 2. Web管理系统 (`web/`)

Web管理系统包含**后端服务**和**两个前端应用**，统一使用MySQL数据库。

#### 2.1 后端服务 (`web/backend/`)

**技术栈**：
- Node.js + Express
- Sequelize ORM
- MySQL 5.7+
- JWT认证

**功能**：
- 提供RESTful API接口
- 用户认证和权限管理
- 数据库操作
- 文件上传处理

**运行**：`http://localhost:3000`

#### 2.2 学生端应用 (`web/uniapp-student/`)

**技术栈**：uni-app (Vue 3) + Pinia

**功能定位**：面向学生的移动端H5应用

**主要功能**：
- 📱 浏览社团信息
- 📝 在线报名申请
- 📸 上传个人照片
- 📬 查看消息通知
- 👤 管理个人资料

**编译目标**：
- ✅ H5网页（主要）
- ✅ 微信小程序（可选）
- ✅ App（可选）

**详细文档**：[web/uniapp-student/README.md](./web/uniapp-student/README.md)

#### 2.3 管理端应用 (`web/uniapp-admin/`)

**技术栈**：uni-app (Vue 3) + Pinia + echarts

**功能定位**：面向管理员的管理后台

**主要功能**：
- 👔 审核学生申请
- 📊 数据统计分析
- 🏢 社团信息管理
- 👥 用户权限管理
- 📱 响应式设计

**编译目标**：
- ✅ H5网页（主要，适合PC浏览器）
- ✅ 微信小程序（可选）

**详细文档**：[web/uniapp-admin/README.md](./web/uniapp-admin/README.md)

---

## ⚠️ 重要说明：数据架构

### 当前数据架构

```
┌─────────────────────────┐     ┌──────────────────────────────────────┐
│   微信小程序端           │     │       Web管理系统 (web/)              │
│  (shetuanbaoming/)      │     ├──────────────────────────────────────┤
├─────────────────────────┤     │  ┌──────────────┐  ┌──────────────┐  │
│  微信云开发              │  ❌ │  │ 学生端H5     │  │ 管理端H5     │  │
│  ├─ 云函数               │ 独立 │  │(uniapp-      │  │(uniapp-      │  │
│  ├─ 云数据库             │     │  │ student)     │  │ admin)       │  │
│  └─ 云存储               │     │  └──────┬───────┘  └──────┬───────┘  │
└───────┬─────────────────┘     │         │                 │          │
        │                       │         └────────┬────────┘          │
        ▼                       │                  │                   │
 ┌──────────────────┐           │         ┌────────▼────────┐          │
 │ 微信云数据库      │           │         │  Backend API    │          │
 │  - users         │           │         │ (Node.js)       │          │
 │  - clubs         │           │         └────────┬────────┘          │
 │  - applications  │           │                  │                   │
 │  - messages      │           │         ┌────────▼────────┐          │
 └──────────────────┘           │         │  MySQL数据库     │          │
                               │         │  - users         │          │
                               │         │  - clubs         │          │
                               │         │  - applications  │          │
                               │         │  - messages      │          │
                               │         └──────────────────┘          │
                               └──────────────────────────────────────┘
```

### 🔴 核心问题

**Web端管理后台目前无法直接访问微信云开发里的数据**，因为：

1. ❌ **数据库隔离**：两个系统使用完全不同的数据库
   - 小程序：微信云数据库
   - Web后台：MySQL数据库

2. ❌ **无数据同步**：两个数据库之间没有数据同步机制

3. ❌ **独立运行**：两个系统完全独立，互不影响

### ✅ 解决方案

如果需要让**Web管理后台访问微信云开发数据**，可以选择以下方案：

#### 方案1：集成微信云开发HTTP API（推荐）

在Web后端集成微信云开发的服务端API，实现跨系统数据访问。

**实施步骤**：
1. 获取微信云开发的API密钥和环境ID
2. 在Web后端安装 `wx-server-sdk` 或使用HTTP API
3. 配置云开发凭证
4. 通过API调用云数据库进行增删改查

**优点**：
- ✅ 可以直接访问云数据库
- ✅ 支持实时数据同步
- ✅ 保持小程序现有架构不变

**参考代码**：
```javascript
// web/backend/config/cloudbase.js
const cloud = require('wx-server-sdk');

cloud.init({
  env: 'mimo1314-0gp1aimk043b838e',
  // 配置云开发凭证
});

const db = cloud.database();

// 查询云数据库
async function getCloudApplications() {
  const res = await db.collection('applications').get();
  return res.data;
}
```

**参考文档**：
- [微信云开发服务端SDK](https://developers.weixin.qq.com/miniprogram/dev/wxcloud/guide/functions/wx-server-sdk.html)
- [云开发HTTP API](https://developers.weixin.qq.com/miniprogram/dev/wxcloud/reference-http-api/)

---

#### 方案2：数据定时同步

通过云函数定时将云数据库数据同步到MySQL。

**实施步骤**：
1. 创建云函数，定时读取云数据库
2. 将数据通过HTTP请求发送到Web后端
3. Web后端保存到MySQL数据库

**优点**：
- ✅ 实现简单
- ✅ Web后台查询效率高

**缺点**：
- ❌ 数据有延迟
- ❌ 需要维护同步逻辑
- ❌ 仅适合只读场景

---

#### 方案3：统一数据源

将小程序也改用MySQL数据库，实现数据统一。

**实施步骤**：
1. 在服务器部署MySQL数据库
2. 小程序通过云函数或自建API访问MySQL
3. Web后台直接访问同一个MySQL

**优点**：
- ✅ 数据完全统一
- ✅ 便于管理和维护

**缺点**：
- ❌ 需要大量重构小程序代码
- ❌ 失去云开发的便捷性
- ❌ 需要自行管理服务器

---

## 🚀 快速开始

### 1. 微信小程序端（可选）

如果需要使用微信小程序版本：

```bash
# 1. 使用微信开发者工具打开 shetuanbaoming/ 目录
# 2. 配置云开发环境ID（app.js）
# 3. 上传并部署云函数
# 4. 初始化云数据库数据
```

详细步骤：[shetuanbaoming/README.md](./shetuanbaoming/README.md)

### 2. Web管理系统（推荐）

#### 步骤1：启动后端服务

```bash
# 1. 安装MySQL并创建数据库
mysql -u root -p < web/database.sql

# 2. 进入后端目录并安装依赖
cd web/backend
npm install

# 3. 配置环境变量
# 编辑 .env 文件，配置数据库连接信息

# 4. 启动后端服务
npm run dev
# 后端运行在 http://localhost:3000
```

#### 步骤2：启动学生端（HBuilderX）

```bash
# 1. 进入学生端目录
cd web/uniapp-student

# 2. 安装依赖
npm install --legacy-peer-deps

# 3. 在HBuilderX中打开 web/uniapp-student 目录

# 4. 运行到浏览器
# HBuilderX菜单：运行 → 运行到浏览器 → Chrome
# 访问 http://localhost:8080
```

#### 步骤3：启动管理端（HBuilderX）

```bash
# 1. 进入管理端目录
cd web/uniapp-admin

# 2. 安装依赖
npm install --legacy-peer-deps

# 3. 在HBuilderX中打开 web/uniapp-admin 目录

# 4. 运行到浏览器
# HBuilderX菜单：运行 → 运行到浏览器 → Chrome
# 访问 http://localhost:8080
```

#### 步骤4：访问系统

- **后端API**: `http://localhost:3000`
- **学生端H5**: `http://localhost:8080`（学生使用）
- **管理端H5**: `http://localhost:8080`（管理员使用）

**默认管理员账号**：
- 用户名：`admin`
- 密码：`admin123`

详细步骤：
- [后端文档](./web/README.md)
- [学生端文档](./web/uniapp-student/README.md)
- [管理端文档](./web/uniapp-admin/README.md)

---

## 📂 项目结构

```
shetuanbaoming/                    # 项目根目录
│
├── shetuanbaoming/                # 微信小程序端
│   ├── cloudfunctions/            # 云函数
│   ├── pages/                     # 小程序页面
│   ├── utils/                     # 工具函数
│   ├── app.js                     # 小程序入口
│   ├── app.json                   # 小程序配置
│   ├── project.config.json        # 项目配置
│   └── README.md                  # 小程序文档
│
├── web/                           # Web管理系统
│   │
│   ├── backend/                   # 后端服务（Node.js）
│   │   ├── config/                # 配置文件
│   │   │   └── database.js        # 数据库配置
│   │   ├── models/                # 数据模型
│   │   │   ├── User.js
│   │   │   ├── Club.js
│   │   │   ├── Application.js
│   │   │   └── Message.js
│   │   ├── routes/                # API路由
│   │   │   ├── auth.js
│   │   │   ├── clubs.js
│   │   │   ├── applications.js
│   │   │   ├── users.js
│   │   │   └── statistics.js
│   │   ├── middleware/            # 中间件
│   │   │   └── auth.js
│   │   ├── server.js              # 服务入口
│   │   └── package.json           # 依赖配置
│   │
│   ├── uniapp-student/            # 学生端应用（uni-app）
│   │   ├── pages/                 # 页面
│   │   │   ├── login/             # 登录
│   │   │   ├── index/             # 社团列表
│   │   │   ├── club-detail/       # 社团详情
│   │   │   ├── my-applications/   # 我的申请
│   │   │   ├── messages/          # 消息通知
│   │   │   └── profile/           # 个人中心
│   │   ├── api/                   # API接口
│   │   ├── store/                 # 状态管理
│   │   ├── utils/                 # 工具函数
│   │   ├── App.vue                # 应用入口
│   │   ├── main.js                # 主入口
│   │   ├── pages.json             # 页面配置
│   │   ├── manifest.json          # 应用配置
│   │   ├── package.json           # 依赖配置
│   │   └── README.md              # 学生端文档
│   │
│   ├── uniapp-admin/              # 管理端应用（uni-app）✨新增
│   │   ├── pages/                 # 页面
│   │   │   ├── login/             # 登录
│   │   │   ├── dashboard/         # 数据概览
│   │   │   ├── applications/      # 申请管理
│   │   │   ├── application-detail/# 申请详情
│   │   │   ├── clubs/             # 社团管理
│   │   │   ├── club-form/         # 社团编辑
│   │   │   ├── users/             # 用户管理
│   │   │   ├── statistics/        # 数据统计
│   │   │   └── profile/           # 个人中心
│   │   ├── api/                   # API接口
│   │   ├── store/                 # 状态管理
│   │   ├── utils/                 # 工具函数
│   │   ├── App.vue                # 应用入口
│   │   ├── main.js                # 主入口
│   │   ├── pages.json             # 页面配置
│   │   ├── manifest.json          # 应用配置
│   │   ├── package.json           # 依赖配置
│   │   └── README.md              # 管理端文档
│   │
│   ├── database.sql               # 数据库初始化脚本
│   ├── start-all.bat              # 一键启动脚本（启动backend）
│   └── README.md                  # Web端总体文档
│
└── README.md                      # 本文件（项目总体说明）
```

---

## 🛠️ 技术栈对比

| 模块 | 微信小程序端 | Web学生端 | Web管理端 |
|------|-------------|----------|----------|
| **前端** | 微信小程序原生 | uni-app (Vue 3) | uni-app (Vue 3) |
| **后端** | 微信云函数 | Node.js + Express | Node.js + Express |
| **数据库** | 微信云数据库 | MySQL 5.7+ | MySQL 5.7+ |
| **认证** | 微信登录 | JWT Token | JWT Token |
| **状态管理** | 无 | Pinia | Pinia |
| **编译目标** | 微信小程序 | H5/小程序/App | H5/小程序 |
| **开发工具** | 微信开发者工具 | HBuilderX | HBuilderX |
| **部署** | 微信云端 | H5服务器/云端 | H5服务器/云端 |

---

## 👥 用户角色

### 微信小程序端
- **学生（student）**：浏览社团、提交申请、查看状态
- **社团管理员（admin）**：审核申请、发送通知
- **超级管理员（superAdmin）**：管理所有数据

### Web管理后台
- **管理员（admin）**：审核申请、数据统计
- **超级管理员（superAdmin）**：用户管理、社团管理、权限管理

---

## 🔐 默认账号

### Web管理后台
- **超级管理员**
  - 用户名：`admin`
  - 密码：`admin123`
  
- **测试学生**
  - 用户名：`student01`
  - 密码：`123456`

### 微信小程序
- 使用微信登录，首次登录自动创建学生账号
- 管理员需要在云数据库中手动配置

---

## 📖 相关文档

- [微信小程序使用指南](./shetuanbaoming/README.md)
- [Web管理后台使用指南](./web/README.md)
- [Web端部署指南](./web/DEPLOYMENT_GUIDE.md)
- [Web端本地服务器配置](./web/LOCAL_SERVER_GUIDE.md)
- [部署方案对比](./web/DEPLOYMENT_COMPARISON.md)

---

## ❓ 常见问题

### 1. 为什么有两个独立的系统？

- **小程序端**：利用微信云开发的便捷性，快速实现移动端功能
- **Web端**：提供更专业的管理界面，适合PC端操作

### 2. 数据是否同步？

目前**不同步**。两个系统有独立的数据库，需要按照上述方案手动实现数据打通。

### 3. 我应该使用哪个系统？

- **学生用户**：使用微信小程序
- **管理人员**：可以使用Web管理后台（如果实现了数据打通）
- **混合使用**：根据实际需求选择

### 4. 如何实现数据互通？

参考上文的"解决方案"部分，推荐使用**方案1：集成微信云开发HTTP API**。

---

## 📝 待开发功能

如果要实现Web管理后台访问微信云开发数据，需要开发：

- [ ] 集成微信云开发服务端SDK
- [ ] 配置云开发API凭证
- [ ] 实现云数据库查询接口
- [ ] 数据同步机制（可选）
- [ ] 统一用户认证体系（可选）

---

## 📄 许可证

MIT License

---

## 📮 联系方式

如有问题或建议，欢迎联系开发团队。

---

## 🎯 项目总结

这是一个**完整的多端社团招新管理平台**：

### ✅ 当前架构优势

1. **技术栈统一**
   - Web端统一使用uni-app框架
   - 便于维护和代码复用
   - 可在HBuilderX中统一管理

2. **灵活的部署方式**
   - 学生端和管理端都可编译成H5、小程序、App
   - 适应不同场景需求

3. **清晰的职责分工**
   - 微信小程序：使用云开发，独立运行
   - Web系统：使用MySQL，统一管理

### ⚠️ 注意事项

1. **数据隔离**：
   - 微信小程序端使用云数据库
   - Web管理系统使用MySQL数据库
   - 两个系统的数据是独立的

2. **推荐使用**：
   - 🎯 **推荐使用Web管理系统**（uniapp-admin + uniapp-student + backend）
   - 📱 微信小程序端可作为备选方案

3. **如需数据互通**：
   - 参考README中的"解决方案"章节
   - 推荐使用微信云开发HTTP API

### 💡 使用建议

- **中小型项目**：只使用Web管理系统即可，功能完整
- **需要微信生态**：可以将uniapp-student编译成微信小程序
- **需要数据打通**：实施云开发API集成方案

### 🔧 下一步优化

- [ ] 添加更多数据可视化图表
- [ ] 完善权限管理系统
- [ ] 添加消息推送功能
- [ ] 优化移动端适配
- [ ] 添加数据导出功能

