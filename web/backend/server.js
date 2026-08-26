const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务（上传的图片等）
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 数据库连接
const { sequelize } = require('./config/database');

// 测试数据库连接
sequelize.authenticate()
  .then(() => console.log('✅ MySQL数据库连接成功'))
  .catch(err => console.error('❌ MySQL数据库连接失败:', err));

// 路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/clubs', require('./routes/clubs'));
app.use('/api/applications', require('./routes/applications'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/statistics', require('./routes/statistics'));
app.use('/api/upload', require('./routes/upload'));

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: '社团报名系统API服务运行中',
    timestamp: new Date()
  });
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error('错误:', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || '服务器内部错误'
  });
});

// 404处理
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: '接口不存在'
  });
});

// 启动服务器
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════╗
║   🎓 社团报名系统 API 服务已启动          ║
║   📡 端口: ${PORT}                           ║
║   🌍 地址: http://localhost:${PORT}         ║
║   📚 API文档: http://localhost:${PORT}/api  ║
╚═══════════════════════════════════════════╝
  `);
});

module.exports = app;

