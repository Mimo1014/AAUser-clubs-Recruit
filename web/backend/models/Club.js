const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Club = sequelize.define('Club', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    comment: '社团名称'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '社团介绍'
  },
  logo: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '社团logo图片URL'
  },
  bannerImage: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '横幅图片URL'
  },
  contactInfo: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '联系方式'
  },
  adminUserId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '社团管理员用户ID'
  },
  departments: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: '部门列表JSON数据'
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive'),
    defaultValue: 'active',
    comment: '状态'
  }
}, {
  tableName: 'clubs',
  indexes: [
    { fields: ['status'] },
    { fields: ['adminUserId'] }
  ]
});

module.exports = Club;





