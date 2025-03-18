import {
  handleConnectionBleDevice, handleGetMTUSize, handleSearchDevice, SBH_OTA_SERVICE_UUID, SBH_OTA_WRITE_Characteristic, SBH_OTA_WRITE_WithNoResponse, callToPage, otaDeviceList, removeDeviceFromList
} from "./blemanager"
import { closeBLEConnection, handleWriteAction, connectedArray, stopScanBleDevices } from "./blewxapi"
import { readSBHFileHandle } from "./filewxapi"
import { calculateCheckSum, getMACFromAdvertisData, message, reversalStr, ToHexFormat, getMACFromCommand, checkAPPOTAMAC } from "./util"

var app = getApp()
var isAndroid = app.globalData.isAndroid === true

var mFileName: string //升级文件的名称
var otaDataArr: AnyArray = [] as AnyArray // 拆分后的升级文件数据，每个元素是一个分区

var fileProductID: string
var fileBooterVerson: string

var flash_addr: number = 0

var partitionIndex: number = 0
var blockIndex: number = 0

let cmdTempMap: { [key: string]: any[] } = {};  //指令缓存

/*--------- OTADataType ------*/
const NoneType = 0
const AppType = 1
const OTAType = 10
const OTACompleteType = 19
const AppOverType = 20

var MAXReconnectTime: number = 4

export const SBHSelectedFile = (mPath: string) => {
  if (mFileName == mPath) {
    console.log("文件相同，没有更改！")
    return
  }
  mFileName = mPath
  otaDataArr = []
  fileProductID = ""
  fileBooterVerson = ""
  readSBHFileHandle(mFileName, (data: string) => {
    var fileLineArray = data.toUpperCase().split("\n")
    var baseAddress: string = "" //由baseAddress变为真实行数据的地址
    var isUpdateBaseflag = true
    var tempStr: string = "" //缓存字符串，将每行的升级数据都放到tempStr，按照MTU进行切割分组
    for (var i = 0; i < fileLineArray.length; i++) {
      var lineData = fileLineArray[i] //每一行的数据
      var dataType = lineData.slice(7, 9) //每一行的数据类型
      var lineSize = parseInt(lineData.slice(1, 3), 16) //每行数据段的长度
      //otaDataArr是最终的数据数组，每个元素是一个分区
      if (dataType == "04") {
        //04行的数据段是baseAddress，没有升级数据，直接continue
        addPartitionToArr(tempStr, baseAddress)

        baseAddress = lineData.slice(9, 13)
        isUpdateBaseflag = true
        tempStr = ""
        continue
      } else if (dataType == "05" || dataType == "01") {
        addPartitionToArr(tempStr, baseAddress)
        break
      }

      if (isUpdateBaseflag) {
        //在0x04那行判断出需要更新baseAddress，但在下一行才能计算出realAddress
        isUpdateBaseflag = false
        baseAddress = baseAddress + lineData.slice(3, 7)
      }
      tempStr = tempStr + lineData.slice(9, 9 + lineSize * 2)
    }

  })
}

// 将文件放到Partition封装起来，获取PID和VID
const addPartitionToArr = (tempStr: string, baseAddress: string) => {
  if (tempStr.length == 0) return
  var partitionLength = tempStr.length
  var checkSum = calculateCheckSum(tempStr)
  var tempJson = { "content": tempStr, "address": baseAddress, "length": partitionLength / 2, "checkSum": checkSum }
  otaDataArr.push(tempJson)
  let randomStr = "3B03F2C00112EC9815F75357228A61330ACA4C23C47477CBA6AB1E2F04CC8269EF96CA95B02EDF949FC5297E684CB1F1CEDF50E2EF976EB54AAB6C751DBDE3AA51622C9E838F0F286F34E2073D4519477FE971558AE969BC92E366E70E1692297359E7B7FB8179F845C1D829D538A66647A8130D6D52F559AD99052062B6CFC6"
  let position = tempStr.lastIndexOf(randomStr)
  if (position != -1) {
    let lastStr = tempStr.substring(position + randomStr.length)
    if (lastStr.length >= 16) {
      fileProductID = tempStr.substring(position + randomStr.length, position + randomStr.length + 4)
      fileBooterVerson = tempStr.substring(position + randomStr.length + 4, position + randomStr.length + 16)
      callToPage(10005, "升级文件版本信息:" + fileProductID + fileBooterVerson)
    }
  }
}

// APP模式Enable成功，准备好
export const SBKAppReadyCall = (deviceId: string) => {
  updateDeviceKeyValue(deviceId, "OTAType", AppType)
  sendSBKCMD(deviceId, "02")
}

