
export const formatTime = (date) => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hour = date.getHours()
  const minute = date.getMinutes()
  const second = date.getSeconds()
  const millsecond = date.getMilliseconds()

  return (
    [year, month, day].map(formatNumber).join('/') +
    ' ' +
    [hour, minute, second].map(formatNumber).join(':') + ' ' + millsecond
  )
}

const formatNumber = (n) => {
  const s = n.toString()
  return s[1] ? s : '0' + s
}


/**
 * 提示弹出框
 * content 提示内容
 * call 回调函数
 * showCancel 是否显示取消按钮
 * title 标题
 */
export const message = (content, call, showCancel = false, title = "提示") => {
  wx.showModal({
    title,
    content,
    showCancel,
    success: (res) => {
      if (res.confirm && call) {
        call()
      }
    }
  })
}

/**
 * 加载进度
 * bool 开关状态
 * title 标题
 * mask 是否显示透明蒙层，防止触摸穿透
 */
export const loading = (bool = true, title = "数据加载中...", mask = true) => {
  if (bool) {
    wx.showLoading({
      title, mask
    })
  } else {
    wx.hideLoading()
  }
}


export const getMACFromAdvertisData = (advertisData) => {
  let str = ab2hex(advertisData)
  if (str.length < 16) return undefined
  var mac = str.slice(14, 16) + ":" + str.slice(12, 14) + ":" + str.slice(10, 12)
    + ":" + str.slice(8, 10) + ":" + str.slice(6, 8) + ":" + str.slice(4, 6)
  return mac.toUpperCase()
}

export const getMACFromReadCharacteristic = (advertisData) => {
  let str = ab2hex(advertisData)
  if (str.length < 16) return undefined
  var mac = str.slice(14, 16) + ":" + str.slice(12, 14) + ":" + str.slice(10, 12)
    + ":" + str.slice(4, 6) + ":" + str.slice(2, 4) + ":" + str.slice(0, 2)
  return mac.toUpperCase()
}

export const getMACFromCommand = (str) => {
  if (str.length < 16) return undefined
  var mac = str.slice(12, 14) + ":" + str.slice(10, 12) + ":" + str.slice(8, 10) + ":" + str.slice(6, 8) + ":" + str.slice(4, 6) + ":" + str.slice(2, 4) 
  return mac.toUpperCase()
}

/**
 * ArrayBuffer转十六进制字符
 */
export const ab2hex = (buffer) => {
  let hexArr = Array.prototype.map.call(
    new Uint8Array(buffer), (bit) => {
      return ('00' + bit.toString(16)).slice(-2)
    })
  return hexArr.join('')
}

/**
 * 十六进制字符串转ArrayBuffer
 * hexString : 十六进制字符串
 */
export const blueToothWriteValue = (hexString) => {
  let decimal = hexToByteArray(hexString)
  return decimalToBinary(decimal, Math.ceil(hexString.length / 2))
}

/**
 * 十六进制字符串转Byte数组
 * hexString : 十六进制字符串
 */
export const hexToByteArray = (hexString) => {
  let array = []
  if (hexString && hexString.length > 0) {
    let length = hexString.length
    for (let index = 0; index < length; index++) {
      if (index % 2 === 1) {
        let currrentCode = hexString.substr(index - 1, 2)
        array.push(parseInt(currrentCode, 16))
      }
    }
  }
  return array
}

/**
 * Byte数组转ArrayBuffer
*/
export const decimalToBinary = (decimalArray, length) => {
  let buffer = new ArrayBuffer(length)
  if (decimalArray.length > 0) {
    let dataView = new DataView(buffer)
    decimalArray.map((item, key) => {
      dataView.setInt8(key, decimalArray[key])
    })
  }
  return buffer
}

/**
 * 将数字类型，按照源数据和指定的长度，生成16进制字符串
 * @param {number} original 
 * @param {number} length 
 * @return 16进制字符串
 */
export const ToHexFormat = (original, length = 4) => {
  if (original == undefined) {
    console.log("original 未定义")
    return ""
  }
  var result = original.toString(16)
  while (result.length < length) {
    result = '0' + result
  }
  return result
}

/**
 * 以字节为单位反转字符串
 * @param originalStr 原始字符串
 * @param length 反转后的字符串长度（必须是2的倍数）
 * 例如：
 * originalStr=“123456”，length=8,反转后的结果为 “56341200”
 * originalStr=“123456”，length=6,反转后的结果为 “563412”
 */
export const reversalStr = (originalStr, length) => {
  var result = ""
  var tempStr = originalStr
  while (tempStr.length < length) {
    tempStr = "0" + tempStr
  }
  for (var i = 0; i < tempStr.length; i = i + 2) {
    result = result + tempStr.slice(tempStr.length - i - 2, tempStr.length - i)
  }
  return result
}


export const crc16_CCITT = (str) => {
  var crc = 0xFFFF
  let length = str.length
  for (let index = 0; index < length; index++) {
    if (index % 2 === 1) {
      let oneByte_16 = parseInt(str.substr(index - 1, 2), 16)
      crc ^= oneByte_16 << 8
      for (var j = 0; j < 8; j++) {
        crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1)
      }
    }
  }
  crc &= 0xffff
  return crc.toString(16)
}

/**
 * 比较两个mac地址是否是APP模式和OTA模式的MAC+1情况
 * @param appmac 
 * @param otamac 
 */
export const checkAPPOTAMAC = (appmac, otamac) => {
  if (appmac.length != 17 || otamac.length != 17) return false
  for (var i = 0; i < 13; i = i + 3) {
    let value1 = parseInt(appmac.slice(i, i + 2), 16)
    let value2 = parseInt(otamac.slice(i, i + 2), 16)
    if (value1 != value2) return false
  }
  let value1 = parseInt(appmac.slice(15, 17), 16)
  let value2 = parseInt(otamac.slice(15, 17), 16)
  if (value1 + 1 == value2 || (value1==0xFF && value2==0)) return true
  else return false
}

export const calculateCheckSum = (dataArray) => {
  var number = 0
  for (var i = 0; i < dataArray.length; i++) {
    var dataStr = dataArray[i]
    for (var j = 0; j < dataStr.length; j = j + 2) {
      number ^= parseInt(dataStr.slice(j, j + 2), 16)
      for (var k = 8; k != 0; k--) { // Loop over each bit
        if ((number & 0x0001) != 0) { // If the LSB is set
          number >>= 1; // Shift right and XOR 0xA001
          number ^= 0xA001;
        } else {
          // Else LSB is not set
          number >>= 1; // Just shift right
        }
      }
    }
  }
  return number
}

