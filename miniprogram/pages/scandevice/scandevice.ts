// pages/scandevice/scandevice.ts
import { handleConnectionBleDevice, handleSearchDevice, handleStopScanBleDevices, handleListenBLEScan 
} from "../../utils/blemanager"
import { loading, message } from "../../utils/util"

Page({

  /**
   * 页面的初始数据
   */
  data: {
    deviceList: [] as any[],
    scanState:"初始化中...",
    isScaning:false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad() {
    this.searchDevices()
    handleListenBLEScan((res : any)=>{
      if(res.available && res.discovering){
        this.data.isScaning = true
        this.setData({scanState:"停止扫描"})
      }else {
        this.data.isScaning = false
        this.setData({scanState:"开始扫描"})
      }
    })
  },

  searchDevices() {
    let repeat = true
    handleSearchDevice(repeat, (devices: AnyArray) => {
      for (var i = 0; i < devices.length; i++) {
        let item = devices[i]
        if (!item.name && !item.localName) {
          continue
        }
        console.log(item.name + "," + item.localName + ",deviceId:" + item.deviceId + ", RSSI:" + item.RSSI)
        const index = this.data.deviceList.findIndex((oldItem) => {
          return oldItem.deviceId == item.deviceId
        })
        if (index == -1) {
          this.data.deviceList.push(item)
        } else {
          this.data.deviceList[index] = item
        }
      }
      this.setData({ deviceList: this.data.deviceList })
    }, () => {
      message("请打开定位功能!")
      this.setData({scanState:"开始扫描"})
    }, () => {
      message("请打开手机蓝牙!")
      this.setData({scanState:"开始扫描"})
    })
  },

  startOrStopScanTap() {
    if(this.data.scanState == "初始化中...")return
    if(this.data.isScaning){
      handleStopScanBleDevices()
    }else{
      this.searchDevices()
    }
  },

  connectAction(e: any) {
    let item = e.currentTarget.dataset.item
    loading(true,"蓝牙连接中...")
    handleConnectionBleDevice(item.deviceId,(data:string)=>{
      console.log("收到数据："+data)
    },()=>{
      console.log("蓝牙双向通道已就绪！")
      loading(false)
      wx.navigateTo({
        url: '../index/index',
      })
    },()=>{
      console.log("连接失败！")
      loading(false)
    },()=>{
      loading(false)
      message("没有找到升级服务!")
    })
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {

  }
})