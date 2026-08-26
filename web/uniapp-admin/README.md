# 社团报名系统 - 管理端（uni-app）

## 项目简介

这是社团报名系统的管理端应用，使用uni-app框架开发，可以在HBuilderX中打开和运行。管理员可以通过此应用审核学生申请、管理社团信息、查看数据统计等。

## 技术栈

- **框架**: uni-app (Vue 3)
- **状态管理**: Pinia
- **UI**: 原生组件 + 自定义样式
- **图表**: echarts (可选)
- **构建工具**: Vite

## 功能特性

### 核心功能

1. **管理员认证**
   - 管理员登录
   - 权限验证
   - 退出登录

2. **数据概览**
   - 实时数据统计
   - 快捷操作入口
   - 待处理事项提醒

3. **申请管理**
   - 申请列表查看
   - 申请详情查看
   - 快速审核（通过/拒绝/面试）
   - 申请筛选

4. **社团管理**
   - 社团列表
   - 添加/编辑社团
   - 社团状态管理

5. **用户管理**
   - 用户列表
   - 角色管理
   - 权限设置

6. **数据统计**
   - 申请数据统计
   - 趋势分析
   - 图表展示

## 项目结构

```
uniapp-admin/
├── pages/                      # 页面目录
│   ├── login/                 # 登录页
│   ├── dashboard/             # 数据概览
│   ├── applications/          # 申请列表
│   ├── application-detail/    # 申请详情
│   ├── clubs/                 # 社团管理
│   ├── club-form/             # 社团编辑
│   ├── users/                 # 用户管理
│   ├── statistics/            # 数据统计
│   └── profile/               # 个人中心
│
├── api/                       # API接口
│   ├── auth.js               # 认证接口
│   ├── application.js        # 申请接口
│   ├── club.js               # 社团接口
│   ├── user.js               # 用户接口
│   └── statistics.js         # 统计接口
│
├── store/                     # 状态管理
│   └── admin.js              # 管理员状态
│
├── utils/                     # 工具函数
│   └── request.js            # 请求封装
│
├── static/                    # 静态资源
│   └── tabbar/               # 底部导航图标
│
├── App.vue                    # 应用入口
├── main.js                    # 主入口文件
├── pages.json                 # 页面配置
├── manifest.json              # 应用配置
├── uni.scss                   # 全局样式变量
└── package.json               # 依赖配置
```

## 快速开始

### 1. 安装依赖

```bash
npm install --legacy-peer-deps
```

### 2. 配置后端API地址

编辑 `utils/request.js`，修改 `BASE_URL`：

```javascript
const BASE_URL = 'http://localhost:3000/api'  // 改为你的后端地址
```

### 3. 在HBuilderX中运行

1. 使用HBuilderX打开项目目录 `web/uniapp-admin`
2. 点击菜单：`运行` → `运行到浏览器` → `Chrome`
3. 或运行到微信开发者工具：`运行` → `运行到小程序模拟器` → `微信开发者工具`

### 4. 使用默认账号登录

- 用户名：`admin`
- 密码：`admin123`

## 运行模式

### H5模式（浏览器）

```bash
# 开发模式
npm run dev:h5

# 生产构建
npm run build:h5
```

访问：`http://localhost:8080`

### 微信小程序模式

```bash
# 开发模式
npm run dev:mp-weixin

# 生产构建
npm run build:mp-weixin
```

需要先在 `manifest.json` 中配置微信小程序的 `appid`。

## 页面说明

### 登录页 (pages/login/login.vue)

- 管理员账号密码登录
- 自动验证管理员权限
- 登录后跳转到数据概览页

### 数据概览 (pages/dashboard/dashboard.vue)

- 显示总体数据统计
- 快捷操作入口
- 待处理事项列表

### 申请管理 (pages/applications/applications.vue)

- 申请列表展示
- 状态筛选（全部/待审核/已通过/已拒绝）
- 快速审核操作
- 下拉刷新和上拉加载

### 申请详情 (pages/application-detail/application-detail.vue)

- 学生信息展示
- 申请信息详情
- 审核操作（通过/拒绝/面试）

### 社团管理 (pages/clubs/clubs.vue)

