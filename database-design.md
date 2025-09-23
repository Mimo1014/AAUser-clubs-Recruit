# 数据库设计文档

## 集合结构设计

### 1. users 用户集合
```javascript
{
  _id: ObjectId,
  _openid: String, // 微信openid
  nickName: String, // 用户昵称
  avatarUrl: String, // 头像URL
  role: String, // 用户角色: 'student', 'admin', 'superAdmin'
  clubId: String, // 社团管理员所管理的社团ID（仅admin角色有效）
  studentId: String, // 学号
  realName: String, // 真实姓名
  phone: String, // 联系电话
  major: String, // 专业
  grade: String, // 年级
  createTime: Date,
  updateTime: Date
}
```

### 2. clubs 社团集合
```javascript
{
  _id: ObjectId,
  name: String, // 社团名称
  description: String, // 社团介绍
  logo: String, // 社团logo图片URL
  bannerImage: String, // 横幅图片URL
  contactInfo: String, // 联系方式
  adminOpenid: String, // 社团管理员openid
  departments: Array, // 部门列表
  /*
  departments: [
    {
      id: String,
      name: String, // 部门名称
      description: String, // 部门描述
      maxMembers: Number, // 最大成员数
      maxOfficers: Number // 最大干事数
    }
  ]
  */
  status: String, // 状态: 'active', 'inactive'
  createTime: Date,
  updateTime: Date
}
```

### 3. applications 报名申请集合
```javascript
{
  _id: ObjectId,
  _openid: String, // 申请人openid
  clubId: String, // 社团ID
  departmentId: String, // 部门ID
  type: String, // 申请类型: 'member'(社员), 'officer'(干事)
  
  // 申请信息
  personalPhoto: String, // 个人照片URL
  lifeExperience: String, // 生活经历
  expectedGain: String, // 想要的收获
  selfIntroduction: String, // 自我介绍
  specialSkills: String, // 特长技能
  
  // 审核状态
  status: String, // 状态: 'pending'(待审核), 'approved'(通过), 'rejected'(拒绝), 'interview'(面试通知)
  reviewerId: String, // 审核人openid
  reviewTime: Date, // 审核时间
  reviewNote: String, // 审核备注
  
  // 面试信息（仅干事申请）
  interviewTime: Date, // 面试时间
  interviewLocation: String, // 面试地点
  interviewNote: String, // 面试说明
  
  createTime: Date,
  updateTime: Date
}
```

### 4. messages 消息集合
```javascript
{
  _id: ObjectId,
  fromOpenid: String, // 发送者openid
  toOpenid: String, // 接收者openid
  clubId: String, // 相关社团ID
  applicationId: String, // 相关申请ID
  type: String, // 消息类型: 'approval', 'interview', 'system'
  title: String, // 消息标题
  content: String, // 消息内容
  isRead: Boolean, // 是否已读
  createTime: Date
}
```

### 5. statistics 统计集合
```javascript
{
  _id: ObjectId,
  clubId: String, // 社团ID
  date: String, // 统计日期 YYYY-MM-DD
  memberApplications: Number, // 社员申请数
  officerApplications: Number, // 干事申请数
  approvedMembers: Number, // 通过的社员数
  approvedOfficers: Number, // 通过的干事数
  totalApplications: Number, // 总申请数
  createTime: Date
}
```

## 权限设计

### 数据库权限规则
1. **普通学生 (student)**
   - 只能读取社团信息
   - 只能创建和查看自己的申请记录
   - 只能接收消息，不能发送

2. **社团管理员 (admin)**
   - 只能查看和管理自己社团的申请
   - 可以审核申请、发送消息
   - 可以查看自己社团的统计数据

3. **超级管理员 (superAdmin)**
   - 可以管理所有社团信息
   - 可以查看所有数据和统计信息
   - 可以设置其他用户的权限

## 索引设计
```javascript
// users集合
db.users.createIndex({"_openid": 1})
db.users.createIndex({"role": 1})

// clubs集合
db.clubs.createIndex({"status": 1})

// applications集合
db.applications.createIndex({"_openid": 1})
db.applications.createIndex({"clubId": 1})
db.applications.createIndex({"status": 1})
db.applications.createIndex({"createTime": -1})

// messages集合
db.messages.createIndex({"toOpenid": 1})
db.messages.createIndex({"isRead": 1})
``` 