const MESG_HDER_SIZE = 4

const MESG_OPCO_ISSU_VERS_REQU = 0x20;//获取设备固件版本信息
const MESG_OPCO_RESP_VERS_REQU = 0x21;//返回设备固件版本信息
const MESG_OPCO_ISSU_OTAS_REQU = 0x22;//发送升级请求及固件信息
const MESG_OPCO_RESP_OTAS_REQU = 0x23;//返回是否允许升级、上次传输大小以及是否支持快速升级模式
const MESG_OPCO_ISSU_OTAS_SEGM = 0x2F;//发送升级包（OTA数据命令头）
const MESG_OPCO_RESP_OTAS_SEGM = 0x24;//回复接收到的最后帧序号和已接收固件大小
const MESG_OPCO_ISSU_OTAS_COMP = 0x25;//通知固件发送完成并进行校验
const MESG_OPCO_RESP_OTAS_COMP = 0x26;//上报固件校验结果

var frameCount = 1
var otadataArr = [] // 拆分后的升级文件数据
var otaindex = 0 // 当前传输包的位置
var mBinsFrsz = 16 // 一组数据的包个数（1字节，0x00~0x0f，表示1～16包）
var deviceId //设备的deviceID
var path
var progressCallback = undefined  //进度值回调方法
var OTACompleteCallback = undefined //OTA升级完成回调方法
var appmac  ///App模式下的mac地址
var otaName = "PPlusOTA" //OTA模式下的名称
var customMtu = 237
var mfilename //升级文件的名称
var flash_addr = 0
var partitionIndex = 0
var blockIndex = 0

var isAndroid = true

export const CONNECT_TIME_OUT = 10000
var bleConnectionCall
var bleScanCall
var bleReceiveDataCall
var isListenBleConnection = false //蓝牙连接状态监听标志
var connectedArray = [] //连接过和断开连接的数组

export const SLB_SERVICE_UUID = '0000FEB3-0000-1000-8000-00805F9B34FB'
export const SLB_WRITECharacteristic_ID = '0000FED5-0000-1000-8000-00805F9B34FB'
export const SLB_WRITEWithNoRsp_ID = '0000FED7-0000-1000-8000-00805F9B34FB'
export const SLB_NOTIFYCharacteristic_ID = '0000FED8-0000-1000-8000-00805F9B34FB'

//获取MAC地址
export const SERVICE_DEVICE_INFO = "0000180A-0000-1000-8000-00805F9B34FB"
export const MAC_READ_CHARACTERISTIC = "00002A23-0000-1000-8000-00805F9B34FB"

export const SBH_OTA_SERVICE_UUID = "5833FF01-9B8B-5191-6142-22A4536EF123"
export const SBH_OTA_WRITE_Characteristic = "5833FF02-9B8B-5191-6142-22A4536EF123"
export const SBH_OTA_NOTIFY_Characteristic = "5833FF03-9B8B-5191-6142-22A4536EF123"
export const SBH_OTA_WRITE_WithNoResponse = "5833FF04-9B8B-5191-6142-22A4536EF123"

var SBH_OTA_SERVICE = SBH_OTA_SERVICE_UUID
var SBH_OTA_NOTIFY = SBH_OTA_NOTIFY_Characteristic
var SBH_OTA_WRITE = SBH_OTA_WRITE_Characteristic
var SBH_OTA_WRITENoResponse = SBH_OTA_WRITE_WithNoResponse

/*--------- OTAMethodType ------*/
export const SLBOTAType = 1
export const SBHAPPType = 2
export const SBHOTAType = 3
export const SBHSecurityOTA = 4
/*--------- OTADataType ------*/
export const CommandType = 1
export const DataType = 2


var mtusize = 240
var sendDataTime = 20

var isSelectData = false
var dataStr = ""


export const SLBSelectedFile = (mPath, mDeviceId) => {
  isSelectData = false
  deviceId = mDeviceId
  path = mPath
  handleListenBLEReceiveData(SLBReceiveData)
  SLBCheckDeviceVersion()
}

export const SLBSelectedData = (data, mDeviceId) => {
  isSelectData = true
  deviceId = mDeviceId
  handleListenBLEReceiveData(SLBReceiveData)
  SLBCheckDeviceVersion()
  dataStr = data
}


export const SLBCheckDeviceVersion = () => {
  const cmd = newSegmMesg(MESG_OPCO_ISSU_VERS_REQU, false, "00", 1, 0)
  handleWriteOTACommand(cmd, deviceId, SLBOTAType, CommandType)
}

export const SLBListenProgress = (call) => {
  progressCallback = call
}

export const SLBListenOTAComplete = (call) => {
  OTACompleteCallback = call
}

// export const SLB
const SLBRequestOTAStart = () => {
  otaindex = 0
  var data = dataStr
  if (!isSelectData) {
    readSLBFileHandle(path, (datas) => {
      SLBhandleFileData(datas)
    })
  }else {
    SLBhandleFileData(data)
  }
}

const SLBhandleFileData = (data) => {
  otadataArr = []
  var contentindex = 0
  const mtusize = (handleGetMTUSize() - 4) * 2  //mtu是字节，这里是字符串，2倍关系
  while (data.length > contentindex * mtusize) {
    if (data.length > (contentindex + 1) * mtusize) {
      otadataArr.push(data.slice(contentindex * mtusize, (contentindex + 1) * mtusize))
    } else {
      otadataArr.push(data.slice(contentindex * mtusize, data.length))
    }
    console.log(otadataArr[contentindex])
    contentindex++
  }
  // 00 + 版本号(4字节) + 文件总大小(4字节) + crc16_ccitt(2字节) + 00
  let commandStr = "0000000000" + reversalStr(ToHexFormat(data.length / 2, 8), 8) + reversalStr(crc16_CCITT(data), 4) + "00"
  console.log("commandStr：" + commandStr)
  const cmd = newSegmMesg(MESG_OPCO_ISSU_OTAS_REQU, false, commandStr, 1, 0)
  handleWriteOTACommand(cmd, deviceId, SLBOTAType, CommandType)
}


