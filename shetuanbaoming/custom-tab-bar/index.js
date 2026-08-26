Component({
  data: {
    selected: 0,
    color: '#7A7E83',
    selectedColor: '#4A90E2',
    list: [
      {
        pagePath: '/pages/index/index',
        text: '首页',
        iconPath: '',
        selectedIconPath: '',
        cloudIconPath: 'cloud://cloud1-9gs2u7mv269706b5.636c-cloud1-9gs2u7mv269706b5-1364767336/images/icons/home.png',
        cloudSelectedIconPath: 'cloud://cloud1-9gs2u7mv269706b5.636c-cloud1-9gs2u7mv269706b5-1364767336/images/icons/home-active.png'
      },
      {
        pagePath: '/pages/clubs/clubs',
        text: '社团',
        iconPath: '',
        selectedIconPath: '',
        cloudIconPath: 'cloud://cloud1-9gs2u7mv269706b5.636c-cloud1-9gs2u7mv269706b5-1364767336/images/icons/clubs.png',
        cloudSelectedIconPath: 'cloud://cloud1-9gs2u7mv269706b5.636c-cloud1-9gs2u7mv269706b5-1364767336/images/icons/clubs-active.png'
      },
      {
        pagePath: '/pages/profile/profile',
        text: '我的',
        iconPath: '',
        selectedIconPath: '',
        cloudIconPath: 'cloud://cloud1-9gs2u7mv269706b5.636c-cloud1-9gs2u7mv269706b5-1364767336/images/icons/profile.png',
        cloudSelectedIconPath: 'cloud://cloud1-9gs2u7mv269706b5.636c-cloud1-9gs2u7mv269706b5-1364767336/images/icons/profile-active.png'
      }
    ]
  },

  lifetimes: {
    attached() {
      this.loadIcons()
    }
  },

  methods: {
    async loadIcons() {
      try {
        const fileList = []
        this.data.list.forEach(item => {
          fileList.push(item.cloudIconPath)
          fileList.push(item.cloudSelectedIconPath)
        })

        const res = await wx.cloud.getTempFileURL({ fileList })
        const urls = (res.fileList || []).map(item => item.tempFileURL || '')

        const newList = this.data.list.map((item, index) => ({
          ...item,
          iconPath: urls[index * 2] || '',
          selectedIconPath: urls[index * 2 + 1] || ''
        }))

        this.setData({ list: newList })
      } catch (error) {
        console.error('加载 tabBar 云图标失败:', error)
      }
    },

    setSelected(selected) {
      this.setData({ selected })
    },

    switchTab(e) {
      const { index, path } = e.currentTarget.dataset
      this.setData({ selected: index })
      wx.switchTab({ url: path })
    }
  }
})
