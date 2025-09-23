# 数据库设置完整指南

## 🎯 问题解决方案

您遇到的错误主要是：
1. **图片加载失败**：云存储图片路径问题
2. **数据库权限错误**：数据库集合和权限未设置
3. **索引缺失**：查询性能优化需要

## 📝 步骤一：创建数据库集合

在**微信开发者工具** → **云开发** → **数据库**中：

### 1. 创建以下集合：
- `users` - 用户信息
- `clubs` - 社团信息  
- `applications` - 申请记录
- `messages` - 消息记录
- `statistics` - 统计数据

### 2. 设置集合权限

对于每个集合，点击**设置** → **权限设置**：

#### users 集合权限：
```javascript
// 读权限
true

// 写权限  
doc._openid == auth.openid
```

#### clubs 集合权限：
```javascript
// 读权限
true

// 写权限
auth.role == "superAdmin"
```

#### applications 集合权限：
```javascript
// 读权限
doc._openid == auth.openid || (auth.role == "admin" && doc.clubId == auth.clubId) || auth.role == "superAdmin"

// 写权限
doc._openid == auth.openid || (auth.role == "admin" && doc.clubId == auth.clubId) || auth.role == "superAdmin"
```

#### messages 集合权限：
```javascript
// 读权限
doc.toOpenid == auth.openid || doc.fromOpenid == auth.openid || auth.role == "admin" || auth.role == "superAdmin"

// 写权限
auth.role == "admin" || auth.role == "superAdmin"
```

#### statistics 集合权限：
```javascript
// 读权限
auth.role == "admin" || auth.role == "superAdmin"

// 写权限
auth.role == "superAdmin"
```

## 📊 步骤二：创建数据库索引

在**云开发控制台** → **数据库** → 选择集合 → **索引管理**中创建：

### users 集合索引：
```javascript
db.collection('users').createIndex({"openid": 1}, { unique: true })
db.collection('users').createIndex({"role": 1})
db.collection('users').createIndex({"clubId": 1})
```

### clubs 集合索引：
```javascript
db.collection('clubs').createIndex({"status": 1})
db.collection('clubs').createIndex({"category": 1})
db.collection('clubs').createIndex({"name": 1})
```

### applications 集合索引：
```javascript
db.collection('applications').createIndex({"_openid": 1})
db.collection('applications').createIndex({"clubId": 1})
db.collection('applications').createIndex({"status": 1})
db.collection('applications').createIndex({"createTime": -1})
db.collection('applications').createIndex({"clubId": 1, "status": 1})
```

### messages 集合索引：
```javascript
db.collection('messages').createIndex({"toOpenid": 1})
db.collection('messages').createIndex({"fromOpenid": 1})
db.collection('messages').createIndex({"createTime": -1})
db.collection('messages').createIndex({"isRead": 1})
```

### statistics 集合索引：
```javascript
db.collection('statistics').createIndex({"type": 1})
db.collection('statistics').createIndex({"date": -1})
```

## 🏢 步骤三：添加社团数据

在**云开发控制台** → **数据库** → **clubs集合**中，点击**添加记录**，复制以下JSON数据：

