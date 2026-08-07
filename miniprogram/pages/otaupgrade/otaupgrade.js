
// const Plugin = require('../../plugin/index')
const Plugin = requirePlugin('phyota-plugin')

var app = getApp()
var os_platform = app.globalData.platform

Page({

  /**
   * 页面的初始数据
   */
  data: {
    deviceList: [],
    scanState: "初始化中...",
    tipTextStr: "请选择文件",
    isScaning: false,
    showPrivacyModal: false,
    privacyChecked: false,
    privacyIsUpdate: false,
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad() {
    // 检查隐私政策同意状态
    var needUpdate = app.isPrivacyNeedUpdate()
    if (needUpdate) {
      this.setData({ showPrivacyModal: true, privacyIsUpdate: true })
    } else if (!app.getPrivacyAgreed()) {
      this.setData({ showPrivacyModal: true, privacyIsUpdate: false })
    } else {
      this.initAfterAgreement()
    }
  },

  // 用户同意后初始化
  initAfterAgreement() {
    //打开页面就开始扫描
    this.searchDevices()
    //监听BLE扫描状态
    Plugin.PHYOTA.handleListenBLEScan((res) => {
      if (res.available && res.discovering) {
        this.data.isScaning = true
        this.setData({ scanState: "停止扫描" })
      } else if (res.available && !res.discovering) {
        this.data.isScaning = false
        this.setData({ scanState: "开始扫描" })
      } else {
        this.data.isScaning = false
        this.setData({ scanState: "蓝牙已关闭" })
      }
    })

    Plugin.PHYOTA.handleListenOTACallBack((errCode, errMsg, deviceID ) => {
      console.log((deviceID==undefined? "蓝牙适配器":deviceID) + " " + errCode + ":" + errMsg)
      this.setData({ tipTextStr: errMsg })
      if (errCode == 10003) { //获取定位权限失败
        this.setData({ scanState: "开始扫描" })
        this.checkLocationAuth()
      }else if (errCode == 10001) {
        this.checkBLEAuth()
      }else if(errCode == 11027) {
        //进度值
      }else if(errCode == 11032) {
        //设备OTA成功移除
      }
    })

  },

  onHide() {
    if (this.data.isScaning) {
      Plugin.PHYOTA.handleStopScanBleDevices()
    }
  },
  
  //界面按钮事件，选择一个文件进行升级
  selectFileTap() {
    wx.navigateTo({
      url: '../index/index',
    })
  },

  selectedFile(name, data) {
    this.setData({ tipTextStr: "您选择的升级文件是：" + name, })
    Plugin.PHYOTA.selectOTAFile(name, os_platform, data)
  },

  searchDevices() {
    //扫描的设备是否重复上报
    let repeat = true
    //监听扫描到的设备，将设备显示到界面上
    Plugin.PHYOTA.handleSearchDevice(repeat, os_platform, this.handleScanedDevice, () => {
      //开启扫描成功
      this.setData({ scanState: "停止扫描" })
    })
  },

  handleScanedDevice(devices) {
    var { deviceList } = this.data
    var date = new Date().getTime()
    for (var i = 0; i < devices.length; i++) {
      let item = devices[i]
      //这里做了一个过滤，如果广播包的localname和Gatt的蓝牙name都为空，则不显示。
      if (!item.name && !item.localName) {
        continue
      }
      
      if(os_platform === "android"){
        item.mac = item.deviceId;
      }else if (item.advertisData != undefined) {
        item.mac = Plugin.Util.getMACFromAdvertisData(item.advertisData)
      }

      item.date = date
      //判断设备是否是第一次发现
      const index = deviceList.findIndex((oldItem) => {
        return oldItem.deviceId == item.deviceId
      })
      if (index == -1) {
        deviceList.push(item)
      } else {
        deviceList[index] = item
      }
    }
    deviceList = deviceList.filter(item =>
      date - item.date < 5000
    )

    deviceList = deviceList.sort((obj1, obj2) => {
      var v1 = obj1.RSSI
      var v2 = obj2.RSSI
      return v2 - v1
    })
    this.setData({ deviceList })

  },


  startOrStopScanTap() {
    if (this.data.scanState == "初始化中...") return
    if (this.data.isScaning) {
      Plugin.PHYOTA.handleStopScanBleDevices()
    } else {
      this.searchDevices()
    }
  },

  connectAction(e) {
    Plugin.PHYOTA.handleStopScanBleDevices()
    let item = e.currentTarget.dataset.item
    Plugin.Util.message("您选择的是：" + item.name + ",确定开始OTA升级吗？", () => {
      Plugin.PHYOTA.selectOTADevice([item])
    }, true, "请确认")

  },

  // 检查定位权限（安卓端扫描蓝牙需要）
  checkLocationAuth() {
    var that = this
    wx.getSetting({
      success(res) {
        if (!res.authSetting['scope.userLocation']) {
          wx.showModal({
            title: '申请定位权限',
            content: 'Android系统要求开启定位权限才能进行蓝牙扫描。我们仅获取系统授权状态以启用蓝牙扫描功能，不会读取、记录或存储您的实际位置信息。',
            confirmText: '同意并去设置',
            cancelText: '暂不',
            success(res) {
              if (res.confirm) {
                wx.openSetting({
                  success(res) {
                    if (res.authSetting['scope.userLocation']) {
                      that.searchDevices()
                    } else {
                      console.log('用户未开启定位权限');
                    }
                  }
                });
              }
            }
          })
        } else {
          that.setData({ tipTextStr: "请打开手机定位功能，再开始扫描" })
        }
      }
    });
  },

  // 隐私政策复选框状态变更
  onPrivacyCheckChange(e) {
    this.setData({ privacyChecked: e.detail.value.length > 0 })
  },

  // 用户同意隐私政策
  onPrivacyAgree() {
    if (!this.data.privacyChecked) return
    app.agreePrivacy()
    this.setData({ showPrivacyModal: false })
    this.initAfterAgreement()
  },

  // 用户拒绝隐私政策
  onPrivacyReject() {
    wx.showModal({
      title: '提示',
      content: '如不同意隐私政策，您将无法使用本小程序的全部功能。',
      showCancel: true,
      cancelText: '重新考虑',
      confirmText: '确认退出',
      success: (res) => {
        if (res.confirm) {
          wx.exitMiniProgram()
        }
      }
    })
  },

  // 查看隐私政策全文
  viewPrivacyPolicy() {
    wx.navigateTo({
      url: '../privacy/privacy'
    })
  },

  // 撤回同意
  onWithdrawConsent() {
    wx.showModal({
      title: '撤回同意确认',
      content: '撤回同意后，您将无法继续使用本小程序的核心功能，相关权限也将失效。确认撤回吗？',
      showCancel: true,
      confirmText: '确认撤回',
      success: (res) => {
        if (res.confirm) {
          app.revokePrivacy()
          wx.showToast({ title: '已撤回同意', icon: 'none' })
          this.setData({
            showPrivacyModal: true,
            privacyChecked: false,
            deviceList: [],
            tipTextStr: '请选择文件',
            scanState: '初始化中...'
          })
          Plugin.PHYOTA.handleStopScanBleDevices()
        }
      }
    })
  },

  // 检查蓝牙权限（iOS首次使用需要授权）
  checkBLEAuth () {
    var that = this
    wx.getSetting({
      success(res) {
        const authSetting = res.authSetting ;
        if (!authSetting['scope.bluetooth']) {
          wx.showModal({
            title: '申请蓝牙权限',
            content: '本小程序需要使用蓝牙权限来扫描和连接您的蓝牙设备，以完成固件升级。我们仅用于设备发现与数据通信，不会用于其他目的。',
            confirmText: '同意并授权',
            cancelText: '暂不',
            success(modalRes) {
              if (modalRes.confirm) {
                wx.authorize({
                  scope: 'scope.bluetooth',
                  success() {
                    console.log("用户已经同意小程序使用蓝牙权限")
                  }, fail() {
                    wx.showModal({
                      title: '提示',
                      content: '请在系统设置中手动开启蓝牙权限',
                      confirmText: '去设置',
                      success(innerRes) {
                        if (innerRes.confirm) {
                          wx.openSetting({
                            success(settingRes) {
                              const newAuthSetting = settingRes.authSetting ;
                              if (newAuthSetting['scope.bluetooth']) {
                                that.searchDevices()
                              }
                            }
                          });
                        }
                      }
                    });
                  }
                })
              }
            }
          })
        } else {
          that.setData({ tipTextStr: "请打开手机蓝牙功能，再开始扫描",scanState: "开始扫描" })
        }
      }
    });
  }

})