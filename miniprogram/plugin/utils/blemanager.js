import {
  checkLocation, startScanBLEDevice, listenDeviceFound, connectionBleDevice, getBleDeviceServices,
  getBleDeviceCharacteristics, listenCharacteristicValueNotify, stopScanBleDevices,
  bleScanStateNotify, closeBLEConnection, bleReceiveDataCallNotify
} from './blewxapi'
import { SBHSelectedFile, SBKAppReadyCall, SBKOTAReadyCall, AppModeReceiveData, SBKOTAReceiveData, disconnectedSBKDevice } from './sbh_ota'
import { SLBSelectedFile, SLBReadyCall, SLBReceiveData, disconnectedSLBDevice } from './slb_ota'


export const SLB_SERVICE_UUID = '0000FEB3-0000-1000-8000-00805F9B34FB'
export const SLB_WRITECharacteristic_ID = '0000FED5-0000-1000-8000-00805F9B34FB'
export const SLB_WRITEWithNoRsp_ID = '0000FED7-0000-1000-8000-00805F9B34FB'
export const SLB_NOTIFYCharacteristic_ID = '0000FED8-0000-1000-8000-00805F9B34FB'


export const SBH_OTA_SERVICE_UUID = "5833FF01-9B8B-5191-6142-22A4536EF123"
export const SBH_OTA_WRITE_Characteristic = "5833FF02-9B8B-5191-6142-22A4536EF123"
export const SBH_OTA_NOTIFY_Characteristic = "5833FF03-9B8B-5191-6142-22A4536EF123"
export const SBH_OTA_WRITE_WithNoResponse = "5833FF04-9B8B-5191-6142-22A4536EF123"

var os_platform = ""       // 当前系统平台：android/ios/ohos
var mtusize = 20           // BLE MTU大小，默认20字节
var mfilename = ""         // 升级文件的名称
var OTACallBack = undefined  // 升级过程中的回调
export var otaDeviceList = []  // 待升级设备列表

/**
 * 扫描蓝牙设备
 * @param repeat 是否重复
 * @param devicesCall 找到设备后的回调，可能执行多次
 * @param startScanCall 开始扫描时的回调处理
 */
export const handleSearchDevice = (repeat, platform, devicesCall, startScanCall) => {
  os_platform = platform
  var scanCall = () => {
    startScanBLEDevice(repeat, () => {
      // 开启扫描成功
      startScanCall()
      listenDeviceFound(devicesCall)
    })
  }
  if (os_platform !== "android") {
    scanCall()
  } else {
    checkLocation(scanCall)
  }
}


/**
 * 停止扫描
 * @param call 
 */
export const handleStopScanBleDevices = (call) => {
  stopScanBleDevices(call)
}

/**
 * 连接蓝牙设备
 * @param deviceId 
 */
export const handleConnectionBleDevice = (deviceId) => {
  connectionBleDevice(deviceId, () => {
    //建立连接成功
    getBleDeviceServices(deviceId, (services) => {
      //发现服务成功
      var serviceFlag = 0
      for (let item of services) {
        if (item.uuid.indexOf(SLB_SERVICE_UUID) !== -1) {
          serviceFlag |= 1
        } else if (item.uuid.indexOf(SBH_OTA_SERVICE_UUID) !== -1) {
          serviceFlag |= (1 << 1)
        }
      }
      if (serviceFlag == 0) {
        //如果未能找到设备，回调查找服务失败，断开连接
        callToPage(11007, "未能找到OTA服务！", deviceId)
        closeBLEConnection(deviceId)
      } else if (serviceFlag == 1) {//SLB设备
        callToPage(11006, "SLB服务！", deviceId)
        handleSLBCharacteristics(deviceId)
      } else if (serviceFlag == 2) {//SBK设备
        callToPage(11006, "SBK服务！", deviceId)
        handleSBHOTACharacteristics(deviceId)
      } else if (serviceFlag == 3) {
        callToPage(11008, "用户服务占用OTA服务名称！", deviceId)
        closeBLEConnection(deviceId)
      }
    })
  })
}

/**
 * SLB模式下特性处理
 * @param deviceId 
 */
