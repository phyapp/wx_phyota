### 

### 2026-05-22 插件1.2.0发布，文档中已做相应更新

### 请在开发前，仔细阅读此文档。

- 在申请小程序账号时，申请企业/公司账号，不要使用个人账号。个人账号无法愉快的使用插件。
- 在小程序后台中https://mp.weixin.qq.com/ 登录，在《设置》-->《第三方设置》-->《插件管理》-->《添加插件》。搜索`wx22e260015dcfdb46`，添加插件。
- 不要直接运行demo程序，无法直接运行，需要将demo程序中的AppID改为您自己的AppId。
- 因为部分工具原因，在线debug模式下，因为数据打印的关系，会导致调试时的性能与真实性能有较大差异。即开发版运行有问题，但是体验版正常。（在最近的工具中已有改善）
- 如果有实在无法解决的问题，联系我司业务，或发邮件shuangchao.chen@phyplusinc.com。





# 1.配置获取手机定位权限

在app.json中添加

```js
"requiredPrivateInfos": ["getLocation"],
"permission": {
    "scope.userLocation": {
      "desc": "你的位置信息将用于小程序蓝牙扫描功能！"
    }
  }
```





# 2.配置项目使用插件

在app.json中添加。如果不是最新版的插件，程序运行后，在调试器Console的Log区域会有提示。会不定期更新，请开发者根据需要选择是否进行插件更新。

```js
"plugins": {
  "phyota-plugin": {
    "version": "1.2.0",
    "provider": "wx22e260015dcfdb46"
  }
},
```



# 3.在app.js中获取手机型号。

获取手机因为安卓手机在蓝牙扫描需要请求定位权限，所以我们在小程序中需要根据手机型号，进行不同的操作。

```js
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
```

在程序中使用时

```js
var app = getApp()
var os_platform = app.globalData.platform 
```





**注意：插件1.1.0跟以往插件接口变动很大，但比以往版本更简单好用，以下文档内容以1.1.0版本中的接口进行示例说明**

**注意：插件1.1.1版本变更说明**
- `isAndroid`（布尔值）改为 `platform`（字符串），支持"android"、"ios"、"ohos"（鸿蒙）等更多平台
- 修复SLB协议数据帧计数器初始值，新增丢包重发机制
- notify特征值监听失败时增加一次自动重试
- 鸿蒙（ohos）系统按安卓逻辑处理蓝牙MTU
- 特性异常时区分"未找到特性UUID"和"特性不支持通知属性"两种错误原因



# 4.参照示例程序使用插件提供的函数

在页面中使用插件

```js
const Plugin = requirePlugin('phyota-plugin')
```

## 4.1监听蓝牙是否在扫描中

```js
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
```

## 4.2扫描设备（默认过滤掉空的蓝牙名设备）

扫描到的设备会在方法 handleScanedDevice 中处理，开发者可以根据扫描结果做自己项目需要的操作。也可参考Demo中的数据处理。

```js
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
```

**停止扫描**

```js
Plugin.PHYOTA.handleStopScanBleDevices()
```



## 4.3选择升级文件

这个接口改动较大。原本存储文件和获取文件在插件内部完成，现在这个部分由开发者自己控制。方便从服务器或者其他方式获取升级文件数据。

```js
Plugin.PHYOTA.selectOTAFile(name, os_platform, data)
```

name为文件名，需要根据文件名后缀确定升级流程

os_platform为手机平台字符串（如"android"、"ios"、"ohos"），不同平台在OTA升级流程中蓝牙处理有差异，要区别对待。

data为读取升级文件后获得的完整数据。



## 4.4选择需要升级的设备

1.1.0还不支持多设备升级。

```js
Plugin.PHYOTA.selectOTADevice([item])
```



## 4.5升级进度和升级完成

新的方式中，插件中的所有数据，均通过如下方式返回。

```js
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
```



## 5.错误码

```js
10001   手机蓝牙关闭/获取BLE蓝牙权限失败

10002   手机蓝牙打开

10003   手机定位关闭/获取定位权限失败

10004   手机定位打开

10005   升级文件中的芯片型号和版本号

10006   升级文件格式不对/未选择升级文件

10007   BLE蓝牙开始扫描

10008   BLE蓝牙停止扫描

10009   开始二次扫描





11001  开始连接

11002  连接成功,开始发现服务

11003  连接断开

11004  SBK服务

11005 

11006  SLB服务

11007  没有OTA服务

11008  用户服务占用OTA服务名称

11009  服务状态异常/获取蓝牙服务失败

11010  SBK App特性

11011  SBK OTA特性

11012  SLB OTA特性

11013  特性错误/获取蓝牙特性失败

11014  文件和设备类型不匹配

11015  修改MTU时状态异常，断开连接

11016  不支持该设备：MTUSize不一致！

11017  Enable失败，重新连接 / Enable时状态异常

11018  描述符UUID错误

11019  写数据失败

11020  SBK App准备好，开始交互

11021  SBK OTA准备好，开始交互

11022  SLB OTA准备好，开始交互

11023  App模式结束，等待二次扫描

11024  获取MAC地址及版本信息

11025  反馈OTA Boot版本信息

11026  OTA重启指令04发送成功，等待重启断连

11027  反馈升级进度

11028  无法稳定连接设备！

11029  找到由App模式切换成功之后的OTA设备。

11030  固件端反馈错误



11031 设备OTA失败移除

11032 设备OTA成功移除
```







# Demo如何使用

### 1.解压后，用微信开发者工具打开

![5301691476132_.pic](README.assets/5301691476132_.pic.jpg)

![5311691476165_.pic](README.assets/5311691476165_.pic.jpg)

![5321691476229_.pic](README.assets/5321691476229_.pic.jpg)



### 2.关于【无法在线debug模式】的说明

本程序因为需要使用蓝牙，只能真机调试。

![5361691476315_.pic](README.assets/5361691476315_.pic.jpg)

真机调试   扫码成功后，结束调试。

<img src="README.assets/iShot_2023-08-08_14.58.31.png" alt="iShot_2023-08-08_14.58.31" style="zoom:50%;" />

在微信上   把微信聊天页面拉下来打开开发版PhyOta。

![iShot_2023-08-08_15.00.44](README.assets/iShot_2023-08-08_15.00.44.png)

### 3.关于【升级文件】的选择

首次打开小程序，没有文件，需要点击【选择会话文件】从微信对话框中选择升级文件。选择后，该文件会持久化存储到小程序，并显示到按钮下方的文件列表中。此时在点击那一个文件进行升级。

<img src="README.assets/51691478499_.pic.jpg" alt="51691478499_.pic" style="zoom:50%;" />
