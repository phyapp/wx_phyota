
import { CommandType, handleGetMTUSize, handleWriteOTACommand, SLBOTAType } from "../../utils/blemanager"
import { copyFileFromWXMessage, readDirHandler, readFileHandle } from "../../utils/filewxapi"
import { message } from "../../utils/util"

Page({
  data: {
    motto: '还未选择文件',
    fileList: [] as AnyArray,
    otadata: [] as AnyArray,
    otaindex: 0,
    deviceId: "" as any
  },

  onLoad(options) {
    if (options.deviceId == undefined) wx.navigateBack()
    this.data.deviceId = options.deviceId
    this.readFileTap()
  },

  //界面按钮事件，选择一个文件进行升级
  selectFileTap(e: any) {
    let item = e.currentTarget.dataset.item
    message("您选择的是：" + item + ",确定开始OTA升级吗？", () => {
      this.otaFileConvertToArray(item)
    }, true, "请确认")
  },

  //选择一个文件进行升级后，将文件进行拆分组包
  otaFileConvertToArray(item: string) {
    readFileHandle(item, (data: string) => {
      this.data.otadata = []
      var contentindex = 0
      const mtusize = handleGetMTUSize()
      while (data.length > contentindex * mtusize) {
        if (data.length > (contentindex + 1) * mtusize) {
          this.data.otadata.push(data.slice(contentindex * mtusize, (contentindex + 1) * mtusize))
        } else {
          this.data.otadata.push(data.slice(contentindex * mtusize, data.length))
        }
        console.log(this.data.otadata[contentindex])
        contentindex++
      }
      this.otastart()
    })
  },

  //开始OTA流程
  otastart() {             
    handleWriteOTACommand("0120000100", this.data.deviceId, SLBOTAType, CommandType)
  },

  //界面按钮事件，从会话框选择文件
  choiceFileTap() {
    copyFileFromWXMessage((myfile: any) => {
      var result = "文件名:" + myfile.name + ",\n大小:" + myfile.size
      console.log(result)
      this.setData({ motto: result })
      this.readFileTap()
    })
  },

  //访问用户空间
  readFileTap() {
    var i = 0, file;
    this.data.fileList = []
    readDirHandler(`${wx.env.USER_DATA_PATH}`, (readfiles: AnyArray) => {
      if (readfiles.length == 0) { //如果没有保存的文件
        console.log("用户空间没有数据!")
      } else {
        for (i = 0; i < readfiles.length; i++) {
          file = readfiles[i]
          console.log('第' + (i + 1) + '个文件路径：' + file)
          if (file == "miniprogramLog") continue
          this.data.fileList.push(file)
        }
        this.setData({ fileList: this.data.fileList })
      }
    })
  },

})