const handleSLBCharacteristics = (deviceId) => {
  getBleDeviceCharacteristics(deviceId, SLB_SERVICE_UUID, (characteristics) => {
    var characterFlag = 0
    var notifyHasProperty = true
    for (let i = 0; i < characteristics.length; i++) {
      let characteritem = characteristics[i]
      if (characteritem.uuid == SLB_NOTIFYCharacteristic_ID) {
        if (characteritem.properties && (characteritem.properties.notify || characteritem.properties.indicate)) {
          characterFlag |= 1
        } else {
          notifyHasProperty = false
        }
      } else if (characteritem.uuid == SLB_WRITECharacteristic_ID) {
        characterFlag |= (1 << 1)
      } else if (characteritem.uuid == SLB_WRITEWithNoRsp_ID) {
        characterFlag |= (1 << 2)
      }
    }
    if (characterFlag == 7) {
      callToPage(11012, "SLB OTA特性!", deviceId)
      if (!mfilename.endsWith("bin")) {
        callToPage(11014, "升级文件与设备类型不匹配!", deviceId)
        return
      }
      handleMTUSize(deviceId)
      listenCharacteristicValueNotify(deviceId, SLB_SERVICE_UUID, SLB_NOTIFYCharacteristic_ID, () => {
        callToPage(11022, "SLB OTA准备好，开始交互!", deviceId)
        //准备好
        SLBReadyCall(deviceId)
      }, (value) => {
        console.log("SLB模式下收到数据：" + value)
        SLBReceiveData(deviceId, value)
      })
    } else {
      var errMsg = "SLB特性异常"
      if (!notifyHasProperty) {
        errMsg += "：Notify特征值不支持通知属性"
      } else {
        errMsg += "，未能找到所有特性"
      }
      callToPage(11013, errMsg, deviceId)
    }
  })
}

/**
 * SBH OTA模式下特性处理
 * @param deviceId 
 */
const handleSBHOTACharacteristics = (deviceId) => {
  getBleDeviceCharacteristics(deviceId, SBH_OTA_SERVICE_UUID, (characteristics) => {
    var characterFlag = 0
    var notifyHasProperty = true
    for (let i = 0; i < characteristics.length; i++) {
      let characteritem = characteristics[i]
      if (characteritem.uuid == SBH_OTA_NOTIFY_Characteristic) {
        if (characteritem.properties && (characteritem.properties.notify || characteritem.properties.indicate)) {
          characterFlag |= 1
        } else {
          notifyHasProperty = false
        }
      } else if (characteritem.uuid == SBH_OTA_WRITE_Characteristic) {
        characterFlag |= (1 << 1)
      } else if (characteritem.uuid == SBH_OTA_WRITE_WithNoResponse) {
        characterFlag |= (1 << 2)
      }
    }
    if (characterFlag == 3) {
      if (!mfilename.endsWith("hex") && !mfilename.endsWith("hex16")) {
        callToPage(11014, "升级文件与设备类型不匹配!", deviceId)
        return
      }
      callToPage(11010, "特性确认: SBH App模式!", deviceId)
      listenCharacteristicValueNotify(deviceId, SBH_OTA_SERVICE_UUID, SBH_OTA_NOTIFY_Characteristic, () => {
        callToPage(11020, "SBK App准备好，开始交互!", deviceId)
        SBKAppReadyCall(deviceId)
      }, (value) => {
        console.log("App模式下收到数据：" + value)
        AppModeReceiveData(value, deviceId)
      })
    } else if (characterFlag == 7) {
      if (!mfilename.endsWith("hex") && !mfilename.endsWith("hex16")) {
        callToPage(11014, "升级文件与设备类型不匹配!", deviceId)
        return
      }
      callToPage(11011, "特性确认: SBK OTA模式!", deviceId)
      handleMTUSize(deviceId)
      listenCharacteristicValueNotify(deviceId, SBH_OTA_SERVICE_UUID, SBH_OTA_NOTIFY_Characteristic, () => {
        callToPage(11021, "SBK OTA准备好，开始交互!", deviceId)
        SBKOTAReadyCall(deviceId)//准备好
      }, (value) => {
        console.log("OTA模式下收到数据：" + value)
        SBKOTAReceiveData(deviceId, value.toUpperCase())
      })
    } else {
      var errMsg = "SBK特性异常"
      var hasNotifyUUID = characteristics.some(c => c.uuid == SBH_OTA_NOTIFY_Characteristic)
      if (hasNotifyUUID && !notifyHasProperty) {
        errMsg += "：Notify特征值不支持通知属性"
      } else {
        errMsg += "，未能找到所有特性"
      }
      callToPage(11013, errMsg, deviceId)
    }
  })
}