- 社团列表
- 添加新社团
- 编辑社团信息
- 社团状态管理

### 用户管理 (pages/users/users.vue)

- 用户列表
- 角色管理
- 用户权限设置

### 数据统计 (pages/statistics/statistics.vue)

- 数据概览卡片
- 申请趋势图表
- 社团热度统计

### 个人中心 (pages/profile/profile.vue)

- 管理员信息展示
- 修改密码
- 退出登录

## API接口说明

所有API接口都通过 `utils/request.js` 统一处理，包括：

- 自动添加 Authorization token
- 统一错误处理
- Loading提示
- Token过期自动跳转登录

### 接口调用示例

```javascript
import { getApplications } from '@/api/application'

// 获取申请列表
const res = await getApplications({
  status: 'pending',
  page: 1,
  pageSize: 10
})

if (res.success) {
  this.applications = res.data.list
}
```

## 状态管理

使用Pinia进行状态管理，主要包括：

### Admin Store (store/admin.js)

```javascript
import { useAdminStore } from '@/store/admin'

const adminStore = useAdminStore()

// 登录
await adminStore.login({ username, password })

// 退出
adminStore.logout()

// 获取管理员信息
const admin = adminStore.admin

// 判断是否超级管理员
if (adminStore.isSuperAdmin) {
  // 超级管理员权限操作
}
```

## 样式说明

### 全局样式变量 (uni.scss)

定义了项目的颜色、间距、字体等全局变量：

```scss
$uni-color-primary: #409eff;
$uni-color-success: #67c23a;
$uni-color-warning: #e6a23c;
$uni-color-danger: #f56c6c;
```

### 通用样式类

在 `App.vue` 中定义了常用的样式类：

- `.card` - 卡片样式
- `.btn-primary` - 主要按钮
- `.status-tag` - 状态标签
- `.flex-between` - flex布局
- 等等

## 权限管理

### 角色说明

- **superAdmin**: 超级管理员，拥有所有权限
- **admin**: 普通管理员，只能管理自己社团的申请

### 权限验证

```javascript
import { useAdminStore } from '@/store/admin'

const adminStore = useAdminStore()

// 检查是否是超级管理员
if (adminStore.isSuperAdmin) {
  // 显示超级管理员功能
}

// 检查是否有管理员权限
if (adminStore.isAdmin) {
  // 显示管理员功能
}
```

## 注意事项

1. **依赖安装**: 如果遇到依赖冲突，使用 `--legacy-peer-deps` 参数
2. **API地址**: 确保 `utils/request.js` 中的 `BASE_URL` 配置正确
3. **后端服务**: 确保后端服务已启动并可访问
4. **权限验证**: 只有管理员角色才能登录管理端

## 常见问题

### 1. 依赖安装失败

```bash
# 删除node_modules和lock文件
rm -rf node_modules package-lock.json

# 重新安装
npm install --registry=https://registry.npmmirror.com --legacy-peer-deps
```

### 2. 无法连接后端API

检查：
- 后端服务是否启动
- `utils/request.js` 中的 `BASE_URL` 是否正确
- 网络连接是否正常

### 3. 登录后提示无权限

确保登录账号的 `role` 字段为 `admin` 或 `superAdmin`。

### 4. 页面显示异常

尝试：
- 清除浏览器缓存
- 重新编译项目
- 检查HBuilderX控制台错误信息

## 开发建议

1. **使用HBuilderX**: 推荐使用HBuilderX进行开发，支持更好的uni-app特性
2. **代码规范**: 遵循Vue 3和uni-app的最佳实践
3. **组件复用**: 将通用组件抽取到 `components/` 目录
4. **样式管理**: 使用SCSS编写样式，利用变量和嵌套
5. **接口封装**: 保持API接口的统一封装和错误处理

## 后续优化

- [ ] 添加更多图表展示
- [ ] 实现批量操作功能
- [ ] 添加导出数据功能
- [ ] 优化移动端适配
- [ ] 添加消息推送功能

## 技术支持

如有问题，请查看：
- [uni-app官方文档](https://uniapp.dcloud.net.cn/)
- [Vue 3文档](https://cn.vuejs.org/)
- [Pinia文档](https://pinia.vuejs.org/zh/)

## 许可证

MIT License