```json
[
  {
    "name": "计算机协会",
    "description": "专注于编程技术交流与学习",
    "category": "技术",
    "logo": "cloud://mimo1314-0gp1aimk043b838e.6d69-mimo1314-0gp1aimk043b838e-1364767336/images/clubs/logos/computer.png",
    "bannerImage": "cloud://mimo1314-0gp1aimk043b838e.6d69-mimo1314-0gp1aimk043b838e-1364767336/images/clubs/banners/computer-banner.jpg",
    "introduction": "计算机协会成立于2020年，致力于为广大学生提供编程学习和技术交流的平台。我们定期举办技术讲座、编程竞赛和项目实战活动。",
    "requirements": "对编程有兴趣，愿意学习新技术",
    "contactInfo": {
      "qq": "123456789",
      "wechat": "computer_club",
      "email": "computer@school.edu"
    },
    "departments": [
      {
        "name": "前端开发部",
        "description": "负责Web前端技术研究",
        "requirements": "熟悉HTML/CSS/JavaScript"
      },
      {
        "name": "后端开发部",
        "description": "负责服务器端开发", 
        "requirements": "了解Java/Python/Node.js等"
      },
      {
        "name": "移动开发部",
        "description": "负责移动应用开发",
        "requirements": "对Android/iOS开发有兴趣"
      }
    ],
    "status": "active",
    "memberCount": 0,
    "adminOpenid": "",
    "createTime": "2024-01-01T00:00:00.000Z",
    "updateTime": "2024-01-01T00:00:00.000Z"
  },
  {
    "name": "摄影社",
    "description": "用镜头记录美好生活",
    "category": "艺术",
    "logo": "cloud://mimo1314-0gp1aimk043b838e.6d69-mimo1314-0gp1aimk043b838e-1364767336/images/clubs/logos/photography.png",
    "bannerImage": "cloud://mimo1314-0gp1aimk043b838e.6d69-mimo1314-0gp1aimk043b838e-1364767336/images/clubs/banners/photography-banner.jpg",
    "introduction": "摄影社汇聚了热爱摄影的同学们，我们一起探索摄影技巧，分享作品，组织外拍活动。",
    "requirements": "热爱摄影，有一定的摄影基础",
    "contactInfo": {
      "qq": "987654321",
      "wechat": "photo_club",
      "email": "photo@school.edu"
    },
    "departments": [
      {
        "name": "人像摄影部",
        "description": "专注人像摄影技巧",
        "requirements": "对人像摄影有兴趣"
      },
      {
        "name": "风景摄影部",
        "description": "专注自然风景摄影",
        "requirements": "喜欢户外活动"
      },
      {
        "name": "后期制作部",
        "description": "负责照片后期处理",
        "requirements": "熟悉PS/LR等软件"
      }
    ],
    "status": "active",
    "memberCount": 0,
    "adminOpenid": "",
    "createTime": "2024-01-01T00:00:00.000Z",
    "updateTime": "2024-01-01T00:00:00.000Z"
  },
  {
    "name": "篮球社",
    "description": "挥洒汗水，享受篮球的快乐",
    "category": "体育",
    "logo": "cloud://mimo1314-0gp1aimk043b838e.6d69-mimo1314-0gp1aimk043b838e-1364767336/images/clubs/logos/basketball.png",
    "bannerImage": "cloud://mimo1314-0gp1aimk043b838e.6d69-mimo1314-0gp1aimk043b838e-1364767336/images/clubs/banners/basketball-banner.jpg",
    "introduction": "篮球社为篮球爱好者提供训练和比赛的机会，我们定期组织友谊赛和技术训练。",
    "requirements": "热爱篮球运动，身体健康",
    "contactInfo": {
      "qq": "456789123",
      "wechat": "basketball_club",
      "email": "basketball@school.edu"
    },
    "departments": [
      {
        "name": "男子篮球队",
        "description": "男子篮球训练和比赛",
        "requirements": "男生，有篮球基础"
      },
      {
        "name": "女子篮球队",
        "description": "女子篮球训练和比赛",
        "requirements": "女生，热爱篮球"
      },
      {
        "name": "裁判组",
        "description": "负责比赛裁判工作",
        "requirements": "了解篮球规则"
      }
    ],
    "status": "active",
    "memberCount": 0,
    "adminOpenid": "",
    "createTime": "2024-01-01T00:00:00.000Z",
    "updateTime": "2024-01-01T00:00:00.000Z"
  }
]
```

## 🖼️ 步骤四：上传图片到云存储

在**云开发** → **存储**中按以下结构上传图片：

```
/images/
├── icons/
│   ├── home.png
│   ├── home-active.png
│   ├── clubs.png
│   ├── clubs-active.png
│   ├── profile.png
│   ├── profile-active.png
│   ├── search.png
│   ├── camera.png
│   ├── contact.png
│   ├── wechat.png
│   └── admin.png
├── system/
│   ├── banner.jpg
│   ├── default-avatar.png
│   ├── default-logo.png
│   ├── default-banner.jpg
│   └── empty.png
├── clubs/
│   ├── logos/
│   │   ├── computer.png
│   │   ├── photography.png
│   │   └── basketball.png
│   └── banners/
│       ├── computer-banner.jpg
│       ├── photography-banner.jpg
│       └── basketball-banner.jpg
└── uploads/
    ├── avatars/
    └── applications/
```

## ⚡ 步骤五：部署云函数

在**微信开发者工具**中：

1. 右键点击 `cloudfunctions/login` → **上传并部署：云端安装依赖**
2. 右键点击 `cloudfunctions/application` → **上传并部署：云端安装依赖**

## 🧪 步骤六：测试功能

1. **重新编译小程序**
2. **测试首页加载**
3. **测试社团列表**
4. **测试用户登录**

## ❗ 常见问题解决

### 1. 图片显示不出来
- 检查云存储中是否有对应图片
- 确认图片路径格式正确
- 查看控制台是否有404错误

### 2. 数据库权限错误
- 确认集合权限设置正确
- 检查用户角色是否正确设置

### 3. 云函数调用失败
- 确认云函数已正确部署
- 检查云函数日志查看错误信息

完成以上步骤后，您的小程序就可以正常运行了！🚀 