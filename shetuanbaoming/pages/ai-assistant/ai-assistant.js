const app = getApp()

Page({
  data: {
    inputText: '',
    isThinking: false,
    scrollIntoView: '',
    sessionId: '',
    messages: []
  },

  onLoad() {
    if (!app.globalData.openid) {
      wx.showToast({ title: '请先登录后使用', icon: 'none' })
      setTimeout(() => wx.navigateBack({ delta: 1 }), 1000)
      return
    }

    const welcome = {
      id: `w-${Date.now()}`,
      role: 'assistant',
      content: '你好，我是团团助手。你可以问我社团信息、报名流程、申请状态等问题。',
      timeText: this.formatNow()
    }

    this.setData({
      sessionId: `${app.globalData.openid}-${Date.now()}`,
      messages: [welcome]
    }, this.scrollToBottom)
  },

  onInputChange(e) {
    this.setData({ inputText: e.detail.value || '' })
  },

  async sendMessage() {
    const text = (this.data.inputText || '').trim()
    if (!text || this.data.isThinking) return

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timeText: this.formatNow()
    }

    this.setData({
      inputText: '',
      isThinking: true,
      messages: [...this.data.messages, userMsg]
    }, this.scrollToBottom)

    // 5秒后若还未返回，提示用户耐心等待
    const tipTimer = setTimeout(() => {
      if (this.data.isThinking) {
        wx.showToast({ title: 'AI思考中，请稍候...', icon: 'none', duration: 15000 })
      }
    }, 5000)

    try {
      const res = await wx.cloud.callFunction({
        name: 'aiAssistant',
        data: {
          action: 'chat',
          message: text,
          sessionId: this.data.sessionId
        },
        timeout: 60000
      })

      clearTimeout(tipTimer)
      wx.hideToast()

      const result = (res && res.result) || {}
      if (!result.success) {
        throw new Error(result.error || '团团助手暂时不可用')
      }

      const assistantMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: (result.data && result.data.reply) || '我暂时没想好怎么回答，请稍后再试。',
        timeText: this.formatNow()
      }

      this.setData({
        isThinking: false,
        messages: [...this.data.messages, assistantMsg]
      }, this.scrollToBottom)
    } catch (error) {
      clearTimeout(tipTimer)
      wx.hideToast()
      console.error('团团助手调用失败:', error)
      this.setData({ isThinking: false })
      const errMsg = error.message || ''
      if (errMsg.includes('timed out') || errMsg.includes('timeout')) {
        wx.showToast({ title: '响应超时，请去云函数配置页将超时时间调为30秒', icon: 'none', duration: 4000 })
      } else {
        wx.showToast({ title: errMsg || '请求失败，请稍后重试', icon: 'none', duration: 3000 })
      }
    }
  },

  clearChat() {
    const oldSessionId = this.data.sessionId
    const newSessionId = `${app.globalData.openid}-${Date.now()}`

    // 通知云端清除会话上下文
    if (oldSessionId) {
      wx.cloud.callFunction({
        name: 'aiAssistant',
        data: { action: 'clearSession', sessionId: oldSessionId }
      }).catch(err => console.warn('清除服务端会话失败:', err))
    }

    const welcome = {
      id: `w-${Date.now()}`,
      role: 'assistant',
      content: '已为你清空对话。我们重新开始吧~',
      timeText: this.formatNow()
    }

    this.setData({
      messages: [welcome],
      sessionId: newSessionId
    }, this.scrollToBottom)
  },

  scrollToBottom() {
    const list = this.data.messages || []
    if (!list.length) return
    const lastId = list[list.length - 1].id
    this.setData({ scrollIntoView: `msg-${lastId}` })
  },

  formatNow() {
    const now = new Date()
    return `${`${now.getHours()}`.padStart(2, '0')}:${`${now.getMinutes()}`.padStart(2, '0')}`
  }
})