//开始App模式到OTA模式的切换 
const SBHAppModeStart = (deviceId: string) => {
  if (mFileName.endsWith("res")) {
    sendSBKCMD(deviceId, "0103")
  } else if (mFileName.endsWith("hex") || mFileName.endsWith("hex16")) {
    sendSBKCMD(deviceId, "0102") //  rescan  发送成功
  } else if (mFileName.endsWith("hexe16")) {
    console.log("加密OTA的功能还没有写！")
    message("加密OTA的功能还没有写！")
  } else {
    console.log("不支持的文件格式！")
    message("不支持的文件格式！")
  }
}

// OTA模式Enable成功，准备好
export const SBKOTAReadyCall = (deviceId: string) => {
  updateDeviceKeyValue(deviceId, "OTAType", OTAType)
  SBHRequestOTAStart(deviceId)
}

// SBK设备GATT连接断开
export const disconnectedSBKDevice = (deviceId: string) => {
  var cmdTempArray = cmdTempMap[deviceId] || []
  if (cmdTempArray.length > 0) {
    console.log("断连时移除未确认的指令数：" + cmdTempArray.length)
    cmdTempArray.length = 0;
    console.log("断连时移除未确认的指令：" + cmdTempArray.length)
    cmdTempMap[deviceId] = [];
  }


  var otaType = getDeviceValue(deviceId, "OTAType")
  if (otaType == OTACompleteType) {
    callToPage(11032, "升级成功后移出升级列表!", deviceId)
    removeDeviceFromList(deviceId)
  } else if (otaType == AppOverType) {
    console.log("Complete OTA mode switch！")
  } else if (otaType < AppOverType) {
    console.log("意外断开，需进一步判断！")
  }
  connectNextDevice()
}

//连接下一个设备
const connectNextDevice = () => {
  var needRescan = false;
  for (var i = 0; i < otaDeviceList.length; i++) {
    var deviceItem = otaDeviceList[i]
    var otaType = getDeviceValue(deviceItem.deviceId, "OTAType")
    if (deviceItem["disconnectTimes"] < MAXReconnectTime && otaType < AppOverType) {
      console.log("加入ConnectionArray列表，正常连接中...！")
      handleConnectionBleDevice(deviceItem.deviceId)
      return
    } else {
      if (deviceItem["OTAType"] == AppOverType) {
        needRescan = true
      }
    }
  }
  if (connectedArray.length == 0 && needRescan) {
    rescan()
  }
}

// 二次扫描
const rescan = () => {
  callToPage(10009, "开始二次扫描...")
  let repeat = true
  //监听扫描到的设备，将设备显示到界面上
  handleSearchDevice(repeat, (devices: AnyArray) => {
    for (var i = 0; i < devices.length; i++) {
      let item = devices[i]
      if (item.advertisData == undefined || item.name.length == 0) {
        continue
      }
      var otamac: string = ""
      if (isAndroid) {
        otamac = item.deviceId
      } else {
        otamac = getMACFromAdvertisData(item.advertisData)
      }
      console.log(item.name + "," + item.advertisData + ",第" + i + "个设备：" + otamac)
      var needRescan: boolean = false //只要有一个App模式设备，没有找到+1的OTA设备，就不结束二次扫描
      for (var j = 0; j < otaDeviceList.length; j++) {
        var deviceItem = otaDeviceList[j]
        if (checkAPPOTAMAC(deviceItem["mac"], otamac) && deviceItem["OTAType"] == AppOverType) {
          console.log("找到" + deviceItem["name"] + ":" + deviceItem["mac"] + "  deviceID:" + deviceItem.deviceId)
          deviceItem["OTAType"] = NoneType
          deviceItem["deviceId"] = item.deviceId
          deviceItem["famewareCheck"] = true
        }
        if (deviceItem["OTAType"] == AppOverType) needRescan = true
      }
      if (!needRescan) {
        stopScanBleDevices()
        var deviceItem = otaDeviceList[0]
        handleConnectionBleDevice(deviceItem.deviceId)
        // tryStartOTA()
        break
      }
    }
  }, () => {
    //开启扫描成功
  })
}

// 从OTA模式开始升级
const SBHRequestOTAStart = (deviceId: string) => {
  if (handleGetMTUSize() < 20) {
    console.log("MTU Size大小异常")
    return
  }
  partitionIndex = 0
  blockIndex = 0
  for (var i = 0; i < otaDeviceList.length; i++) {
    var deviceItem = otaDeviceList[i]
    if (!deviceItem["famewareCheck"] && fileProductID.length > 0 && fileBooterVerson.length > 0) {
      deviceItem["famewareCheck"] = true;
      let cmdStr = "21" + fileProductID + fileBooterVerson
      sendSBKCMD(deviceId, cmdStr)
      return
    }
  }
  sendPartitionCount(deviceId, otaDataArr.length)
}

