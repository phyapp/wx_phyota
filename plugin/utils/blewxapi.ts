
import { ab2hex, blueToothWriteValue } from './util'
import { callToPage, disconnectedDevice } from './blemanager'

export const CONNECT_TIME_OUT = 10000

var bleScanCall: Function
var bleReceiveDataCall: Function
var isListenBleConnection: boolean = false //蓝牙连接状态监听标志
export var connectedArray: AnyArray = [] //连接过和断开连接的数组

/**
  * 获取蓝牙适配器状态，如果获取失败，则初始化蓝牙模块。如果获取成功，执行成功的回调！进一步判断是否需要执行scanCall。
  * noscanCall : 获取蓝牙适配器成功后，未在扫描情况下，执行回调操作。
  * scaningCall : 当前处于扫描状态，执行回调方法。
  */
export const confirmOpenBleAdapter = (noscanCall: Function, scaningCall: Function) => {
  initBleAdapter(() => {
    wx.getBluetoothAdapterState({
      success: function (res) {
        if (res.available) {
          startListenBLEConnectionState()
          if (res.discovering) {
            scaningCall()
          } else {
            noscanCall()
          }
        } else {
          callToPage(10001, '蓝牙适配器不可用')
        }
      }, fail: function (res) {
        callToPage(10001, "获取蓝牙适配器状态失败:" + res.errCode + "," + res.errMsg)
      }
    })
  })

}

/**
  * 初始化蓝牙模块。
  * successCall : 成功后，要执行的回调操作。
  * errorCall : 失败后，要执行的回调操作。
  */
const initBleAdapter = (successCall: Function) => {
  wx.openBluetoothAdapter({
    mode: "central",
    success: () => {
      successCall()
    }, fail: (res) => {
      callToPage(10001, '小程序使用蓝牙功能失败:' + res.errCode + "," + res.errMsg)
    }
  })
}

/**
 * 监听蓝牙适配器状态和扫描状态
 * @param call 
 */
export const bleScanStateNotify = (call: Function) => {
  if (bleScanCall == undefined) {
    wx.onBluetoothAdapterStateChange(function (res) {
      if (res.available && res.discovering) {
        callToPage(10007, '监听到BLE蓝牙开始扫描！')
      } else if (res.available && !res.discovering) {
        callToPage(10008, '监听到BLE蓝牙停止扫描！')
      }
      if (bleScanCall != undefined) {
        bleScanCall(res)
      } else {
        call(res)
      }
    })
  }
  bleScanCall = call
}

/**
 * 开始搜索附近的蓝牙设备，如果已经有设备连接过，应该找出来，并关闭它。
 * （也可以根据需求，修改这个部分代码，让之前的蓝牙设备继续保持连接，但一定要控制同时连接的个数在10个以内，6~8个最佳）
 * @param repeat 是否重复上报
 * @param successCall 开启扫描成功
 * @param errorCall 适配器异常回调
 */
export const startScanBLEDevice = (repeat: boolean, successCall: Function) => {
  var scanCall = () => {
    wx.startBluetoothDevicesDiscovery({
      allowDuplicatesKey: repeat,
      interval: 1000,//每隔一秒更新一次界面
      powerLevel:"high",
      success: () => {
        console.log('开始蓝牙扫描成功!')
        successCall()
      }, fail: (res) => {
        console.log('开始搜寻蓝牙设备失败:' + res.errCode + "," + res.errMsg)
      }
    })
  }
  disconnectAllConnectedArray()
  //可以声明一个变量来记录是否已经在扫描中this._discoveryStarted
  confirmOpenBleAdapter(scanCall, () => {
    console.log('已经在扫描中...')
  })

}

//断开所有在连接列表中的BLE对象
const disconnectAllConnectedArray = () => {
  //断开所有已连接的设备 wx.closeBLEConnection
  connectedArray && connectedArray.map(item => {
    if (item.connected) {
      closeBLEConnection(item.deviceId)
    }
  })
  connectedArray = []
}

