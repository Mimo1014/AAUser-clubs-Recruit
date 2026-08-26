const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  username: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    comment: '用户名'
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false,
    comment: '密码（加密后）'
  },
  role: {
    type: DataTypes.ENUM('student', 'admin', 'superAdmin'),
    defaultValue: 'student',
    comment: '用户角色'
  },
  clubId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '社团管理员所管理的社团ID'
  },
  studentId: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '学号'
  },
  realName: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '真实姓名'
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true,
    comment: '联系电话'
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: '电子邮箱'
  },
  major: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: '专业'
  },
  grade: {
    type: DataTypes.STRING(20),
    allowNull: true,
    comment: '年级'
  },
  avatarUrl: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '头像URL'
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive'),
    defaultValue: 'active',
    comment: '账号状态'
  }
}, {
  tableName: 'users',
  indexes: [
    { fields: ['username'], unique: true },
    { fields: ['role'] },
    { fields: ['studentId'] }
  ]
});

module.exports = User;





