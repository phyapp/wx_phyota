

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
    let item = e.currentTarget.dataset.item

    // 假设你要传递一个名为 `data` 的参数
    const pages = getCurrentPages();
    const prevPage = pages[pages.length - 2]; // 获取上一页面实例

    // 然后导航回上一页面
    wx.navigateBack({
      success: () => {
        prevPage.selectedFile(item);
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
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['hex16', 'hex', 'bin'],
      success(res) {
        const myfile = res.tempFiles[0]
        copyFileToUserEnv(myfile.path, myfile.name, () => {
          call(myfile)
        })
      }
    })
  },
  
  readDirHandler(successCall, readfail){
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

})