//断开连接的回调执行后，执行这段代码
const removeFromConnectedArray = (deviceId: string) => {
  const index = connectedArray.findIndex((item) => {
    return deviceId == item.deviceId
  })
  if (index != -1) {
    connectedArray.splice(index, 1)
    console.log("从连接数组中移除一个对象，还剩：" + connectedArray.length)
  } else {
    console.log("未找到这个断开的对象")
  }
}

/**
 * 获取在蓝牙模块生效期间所有搜索到的蓝牙设备。包括已经和本机处于连接状态的设备。
 * 使用场景：1.需要断开当前已经连接的设备 2.查找某个设备是否在连接中。
 * call ：将所有设备作为参数返回到call方法处理。
 */
export const getConnectedDevices = (call: Function) => {
  wx.getBluetoothDevices({
    success: (res) => {
      console.log("已连接蓝牙设备:" + res.devices.length + "个")
      call(res.devices)
    },
    fail: (res) => {
      console.log(res.errCode + ":getBluetoothDevices发生错误 " + res.errMsg)
    }
  })
}

/**
 * 安卓端在扫描设备时需要获取定位权限.如果没有开启位置功能，需要开启定位后重新开始扫描。
 * @param successCall 成功获取到定位信息
 * @param errorCall 未能获取到手机位置信息
 */
export const checkLocation = (successCall: Function) => {
  wx.getLocation({
    success: () => {
      console.log("安卓端获取定位成功!")
      successCall()
    }, fail(err) {
      console.log('定位未开启或授权失败', err)
      callToPage(10003, '安卓端设备，获取定位失败')
    }
  })
}

/**
 * 停止扫描查询设备
 * call:成功停止后，需要执行的方法
*/
export const stopScanBleDevices = (call?: Function) => {
  confirmOpenBleAdapter(() => {
    if (call != undefined) call()
  }, () => {
    wx.stopBluetoothDevicesDiscovery({
      success(res) {
        console.log("成功停止搜索设备:" + res.errMsg)
        if (call != undefined) call()
      }
    })
  })
}

/**
 * 将发现的设备返回，让开发人员决定业务逻辑。
 * 蓝牙设备在被搜索到时，系统返回的 name 字段一般为广播包中的 LocalName 字段中的设备名称，而如果与蓝牙设备建立连接，
 * 系统返回的 name 字段会改为从蓝牙设备上获取到的 GattName。若需要动态改变设备名称并展示，建议使用 localName 字段。
 * call : 回调函数,每查询到一个合适的就调用
 */
export const listenDeviceFound = (call: Function) => {
  wx.onBluetoothDeviceFound((result) => {
    console.log("新搜索到的蓝牙 " + result.devices.length + "个")
    call(result.devices)
  })
}

/**
 * 开启蓝牙连接状态的监听，不要开启多次
 */
export const startListenBLEConnectionState = () => {
  if (isListenBleConnection) {
    return
  }
  console.log("开启蓝牙连接状态监听!")
  isListenBleConnection = true
  wx.onBLEConnectionStateChange(function (res) {
    if (res.connected) {
      callToPage(11002, "监听到连接成功！", res.deviceId)
      connectedArray.push(res)
    } else {
      callToPage(11003, "监听到连接断开！", res.deviceId)
      console.log("从已连接设备数组中移除" + res.deviceId)
      removeFromConnectedArray(res.deviceId)
      disconnectedDevice(res.deviceId)
    }
  })
}

/**
 * 连接蓝牙设备。同一个设备deviceID在安卓端和苹果端会不一致。会导致将蓝牙信息保存到服务器的做法有问题，直接连接会出错。
 * deviceId : 设备ID
 * call : 回调方法
 */
export const connectionBleDevice = (deviceId: string, successCall: Function) => {
  stopScanBleDevices()
  callToPage(11001, "连接蓝牙设备!", deviceId)
  wx.createBLEConnection({
    deviceId,
    timeout: CONNECT_TIME_OUT,
    success: () => {
      callToPage(11002, "连接成功,开始发现服务！", deviceId)
      successCall()
    }, fail: (res) => {
      if (res.errCode == -1) {
        callToPage(11002, "设备已经连接！确认服务特性！" + deviceId)
        successCall()
      } else {
        callToPage(11003, "蓝牙连接建立失败！" + "errCode:" + res.errCode)
      }
    }
  })

}

