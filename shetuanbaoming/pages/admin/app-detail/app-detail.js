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
    // department selection
    departmentOptions: [],
    selectedDepartmentIndex: 0,
    selectedDepartmentId: '',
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
        
        // 处理部门名称
        const processedData = this.processDepartmentNames(data)
        
        const appData = { 
          ...processedData, 
          statusText: statusTextMap[data.status] || data.status,
          createTimeText: this.formatDateTime(data.createTime),
          updateTimeText: data.updateTime ? this.formatDateTime(data.updateTime) : null
        }
        this.setData({ app: appData })
      })
    }
    this.initDateTime()
  },

  // 处理部门名称
  processDepartmentNames(data) {
    const clubInfo = data.clubInfo || {}
    const departments = clubInfo.departments || []
    
    // 获取第一志愿部门名称
    let primaryDepartmentName = ''
    if (data.primaryDepartmentId) {
      // 处理 dept_legacy_X 格式的ID
      if (data.primaryDepartmentId.startsWith('dept_legacy_')) {
        const match = data.primaryDepartmentId.match(/dept_legacy_(\d+)_/)
        if (match) {
          const index = parseInt(match[1])
          if (departments[index]) {
            primaryDepartmentName = departments[index].name
          }
        }
      } else {
        // 正常ID匹配
        const primaryDept = departments.find(d => 
          d.id === data.primaryDepartmentId || 
          d._id === data.primaryDepartmentId ||
          d.name === data.primaryDepartmentId
        )
        primaryDepartmentName = primaryDept ? primaryDept.name : ''
      }
    }
    
    // 获取第二志愿部门名称
    let secondaryDepartmentName = ''
    if (data.secondaryDepartmentId) {
      // 处理 dept_legacy_X 格式的ID
      if (data.secondaryDepartmentId.startsWith('dept_legacy_')) {
        const match = data.secondaryDepartmentId.match(/dept_legacy_(\d+)_/)
        if (match) {
          const index = parseInt(match[1])
          if (departments[index]) {
            secondaryDepartmentName = departments[index].name
          }
        }
      } else {
        // 正常ID匹配
        const secondaryDept = departments.find(d => 
          d.id === data.secondaryDepartmentId || 
          d._id === data.secondaryDepartmentId ||
          d.name === data.secondaryDepartmentId
        )
        secondaryDepartmentName = secondaryDept ? secondaryDept.name : ''
      }
    }
    
    return {
      ...data,
      primaryDepartmentName,
      secondaryDepartmentName
    }
  },

  // 格式化日期时间
  formatDateTime(timestamp) {
    if (!timestamp) return ''
    const date = new Date(timestamp)
    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const day = date.getDate().toString().padStart(2, '0')
    const hour = date.getHours().toString().padStart(2, '0')
    const minute = date.getMinutes().toString().padStart(2, '0')
    return `${year}年${month}月${day}日 ${hour}:${minute}`
  },

  // 预览图片
  previewPhoto(e) {
    const url = e.currentTarget.dataset.url
    if (url) {
      wx.previewImage({
        urls: [url],
        current: url
      })
    }
  },

  // bottom actions
  openApprove() { 
    const appData = this.data.app
    
    // 设置默认通过消息
    const defaultMessage = `恭喜您！经过审核，您的${appData.type === 'member' ? '社员' : '干事'}申请已通过。欢迎加入${appData.clubInfo?.name || '我们的社团'}！`
    
    // 获取社团的所有部门（确保总是有数据）
    let departments = appData.clubInfo?.departments || []
    
    // 如果社团没有部门列表，使用默认部门
    if (departments.length === 0) {
      departments = [{ id: 'default', name: '社员' }]
    }
    
    // 确定默认选择的部门
    let defaultDeptId = ''
    let defaultDeptIndex = 0
    
    if (appData.type === 'officer') {
      // 干事申请：根据当前审核阶段确定默认部门
      const stage = appData.currentStage || 'first'
      defaultDeptId = stage === 'first' ? appData.primaryDepartmentId : appData.secondaryDepartmentId
    } else {
      // 社员申请：使用第一个部门（通常是"社员"）
      defaultDeptId = departments.length > 0 ? (departments[0].id || departments[0]._id) : ''
    }
    
    // 查找默认部门的索引
    if (defaultDeptId) {
      const index = departments.findIndex(d => 
        d.id === defaultDeptId || 
        d._id === defaultDeptId ||
        d.departmentId === defaultDeptId
      )
      if (index >= 0) {
        defaultDeptIndex = index
      }
    }
    
    this.setData({ 
      showApproveModal: true,
      approveMessage: defaultMessage,
      approveNote: '',
      departmentOptions: departments,
      selectedDepartmentIndex: defaultDeptIndex,
      selectedDepartmentId: defaultDeptId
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
  
  // 部门选择变化
  onDepartmentChange(e) {
    const index = parseInt(e.detail.value)
    const selectedDept = this.data.departmentOptions[index]
    this.setData({
      selectedDepartmentIndex: index,
      selectedDepartmentId: selectedDept.id || selectedDept._id || selectedDept.departmentId
    })
  },

  // approve/reject
  async confirmApprove(){
    try {
      const current = this.data.app
      
      // 只有干事申请才强制要求选择部门
      if (current.type === 'officer' && !this.data.selectedDepartmentId) {
        wx.showToast({ title: '请选择分配部门', icon: 'none' })
        return
      }
      
      wx.showLoading({ title: '发送中...' })
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'review',
          applicationId: current._id,
          status: 'approved',
          reviewNote: this.data.approveNote,
          customMessage: this.data.approveMessage,
          assignedDepartmentId: this.data.selectedDepartmentId  // 传递分配的部门ID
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