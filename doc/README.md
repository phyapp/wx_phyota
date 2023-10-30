### 请您在开发前，仔细阅读此文档。

- 在申请小程序账号时，申请企业/公司账号，不要使用个人账号。个人账号无法愉快的使用插件。
- 在小程序后台中https://mp.weixin.qq.com/ 登录，在《设置》-->《第三方设置》-->《插件管理》-->《添加插件》。搜索`wx22e260015dcfdb46`，添加插件。
- 不要直接运行demo程序，无法直接运行，需要将demo程序中的AppID改为您自己的AppId。
- 因为工具原因，在线debug模式下，因为数据打印的关系，会导致调试时的性能与真实性能有较大差异。即开发版运行有问题，但是体验版正常。
- iOS手机存在获取MTU异常的情况，程序中增加了指定MTU的函数。安卓手机会被真实的MTU替代。
- **建议在蓝牙设备（软件端）做一个获取OTA Boot的版本号的功能。**OTA Boot的版本号是奉加SDK版本编号，如312、313版本。只要存在OTABoot有修改的可能，即使同一312版本SDK，建议使用312-1、312-2来区分不同批次的产品。

# 1.在app.js中获取手机型号。

获取手机因为安卓手机在蓝牙扫描需要请求定位权限，所以我们在小程序中需要根据手机型号，进行不同的操作。

```js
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
```

在程序中使用时

```js
var app = getApp()
var isAndroid = app.globalData.isAndroid 
```



# 2.配置获取手机定位权限

在app.json中添加

```js
"permission": {
    "scope.userLocation": {
      "desc": "你的位置信息将用于小程序蓝牙扫描功能！"
    }
  }
```

# 3.配置项目使用插件

在app.json中添加。如果不是最新版的插件，程序运行后，在调试器Console的Log区域会有提示。截止2023年8月份最新版本依然是1.0.5。从目前来看这个版本的代码基本满足市场需求，短时间内也不会开发新版本。

```js
"plugins": {
    "hello-plugin": {
      "version": "1.0.5",
      "provider": "wx22e260015dcfdb46"
    }
  },
```

# 4.参照示例程序使用插件提供的函数

```js
const plugin = requirePlugin('hello-plugin')
```

## 4.1监听蓝牙是否在扫描中

```js
plugin.handleListenBLEScan((res) => {
      if (res.available && res.discovering) {
        this.data.isScaning = true
        this.setData({ scanState: "停止扫描" })
      } else {
        this.data.isScaning = false
        this.setData({ scanState: "开始扫描" })
      }
    })
```

## 4.2扫描设备（默认过滤掉空的蓝牙名设备）

```js
//扫描的设备是否重复上报
let repeat = true
//监听扫描到的设备，将设备显示到界面上
plugin.handleSearchDevice(repeat, isAndroid, this.handleScanedDevice, () => {
      plugin.message("请打开定位功能!")
      this.setData({ scanState: "开始扫描" })
    }, () => {
      plugin.message("请打开手机蓝牙!")
      this.setData({ scanState: "开始扫描" })
    }, () => {
      //开启扫描成功
      this.setData({ scanState: "停止扫描" })
    })
```

开发者可以根据扫描结果做自己项目需要的操作。

### 4.3连接设备

```js
plugin.handleConnectionBleDevice(item.deviceId, (data) => {
      console.log("收到数据1：" + data)
    }, (type) => {
      console.log("蓝牙双向通道已就绪！")
  	}, () => {
      console.log("连接失败！")
      plugin.loading(false)
    }, () => {
      plugin.loading(false)
      plugin.message("没有找到升级服务!")
    }, () => {
      plugin.message("没有找到完整特性!")
    })
```

连接成功后，会发现服务和特性，获取MTU，并处理特性Enable。全部处理完会执行`蓝牙双向通道已就绪！`的回调。如果没有成功，则会对应的执行错误回调。开发者可以根据不同的错误回调进行处理。

在插件程序中，会根据服务和特性，判定设备是否符合我司的OTA升级功能。如果符合，会返回OTA类型`type`。

## 4.4升级文件来源

在示例中，升级文件是从`微信会话客户端`获取，从会话客户端选择文件后，会拷贝到微信小程序用户空间进行持久化存储，最终通过`plugin.SLBSelectedFile`和`plugin.SBHSelectedFile`将用户空间的文件名传递给插件进行解析。

开发者也可以自行选择文件录入方式，比如从服务器平台中获取。



## 4.5升级进度和升级完成

SLB升级和SBH升级方式，会有两种不同的回调方法，开发者可以根据需要选择一种或者两种。

```js
plugin.SLBListenProgress((progressStr) => {
     this.setData({ motto: progressStr })
})
plugin.SLBListenOTAComplete(() => {
    plugin.message("收到固件端确认，升级成功", () => {
        wx.navigateBack()
     })
})

plugin.SBHListenProgress((progressStr) => {
    this.setData({ motto: progressStr })
})
plugin.SBHListenOTAComplete(() => {
     plugin.message("收到固件端确认，升级成功", () => {
        wx.navigateBack()
     })
})
```



# Demo如何使用

### 1.解压后，用微信开发者工具打开

![5301691476132_.pic](README.assets/5301691476132_.pic.jpg)

![5311691476165_.pic](README.assets/5311691476165_.pic.jpg)

![5321691476229_.pic](README.assets/5321691476229_.pic.jpg)

### 2.确认MTU：代码中目前默认是237。

程序中会按【蓝牙设备】最大的Mtu进行设置。苹果端也需要用一样的值。所以可以在安卓手机上运行小程序获取MTU。如果实在不知道Mtu是什么，直接找FAE或者发邮件给我shuangchao.chen@phyplusinc.com。

![WeChata011f1712f55fe9363c4eea84a0a2901](README.assets/WeChata011f1712f55fe9363c4eea84a0a2901.jpg)

**其他代码不用动。**

### 3.关于【无法在线debug模式】的说明

本程序因为需要使用蓝牙，只能真机调试。

![5361691476315_.pic](README.assets/5361691476315_.pic.jpg)

真机调试   扫码成功后，结束调试。

<img src="README.assets/iShot_2023-08-08_14.58.31.png" alt="iShot_2023-08-08_14.58.31" style="zoom:50%;" />

在微信上   把微信聊天页面拉下来打开开发版PhyOta。

![iShot_2023-08-08_15.00.44](README.assets/iShot_2023-08-08_15.00.44.png)

### 4.关于【升级文件】的选择

首次打开小程序，没有文件，需要点击【选择会话文件】从微信对话框中选择升级文件。选择后，该文件会持久化存储到小程序，并显示到按钮下方的文件列表中。此时在点击那一个文件进行升级。

<img src="README.assets/51691478499_.pic.jpg" alt="51691478499_.pic" style="zoom:50%;" />
