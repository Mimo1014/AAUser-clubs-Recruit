// pages/admin/user-manage/user-manage.js
Page({
  data: {
    searchKeyword: '',
    searching: false,
    results: [],
    roleMap: { student: '普通学生', admin: '社团管理员', superAdmin: '超级管理员' },
    // 社团分配相关
    showClubModal: false,
    clubs: [],
    clubDepartments: {},
    currentUser: {},
    selectedClubId: ''
  },

  onLoad() {
    this.guard()
    this.loadClubs()
  },

  async guard() {
    try {
      const selfRes = await wx.cloud.callFunction({ name: 'setup', data: { action: 'getSelf' } })
      const me = selfRes?.result?.data
      if (!me || me.role !== 'superAdmin') {
        wx.showToast({ title: '仅超级管理员可用', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 800)
      }
    } catch (e) {
      wx.navigateBack()
    }
  },

  // 加载社团列表及部门
  async loadClubs() {
    try {
      const db = wx.cloud.database()
      const result = await db.collection('clubs')
        .field({ name: true, description: true, logo: true, status: true, departments: true, _id: true })
        .where({ status: 'active' })
        .get()
      const depMap = {}
      ;(result.data || []).forEach(c => { depMap[c._id] = (c.departments || []).map(d => d.name) })
      this.setData({ clubs: result.data || [], clubDepartments: depMap })
    } catch (error) { console.error('加载社团列表失败:', error) }
  },

  onSearchInput(e) { this.setData({ searchKeyword: e.detail.value }) },

  async onSearchConfirm() {
    const keyword = (this.data.searchKeyword || '').trim()
    if (!keyword) { this.setData({ results: [] }); return }
    this.setData({ searching: true })
    try {
      const res = await wx.cloud.callFunction({ name: 'setup', data: { action: 'searchUsersWithClubInfo', keyword } })
      if (res?.result?.success) { this.setData({ results: res.result.data || [] }) }
      else { wx.showToast({ title: res?.result?.error || '搜索失败', icon: 'none' }) }
    } catch (error) { console.error('搜索失败:', error); wx.showToast({ title: '搜索失败', icon: 'none' }) }
    finally { this.setData({ searching: false }) }
  },

  async onSetRoleTap(e) {
    const { openid, role } = e.currentTarget.dataset
    if (!openid || !role) return
    const roleMap = this.data.roleMap
    const r = await wx.showModal({ title: '确认授权', content: `确定设置为"${roleMap[role] || role}"吗？`, confirmText: '确定', cancelText: '取消' })
    if (!r.confirm) return

    wx.showLoading({ title: '保存中...' })
    try {
      const res = await wx.cloud.callFunction({ name: 'setup', data: { action: 'setUserRole', targetOpenid: openid, role } })
      if (res?.result?.success) { wx.showToast({ title: '已更新', icon: 'success' }); this.onSearchConfirm() }
      else { wx.showToast({ title: res?.result?.error || '更新失败', icon: 'none' }) }
    } catch (error) { console.error('设置角色失败:', error); wx.showToast({ title: '更新失败', icon: 'none' }) }
    finally { wx.hideLoading() }
  },

  // 分配社团
  onAssignClubTap(e) {
    const { openid, nickname, currentClub } = e.currentTarget.dataset
    this.setData({ currentUser: { openid, nickName: nickname, clubId: currentClub }, selectedClubId: currentClub || '', showClubModal: true })
  },

  onSelectClub(e) { const { clubId } = e.currentTarget.dataset; this.setData({ selectedClubId: clubId }) },

  async confirmAssignClub() {
    const { currentUser, selectedClubId } = this.data
    if (!currentUser.openid) { wx.showToast({ title: '用户信息错误', icon: 'none' }); return }
    const clubName = selectedClubId ? this.data.clubs.find(club => club._id === selectedClubId)?.name || '未知社团' : '无'
    const confirmText = selectedClubId ? `确定将社团"${clubName}"分配给管理员"${currentUser.nickName}"吗？` : `确定取消管理员"${currentUser.nickName}"的社团分配吗？`
    const result = await wx.showModal({ title: '确认分配', content: confirmText, confirmText: '确定', cancelText: '取消' })
    if (!result.confirm) return

    wx.showLoading({ title: '分配中...' })
    try {
      const res = await wx.cloud.callFunction({ name: 'setup', data: { action: 'assignClubToAdmin', targetOpenid: currentUser.openid, clubId: selectedClubId || null } })
      if (res?.result?.success) { wx.showToast({ title: selectedClubId ? '分配成功' : '取消分配成功', icon: 'success' }); this.hideClubModal(); this.onSearchConfirm() }
      else { wx.showToast({ title: res?.result?.error || '分配失败', icon: 'none' }) }
    } catch (error) { console.error('分配社团失败:', error); wx.showToast({ title: '分配失败', icon: 'none' }) }
    finally { wx.hideLoading() }
  },

  // 选择部门（为管理员设置 departmentId）
  async onDeptChange(e){
    const idx = parseInt(e.detail.value)
    const { openid, clubid } = e.currentTarget.dataset
    const deptName = (this.data.clubDepartments[clubid] || [])[idx]
    if (!deptName) { wx.showToast({ title: '无效部门', icon:'none' }); return }
    wx.showLoading({ title:'保存中...' })
    try{
      const res = await wx.cloud.callFunction({ name:'setup', data:{ action:'assignDepartmentToAdmin', targetOpenid: openid, departmentName: deptName } })
      if (res?.result?.success){ wx.showToast({ title:'已设置', icon:'success' }); this.onSearchConfirm() }
      else { wx.showToast({ title: res?.result?.error || '设置失败', icon:'none' }) }
    }catch(err){ console.error(err); wx.showToast({ title:'设置失败', icon:'none' }) }
    finally{ wx.hideLoading() }
  },

  // 弹窗控制
  hideClubModal() { this.setData({ showClubModal: false, currentUser: {}, selectedClubId: '' }) },
  stopPropagation() {}
}) 