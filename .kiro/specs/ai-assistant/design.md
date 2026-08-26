# 设计文档 - 团团助手 AI 功能

## 概述

团团助手是一个集成在"百团大战"小程序中的智能 AI 问答助手，基于百度文心一言 API 实现。它能够回答关于社团招新的各类问题，支持多轮对话，并根据用户的实时数据（如申请状态）提供个性化回答。

## 架构

### 整体架构

```
┌─────────────────┐
│   小程序前端     │
│  (对话界面)      │
└────────┬────────┘
         │ wx.cloud.callFunction
         ▼
┌─────────────────┐
│   云函数层       │
│  (aiAssistant)  │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌────────┐ ┌──────────────┐
│云数据库│ │百度文心一言API│
│(知识库)│ │  (AI 服务)    │
└────────┘ └──────────────┘
```

### 技术栈

- **前端**: 微信小程序原生框架
- **后端**: 微信云开发云函数 (Node.js)
- **数据库**: 微信云开发云数据库 (MongoDB)
- **AI 服务**: 百度文心一言 API (ERNIE-Bot-turbo)
- **存储**: 云数据库 + 本地缓存

## 组件和接口

### 1. 前端组件

#### 1.1 AI 助手入口组件 (ai-entry)

**位置**:
- 普通用户: 快速入口区域，替换"管理后台"位置
- 管理员: 快速入口区域第二行，横向占满

**属性**:
```javascript
{
  userRole: String, // 'student' | 'admin'
  isLogin: Boolean
}
```

**样式**:
```css
.ai-entry {
  width: 100%; /* 管理员模式 */
  height: 80rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
```

#### 1.2 对话页面组件 (chat-page)

**功能**:
- 显示对话历史
- 输入框和发送按钮
- 加载状态提示
- 清空对话功能

**数据结构**:
```javascript
{
  messages: [
    {
      id: String,
      role: 'user' | 'assistant',
      content: String,
      timestamp: Number
    }
  ],
  isLoading: Boolean,
  inputText: String
}
```

### 2. 云函数接口

#### 2.1 aiAssistant 云函数

**入口函数**: `index.js`

**请求参数**:
```javascript
{
  action: String, // 'chat' | 'clearHistory'
  message: String, // 用户消息（action=chat时必填）
  sessionId: String // 会话ID（可选，用于多轮对话）
}
```

**响应数据**:
```javascript
{
  success: Boolean,
  data: {
    reply: String, // AI 回复内容
    sessionId: String, // 会话ID
    timestamp: Number
  },
  error: String // 错误信息（失败时）
}
```

#### 2.2 内部模块

**aiService.js** - AI 服务模块
```javascript
class AIService {
  async chat(message, context, knowledgeBase) {
    // 调用百度文心一言 API
    // 返回 AI 响应
  }
  
  async getAccessToken() {
    // 获取百度 API access_token
  }
}
```

**knowledgeService.js** - 知识库服务模块
```javascript
class KnowledgeService {
  async searchFAQ(query) {
    // 搜索常见问答
  }
  
  async getClubInfo(clubName) {
    // 获取社团信息
  }
  
  async getUserApplications(openid) {
    // 获取用户申请状态
  }
}
```

**sessionManager.js** - 会话管理模块
```javascript
class SessionManager {
  async getSession(sessionId) {
    // 获取会话上下文
  }
  
  async saveMessage(sessionId, role, content) {
    // 保存消息到会话
  }
  
  async clearSession(sessionId) {
    // 清空会话
  }
}
```

### 3. 数据库集合

#### 3.1 ai_sessions (会话集合)

```javascript
{
  _id: String, // 会话ID
  _openid: String, // 用户openid
  messages: [
    {
      role: String, // 'user' | 'assistant'
      content: String,
      timestamp: Number
    }
  ],
  createTime: Date,
  updateTime: Date
}
```

**索引**:
```javascript
db.ai_sessions.createIndex({"_openid": 1})
db.ai_sessions.createIndex({"updateTime": -1})
```

#### 3.2 ai_knowledge (知识库集合)

```javascript
{
  _id: ObjectId,
  category: String, // 'faq' | 'guide' | 'policy'
  question: String, // 问题
  answer: String, // 答案
  keywords: [String], // 关键词
  priority: Number, // 优先级 (1-10)
  createTime: Date,
  updateTime: Date
}
```

**索引**:
```javascript
db.ai_knowledge.createIndex({"category": 1})
db.ai_knowledge.createIndex({"keywords": 1})
db.ai_knowledge.createIndex({"priority": -1})
```

## 数据模型

### 会话上下文模型

```javascript
class SessionContext {
  constructor(sessionId, openid) {
    this.sessionId = sessionId;
    this.openid = openid;
    this.messages = []; // 最多保留10条
    this.createTime = Date.now();
    this.updateTime = Date.now();
  }
  
  addMessage(role, content) {
    this.messages.push({
      role,
      content,
      timestamp: Date.now()
    });
    
    // 保留最新10条
    if (this.messages.length > 10) {
      this.messages = this.messages.slice(-10);
    }
    
    this.updateTime = Date.now();
  }
  
  getContext() {
    return this.messages.map(m => ({
      role: m.role,
      content: m.content
    }));
  }
}
```

### 知识库查询模型

```javascript
class KnowledgeQuery {
  constructor(query) {
    this.query = query;
    this.keywords = this.extractKeywords(query);
  }
  
  extractKeywords(text) {
    // 提取关键词：社团名称、报名、申请、审核等
    const keywords = [];
    
    // 匹配社团相关
    if (/社团|club/i.test(text)) keywords.push('社团');
    if (/报名|申请/i.test(text)) keywords.push('报名');
    if (/审核|状态/i.test(text)) keywords.push('审核');
    if (/干事|社员/i.test(text)) keywords.push('角色');
    
    return keywords;
  }
  
  async search(db) {
    // 根据关键词搜索知识库
    const results = await db.collection('ai_knowledge')
      .where({
        keywords: db.command.in(this.keywords)
      })
      .orderBy('priority', 'desc')
      .limit(5)
      .get();
    
    return results.data;
  }
}
```

### AI 请求模型

```javascript
class AIRequest {
  constructor(userMessage, context, knowledgeBase) {
    this.userMessage = userMessage;
    this.context = context; // 历史对话
    this.knowledgeBase = knowledgeBase; // 相关知识
  }
  
  buildPrompt() {
    let prompt = '你是"团团助手"，一个专门帮助学生了解社团招新的AI助手。\n\n';
    
    // 添加知识库信息
    if (this.knowledgeBase.length > 0) {
      prompt += '以下是相关的知识库信息：\n';
      this.knowledgeBase.forEach(kb => {
        prompt += `Q: ${kb.question}\nA: ${kb.answer}\n\n`;
      });
    }
    
    // 添加对话历史
    if (this.context.length > 0) {
      prompt += '对话历史：\n';
      this.context.forEach(msg => {
        prompt += `${msg.role === 'user' ? '用户' : '助手'}: ${msg.content}\n`;
      });
    }
    
    prompt += `\n用户: ${this.userMessage}\n助手: `;
    
    return prompt;
  }
  
  toAPIFormat() {
    return {
      messages: [
        {
          role: 'user',
          content: this.buildPrompt()
        }
      ]
    };
  }
}
```

## 正确性属性

*属性是一个特征或行为，应该在系统的所有有效执行中保持为真——本质上是关于系统应该做什么的正式声明。属性作为人类可读规范和机器可验证正确性保证之间的桥梁。*