const SLBSendOTAData = () => {
  //最后一组可能没有mBinsFrsz个数据包
  var actualFrame = mBinsFrsz
  if (otaindex + mBinsFrsz > otadataArr.length) {
    actualFrame = otadataArr.length - otaindex 
  }
  if (actualFrame < 1) {
    console.log("没有数据了，确认完成")
    const cmd = newSegmMesg(MESG_OPCO_ISSU_OTAS_COMP, false, "01", 1, 0)
    handleWriteOTACommand(cmd, deviceId, SLBOTAType, DataType)
  } else {
    var timecount = 0
    const mtusize = handleGetMTUSize() * 2 //mtu是字节，这里是字符串，2倍关系
    var totalSize = (otadataArr.length - 1) * mtusize + otadataArr[otadataArr.length - 1].length
    var i = setInterval(function () {
      const cmd = newSegmMesg(MESG_OPCO_ISSU_OTAS_SEGM, false, otadataArr[otaindex], actualFrame, timecount)
      handleWriteOTACommand(cmd, deviceId, SLBOTAType, DataType)
      timecount++
      otaindex++
      let currentsize = otaindex * mtusize
      var numpercent = (currentsize * 100.0 / totalSize).toFixed(2)
      if (otaindex == otadataArr.length) {
        numpercent = "100.00"
      }
      if (otaindex > otadataArr.length) {
        numpercent = "大于100.00，出错了"
      }
      console.log("进度条：" + numpercent)
      if (progressCallback != undefined) progressCallback("进度条：" + numpercent)
      if (timecount >= actualFrame) {
        clearInterval(i)
      }
    }, sendDataTime)
  }
}

const newSegmMesg = (stepType, encr, data, totalSize, current) => {
  var packageSize = handleGetMTUSize() - MESG_HDER_SIZE  // 一包最大的长度
  var actualSize = Math.min(data.length / 2, packageSize) // 实际包长，最后一包没有packageSize
  var header = ToHexFormat(((encr ? 1 : 0) << 4) | (frameCount & 0x0F), 2)
  header += ToHexFormat(stepType, 2)
  header += ToHexFormat((((totalSize - 1) & 0x0F) << 4) | (current & 0x0F), 2)
  header += ToHexFormat(actualSize, 2)
  frameCount++
  frameCount %= 16
  return header + data
}

const SLBReceiveData = (data) => {
  console.log("SLBReceive数据：" + data)
  const respondType = parseInt(data.slice(2, 4), 16)
  switch (respondType) {
    case MESG_OPCO_RESP_VERS_REQU:
      SLBRequestOTAStart()
      break

    case MESG_OPCO_RESP_OTAS_REQU:
      mBinsFrsz = parseInt(data.slice(18, 20), 16) + 1
      if (mBinsFrsz != 16) {
        message("一次循环的可传输的包个数不是16，建议改为16.")
      }
      SLBSendOTAData()
      break
    // 02 24 0005 ff 00e10000
    // 03 24 0005 00 40e10000
    case MESG_OPCO_RESP_OTAS_SEGM:
      console.log("收到数据包确认，开始下一段")
      if (data.slice(8, 9) == data.slice(9, 10)) {
        SLBSendOTAData()
      } else {
        console.log("包序号出错!")
      }
      break

    case MESG_OPCO_RESP_OTAS_COMP:
      if (data.slice(8, 10) == "01") {
        console.log("收到固件端确认，升级成功")
        if (OTACompleteCallback != undefined) OTACompleteCallback()
      } else {
        message("所有数据接收后的校验码出错！")
      }
      break

    default:
      message("收到未知校验码："+respondType)

  }
}


export const SBHSetService = (SBH_SERVICE,SBH_NOTIFY,SBH_WRITENoResponse,SBH_WRITE) => {
  if (SBH_SERVICE != undefined) SBH_OTA_SERVICE = SBH_SERVICE
  if (SBH_NOTIFY != undefined) SBH_OTA_NOTIFY = SBH_NOTIFY
  if (SBH_WRITENoResponse != undefined) SBH_OTA_WRITENoResponse = SBH_WRITENoResponse
  if (SBH_WRITE != undefined) SBH_OTA_WRITE = SBH_WRITE
  if(SBH_WRITENoResponse != undefined && SBH_WRITE == undefined) SBH_OTA_WRITE = SBH_WRITENoResponse
}

export const SBHAppModeStart = (filename, deviceid, data) => {
  mfilename = filename
  if(data != undefined){
    dataStr = data
    isSelectData = true
  }else {
    isSelectData = false
  }
  if (filename.endsWith("res")) {
    handleWriteOTACommand("0103", deviceid, SBHAPPType, CommandType, rescan)
  } else if (filename.endsWith("hex") || filename.endsWith("hex16")) {
    if (isAndroid) {
      appmac = deviceid
      handleWriteOTACommand("0102", deviceid, SBHAPPType, CommandType, rescan)
    } else {
      //在苹果手机上无法触发数据成功回调
      handleWriteOTACommand("0102", deviceid, SBHAPPType, CommandType)
      setTimeout(() => { rescan() }, 1000)
    }
  } else if (filename.endsWith("hexe16")) {
    message("加密OTA的功能还没有写！")
  } else {
    message("不支持的文件格式！")
  }
}

export const readAppMAC = (mac) => {
  if (mac == "00:00:00:00:00:00") return
  appmac = mac
}

export const SBHSelectedFile = (mPath, mDeviceId) => {
  deviceId = mDeviceId
  mfilename = mPath
  handleListenBLEReceiveData(SBHReceiveData)
  SBHRequestOTAStart()
}

export const setTimeInterval = (time) => {
  sendDataTime = time
}

export const setCustomNameMTU = (name, custommtu) => {
  otaName = name
  customMtu = custommtu
}

export const SBHListenProgress = (call) => {
  progressCallback = call
}

export const SBHListenOTAComplete = (call) => {
  OTACompleteCallback = call
}

