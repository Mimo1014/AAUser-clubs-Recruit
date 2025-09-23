# 数据库优化指南

## 必须添加的索引

### 1. clubs 集合索引
```javascript
// 在云开发控制台 → 数据库 → clubs集合 → 索引管理中添加：

// 索引1：状态查询优化
{
  "status": 1
}

// 索引2：分类和状态复合查询
{
  "category": 1,
  "status": 1
}

// 索引3：创建时间排序
{
  "createTime": -1
}
```

### 2. applications 集合索引
```javascript
// 索引1：用户申请查询
{
  "_openid": 1,
  "createTime": -1
}

// 索引2：社团申请管理
{
  "clubId": 1,
  "status": 1,
  "createTime": -1
}

// 索引3：审核状态查询
{
  "status": 1,
  "createTime": -1
}

// 索引4：部门申请查询（干事申请）
{
  "clubId": 1,
  "primaryDepartmentId": 1,
  "status": 1
}

// 索引5：当前阶段查询（干事申请）
{
  "clubId": 1,
  "currentStage": 1,
  "status": 1
}
```

### 3. users 集合索引
```javascript
// 索引1：角色查询
{
  "role": 1
}

// 索引2：社团管理员查询
{
  "role": 1,
  "clubId": 1
}

// 索引3：部门管理员查询
{
  "role": 1,
  "departmentId": 1
}
```

## 查询优化规则

### 1. 限制返回字段
```javascript
// ❌ 错误：返回所有字段
db.collection('clubs').get()

// ✅ 正确：只返回需要的字段
db.collection('clubs')
  .field({
    name: true,
    category: true,
    description: true,
    memberCount: true
  })
  .get()
```

### 2. 使用分页
```javascript
// ❌ 错误：一次加载所有数据
db.collection('applications').get()

// ✅ 正确：分页加载
db.collection('applications')
  .skip(page * pageSize)
  .limit(pageSize)
  .get()
```

### 3. 合理使用缓存
```javascript
// 缓存不常变化的数据
const CACHE_DURATION = 5 * 60 * 1000 // 5分钟
let clubsCache = null
let clubsCacheTime = 0

function getCachedClubs() {
  const now = Date.now()
  if (clubsCache && (now - clubsCacheTime) < CACHE_DURATION) {
    return Promise.resolve(clubsCache)
  }
  
  return loadClubsFromDB().then(clubs => {
    clubsCache = clubs
    clubsCacheTime = now
    return clubs
  })
}
```

## 云开发套餐建议

### 当前需求分析
- 3000人学校
- 预估高峰期300人并发
- 每人平均10次数据库操作
- 高峰期QPS需求：3000次/分钟 = 50QPS

### 推荐套餐
**专业版1** (¥300/月)：
- 数据库QPS：200/秒
- 云函数调用：500万次/月
- 存储：50GB
- CDN流量：500GB/月

这个配置足以支持3000人学校的需求。 