//OTA模式开始时，先发送Partition个数
const sendPartitionCount = (deviceId: string, length: number) => {
  let cmdStr = "01" + ToHexFormat(length, 2) + "00"
  sendSBKCMD(deviceId, cmdStr)
}

//收到返回的0x0081,开始发送升级文件信息，flash地址
const sendPartitionMessage = (deviceId: string) => {
  if (partitionIndex >= otaDataArr.length) {
    message("partitionIndex出错了！")
    return
  }
  var partition = otaDataArr[partitionIndex]
  var temp_addr = flash_addr
  //run addr 在11000000 ~ 1107ffff， flash addr=run addr，其余的，flash addr从0开始递增
  var pAddress = parseInt(partition["address"], 16)
  if ((0x11000000 <= pAddress) && (pAddress <= 0x1107ffff)) {
    temp_addr = pAddress
  }
  var cmdStr = markpartitioncmd(partitionIndex, temp_addr, partition["address"], partition["length"], partition["checkSum"])
  sendSBKCMD(deviceId, cmdStr)
}

const markpartitioncmd = (index: number, flash_add: number, run_addr: string, size: number, checkSum: number): string => {
  var fa = reversalStr(ToHexFormat(flash_add, 8), 8)
  var ra = reversalStr(run_addr, 8)
  var sz = reversalStr(ToHexFormat(size, 8), 8)
  var cs = reversalStr(ToHexFormat(checkSum, 4), 4)
  return "02" + ToHexFormat(index, 2) + fa + ra + sz + cs
}

// 开始发送升级文件数据
const SBHSendOTAData = (deviceId: string) => {
  if (partitionIndex >= otaDataArr.length) {
    console.log("数据已经发送完毕")
    return
  }
  var partition = otaDataArr[partitionIndex]
  var contentStr = partition["content"]
  var timecount = 0
  var mtuSize = handleGetMTUSize()
  var i = setInterval(function () {
    if (blockIndex + mtuSize * 2 <= contentStr.length) {
      var cmdStr = contentStr.slice(blockIndex, blockIndex + mtuSize * 2)
      sendSBKData(deviceId, cmdStr)
      blockIndex = blockIndex + mtuSize * 2
      timecount++
    } else if (blockIndex < contentStr.length) {
      var cmdStr = contentStr.slice(blockIndex)
      sendSBKData(deviceId, cmdStr)
      blockIndex = contentStr.length
      timecount++
    }

    if (timecount == 16 || blockIndex == contentStr.length) {//一组16个包发送完毕，或者整个发送完毕
      var totalSize = 0
      var currentPartitionSize = 0
      for (var j = 0; j < otaDataArr.length; j++) {
        totalSize += otaDataArr[j]["length"] //总数据长度
        if (j < partitionIndex) {
          currentPartitionSize += otaDataArr[j]["length"] //前面Partition已发送的长度
        }
      }
      var currentsize = currentPartitionSize + blockIndex / 2
      var numpercent = (currentsize * 100.0 / totalSize).toFixed(2)
      var showStr = "进度条：" + numpercent
      callToPage(11027, showStr, deviceId)
      clearInterval(i)
    }

  }, 20)
}

//发送Reboot重启指令
const sendReboot = (deviceId: string) => {
  sendSBKCMD(deviceId, "04")
}

// App模式下收到设备Notify数据
export const AppModeReceiveData = (value: string, deviceId: string) => {
  if (value == "00") {
    console.log("允许升级。")
    SBHAppModeStart(deviceId)
  } else {
    let cmdTempArray = cmdTempMap[deviceId] || []
    if (cmdTempArray[0] == "02") {
      var appmac: string = getMACFromCommand(value)
      console.log("获取到MAC地址：" + appmac)
      updateDeviceKeyValue(deviceId, "mac", appmac)
      if (fileProductID.length > 0 && fileBooterVerson.length > 0) {
        sendSBKCMD(deviceId, "04" + fileProductID + fileBooterVerson)
      } else {
        SBHAppModeStart(deviceId)
      }
    }
  }
}

