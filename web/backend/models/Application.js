const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Application = sequelize.define('Application', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '申请人用户ID'
  },
  clubId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    comment: '社团ID'
  },
  departmentId: {
    type: DataTypes.STRING(50),
    allowNull: true,
    comment: '部门ID'
  },
  departmentName: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: '部门名称'
  },
  type: {
    type: DataTypes.ENUM('member', 'officer'),
    allowNull: false,
    comment: '申请类型：member-社员, officer-干事'
  },
  personalPhoto: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '个人照片URL'
  },
  lifeExperience: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '生活经历'
  },
  expectedGain: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '想要的收获'
  },
  selfIntroduction: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '自我介绍'
  },
  specialSkills: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '特长技能'
  },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected', 'interview'),
    defaultValue: 'pending',
    comment: '状态：pending-待审核, approved-通过, rejected-拒绝, interview-面试通知'
  },
  reviewerId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: '审核人用户ID'
  },
  reviewTime: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: '审核时间'
  },
  reviewNote: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '审核备注'
  },
  interviewTime: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: '面试时间'
  },
  interviewLocation: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: '面试地点'
  },
  interviewNote: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: '面试说明'
  }
}, {
  tableName: 'applications',
  indexes: [
    { fields: ['userId'] },
    { fields: ['clubId'] },
    { fields: ['status'] },
    { fields: ['createTime'] }
  ]
});

module.exports = Application;