/**
 * 获取蓝牙设备服务Services
 * @param deviceId 
 * @param successCall 会将services返回
 * @param errorCall 
 */
export const getBleDeviceServices = (deviceId: string, successCall: Function) => {
  wx.getBLEDeviceServices({
    deviceId: deviceId,
    success: (res) => {
      console.log(deviceId + " 获取蓝牙服务成功！")
      successCall(res.services)
    }, fail: (res) => {
      callToPage(11009, "获取蓝牙设备服务信息失败 " + res.errCode + " " + res.errMsg, deviceId)
    }
  })
}

/**
 * 获取设备特征值
 * @param deviceId 蓝牙设备 id
 * @param serviceId 蓝牙服务 UUID。
 * @param successCall 接口调用成功的回调函数
 * @param errorCall 接口调用失败的回调函数
 */
export const getBleDeviceCharacteristics = (deviceId: string, serviceId: string, successCall: Function) => {
  wx.getBLEDeviceCharacteristics({
    deviceId: deviceId,
    serviceId: serviceId,
    success: (res) => {
      console.log(deviceId + " 获取蓝牙特性成功！")
      successCall(res.characteristics)
    }, fail: (res) => {
      callToPage(11013, deviceId + "获取蓝牙特性失败! " + res.errCode + " " + res.errMsg, deviceId)
    }
  })
}

/**
 * 每个页面可能需要设置自己收到数据后的处理方法
 * @param call 处理蓝牙连接的回调方法。（可以多次修改）
 */
export const bleReceiveDataCallNotify = (call: Function) => {
  bleReceiveDataCall = call
}

/**
 * 开启接收BLE数据功能，只有开启后才能监听设备特性值变化
 * basis : 设备基本信息
 * call: 回调函数
 */
export const listenCharacteristicValueNotify = (deviceId: string, serviceId: string, characteristicId: string, bleReadyCall: Function, receiveDataCall: Function) => {
  bleReceiveDataCall = receiveDataCall
  wx.notifyBLECharacteristicValueChange({
    deviceId,
    serviceId,
    characteristicId,
    state: true,
    success: () => {
      console.log(deviceId + " 开启特性值通信监听成功！")
      wx.onBLECharacteristicValueChange((characteristic) => {
        // console.log('收到特性值数据:' + ab2hex(characteristic.value))
        bleReceiveDataCall(ab2hex(characteristic.value))
      })
      bleReadyCall()
    }, fail: (res) => {
      callToPage(11017, "开启特征值监听失败：" + res.errCode, deviceId)
      closeBLEConnection(deviceId)
    }
  })
}

export const readCharacteristic = (deviceId: string, serviceId: string, characteristicId: string) => {
  // 必须在这里的回调才能获取
  wx.onBLECharacteristicValueChange( (characteristic) => {
    console.log('收到读特性的数据:' + ab2hex(characteristic.value))
  })

  wx.readBLECharacteristicValue({
    deviceId,
    serviceId,
    characteristicId,
    success(res) {
      console.log('readBLECharacteristicValue:', res.errMsg)
    }
  })
}

/**
 * 关闭蓝牙连接
 * @param deviceId 
 */
export const closeBLEConnection = (deviceId: string) => {
  wx.closeBLEConnection({
    deviceId,
    success(res) {
      console.log(deviceId + "成功断开连接：" + res.errCode)
    }, fail(error) {
      console.log("断开连接失败：" + error.errMsg)
    }
  })
}


/**
 * 写入指令
 * value : 二进制数组
 * call : 回调方法
 */
export const handleWriteAction = (value: string, deviceId: string, serviceId: string, characteristicId: string, wType: any, successCall: Function) => {
  let binaryValue = blueToothWriteValue(value)
  wx.writeBLECharacteristicValue({
    deviceId,
    serviceId,
    characteristicId,
    value: binaryValue,
    writeType: wType,
    success: () => {
      successCall(value)
    }, fail: (res) => {
      callToPage(11019, "写数据失败 " + res.errCode + res.errMsg ,deviceId)
    }
  })

}
