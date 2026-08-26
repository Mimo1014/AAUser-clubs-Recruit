# 社团报名系统 - 学生端（uniapp）

基于 uniapp 开发的跨平台学生端应用，支持编译为 H5、微信小程序、APP等多端。

## 项目说明

本项目是社团报名系统的**学生端**，采用uniapp框架开发。

**架构说明：**
- 🎓 **学生端（本项目）**: uniapp - 支持H5、小程序、APP
- 🎯 **管理后台**: Vue3 Web - PC端专用（位于 `../frontend`）
- 🔌 **后端API**: Node.js + Express + MySQL - 统一接口（位于 `../backend`）

## 功能特性

### 已实现功能

✅ 用户登录/注册
✅ 浏览社团列表
✅ 查看社团详情
✅ 在线提交申请（支持上传照片）
✅ 查看我的申请
✅ 接收消息通知
✅ 个人中心

### 特色功能

- 📱 跨平台支持（H5、微信小程序、APP）
- 🎨 现代化UI设计
- 📸 图片上传
- 🔔 消息推送
- 🔄 下拉刷新
- ⬆️ 上拉加载更多

## 技术栈

- **框架**: uni-app 3.x
- **语言**: Vue 3 + JavaScript
- **状态管理**: Pinia
- **UI**: 原生组件 + 自定义样式
- **网络请求**: uni.request封装
- **编译**: Vite

## 快速开始

### 1. 环境要求

- Node.js 14+
- HBuilderX（推荐）或 CLI

### 2. 安装依赖

```bash
npm install
```

### 3. 配置后端地址

编辑 `utils/request.js`，修改API地址：

```javascript
const BASE_URL = process.env.NODE_ENV === 'development' 
  ? 'http://localhost:3000/api'  // 开发环境
  : 'https://your-domain.com/api' // 生产环境
```

### 4. 运行项目

#### 方式一：HBuilderX（推荐）

1. 使用HBuilderX导入项目
2. 点击"运行" -> 选择运行平台
   - 运行到浏览器（H5）
   - 运行到微信开发者工具（小程序）
   - 运行到手机或模拟器（APP）

#### 方式二：CLI命令

```bash
# H5
npm run dev:h5

# 微信小程序
npm run dev:mp-weixin

# APP
npm run dev:app
```

### 5. 编译发布

```bash
# 编译H5
npm run build:h5

# 编译微信小程序
npm run build:mp-weixin

# 编译APP
npm run build:app
```

## 项目结构

```
uniapp-student/
├── api/                    # API接口
│   ├── auth.js            # 认证接口
│   ├── club.js            # 社团接口
│   ├── application.js     # 申请接口
│   └── message.js         # 消息接口
│
├── pages/                  # 页面
│   ├── index/             # 社团列表
│   ├── club-detail/       # 社团详情
│   ├── my-applications/   # 我的申请
│   ├── messages/          # 消息中心
│   ├── profile/           # 个人中心
│   ├── login/             # 登录
│   └── register/          # 注册
│
├── store/                  # 状态管理
│   └── user.js            # 用户状态
│
├── utils/                  # 工具函数
│   └── request.js         # 请求封装
│
├── static/                 # 静态资源
│   └── tabbar/            # 底部导航图标
│
├── App.vue                 # 应用入口
├── main.js                 # 主入口
├── manifest.json           # 应用配置
├── pages.json              # 页面配置
└── uni.scss                # 全局样式
```

## 页面说明

### 底部导航（Tabbar）

1. **社团** - 浏览所有社团
2. **申请** - 查看我的申请记录
3. **消息** - 接收通知消息
4. **我的** - 个人中心

### 主要页面流程

```
登录/注册
    ↓
社团列表 → 社团详情 → 提交申请
    ↓
我的申请 → 查看状态
    ↓
消息通知 → 查看面试信息
```

## 配置说明

### manifest.json

应用的全局配置文件，包含：
- 应用信息（名称、版本、图标）
- H5配置（路由模式、代理）
- 小程序配置（appid、权限）
- APP配置（权限、启动图）

**重要配置：**

```json
{
  "h5": {
    "devServer": {
      "proxy": {
        "/api": {
          "target": "http://localhost:3000",  // 后端地址
          "changeOrigin": true
        }
      }
    }
  }
}
```

### pages.json

页面路由配置，包含：
- 页面路径
- 导航栏样式
- TabBar配置

## API接口

所有API接口统一使用 `utils/request.js` 封装的请求方法：

```javascript
import { get, post } from '@/utils/request'

// GET请求
const data = await get('/clubs', { page: 1, limit: 10 })

// POST请求
const result = await post('/applications', formData)
```

**请求拦截器功能：**
- 自动添加Token
- 自动显示加载提示
- 统一错误处理
- 401自动跳转登录

## 状态管理（Pinia）

使用Pinia进行全局状态管理：

```javascript
import { useUserStore } from '@/store/user'

const userStore = useUserStore()

// 登录
await userStore.login({ username, password })

// 退出
userStore.logout()

// 获取用户信息
const user = userStore.user

// 判断登录状态
if (userStore.isLoggedIn) {
  // 已登录
}
```

## 注意事项

### 微信小程序

1. **配置appid**: 在 `manifest.json` 中配置你的小程序appid
2. **服务器域名**: 需要在微信公众平台配置合法域名
3. **权限申请**: 部分功能需要申请权限（如相机、相册）

### H5

1. **跨域问题**: 开发环境使用代理，生产环境需配置CORS
2. **路由模式**: 默认hash模式，可改为history模式
3. **图片路径**: 使用绝对路径或配置静态资源路径

### APP

1. **权限配置**: 在 `manifest.json` 中配置所需权限
2. **打包**: 需要使用HBuilderX打包或云打包
3. **图标**: 配置应用图标和启动图

## 开发建议

### 1. 代码规范

- 使用Vue 3 Composition API
- 组件名使用PascalCase
- 样式使用scoped避免污染

### 2. 性能优化

- 图片使用webp格式
- 列表使用虚拟滚动
- 避免过度渲染
- 合理使用缓存

### 3. 兼容性

- 使用条件编译处理平台差异
- 测试多端兼容性
- 注意各平台API差异

## 常见问题

### 1. 请求失败

- 检查后端服务是否启动
- 检查BASE_URL配置是否正确
- 查看network请求详情

### 2. 图片上传失败

- 检查uploadFile配置
- 确认后端接口正常
- 检查文件大小限制

### 3. 小程序white screen

- 检查appid配置
- 清除缓存重新编译
- 查看调试器错误信息

## 后续开发计划

- [ ] 个人资料编辑
- [ ] 密码修改功能
- [ ] 申请详情页
- [ ] 消息删除功能
- [ ] 搜索历史记录
- [ ] 社团收藏功能
- [ ] 分享功能

## 相关文档

- [uniapp官方文档](https://uniapp.dcloud.io/)
- [Vue 3文档](https://cn.vuejs.org/)
- [Pinia文档](https://pinia.vuejs.org/zh/)

## 联系我们

如有问题，请联系开发团队。

---

**注意**: 本项目仅为学生端，管理后台请使用 `../frontend` 中的Vue3 Web版本。





