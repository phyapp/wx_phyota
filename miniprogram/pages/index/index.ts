
import { copyFileFromWXMessage, readDirHandler, readFileHandle } from "../../utils/filewxapi"

Page({
  data: {
    motto: '还未选择文件',
    fileList: [] as AnyArray,
    otadata: [] as AnyArray,
    otaindex : 0
  },

  onLoad() {
    this.readFileTap()
  },

  selectFileTap(e: any) {
    let item = e.currentTarget.dataset.item
    readFileHandle(item, (data : string) => {
      
      this.data.otadata = []
      var contentindex = 0
      const mtusize = 244
      while(data.length >contentindex*mtusize){
        if(data.length > (contentindex+1)*mtusize){
          this.data.otadata.push(data.slice(contentindex*mtusize,(contentindex+1)*mtusize ))
        }else{
          this.data.otadata.push(data.slice(contentindex*mtusize,data.length))
        }
        console.log(this.data.otadata[contentindex])
        contentindex ++
      }
    })
  },

  choiceFileTap() {
    //从会话框选择文件
    copyFileFromWXMessage((myfile: any) => {
      var result = "文件名:" + myfile.name + ",\n大小:" + myfile.size
      console.log(result)
      this.setData({  motto: result })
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
          if(file == "miniprogramLog")continue
          this.data.fileList.push(file)
        }
        this.setData({ fileList: this.data.fileList })
      }
    })
  },

})
