// app.js

// 隐私政策当前版本号，政策内容发生实质性变更时须递增
const PRIVACY_VERSION = 1

App({
  globalData: {
    platform: "", //手机系统
    privacyAgreed: false, // 是否已同意当前版本隐私政策
    privacyNeedUpdate: false, // 是否需要重新同意（旧版本用户）
  },

  onLaunch() {
    var that = this
    wx.getSystemInfo({
      success: function (res) {
        console.log("手机平台:"+res.platform)
        that.globalData.platform = res.platform
      }
    })
    this.checkPrivacyAgreement()
  },

  // 检查用户是否已同意当前版本隐私政策
  checkPrivacyAgreement() {
    const agreed = wx.getStorageSync('privacy_agreed')
    if (!agreed) {
      this.globalData.privacyAgreed = false
      this.globalData.privacyNeedUpdate = false
      return
    }
    const storedV = wx.getStorageSync('privacy_version')
    if (storedV === PRIVACY_VERSION) {
      this.globalData.privacyAgreed = true
      this.globalData.privacyNeedUpdate = false
    } else {
      // 已同意过旧版本，需重新同意
      this.globalData.privacyAgreed = false
      this.globalData.privacyNeedUpdate = true
    }
  },

  // 记录用户同意隐私政策
  agreePrivacy() {
    wx.setStorageSync('privacy_agreed', true)
    wx.setStorageSync('privacy_version', PRIVACY_VERSION)
    wx.setStorageSync('privacy_agreed_time', Date.now())
    this.globalData.privacyAgreed = true
    this.globalData.privacyNeedUpdate = false
  },

  // 撤回同意隐私政策
  revokePrivacy() {
    wx.removeStorageSync('privacy_agreed')
    wx.removeStorageSync('privacy_version')
    wx.removeStorageSync('privacy_agreed_time')
    this.globalData.privacyAgreed = false
    this.globalData.privacyNeedUpdate = false
  },

  // 获取当前隐私政策版本号
  getPrivacyVersion() {
    return PRIVACY_VERSION
  },

  // 获取隐私政策同意状态
  getPrivacyAgreed() {
    return this.globalData.privacyAgreed
  },

  // 是否为旧版本用户重新授权场景
  isPrivacyNeedUpdate() {
    return this.globalData.privacyNeedUpdate
  }
})
