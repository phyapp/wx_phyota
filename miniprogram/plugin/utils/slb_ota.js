import { handleGetMTUSize, SLB_SERVICE_UUID, SLB_WRITECharacteristic_ID, SLB_WRITEWithNoRsp_ID, otaDeviceList, callToPage, removeDeviceFromList } from "./blemanager"
import { closeBLEConnection, handleWriteAction, } from './blewxapi'
import { ToHexFormat, crc16_CCITT, message, reversalStr } from "./util"

const MESG_HDER_SIZE = 4

const MESG_OPCO_ISSU_VERS_REQU = 0x20;//获取设备固件版本信息
const MESG_OPCO_RESP_VERS_REQU = 0x21;//返回设备固件版本信息
const MESG_OPCO_ISSU_OTAS_REQU = 0x22;//发送升级请求及固件信息
const MESG_OPCO_RESP_OTAS_REQU = 0x23;//返回是否允许升级、上次传输大小以及是否支持快速升级模式
const MESG_OPCO_ISSU_OTAS_SEGM = 0x2F;//发送升级包（OTA数据命令头）
const MESG_OPCO_RESP_OTAS_SEGM = 0x24;//回复接收到的最后帧序号和已接收固件大小
const MESG_OPCO_ISSU_OTAS_COMP = 0x25;//通知固件发送完成并进行校验
const MESG_OPCO_RESP_OTAS_COMP = 0x26;//上报固件校验结果

var frameCount = 0       // 头部数据包计数器（0~15循环）
var fileContent = ""     // 升级文件内容的十六进制字符串
var otaindex = 0         // 文件传输的游标位置（字节偏移）
var mBinsFrsz = 16       // 每组数据的包个数（0x00~0x0f，表示1～16包）

var fileProductID
var fileBooterVersion

let cmdTempMap = {};     // 指令缓存（每个设备的待确认指令队列）
let sendDataTimer = null;// 发送数据的定时器

export const SLBSelectedFile = (mPath, data) => {
  fileProductID = ""
  fileBooterVersion = ""
  fileContent = data.toUpperCase()
  console.log("文件长度：" + fileContent.length)
  let randomStr = "3B03F2C00112EC9815F75357228A61330ACA4C23C47477CBA6AB1E2F04CC8269EF96CA95B02EDF949FC5297E684CB1F1CEDF50E2EF976EB54AAB6C751DBDE3AA51622C9E838F0F286F34E2073D4519477FE971558AE969BC92E366E70E1692297359E7B7FB8179F845C1D829D538A66647A8130D6D52F559AD99052062B6CFC6"
  let position = fileContent.lastIndexOf(randomStr)
  if (position != -1) {
    let lastStr = fileContent.substring(position + randomStr.length)
    if (lastStr.length >= 16) {
      fileProductID = fileContent.substring(position + randomStr.length, position + randomStr.length + 4)
      fileBooterVersion = fileContent.substring(position + randomStr.length + 4, position + randomStr.length + 16)
      callToPage(10005, "升级文件版本信息:" + fileProductID + fileBooterVersion)
    }
  }

}

export const SLBReadyCall = (deviceId) => {
  SLBCheckDeviceVersion(deviceId)
}

export const SLBReceiveData = (deviceId, data) => {
  updateDeviceKeyValue(deviceId, "lastReceiveData", data)
  const respondType = parseInt(data.slice(2, 4), 16)
  switch (respondType) {
    case MESG_OPCO_RESP_VERS_REQU:
      SLBRequestOTAStart(deviceId, data)
      break

    case MESG_OPCO_RESP_OTAS_REQU:
      mBinsFrsz = parseInt(data.slice(18, 20), 16) + 1
      SLBSendOTAData(deviceId)
      break

    case MESG_OPCO_RESP_OTAS_SEGM: {
      if (data.length < 18) {
        console.log("反馈数据长度有误:", data.length)
        break
      }
      const highNibble = data.slice(8, 9)   // 帧号高4位
      const lowNibble = data.slice(9, 10)   // 帧号低4位
      const confirmLength = parseInt(reversalStr(data.slice(10, 18),8), 16) // 固件已确认的字节数

      if (highNibble === lowNibble && otaindex === confirmLength * 2) {
        // 正常确认，所有已发送数据都被固件接收
        if (otaindex < fileContent.length) {
          SLBSendOTAData(deviceId)
        } else {
          console.log("已经确认过，无需多次确认")
        }
      } else {
        // 丢包：帧号不匹配或已发送与已确认不一致，回退到确认位置重发
        console.log("丢包重发, confirmLength:", confirmLength, "otaindex:", otaindex)
        otaindex = confirmLength
        SLBSendOTAData(deviceId)
      }
      break
    }

    case MESG_OPCO_RESP_OTAS_COMP:
      if (data.slice(8, 10) == "01") {
        callToPage(11026, "升级成功！等待重启断连！", deviceId)
      } else {
        message("所有数据接收后的校验码出错！")
      }
      break

    default:
      message("收到未知校验码：0x" + respondType.toString(16))

  }
}

