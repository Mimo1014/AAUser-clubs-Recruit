const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Message = sequelize.define('Message', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  fromUserId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '发送者用户ID'
  },
  toUserId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '接收者用户ID'
  },
  clubId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '相关社团ID'
  },
  applicationId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '相关申请ID'
  },
  type: {
    type: DataTypes.ENUM('approval', 'interview', 'system'),
    defaultValue: 'system',
    comment: '消息类型'
  },
  title: {
    type: DataTypes.STRING(200),
    allowNull: false,
    comment: '消息标题'
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '消息内容'
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: '是否已读'
  }
}, {
  tableName: 'messages',
  indexes: [
    { fields: ['toUserId'] },
    { fields: ['isRead'] },
    { fields: ['createTime'] }
  ]
});

module.exports = Message;