const rescan = () => {
  console.log("重新扫描......")
  let repeat = true
  //监听扫描到的设备，将设备显示到界面上
  handleSearchDevice(repeat, isAndroid, (devices) => {
    for (var i = 0; i < devices.length; i++) {
      let item = devices[i]
      var otamac = undefined
      if (isAndroid) {
        otamac = item.deviceId
      } else {
        otamac = getMACFromAdvertisData(item.advertisData)
      }

      if (appmac != undefined && otamac != undefined && checkAPPOTAMAC(appmac, otamac)) {
        deviceId = item.deviceId
        if(item.name == otaName){
          mtusize = customMtu
        }
        connectSBHOTADevice()
        break
      } else if (item.name.startsWith(otaName)) {
        // connectSBHOTADevice()
      }
    }
  }, () => {
    message("请打开定位功能!！")
  }, () => {
    message("请打开手机蓝牙!")
  }, () => {
    //开启扫描成功
  })
}

const connectSBHOTADevice = () => {
  handleConnectionBleDevice(deviceId, (data) => {
    if (data.length == 16) {
      var mac = data.slice(14, 16) + ":" + data.slice(12, 14) + ":" + data.slice(10, 12)
      + ":" + data.slice(4, 6) + ":" + data.slice(2, 4) + ":" + data.slice(0, 2)
      console.log("获取到MAC地址：" + mac)
    }else {
      SBHReceiveData(data)
    }
  }, (type) => {
    console.log("sbh蓝牙双向通道已就绪！" + type)
    if (type == SBHOTAType) SBHRequestOTAStart()
  }, () => {
    message("连接失败！")
  }, () => {
    message("没有找到升级服务!")
  }, () => {
    message("没有找到完整特性!")
  })
}

//Single Bank文件解析
export const SBHRequestOTAStart = () => {
  if (handleGetMTUSize() < 20) {
    console.log("MTU Size大小异常")
    return
  }
  if(isSelectData){
    handleSBHFileDataSplit(dataStr)
    sendPartitionCount(otadataArr.length)
  }else{
    readSBHFileHandle(mfilename, (data) => {
      handleSBHFileDataSplit(data)
      sendPartitionCount(otadataArr.length)
    })
  }
}

export const handleSBHFileDataSplit = (data, isSelect, deviceIdTemp, typeValue) => {
  if(isSelect != undefined && deviceIdTemp != undefined) {
    isSelectData = isSelect
    deviceId = deviceIdTemp
  }else {
    isSelectData = false
  }
  var mtuSize = handleGetMTUSize()
  partitionIndex = 0
  blockIndex = 0
  otadataArr = []

  var fileLineArray = data.split("\n")
  var baseAddress = "" //由baseAddress变为真实行数据的地址
  var partitionContent = []
  var isUpdateBaseflag = true
  var tempStr = "" //缓存字符串，将每行的升级数据都放到tempStr，按照MTU进行切割分组
  for (var i = 0; i < fileLineArray.length; i++) {
    var lineData = fileLineArray[i] //每一行的数据
    var dataType = lineData.slice(7, 9) //每一行的数据类型
    var lineSize = parseInt(lineData.slice(1, 3), 16) //每行数据段的长度
    //otadataArr是最终的数据数组，每个元素是一个分区
    if (dataType == "04") {
      //04行的数据段是baseAddress，没有升级数据，直接continue
      if (partitionContent.length > 0) {
        addPartitionToArr(tempStr, partitionContent, mtuSize, baseAddress)
        partitionContent = []
      }
      baseAddress = lineData.slice(9, 13)
      isUpdateBaseflag = true
      tempStr = ""
      continue
    } else if (dataType == "05" || dataType == "01") {
      addPartitionToArr(tempStr, partitionContent, mtuSize, baseAddress)
      if(typeValue == SBHOTAType){
        handleListenBLEReceiveData(SBHReceiveData)
        sendPartitionCount(otadataArr.length)
      }
      break
    } else if (dataType == "02" || dataType == "03") {
      console.log("hex文件解析，不会执行到这里来!")
    }

    if (isUpdateBaseflag) {
      //在0x04那行判断出需要更新baseAddress，但在下一行才能计算出realAddress
      isUpdateBaseflag = false
      baseAddress = baseAddress + lineData.slice(3, 7)
    }

    tempStr = tempStr + lineData.slice(9, 9 + lineSize * 2)
    if (tempStr.length >= mtuSize * 2) {
      partitionContent.push(tempStr.slice(0, mtuSize * 2))
      tempStr = tempStr.slice(mtuSize * 2, tempStr.length)
    }
  }
}

const addPartitionToArr = (tempStr, partitionContent, mtuSize, baseAddress) => {
  if (tempStr.length > 0) partitionContent.push(tempStr)
  var partitionlength = 2 * mtuSize * (partitionContent.length - 1) + partitionContent[partitionContent.length - 1].length
  var checkSum = calculateCheckSum(partitionContent)
  var tempJson = { "address": baseAddress, "list": partitionContent, "length": partitionlength / 2, "checkSum": checkSum }
  otadataArr.push(tempJson)
}

const sendPartitionCount = (length) => {
  let cmdStr = "01" + ToHexFormat(length, 2) + "00"
  handleWriteOTACommand(cmdStr, deviceId, SBHOTAType, CommandType)
}

//收到返回的0x0081,开始发送升级文件信息，flash地址
const sendPartitionMessage = () => {
  if (partitionIndex >= otadataArr.length) {
    message("partitionIndex出错了！")
    return
  }
  var partition = otadataArr[partitionIndex]
  var temp_addr = flash_addr
  //run addr 在11000000 ~ 1107ffff， flash addr=run addr，其余的，flash addr从0开始递增
  var pAddress = parseInt(partition["address"], 16)
  if ((0x11000000 <= pAddress) && (pAddress <= 0x1107ffff)) {
    temp_addr = pAddress
  }
  var cmdStr = markpartitioncmd(partitionIndex, temp_addr, partition["address"], partition["length"], partition["checkSum"])
  handleWriteOTACommand(cmdStr, deviceId, SBHOTAType, CommandType)
}

const markpartitioncmd = (index, flash_add, run_addr, size, checkSum) => {
  var fa = reversalStr(ToHexFormat(flash_add, 8), 8)
  var ra = reversalStr(run_addr, 8)
  var sz = reversalStr(ToHexFormat(size, 8), 8)
  var cs = reversalStr(ToHexFormat(checkSum, 4), 4)
  return "02" + ToHexFormat(index, 2) + fa + ra + sz + cs
}

