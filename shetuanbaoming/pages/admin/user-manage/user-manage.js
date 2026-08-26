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
    filteredClubs: [], // 过滤后的社团列表
    clubSearchKeyword: '', // 社团搜索关键词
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

  // 加载社团列表及部门（使用分页查询获取所有社团）
  async loadClubs() {
    try {
      const db = wx.cloud.database()
      const MAX_LIMIT = 20 // 小程序端单次查询最大限制为20条
      
      // 先获取总数
      const countRes = await db.collection('clubs')
        .where({ status: 'active' })
        .count()
      
      const total = countRes.total
      // console.log(`用户授权页面：社团总数 ${total}`)
      
      // 分批获取所有社团
      let allClubs = []
      const batchTimes = Math.ceil(total / MAX_LIMIT)
      // console.log(`用户授权页面：需要分${batchTimes}批查询，每批${MAX_LIMIT}条`)
      
      for (let i = 0; i < batchTimes; i++) {
        const result = await db.collection('clubs')
          .field({ name: true, description: true, logo: true, status: true, departments: true, _id: true })
          .where({ status: 'active' })
          .orderBy('name', 'asc')
          .skip(i * MAX_LIMIT)
          .limit(MAX_LIMIT)
          .get()
        
        allClubs = allClubs.concat(result.data || [])
        // console.log(`用户授权页面：第${i + 1}批获取${result.data.length}个社团，当前累计${allClubs.length}个`)
      }
      
      const depMap = {}
      allClubs.forEach(c => { depMap[c._id] = (c.departments || []).map(d => d.name) })
      
      this.setData({ 
        clubs: allClubs, 
        filteredClubs: allClubs, // 初始时显示所有社团
        clubDepartments: depMap 
      })
      
      // console.log(`用户授权页面：加载完成，共${allClubs.length}个社团`)
    } catch (error) { 
      console.error('加载社团列表失败:', error) 
      wx.showToast({ title: '加载社团失败', icon: 'none' })
    }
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

  // 社团搜索功能
  onClubSearchInput(e) {
    const keyword = e.detail.value.trim().toLowerCase()
    this.setData({ clubSearchKeyword: keyword })
    this.filterClubs(keyword)
  },

  filterClubs(keyword) {
    const { clubs } = this.data
    if (!keyword) {
      // 如果搜索关键词为空，显示所有社团
      this.setData({ filteredClubs: clubs })
      return
    }

    // 根据关键词过滤社团（搜索社团名称和描述）
    const filtered = clubs.filter(club => {
      const name = (club.name || '').toLowerCase()
      const desc = (club.description || '').toLowerCase()
      return name.includes(keyword) || desc.includes(keyword)
    })

    this.setData({ filteredClubs: filtered })
    // console.log(`社团搜索：关键词"${keyword}"，找到${filtered.length}个结果`)
  },

  // 弹窗控制
  hideClubModal() { 
    this.setData({ 
      showClubModal: false, 
      currentUser: {}, 
      selectedClubId: '',
      clubSearchKeyword: '',
      filteredClubs: this.data.clubs // 关闭弹窗时重置过滤列表
    }) 
  },
  
  stopPropagation() {}
}) 