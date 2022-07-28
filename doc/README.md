- 在申请小程序账号时，申请企业/公司账号，不要使用个人账号。个人账号无法愉快的使用插件。
- 在小程序后台中https://mp.weixin.qq.com/ 登录，在《设置》-->《第三方设置》-->《插件管理》-->《添加插件》。搜索`wx22e260015dcfdb46`，添加插件。
- 不要直接运行demo程序，无法直接运行，需要将demo程序中的AppID改为您自己的AppId。
- 因为工具原因，在线debug模式下，因为数据打印的关系，会导致调试时的性能与真实性能有较大差异。即开发版运行有问题，但是体验版正常。
- iOS手机存在获取MTU异常的情况，程序中增加了指定MTU的函数。安卓手机会被真实的MTU替代。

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

在app.json中添加

```js
"plugins": {
    "hello-plugin": {
      "version": "1.0.1",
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






