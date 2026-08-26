Page({
  data: {
    
  },

  onLoad() {
    wx.setNavigationBarTitle({
      title: '用户服务协议'
    })
  },

  // 返回上一页
  goBack() {
    wx.navigateBack()
  },

  // 联系客服
  contactService() {
    wx.showModal({
      title: '联系我们',
      content: '如有疑问，请联系平台管理员QQ：2862176361',
      showCancel: false,
      confirmText: '我知道了'
    })
  }
})
