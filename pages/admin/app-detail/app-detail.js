// pages/admin/app-detail/app-detail.js
const app = getApp()

Page({
  data: {
    app: null,
    // modals
    showApproveModal: false,
    showRejectModal: false,
    showInterviewModal: false,
    // approve/reject form
    approveMessage: '',
    approveNote: '',
    rejectMessage: '',
    rejectNote: '',
    // interview form
    dateTimeOptions: [[], [], []],
    dateTimeIndex: [0,0,0],
    interviewDateTime: '',
    interviewLocation: '',
    interviewNote: ''
  },

  onLoad(options) {
    const eventChannel = this.getOpenerEventChannel && this.getOpenerEventChannel()
    if (eventChannel) {
      eventChannel.on('appData', (data) => {
        // 将面试中显示为已通过
        const statusTextMap = { pending: '待审核', approved: '已通过', rejected: '已拒绝', interview: '已通过' }
        const appData = { ...data, statusText: statusTextMap[data.status] || data.status }
        this.setData({ app: appData })
      })
    }
    this.initDateTime()
  },

  // bottom actions
  openApprove() { 
    // 设置默认通过消息
    const app = this.data.app
    const defaultMessage = `恭喜您！经过审核，您的${app.type === 'member' ? '社员' : '干事'}申请已通过。欢迎加入${app.clubInfo?.name || '我们的社团'}！`
    this.setData({ 
      showApproveModal: true,
      approveMessage: defaultMessage,
      approveNote: ''
    })
  },
  closeApprove() { this.setData({ showApproveModal: false }) },
  openReject() { 
    // 设置默认拒绝消息
    const app = this.data.app
    const defaultMessage = `很抱歉，经过审核，您的${app.type === 'member' ? '社员' : '干事'}申请未能通过。感谢您对${app.clubInfo?.name || '我们社团'}的关注。`
    this.setData({ 
      showRejectModal: true,
      rejectMessage: defaultMessage,
      rejectNote: ''
    })
  },
  closeReject() { this.setData({ showRejectModal: false }) },
  openInterview() { this.setData({ showInterviewModal: true }) },
  closeInterview() { this.setData({ showInterviewModal: false }) },
  noop() {},

  onApproveMessageInput(e){ this.setData({ approveMessage: e.detail.value }) },
  onApproveNoteInput(e){ this.setData({ approveNote: e.detail.value }) },
  onRejectMessageInput(e){ this.setData({ rejectMessage: e.detail.value }) },
  onRejectNoteInput(e){ this.setData({ rejectNote: e.detail.value }) },

  // approve/reject
  async confirmApprove(){
    try {
      const current = this.data.app
      wx.showLoading({ title: '发送中...' })
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'review',
          applicationId: current._id,
          status: 'approved',
          reviewNote: this.data.approveNote,
          customMessage: this.data.approveMessage
        }
      })
      wx.hideLoading()
      if (result.result && result.result.success){
        wx.showToast({ title: '已发送', icon: 'success' })
        this.setData({ app: { ...current, status: 'approved', statusText: '已通过' } })
        this.closeApprove()
      } else {
        throw new Error(result.result && result.result.error || '失败')
      }
    } catch(err){
      wx.hideLoading(); wx.showToast({ title: err.message || '发送失败', icon: 'none' })
    }
  },

  async confirmReject(){
    try {
      const current = this.data.app
      wx.showLoading({ title: '发送中...' })
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'review',
          applicationId: current._id,
          status: 'rejected',
          reviewNote: this.data.rejectNote,
          customMessage: this.data.rejectMessage
        }
      })
      wx.hideLoading()
      if (result.result && result.result.success){
        wx.showToast({ title: '已发送', icon: 'success' })
        this.setData({ app: { ...current, status: 'rejected', statusText: '已拒绝' } })
        this.closeReject()
      } else {
        throw new Error(result.result && result.result.error || '失败')
      }
    } catch(err){
      wx.hideLoading(); wx.showToast({ title: err.message || '发送失败', icon: 'none' })
    }
  },

  // interview helpers
  initDateTime(){
    const now = new Date()
    const dates = []
    const hours = []
    const minutes = ['00分','30分']
    for(let i=0;i<30;i++){
      const d=new Date(now.getTime()+i*24*60*60*1000)
      const m=String(d.getMonth()+1).padStart(2,'0')
      const day=String(d.getDate()).padStart(2,'0')
      dates.push(`${m}月${day}日`)
    }
    for(let h=8;h<22;h++){ hours.push(String(h).padStart(2,'0')+'时') }
    this.setData({ dateTimeOptions:[dates,hours,minutes] })
  },

  onDateTimeChange(e){
    const [d,h,m]=e.detail.value
    const opt=this.data.dateTimeOptions
    const dateText=opt[0][d], hourText=opt[1][h], minuteText=opt[2][m]
    this.setData({ dateTimeIndex:e.detail.value, interviewDateTime:`${dateText} ${hourText}${minuteText}` })
  },

  onLocationInput(e){ this.setData({ interviewLocation: e.detail.value }) },
  onNoteInput(e){ this.setData({ interviewNote: e.detail.value }) },

  async sendInterviewNotice(){
    try{
      const current=this.data.app
      if (!this.data.interviewDateTime){ wx.showToast({ title:'请选择面试时间', icon:'none' }); return }
      if (!this.data.interviewLocation || !this.data.interviewLocation.trim()){ wx.showToast({ title:'请输入面试地点', icon:'none' }); return }
      wx.showLoading({ title:'发送中...' })
      const r=await wx.cloud.callFunction({
        name:'application',
        data:{ action:'sendInterview', applicationId: current._id, interviewTime: this.data.interviewDateTime, interviewLocation: this.data.interviewLocation.trim(), interviewNote: this.data.interviewNote.trim() }
      })
      wx.hideLoading()
      if (r.result && r.result.success){
        wx.showToast({ title:'已发送', icon:'success' })
        // 立即更新详情页显示
        this.setData({ app: { ...current, status: 'approved', statusText: '已通过' } })
        this.closeInterview()
      } else { throw new Error(r.result && r.result.error || '失败') }
    }catch(err){ wx.hideLoading(); wx.showToast({ title: err.message || '发送失败', icon:'none' }) }
  }
}) 