const SBHSendOTAData = () => {
  if (partitionIndex >= otadataArr.length) {
    console.log("数据已经发送完毕")
    return
  }
  var partition = otadataArr[partitionIndex]
  var partitionArray = partition["list"]
  var timecount = 0
  var totalSize = 0
  var currentPartitionSize = 0
  for (var i = 0; i < otadataArr.length; i++) {
    totalSize += otadataArr[i]["length"]
    if (i < partitionIndex) {
      currentPartitionSize += otadataArr[i]["length"]
    }
  }
  var i = setInterval(function () {
    if (blockIndex < partitionArray.length) {
      var cmdStr = partitionArray[blockIndex]
      handleWriteOTACommand(cmdStr, deviceId, SBHOTAType, DataType)
      blockIndex++
      timecount++
    }
    var mtuSize = handleGetMTUSize()
    var currentsize = 0
    if (blockIndex == partitionArray.length) {
      currentsize = currentPartitionSize + otadataArr[partitionIndex]["length"]
    } else {
      currentsize = currentPartitionSize + blockIndex * mtuSize
    }
    var numpercent = (currentsize * 100.0 / totalSize).toFixed(2)
    var showStr = "进度条：" + numpercent
    console.log(showStr)
    if (progressCallback != undefined) progressCallback(showStr)

    if (timecount == 16 || blockIndex >= partitionArray.length) {//一组16个包发送完毕
      clearInterval(i)
    }

  }, 20)
}

const sendReboot = () => {
  handleWriteOTACommand("04", deviceId, SBHAPPType, CommandType)
  setTimeout(() => {
    if (OTACompleteCallback != undefined) OTACompleteCallback()
    closeBLEConnection(deviceId)
  }, 1000)
}

const SBHReceiveData = (data) => {
  console.log("SBHReceiveData 收到数据：" + data)
  var dataFlag = parseInt(data, 16)
  switch (dataFlag) {
    case 0x81:
      partitionIndex = 0
      flash_addr = 0
      sendPartitionMessage()
      break
    case 0x83:
      sendReboot()
      break
    case 0x84:
      blockIndex = 0
      SBHSendOTAData()
      break
    case 0x87:
      SBHSendOTAData()
      break
    case 0x85:
      partitionIndex = partitionIndex + 1
      var prePartition = otadataArr[partitionIndex - 1]
      var preAddress = parseInt(prePartition["address"], 16)
      if ((0x11000000 > preAddress) || (preAddress > 0x1107ffff)) {
        flash_addr = flash_addr + prePartition["length"] + 8
      }
      sendPartitionMessage()
      break
    // case 0x6887:
    //   console.log("出错了。。。")
    //   break
    default:
      message("收到未知校验码：" + dataFlag)
  }
}

export const copyFileToUserEnv = (path, name, successCall, copyfail) => {
  const fs = wx.getFileSystemManager()
  fs.copyFile({
    srcPath: path,
    destPath: `${wx.env.USER_DATA_PATH}/` + name,
    success(res) {
      console.log(res)
      if (successCall != undefined) successCall()
    }, fail(res) {
      console.log(res.errMsg)
      if (copyfail != undefined) copyfail()
    }
  })
}

export const readDirHandler = (successCall, readfail) => {
  var fs = wx.getFileSystemManager()
  fs.readdir({
    dirPath: `${wx.env.USER_DATA_PATH}`,
    success(res) {
      successCall(res.files)
    },
    fail(err) {
      console.log('fail', err.errMsg)
      if (readfail != undefined) readfail()
    }
  })
}

export const readSLBFileHandle = (file, successCall) => {
  readFileDetail(file, 'hex', successCall)
}

export const readSBHFileHandle = (file, successCall) => {
  readFileDetail(file, 'utf8', successCall)
}

const readFileDetail = (file, encoding, successCall) => {
  var fs = wx.getFileSystemManager()
  fs.readFile({
    filePath: `${wx.env.USER_DATA_PATH}/` + file,
    encoding, //hex16要用utf8,bin要用hex
    position: 0,
    success(res) {
      successCall(res.data)
    },
    fail(res) {
      console.log(res.errMsg)
    }
  })
}

/**
  * 获取蓝牙适配器状态，如果获取失败，则初始化蓝牙模块。如果获取成功，执行成功的回调！进一步判断是否需要执行scanCall。
  * noscanCall : 获取蓝牙适配器成功后，未在扫描情况下，要执行的回调操作。
  * scaningCall : 扫描检测回调方法。
  * errorCall : 失败后，要执行的回调操作。（判断用户蓝牙是否打开！）
  */
 export const confirmOpenBleAdapter = (noscanCall, scaningCall, errorCall) => {
  wx.getBluetoothAdapterState({
    success: function (res) {
      if (res.available) {
        console.log('蓝牙适配器可用！')
        startListenBLEConnectionState()
        if (res.discovering) {
          console.log('当前正在扫描中！')
          scaningCall()
        } else {
          console.log("当前未扫描!")
          noscanCall()
        }
      } else {
        console.log('蓝牙适配器不可用，是否扫描中：' + res.discovering)
        initBleAdapter(noscanCall, errorCall)
      }
    },
    fail: function (res) {
      console.log(res.errCode + '：获取蓝牙适配器状态失败：' + res.errMsg)
      initBleAdapter(noscanCall, errorCall)
    }
  })
}

/**
  * 初始化蓝牙模块。跟confirmOpenBleAdapter方法中的回调一致。
  * successCall : 成功后，要执行的回调操作。
  * errorCall : 失败后，要执行的回调操作。
  */
const initBleAdapter = (successCall, errorCall) => {

  wx.openBluetoothAdapter({
    mode: "central",
    success: (res) => {
      console.log('以central模式初始化蓝牙模块成功！' + res.errMsg)
      startListenBLEConnectionState()
      successCall()
    }, fail: (res) => {
      console.log(res.errCode + '初始化蓝牙适配器失败' + res.errMsg)
      errorCall()
    }
  })
}

/**
 * 监听蓝牙适配器状态和扫描状态
 * @param call 
 */
