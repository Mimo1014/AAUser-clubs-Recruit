const express = require('express');
const router = express.Router();
const { User } = require('../models');
const { authMiddleware, requireSuperAdmin } = require('../middleware/auth');

// 获取用户列表（仅超级管理员）
router.get('/', authMiddleware, requireSuperAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, role, keyword } = req.query;
    const offset = (page - 1) * limit;

    const where = {};
    if (role) where.role = role;
    if (keyword) {
      where[Op.or] = [
        { username: { [Op.like]: `%${keyword}%` } },
        { realName: { [Op.like]: `%${keyword}%` } },
        { studentId: { [Op.like]: `%${keyword}%` } }
      ];
    }

    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['password'] },
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createTime', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        users: rows,
        total: count,
        page: parseInt(page),
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('获取用户列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取用户列表失败'
    });
  }
});

// 更新用户信息
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { realName, phone, email, major, grade, avatarUrl } = req.body;
    
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    await user.update({
      realName,
      phone,
      email,
      major,
      grade,
      avatarUrl
    });

    res.json({
      success: true,
      message: '资料更新成功',
      data: {
        id: user.id,
        username: user.username,
        realName: user.realName,
        phone: user.phone,
        email: user.email,
        major: user.major,
        grade: user.grade,
        avatarUrl: user.avatarUrl
      }
    });
  } catch (error) {
    console.error('更新用户信息失败:', error);
    res.status(500).json({
      success: false,
      message: '更新用户信息失败'
    });
  }
});

// 设置用户角色（仅超级管理员）
router.put('/:id/role', authMiddleware, requireSuperAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { role, clubId } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    await user.update({ role, clubId: role === 'admin' ? clubId : null });

    res.json({
      success: true,
      message: '角色设置成功'
    });
  } catch (error) {
    console.error('设置用户角色失败:', error);
    res.status(500).json({
      success: false,
      message: '设置用户角色失败'
    });
  }
});

module.exports = router;





