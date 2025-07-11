

Page({
  data: {
    motto: '还未选择文件',
    fileList: [],
  },

  onLoad() {
    this.readFileTap()
  },

  //界面按钮事件，选择一个文件进行升级
  selectFileTap(e) {
    let fileName = e.currentTarget.dataset.item
    this.loading(true, "文件解析中...")
    if (fileName.endsWith(".bin")) {
      this.readFileDetail(fileName, 'hex', (data) => this.goBackWithNameAndData(fileName, data)) //SLB
    } else if (fileName.endsWith("hex") || fileName.endsWith("hex16")) {
      this.readFileDetail(fileName, 'utf8', (data) => this.goBackWithNameAndData(fileName, data))
    } else {
      this.loading(false)
      this.setData({ motto: "升级文件格式不对!" })
    }
  },

  goBackWithNameAndData(name, data) {
    this.loading(false)
    const pages = getCurrentPages();
    const prevPage = pages[pages.length - 2]; // 获取上一页面实例
    // 然后导航回上一页面
    wx.navigateBack({
      success: () => {
        prevPage.selectedFile(name, data);
      }
    });
  },

  //界面按钮事件，从会话框选择文件
  choiceFileTap() {
    this.copyFileFromWXMessage((myfile) => {
      var result = "文件名:" + myfile.name + ",\n大小:" + myfile.size
      this.setData({ motto: result })
      this.readFileTap()
    })
  },

  //访问用户空间
  readFileTap() {
    this.readDirHandler((readfiles) => {
      if (readfiles.length == 0) { //如果没有保存的文件
        this.setData({ motto: "用户空间没有数据!" })
      } else {
        this.setData({ fileList: readfiles })
      }
    })
  },

  /**
 * 从微信会话框中选择升级文件，默认将文件拷贝到升级
 * @param call 
 */
  copyFileFromWXMessage(call) {
    var that = this
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['hex16', 'hex', 'bin'],
      success(res) {
        const myfile = res.tempFiles[0]
        that.copyFileToUserEnv(myfile.path, myfile.name, () => {
          call(myfile)
        })
      }
    })
  },

  readDirHandler(successCall, readfail) {
    var fs = wx.getFileSystemManager()
    fs.readdir({
      dirPath: `${wx.env.USER_DATA_PATH}`,
      success(res) {
        var fileList = []
        for (var i = 0; i < res.files.length; i++) {
          var file = res.files[i]
          if (file == "miniprogramLog") continue
          fileList.push(file)
        }
        successCall(fileList)
      },
      fail(err) {
        console.log('fail', err.errMsg)
        if (readfail != undefined) readfail()
      }
    })
  },

  copyFileToUserEnv(path, name, successCall, copyfail) {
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
  },

  readFileDetail(file, encoding, successCall) {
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
  },

  /**
 * 加载进度
 * bool 开关状态
 * title 标题
 * mask 是否显示透明蒙层，防止触摸穿透
 */
  loading(bool = true, title = "数据加载中...", mask = true) {
    if (bool) {
      wx.showLoading({
        title, mask
      })
    } else {
      wx.hideLoading()
    }
  },

})