export const bleScanStateNotify = (call) => {
  if (bleScanCall == undefined) {
    wx.onBluetoothAdapterStateChange(function (res) {
      console.log('蓝牙适配器监听到数据 ', res)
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
 * @param bleAdapterFail 适配器异常回调
 */
export const startScanBLEDevice = (repeat, successCall, bleAdapterFail) => {
  var scanCall = () => {
    wx.startBluetoothDevicesDiscovery({
      // services: [BLE_SERVICE_UUID],
      allowDuplicatesKey: repeat,
      interval: 1000,//每隔一秒更新一次界面
      success: (res) => {
        console.log('开始搜寻附近的蓝牙外围设备,' + res.errMsg)
        successCall()
      }, fail: (res) => {
        console.log(res.errCode + ':搜寻附近的蓝牙外围设备失败:' + res.errMsg)
      }
    })
  }
  //断开所有已连接的设备 wx.closeBLEConnection
  connectedArray && connectedArray.map(item => {
    if (item.connected) {
      closeBLEConnection(item.deviceId)
    }
  })
  connectedArray = []
  //可以声明一个变量来记录是否已经在扫描中this._discoveryStarted
  confirmOpenBleAdapter(scanCall, () => {
    console.log('不会搜索，已经在扫描中...')
  }, () => {
    console.log('可能需要打开蓝牙，或者运行App使用蓝牙权限！')
    bleAdapterFail()
  })

}

/**
 * 获取在蓝牙模块生效期间所有搜索到的蓝牙设备。包括已经和本机处于连接状态的设备。
 * 使用场景：1.需要断开当前已经连接的设备 2.查找某个设备是否在连接中。
 * call ：将所有设备作为参数返回到call方法处理。
 */
export const getConnectedDevices = (call) => {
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
export const checkLocation = (successCall, errorCall) => {
  wx.getLocation({
    success: (res) => {
      console.log('安卓端获取定位  成功:' + res.errMsg)
      successCall()
    }, fail() {
      console.log('安卓端获取定位  失败')
      errorCall()
    }
  })
}

/**
 * 停止扫描查询设备
 * call:成功停止后，需要执行的方法
*/
export const stopScanBleDevices = (call) => {
  confirmOpenBleAdapter(() => {
    console.log('未扫描，不需处理停止扫描')
    if (call != undefined) call()
  }, () => {
    wx.stopBluetoothDevicesDiscovery({
      success(res) {
        console.log("成功停止搜索设备:" + res.errMsg)
        if (call != undefined) call()
      }
    })
  }, () => {
    console.log('停止扫描时，获取蓝牙适配器状态失败，不处理')
  })
}

/**
 * 将发现的设备返回，让开发人员决定业务逻辑。
 * 蓝牙设备在被搜索到时，系统返回的 name 字段一般为广播包中的 LocalName 字段中的设备名称，而如果与蓝牙设备建立连接，
 * 系统返回的 name 字段会改为从蓝牙设备上获取到的 GattName。若需要动态改变设备名称并展示，建议使用 localName 字段。
 * call : 回调函数,每查询到一个合适的就调用
 */
export const listenDeviceFound = (call) => {
  wx.onBluetoothDeviceFound((result) => {
    console.log("新搜索到的蓝牙 " + result.devices.length + "个")
    call(result.devices)
  })
}

/**
 * 设置监听BLE设备连接状态回调。每个页面可能需要设置自己的处理方法。
 * @param call 处理蓝牙连接的回调方法。（可以多次修改）
 */
export const bleConnectionStateNotify = (call) => {
  bleConnectionCall = call
}

/**
 * 开启蓝牙连接状态的监听，不要开启多次
 */
export const startListenBLEConnectionState = () => {
  if (isListenBleConnection) return
  isListenBleConnection = true
  wx.onBLEConnectionStateChange(function (res) {
    console.log("设备：" + res.deviceId + ",连接状态：" + res.connected)
    const index = connectedArray.findIndex((item) => {
      return res.deviceId == item.deviceId
    })
    if (index == -1) {
      connectedArray.push(res)
    } else {
      connectedArray[index] = res
    }
    if (bleConnectionCall != undefined) bleConnectionCall(res)
  })
}

/**
 * 连接蓝牙设备。同一个设备deviceID在安卓端和苹果端会不一致。会导致将蓝牙信息保存到服务器的做法有问题，直接连接会出错。
 * deviceId : 设备ID
 * call : 回调方法
 * errorCall : 连接失败回调
 */
export const connectionBleDevice = (deviceId, successCall, errorCall) => {
  stopScanBleDevices()
  console.log("连接蓝牙设备 " + deviceId)
  wx.createBLEConnection({
    deviceId,
    timeout: CONNECT_TIME_OUT,
    success: (res) => {
      console.log('成功与设备建立连接:' + res.errMsg)
      successCall()
    }, fail: (res) => {
      if (res.errCode == -1) {
        console.log("设备已经连接！直接操作！")
        successCall()
      } else {
        console.log("蓝牙连接建立失败！" + ",errCode" + res.errCode + "," + res.errMsg)
        errorCall()
        //这里还有第二种做法，一定要连接成功

        // console.log("直接进入搜索连接模式 deviceId:" + deviceId)
        // startScanBLEDevice(true, () => {
        //   listenDeviceFound((result: any[]) => {
        //     for (var i = 0; i < result.length; i++) {
        //       if (result[i].deviceId == deviceId) {
        //         connectionBleDevice(deviceId, successCall, errorCall)
        //         return
        //       }
        //     }
        //   })
        // })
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
export const getBleDeviceServices = (deviceId, successCall, errorCall) => {
  wx.getBLEDeviceServices({
    deviceId: deviceId,
    success: (res) => {
      console.log("获取蓝牙服务成功：" + res.errMsg)
      let services = res.services
      successCall(services)
    }, fail: (res) => {
      console.log("获取蓝牙设备服务信息 失败" + res.errCode + " " + res.errMsg)
      errorCall()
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
export const getBleDeviceCharacteristics = (deviceId, serviceId, successCall, errorCall) => {
  wx.getBLEDeviceCharacteristics({
    deviceId: deviceId,
    serviceId: serviceId,
    success: (res) => {
      console.log("由服务获取特性成功：" + res.errMsg)
      let characteristics = res.characteristics
      successCall(characteristics)
    }, fail: (res) => {
      console.log(serviceId + "由服务获取特性失败:" + res.errCode + "  " + res.errMsg)
      if (errorCall != undefined) errorCall()
    }
  })
}

/**
 * 每个页面可能需要设置自己收到数据后的处理方法
 * @param call 处理蓝牙连接的回调方法。（可以多次修改）
 */
export const bleReceiveDataCallNotify = (call) => {
  bleReceiveDataCall = call
}

/**
 * 开启接收BLE数据功能，只有开启后才能监听设备特性值变化
 * basis : 设备基本信息
 * call: 回调函数
 */
export const listenCharacteristicValueNotify = (deviceId, serviceId, characteristicId, bleReadyCall, receiveDataCall, errorCall) => {
  bleReceiveDataCall = receiveDataCall
  wx.notifyBLECharacteristicValueChange({
    deviceId,
    serviceId,
    characteristicId,
    state: true,
    success: (res) => {
      console.log('开启特性值通信监听成功:' + res.errMsg)
      wx.onBLECharacteristicValueChange((characteristic) => {
        // console.log('收到特性值数据:' + ab2hex(characteristic.value))
        bleReceiveDataCall(ab2hex(characteristic.value))
      })
      bleReadyCall()
    },
    fail: (res) => {
      console.log("开启特征值监听失败：" + res.errCode)
      if (errorCall != undefined) errorCall()
    }
  })
}

export const readCharacteristic = (deviceId, serviceId, characteristicId) => {
  // 必须在这里的回调才能获取
  wx.onBLECharacteristicValueChange(function (characteristic) {
    if (characteristic.characteristicId == MAC_READ_CHARACTERISTIC) {
      console.log('读取特性获取MAC值:', getMACFromReadCharacteristic(characteristic.value))
      readAppMAC(getMACFromReadCharacteristic(characteristic.value))
    }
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
export const closeBLEConnection = (deviceId) => {
  wx.closeBLEConnection({
    deviceId,
    success(res) {
      console.log(deviceId + "成功断开连接：" + res.errMsg)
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
export const handleWriteAction = (value, deviceId, serviceId, characteristicId, wType, successCall, errorCall) => {
  console.log('写入指令:' + value)
  let binaryValue = blueToothWriteValue(value)
  wx.writeBLECharacteristicValue({
    deviceId,
    serviceId,
    characteristicId,
    value: binaryValue,
    writeType: wType,
    success: (res) => {
      console.log("特性值写入成功，" + res.errMsg)
      if (successCall != undefined) successCall()
    }, fail: (res) => {
      console.log("特性值写入失败，" + res.errCode + res.errMsg)
      if (res.errCode == 10008) {
        if (successCall != undefined) successCall()
      } else {
        if (errorCall != undefined) errorCall()
      }
    }
  })

}

/**
 * 扫描蓝牙设备
 * @param repeat 是否重复
 * @param devicesCall 找到设备后的回调，可能执行多次
 * @param localtionFail 获取定位出错时的回调处理
 * @param bleAdapterFail 蓝牙未打开时的回调处理
 */
export const handleSearchDevice = (repeat, mIsAndroid, devicesCall, localtionFail, bleAdapterFail, startScanCall) => {
  isAndroid = mIsAndroid
  if (isAndroid === false) {
    console.log('iOS端设备')
    searchDeviceCommon(repeat, devicesCall, bleAdapterFail, startScanCall)
  } else {
    checkLocation(() => {
      console.log('安卓端设备，获取定位  成功')
      searchDeviceCommon(repeat, devicesCall, bleAdapterFail, startScanCall)
    }, () => {
      console.log('安卓端设备，获取定位  失败')
      localtionFail()
    })
  }
}

/** 
 * 内部方法，扫描设备封装的共同代码部分 
 * @param repeat 
 * @param devicesCall 
 * @param bleAdapterFail 
 */
const searchDeviceCommon = (repeat, devicesCall, bleAdapterFail, startScanCall) => {
  startScanBLEDevice(repeat, () => {
    console.log("开启扫描成功")
    if(startScanCall != undefined)startScanCall()
    listenDeviceFound(devicesCall)
  }, bleAdapterFail)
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
 * @param receiveDataCall 
 * @param bleReady 
 * @param connectFail 
 * @param serviceFail 
 * @param characteristicFail 
 */
export const handleConnectionBleDevice = (deviceId, receiveDataCall, bleReady, connectFail, serviceFail, characteristicFail) => {
  connectionBleDevice(deviceId, () => {
    //建立连接成功
    getBleDeviceServices(deviceId, (services) => {
      var serviceFlag = 0
      //发现服务成功
      for (let item of services) {
        if (item.uuid.indexOf(SLB_SERVICE_UUID) !== -1) {
          serviceFlag |= 1
        } else if (item.uuid.indexOf(SBH_OTA_SERVICE) !== -1) {
          serviceFlag |= (1 << 1)
        }
      }

      if (serviceFlag == 0) {
        //如果未能找到设备，回调查找服务失败，断开连接
        serviceFail()
        closeBLEConnection(deviceId)
      } else if (serviceFlag == 1) {
        //SLB设备
        handleSLBCharacteristics(deviceId, SLB_SERVICE_UUID, receiveDataCall, bleReady, characteristicFail)
      } else if (serviceFlag == 2) {
        //SBH设备
        handleSBHOTA(deviceId, SBH_OTA_SERVICE, receiveDataCall, bleReady, characteristicFail)
        //iOS设备在处理服务时，要获取MAC地址
        if (isAndroid == false) {
          const index = services.findIndex((item) => {
            return item.uuid.indexOf(SERVICE_DEVICE_INFO) !== -1
          })
          if (index !== -1) {
            handleSBHDeviceInfo(deviceId, SERVICE_DEVICE_INFO)
          }
        }
      }else if(serviceFlag == 3){
        message("同时存在两种升级服务！！！")
      }

    }, serviceFail)
  }, connectFail)
}

/**
 * SLB模式下特性处理
 * @param deviceId 
 * @param item 
 * @param receiveDataCall 
 * @param bleReady 
 * @param characteristicFail 
 */
const handleSLBCharacteristics = (deviceId, item, receiveDataCall, bleReady, characteristicFail) => {
  getBleDeviceCharacteristics(deviceId, item, (characteristics) => {
    var characterFlag = 0
    for (let i = 0; i < characteristics.length; i++) {
      let characteritem = characteristics[i]
      if (characteritem.uuid == SLB_NOTIFYCharacteristic_ID) {
        console.log("找到SLB接收数据特性!")
        characterFlag |= 1
      } else if (characteritem.uuid == SLB_WRITECharacteristic_ID) {
        characterFlag |= (1 << 1)
        console.log("找到SLB写指令特性!")
      } else if (characteritem.uuid == SLB_WRITEWithNoRsp_ID) {
        characterFlag |= (1 << 2)
        console.log("找到SLB OTA数据传输特性!")
      }
    }
    if (characterFlag == 7) {
      console.log("所有SLB特性都OK!")
      handleMTUSize(deviceId)
      listenCharacteristicValueNotify(deviceId, item, SLB_NOTIFYCharacteristic_ID, () => {
        bleReady(SLBOTAType)
      }, receiveDataCall)
    } else {
      characteristicFail()
      console.log("SLB特性异常，未能找到所有特性!")
    }
  }, characteristicFail)
}

/**
 * 处理设备信息
 * @param deviceId 
 * @param item 
 * @param receiveDataCall 
 * @param bleReady 
 * @param characteristicFail 
 */
const handleSBHDeviceInfo = (deviceId, item) => {
  getBleDeviceCharacteristics(deviceId, item, (characteristics) => {
    var characterFlag = 0
    for (let i = 0; i < characteristics.length; i++) {
      let characteritem = characteristics[i]
      if (characteritem.uuid == MAC_READ_CHARACTERISTIC) {
        characterFlag |= 1
      }
    }
    if (characterFlag == 1) {
      readCharacteristic(deviceId, item, MAC_READ_CHARACTERISTIC)
    } else {
      console.log("SBH 设备特性异常，无法获取MAC地址!")
    }
  })
}

/**
 * SBH OTA模式下特性处理
 * @param deviceId 
 * @param item 服务UUID
 * @param receiveDataCall 
 * @param bleReady 
 * @param characteristicFail 
 */
const handleSBHOTA = (deviceId, item, receiveDataCall, bleReady, characteristicFail) => {
  getBleDeviceCharacteristics(deviceId, item, (characteristics) => {
    var characterFlag = 0
    for (let i = 0; i < characteristics.length; i++) {
      let characteritem = characteristics[i]
      if (characteritem.uuid == SBH_OTA_NOTIFY) {
        characterFlag |= 1
      } else if (characteritem.uuid == SBH_OTA_WRITE) {
        characterFlag |= (1 << 1)
      } else if (characteritem.uuid == SBH_OTA_WRITENoResponse) {
        characterFlag |= (1 << 2)
        console.log("找到SBH OTA数据传输特性!")
      }
    }
    if (characterFlag == 3) {
      console.log("SBH App模式!")
      listenCharacteristicValueNotify(deviceId, item, SBH_OTA_NOTIFY, () => {
        handleWriteAction("02", deviceId, SBH_OTA_SERVICE, SBH_OTA_WRITE, "write")
        bleReady(SBHAPPType)
      }, (macValue) => {
        appmac = getMACFromCommand(macValue)
        if(receiveDataCall != undefined)receiveDataCall(macValue)
      })
      
    } else if (characterFlag == 7) {
      console.log("SBH OTA特性都OK!")
      handleMTUSize(deviceId)
      listenCharacteristicValueNotify(deviceId, item, SBH_OTA_NOTIFY, () => {
        bleReady(SBHOTAType)
      }, receiveDataCall)
    } else {
      console.log("SBH OTA特性异常，未能找到所有特性!")
    }
  }, characteristicFail)
}

const handleMTUSize = (deviceId) => {
  if (isAndroid) {
    wx.onBLEMTUChange(function (result) {
      console.log('蓝牙MTU发生变化, mtu is', result.mtu)
      mtusize = result.mtu - 3//安卓中mtu需要减3
    })
    wx.setBLEMTU({
      deviceId: deviceId,
      mtu: 512,
      success(res) {
        console.log("设置MTU成功：" + res)
      }, fail() {
        console.log("设置MTU为512，触发协商，这里是正常的！")
      }
    })

  }
}

/**
 * 监听蓝牙设备的连接状态
 * @param call 
 */
export const handleListenBLEConnection = (call) => {
  bleConnectionStateNotify(call)
}

/**
 * 监听蓝牙适配器和扫描状态
 * @param call 
 */
export const handleListenBLEScan = (call) => {
  bleScanStateNotify(call)
}

/**
 * 页面切换后，新页面监听蓝牙设备特性接收数据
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

export const handleSetMTUSize = (size ) => {
  mtusize = size
}

/**
 * 发送OTA指令 
 * @param value 
 * @param deviceId 
 * @param OTAType 
 */
export const handleWriteOTACommand = (value, deviceId, OTAMethodType, OTADataType, successCall) => {
  if (OTAMethodType == SLBOTAType && OTADataType == CommandType) {
    handleWriteAction(value, deviceId, SLB_SERVICE_UUID, SLB_WRITECharacteristic_ID, "write", successCall)
  } else if (OTAMethodType == SLBOTAType && OTADataType == DataType) {
    handleWriteAction(value, deviceId, SLB_SERVICE_UUID, SLB_WRITEWithNoRsp_ID, "writeNoResponse", successCall)
  } else if (OTAMethodType == SBHAPPType && OTADataType == CommandType) {
    handleWriteAction(value, deviceId, SBH_OTA_SERVICE, SBH_OTA_WRITE, "write", successCall)
  } else if (OTAMethodType == SBHOTAType && OTADataType == CommandType) {
    handleWriteAction(value, deviceId, SBH_OTA_SERVICE, SBH_OTA_WRITE, "write", successCall)
  } else if (OTAMethodType == SBHOTAType && OTADataType == DataType) {
    handleWriteAction(value, deviceId, SBH_OTA_SERVICE, SBH_OTA_WRITENoResponse, "writeNoResponse", successCall)
  }

}

module.exports = {
  sayHello() {
    console.log('Hello plugin!')
  },
  answer: 42,
  ToHexFormat,
  handleSearchDevice,
  handleListenBLEScan,
  message,
  getMACFromCommand,
  getMACFromAdvertisData,
  loading,
  handleConnectionBleDevice,
  SLBOTAType,
  SBHAPPType,
  SBHOTAType,
  readDirHandler,
  SLBSelectedFile,
  SLBSelectedData,
  SLBListenProgress,
  SLBListenOTAComplete,
  SBHSelectedFile,
  SBHListenProgress,
  SBHListenOTAComplete,
  SBHAppModeStart,
  copyFileToUserEnv,
  readAppMAC,
  handleStopScanBleDevices,
  handleSetMTUSize,
  handleListenBLEConnection,
  setTimeInterval,
  setCustomNameMTU,
  SBHSetService,
  handleSBHFileDataSplit,
}