export const disconnectedSLBDevice = (deviceId) => {
  if (sendDataTimer) {
    clearInterval(sendDataTimer)
    sendDataTimer = null
  }

  var cmdTempArray = cmdTempMap[deviceId] || []
  if (cmdTempArray.length > 0) {
    console.log("移除未确认的指令数：" + cmdTempArray.length)
    cmdTempArray.length = 0;
    console.log("移除未确认的指令：" + cmdTempArray.length)
    cmdTempMap[deviceId] = [];
  }


  var lastReceiveCmd = getDeviceValue(deviceId, "lastReceiveData")
  if (lastReceiveCmd!= undefined && parseInt(lastReceiveCmd.slice(2, 4), 16) == 0x26 && lastReceiveCmd.slice(8, 10) == "01") {
    callToPage(11032, "升级成功后移出升级列表!", deviceId)
    removeDeviceFromList(deviceId)
  }

}

const SLBCheckDeviceVersion = (deviceId) => {
  const cmd = newSegmMesg(MESG_OPCO_ISSU_VERS_REQU, false, "00", 1, 0)
  sendSLBCMD(deviceId, cmd)
}

// export const SLB
const SLBRequestOTAStart = (deviceId, data) => {
  //新版本固件 data.length：13，  收到数据：01210009 00 226203010500 0000
  //旧版本固件 data.length：9，   收到数据：01210005 00 00000100
  let versionS = "00000000"
  if (data.length == 18) {
    callToPage(11025, "设备固件版本:" + data.slice(10, 18), deviceId)
  } else if (data.length >= 26) {
    if (fileProductID.length > 0 && fileBooterVersion.length > 0) {
      versionS = fileProductID + fileBooterVersion
      callToPage(11025, "设备固件版本:" + data.slice(10, 22), deviceId)
    } else {
      callToPage(11014, "新版本固件必须使用新文件!", deviceId)
      closeBLEConnection(deviceId)
      return
    }
  } else {
    callToPage(11030, "0x21指令 固件端回复的数据长度有误!", deviceId)
    closeBLEConnection(deviceId)
    return
  }

  otaindex = 0
  // bin文件升级:   00+版本号(4字节)+文件总大小(4字节)+crc16_ccitt(2字节)+00
  //      0222000c 00 00000000          5c3c0000 f500 00
  //      02220010 00 3562060602000000  5C3C0000 F500 00
  //resbin文件升级: 01+版本号(4字节)+文件总大小(4字节)+crc16_ccitt(2字节)+00
  let commandStr = "00" + versionS + reversalStr(ToHexFormat(fileContent.length / 2, 8), 8) + reversalStr(crc16_CCITT(fileContent), 4) + "00"
  const cmd = newSegmMesg(MESG_OPCO_ISSU_OTAS_REQU, false, commandStr, 1, 0)
  sendSLBCMD(deviceId, cmd)
}

