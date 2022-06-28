// app.js
App({
  globalData: {
    isAndroid: false,
  },
  onLaunch() {
    var that = this
    wx.getSystemInfo({
      success: function (res) {
        if (res.platform.indexOf("android") > -1) {
          that.globalData.isAndroid = true
        }
      }
    })
  }
})