// 处理MTU大小：安卓/鸿蒙主动设置512字节MTU，iOS只能读取协商后的MTU
const handleMTUSize = (deviceId) => {
  if (os_platform === "android" || os_platform === "ohos") {
    wx.onBLEMTUChange(function (result) {
      console.log('蓝牙MTU发生变化, mtu is', result.mtu)
      mtusize = result.mtu - 3//安卓中mtu需要减3
    })
    wx.setBLEMTU({
      deviceId: deviceId,
      mtu: 512,
      success(res) {
        console.log("Android设置MTU成功：" + res)
      }, fail() {
        console.log("Android设置MTU为512字节失败，会自动协商最大值")
        if (mtusize < 20) {
          mtusize = 20
        }
      }
    })
  } else {
    wx.getBLEMTU({
      deviceId: deviceId,
      writeType: 'writeNoResponse',
      success(res) {
        console.log("iOS获取MTU的结果：" + JSON.stringify(res))
        mtusize = res.mtu - 3
      }, fail() {
        console.log("iOS获取MTU失败，使用默认MTU(23)")
        mtusize = 20
      }
    })
  }
}

/**
 * 监听蓝牙适配器和扫描状态
 * @param call 
 */
export const handleListenBLEScan = (call) => {
  bleScanStateNotify(call)
}

// 设备断开连接时，根据文件类型分发到对应的协议处理模块
export const disconnectedDevice = (deviceId) => {
  if (mfilename.endsWith("hex") || mfilename.endsWith("hex16")) {
    disconnectedSBKDevice(deviceId)
  }else if(mfilename.endsWith("bin")){
    disconnectedSLBDevice(deviceId)
  }
}

/**
 * 重新设置监听蓝牙设备特性接收数据的回调方法
 * @param call 
 */
export const handleListenBLEReceiveData = (call) => {
  bleReceiveDataCallNotify(call)
}

/**
 * 获取MTU Size
 */
export const handleGetMTUSize = () => {
  return mtusize
}

/**
 * 选择升级文件
 * @param {string} fileName 文件名
 * @param {bool} platform 安卓为True，否则为false
 */
export const selectOTAFile = (fileName, platform, data) => {
  os_platform = platform
  mfilename = ""
  if (fileName.endsWith(".bin")) {
    mfilename = fileName
    SLBSelectedFile(fileName, data)
  } else if (fileName.endsWith("hex") || fileName.endsWith("hex16")) {
    mfilename = fileName
    SBHSelectedFile(fileName, data, os_platform)
  } else {
    callToPage(10006, "升级文件格式不对！")
  }
}

// 选择要升级的设备，验证后逐个连接
export const selectOTADevice = (deviceList) => {
  if (mfilename == undefined) {
    callToPage(10006, "操作失败，未选择升级文件！")
    return
  }
  if (deviceList.length == 0) {
    callToPage(10006, "未选择升级设备！")
    return
  }
  otaDeviceList = []
  for (var i = 0; i < deviceList.length; i++) {
    var itemObj = deviceList[i]
    var newObj = {
      "name": itemObj["name"],
      "localName": itemObj["localName"],
      "deviceId": itemObj["deviceId"],
      "disconnectTimes": 0,
      "mac": itemObj["mac"],
      "OTAType": 0,
      "famewareCheck": false,
    }
    console.log("升级设备:"+itemObj["name"]+",MAC:"+itemObj["mac"])
    otaDeviceList.push(newObj)
  }
  handleConnectionBleDevice(otaDeviceList[0].deviceId)
}

// 业务层监听回调
export const handleListenOTACallBack = (call) => {
  OTACallBack = call
}

// SDK内部，其他类往业务层传递消息
export const callToPage = (errCode, errMsg, deviceID) => {
  if (OTACallBack != undefined) OTACallBack( errCode, errMsg, deviceID)
}

// 从升级列表中移除指定设备（升级成功或放弃时调用）
export const removeDeviceFromList = (deviceId) => {
  otaDeviceList = otaDeviceList.filter(item => item.deviceId !== deviceId);
}
