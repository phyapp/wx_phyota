// index.ts
// 获取应用实例
const app = getApp<IAppOption>()

Page({
  data: {
    motto: '还未选择文件',
    userInfo: {},
    hasUserInfo: false,
    canIUse: wx.canIUse('button.open-type.getUserInfo'),
    canIUseGetUserProfile: false,
    canIUseOpenData: wx.canIUse('open-data.type.userAvatarUrl') && wx.canIUse('open-data.type.userNickName') // 如需尝试获取用户信息可改为false
  },
  // 事件处理函数
  bindViewTap() {
    wx.navigateTo({
      url: '../logs/logs',
    })
  },
  onLoad() {
    // @ts-ignore
    if (wx.getUserProfile) {
      this.setData({
        canIUseGetUserProfile: true
      })
    }
  },

  choiceFileTap() {
    var that = this
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['hex16', 'bin'],
      success(res) {
        const tempFilePaths = res.tempFiles[0]
        var result = "文件名:" + tempFilePaths.name + ",\n大小:" + tempFilePaths.size
        that.setData({ motto: result })
        // that.readDirHandler(tempFilePaths.path)
        that.copyFile(tempFilePaths.path, tempFilePaths.name)
      }
    })
  },

  choiceLocalTap(){
    
    var that = this;
    var i=0, file;
    const fs = wx.getFileSystemManager()
    fs.getSavedFileList({
      success(res) {
        if (res.fileList.length == 0) { //如果没有保存的文件
          console.log("本地缓存没有数据!")
        } else {
          for (i = 0; i < res.fileList.length; i++) {
            file = res.fileList[i];
            console.log('第' + (i + 1) + '个文件路径：' + file.filePath)
            wx.getSavedFileInfo({ //获取已保存的文件信息
              filePath: file.filePath,
              success: function(res) { //将文件信息赋值给res
                console.log('第' + i + '个文件大小为：' + res.size)
                that.setData({
                  hidden: false, //显示文件信息
                  msg: '文件数量：' + i + '\n最后一个文件的大小：' + res.size +
                    '\n最后一个文件的创建时间：' + res.createTime
                })
              }
            })
          }
        }
      }
    })
  },

  readFileTap(){
    var i=0, file;
    const fs = wx.getFileSystemManager()
    fs.readdir({
      dirPath: `${wx.env.USER_DATA_PATH}`,
      success(res) {
        console.log(res.files)
        if (res.files.length == 0) { //如果没有保存的文件
          console.log("用户文件没有数据!")
        } else {
          for (i = 0; i < res.files.length; i++) {
            file = res.files[i];
            console.log('第' + (i + 1) + '个文件路径：' + file)
            if(i == 2){
              fs.readFile({
                filePath: `${wx.env.USER_DATA_PATH}/`+file,
                encoding: 'hex', //hex16要用utf8,bin要用hex
                position: 0,
                success(res) {
                  console.log(res.data)
                },
                fail(res) {
                  console.error(res)
                }
              })
            }
          }
          
        }
      },
      fail(res) {
        console.error(res)
      }
    })
  },

  copyFile(path: string, name: string) {
    const fs = wx.getFileSystemManager()
    fs.copyFile({
      srcPath: path,
      destPath: `${wx.env.USER_DATA_PATH}/` + name,
      success(res) {
        console.log(res)
      },
      fail(res) {
        console.error(res)
      }
    })
  },

  readDirHandler(path: string) {
    var FileSystemManager = wx.getFileSystemManager()
    FileSystemManager.readdir({
      dirPath: path,
      success(res) {
        console.log(res);
      },
      fail(err) {
        console.log('fail', err)
      }
    })
  },

  getUserProfile() {
    // 推荐使用wx.getUserProfile获取用户信息，开发者每次通过该接口获取用户个人信息均需用户确认，开发者妥善保管用户快速填写的头像昵称，避免重复弹窗
    wx.getUserProfile({
      desc: '展示用户信息', // 声明获取用户个人信息后的用途，后续会展示在弹窗中，请谨慎填写
      success: (res) => {
        console.log(res)
        this.setData({
          userInfo: res.userInfo,
          hasUserInfo: true
        })
      }
    })
  },
  getUserInfo(e: any) {
    // 不推荐使用getUserInfo获取用户信息，预计自2021年4月13日起，getUserInfo将不再弹出弹窗，并直接返回匿名的用户个人信息
    console.log(e)
    this.setData({
      userInfo: e.detail.userInfo,
      hasUserInfo: true
    })
  }
})
