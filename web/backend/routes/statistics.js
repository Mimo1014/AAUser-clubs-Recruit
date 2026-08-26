const express = require('express');
const router = express.Router();
const { Application, Club, User } = require('../models');
const { authMiddleware, requireAdmin } = require('../middleware/auth');
const { sequelize } = require('../config/database');
const { QueryTypes } = require('sequelize');

// 获取社团申请统计
router.get('/club/:clubId', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const { clubId } = req.params;

    // 权限检查
    if (req.user.role === 'admin' && req.user.clubId != clubId) {
      return res.status(403).json({
        success: false,
        message: '无权查看此社团的统计数据'
      });
    }

    // 总申请数
    const totalApplications = await Application.count({
      where: { clubId }
    });

    // 按类型统计
    const typeStats = await Application.findAll({
      where: { clubId },
      attributes: [
        'type',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      group: ['type'],
      raw: true
    });

    // 按状态统计
    const statusStats = await Application.findAll({
      where: { clubId },
      attributes: [
        'status',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      group: ['status'],
      raw: true
    });

    // 按部门统计
    const departmentStats = await Application.findAll({
      where: { clubId },
      attributes: [
        'departmentName',
        'type',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      group: ['departmentName', 'type'],
      raw: true
    });

    // 每日申请趋势（最近30天）
    const dailyTrend = await sequelize.query(
      `SELECT DATE(createTime) as date, COUNT(*) as count
       FROM applications
       WHERE clubId = :clubId AND createTime >= DATE_SUB(NOW(), INTERVAL 30 DAY)
       GROUP BY DATE(createTime)
       ORDER BY date`,
      {
        replacements: { clubId },
        type: QueryTypes.SELECT
      }
    );

    res.json({
      success: true,
      data: {
        totalApplications,
        typeStats,
        statusStats,
        departmentStats,
        dailyTrend
      }
    });
  } catch (error) {
    console.error('获取统计数据失败:', error);
    res.status(500).json({
      success: false,
      message: '获取统计数据失败'
    });
  }
});

// 获取系统整体统计（仅超级管理员）
router.get('/system', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'superAdmin') {
      return res.status(403).json({
        success: false,
        message: '需要超级管理员权限'
      });
    }

    // 用户统计
    const totalUsers = await User.count();
    const studentCount = await User.count({ where: { role: 'student' } });
    const adminCount = await User.count({ where: { role: 'admin' } });

    // 社团统计
    const totalClubs = await Club.count();
    const activeClubs = await Club.count({ where: { status: 'active' } });

    // 申请统计
    const totalApplications = await Application.count();
    const pendingApplications = await Application.count({ where: { status: 'pending' } });
    const approvedApplications = await Application.count({ where: { status: 'approved' } });

    // 最活跃的社团
    const topClubs = await sequelize.query(
      `SELECT c.id, c.name, COUNT(a.id) as applicationCount
       FROM clubs c
       LEFT JOIN applications a ON c.id = a.clubId
       GROUP BY c.id, c.name
       ORDER BY applicationCount DESC
       LIMIT 10`,
      { type: QueryTypes.SELECT }
    );

    res.json({
      success: true,
      data: {
        users: { total: totalUsers, students: studentCount, admins: adminCount },
        clubs: { total: totalClubs, active: activeClubs },
        applications: { total: totalApplications, pending: pendingApplications, approved: approvedApplications },
        topClubs
      }
    });
  } catch (error) {
    console.error('获取系统统计失败:', error);
    res.status(500).json({
      success: false,
      message: '获取系统统计失败'
    });
  }
});

module.exports = router;