// OTA模式下收到设备Notify数据
export const SBKOTAReceiveData = (deviceId: string, data: string) => {
  updateDeviceKeyValue(deviceId, "lastReceiveData", data)
  switch (data) {
    case "0081":
      partitionIndex = 0
      flash_addr = 0
      sendPartitionMessage(deviceId)
      break
    case "0083":
      updateDeviceKeyValue(deviceId, "OTAType", OTACompleteType)
      sendReboot(deviceId)
      break
    case "0084":
      blockIndex = 0
      var cmdTempArray = cmdTempMap[deviceId] || []
      if (cmdTempArray.length == 0) {
        SBHSendOTAData(deviceId)
      }

      break
    case "0085":
      partitionIndex = partitionIndex + 1
      var prePartition = otaDataArr[partitionIndex - 1]
      var preAddress = parseInt(prePartition["address"], 16)
      if ((0x11000000 > preAddress) || (preAddress > 0x1107ffff)) {
        flash_addr = flash_addr + prePartition["length"] + 8
      }
      sendPartitionMessage(deviceId)
      break
    case "0087":
      SBHSendOTAData(deviceId)
      break
    case "0901":
    case "0591":
    case "05FF":
      callToPage(11030, "Version校验失败!", deviceId)
      closeBLEConnection(deviceId)
      break
    case "0091":
    case "FF":
      SBHRequestOTAStart(deviceId);
      break
    case "6887":
      console.log("超时断开重连")
      closeBLEConnection(deviceId)
      break
    default:
      message("收到未知校验码：" + data)
  }
}

const sendSBKCMD = (deviceId: string, cmd: string) => {
  var cmdTempArray = cmdTempMap[deviceId] || []
  cmdTempArray.push(cmd);
  cmdTempMap[deviceId] = cmdTempArray;
  if (cmdTempArray.length > 1) {
    console.log("SBK数据等一等再发送"+cmd)
    return
  }
  sendSBKCMDWithOutCMDTemp(deviceId, cmd)
}

const sendSBKCMDWithOutCMDTemp = (deviceId: string, cmd: string) => {
  console.log("SBK CMD 发送数据：" + cmd)
  handleWriteAction(cmd, deviceId, SBH_OTA_SERVICE_UUID, SBH_OTA_WRITE_Characteristic, "write", (value: string) => {
    console.log("SBK CMD 成功发送数据：" + value)
    var cmdTempArray = cmdTempMap[deviceId] || []
    if (cmdTempArray.length > 0) {

      if (value != cmdTempArray[0]) {
        console.log(value+" 指令不匹配 "+cmdTempArray[0]);
        return
      }
      
      let removedElement = cmdTempArray.shift()
      cmdTempMap[deviceId] = cmdTempArray;
      console.log("被移除的指令:", removedElement);

      if (value == "0102" || value == "0103") {
        console.log("执行到0102的确认回调，一般是收不到")
      } else if (value == "04") {
        callToPage(11026, "OTA重启指令04发送成功，等待重启断连!", deviceId)
      }

      if (cmdTempArray.length > 0) {//如果还有未发送完的数据，继续发下一个
        sendSBKCMDWithOutCMDTemp(deviceId, cmdTempArray[0])
        if (cmdTempArray[0] == "0102" || cmdTempArray[0] == "0103") {//发送了0102或0103便认为开始模式切换
          updateDeviceKeyValue(deviceId, "OTAType", AppOverType)
        }
      } else if (getDeviceValue(deviceId, "lastReceiveData") == "0084") {
        SBHSendOTAData(deviceId)
      }
    }
  })
}

const sendSBKData = (deviceId: string, cmd: string) => {
  console.log(deviceId + " SBK Data 数据发送:" + cmd)
  handleWriteAction(cmd, deviceId, SBH_OTA_SERVICE_UUID, SBH_OTA_WRITE_WithNoResponse, "writeNoResponse", (value: string) => {
    console.log("SBK Data 数据发送成功：" + value)
  })
}

const updateDeviceKeyValue = (deviceId: string, keyStr: string, valueStr: string | number) => {
  for (var i = 0; i < otaDeviceList.length; i++) {
    var deviceItem = otaDeviceList[i]
    if (deviceItem.deviceId == deviceId) {
      deviceItem[keyStr] = valueStr
      // console.log("更新" + deviceId + "设备的" + keyStr + ":" + valueStr)
      return
    }
  }
}

const getDeviceValue = (deviceId: string, keyStr: string): string | number => {
  for (var i = 0; i < otaDeviceList.length; i++) {
    var deviceItem = otaDeviceList[i]
    if (deviceItem.deviceId == deviceId) {
      return deviceItem[keyStr]
    }
  }
  return NoneType
}