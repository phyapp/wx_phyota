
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
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad() {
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
            title: '提示',
            content: '请开启手机定位功能',
            confirmText: '去设置',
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

  // 检查蓝牙权限（iOS首次使用需要授权）
  checkBLEAuth () {
    var that = this
    wx.getSetting({
      success(res) {
        const authSetting = res.authSetting ;
        if (!authSetting['scope.bluetooth']) {
          wx.authorize({
            scope: 'scope.bluetooth',
            success() {
              console.log("用户已经同意小程序使用")
            }, fail() {
              wx.showModal({
                title: '提示',
                content: '请开启蓝牙权限',
                confirmText: '去设置',
                success(modalRes) {
                  if (modalRes.confirm) {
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
        } else {
          that.setData({ tipTextStr: "请打开手机蓝牙功能，再开始扫描",scanState: "开始扫描" })
        } 
      }
    });
  }

})