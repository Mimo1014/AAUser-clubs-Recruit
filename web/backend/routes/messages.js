const express = require('express');
const router = express.Router();
const { Message, User, Club } = require('../models');
const { authMiddleware } = require('../middleware/auth');

// 获取我的消息列表
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20, isRead } = req.query;
    const offset = (page - 1) * limit;

    const where = { toUserId: req.user.id };
    if (isRead !== undefined) {
      where.isRead = isRead === 'true';
    }

    const { count, rows } = await Message.findAndCountAll({
      where,
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'username', 'realName']
        },
        {
          model: Club,
          as: 'club',
          attributes: ['id', 'name'],
          required: false
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createTime', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        messages: rows,
        total: count,
        page: parseInt(page),
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('获取消息列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取消息列表失败'
    });
  }
});

// 获取未读消息数量
router.get('/unread-count', authMiddleware, async (req, res) => {
  try {
    const count = await Message.count({
      where: {
        toUserId: req.user.id,
        isRead: false
      }
    });

    res.json({
      success: true,
      data: { count }
    });
  } catch (error) {
    console.error('获取未读消息数量失败:', error);
    res.status(500).json({
      success: false,
      message: '获取未读消息数量失败'
    });
  }
});

// 标记消息为已读
router.put('/:id/read', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const message = await Message.findByPk(id);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: '消息不存在'
      });
    }

    if (message.toUserId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: '无权操作此消息'
      });
    }

    await message.update({ isRead: true });

    res.json({
      success: true,
      message: '已标记为已读'
    });
  } catch (error) {
    console.error('标记消息失败:', error);
    res.status(500).json({
      success: false,
      message: '标记消息失败'
    });
  }
});

// 标记所有消息为已读
router.put('/read-all', authMiddleware, async (req, res) => {
  try {
    await Message.update(
      { isRead: true },
      { where: { toUserId: req.user.id, isRead: false } }
    );

    res.json({
      success: true,
      message: '所有消息已标记为已读'
    });
  } catch (error) {
    console.error('标记所有消息失败:', error);
    res.status(500).json({
      success: false,
      message: '标记所有消息失败'
    });
  }
});

// 删除消息
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const message = await Message.findByPk(id);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: '消息不存在'
      });
    }

    if (message.toUserId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: '无权删除此消息'
      });
    }

    await message.destroy();

    res.json({
      success: true,
      message: '消息已删除'
    });
  } catch (error) {
    console.error('删除消息失败:', error);
    res.status(500).json({
      success: false,
      message: '删除消息失败'
    });
  }
});

module.exports = router;





