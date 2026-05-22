// app.js
App({
  globalData: {
    platform: "", //手机系统
  },
  onLaunch() {
    var that = this
    wx.getSystemInfo({
      success: function (res) {
        console.log("手机平台:"+res.platform)
        that.globalData.platform = res.platform
      }
    })
  }
})