const SLBSendOTAData = (deviceId) => {
  // 如果正在发送数据，先停止之前的定时器（如：丢包重发场景）
  if (sendDataTimer) {
    clearInterval(sendDataTimer)
    sendDataTimer = null
  }

  //最后一组可能没有mBinsFrsz个数据包
  var actualFrame = mBinsFrsz
  const mtuSize = handleGetMTUSize() * 2 - 8//mtu是字节，这里是字符串，2倍关系，还要减去4字节头部
  if (otaindex + mBinsFrsz * mtuSize > fileContent.length) {
    actualFrame = mBinsFrsz - Math.floor((otaindex + mBinsFrsz * mtuSize - fileContent.length) * 1.0 / mtuSize)
  }

  var timecount = 0
  sendDataTimer = setInterval(function () {
    if (otaindex + mtuSize <= fileContent.length) {
      var cmdStr = fileContent.slice(otaindex, otaindex + mtuSize)
      const cmd = newSegmMesg(MESG_OPCO_ISSU_OTAS_SEGM, false, cmdStr, actualFrame, timecount)
      sendSLBData(deviceId, cmd)
      otaindex = otaindex + mtuSize
      timecount++
    } else if (otaindex < fileContent.length) {
      var cmdStr = fileContent.slice(otaindex)
      const cmd = newSegmMesg(MESG_OPCO_ISSU_OTAS_SEGM, false, cmdStr, actualFrame, timecount)
      sendSLBData(deviceId, cmd)
      otaindex = fileContent.length
      timecount++
    }

    if (timecount == actualFrame) {
      var numpercent = (otaindex * 100.0 / fileContent.length).toFixed(2)
      callToPage(11027, "进度条：" + numpercent, deviceId)
      if (otaindex == fileContent.length) {
        console.log("没有数据了，确认完成")
        const cmd = newSegmMesg(MESG_OPCO_ISSU_OTAS_COMP, false, "01", 1, 0)
        sendSLBCMD(deviceId, cmd)
      }
      clearInterval(sendDataTimer)
      sendDataTimer = null
    }
  }, 20)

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

// SLB CMD指令发送（带排队机制，确认后才发下一条）
export const sendSLBCMD = (deviceId, cmd) => {
  var cmdTempArray = cmdTempMap[deviceId] || []
  cmdTempArray.push(cmd);
  cmdTempMap[deviceId] = cmdTempArray;
  if (cmdTempArray.length > 1) {
    console.log("SLB数据等一等再发送" + cmd)
    return
  }
  sendSLBCMDWithOutCMDTemp(deviceId, cmd)
}

// SLB CMD实际写入，成功后出队并发下一条
const sendSLBCMDWithOutCMDTemp = (deviceId, cmd) => {
  console.log("SLB CMD 发送数据：" + cmd)
  handleWriteAction(cmd, deviceId, SLB_SERVICE_UUID, SLB_WRITECharacteristic_ID, "write", (value) => {
    var cmdTempArray = cmdTempMap[deviceId] || []
    if (cmdTempArray.length > 0) {
      let removedElement = cmdTempArray.shift()
      cmdTempMap[deviceId] = cmdTempArray;
      if (value != removedElement) {
        console.log("被移除的未匹配指令:", removedElement);
      }
      if (cmdTempArray.length > 0) {
        sendSLBCMDWithOutCMDTemp(deviceId, cmdTempArray[0])
      }
    }
  })
}

// SLB Data数据发送（writeNoResponse，无需确认）
const sendSLBData = (deviceId, cmd) => {
  handleWriteAction(cmd, deviceId, SLB_SERVICE_UUID, SLB_WRITEWithNoRsp_ID, "writeNoResponse", (value) => {
    console.log("SLB Data 数据发送成功：" + value)
  })
}

// 更新设备列表中指定设备的键值
const updateDeviceKeyValue = (deviceId, keyStr, valueStr) => {
  for (var i = 0; i < otaDeviceList.length; i++) {
    var deviceItem = otaDeviceList[i]
    if (deviceItem.deviceId == deviceId) {
      deviceItem[keyStr] = valueStr
      // console.log("更新" + deviceId + "设备的" + keyStr + ":" + valueStr)
      return
    }
  }
}

// 获取设备列表中指定设备的值
const getDeviceValue = (deviceId, keyStr) => {
  for (var i = 0; i < otaDeviceList.length; i++) {
    var deviceItem = otaDeviceList[i]
    if (deviceItem.deviceId == deviceId) {
      return deviceItem[keyStr]
    }
  }
  return 0
}
