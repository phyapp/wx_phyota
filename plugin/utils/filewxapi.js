
export const copyFileToUserEnv = (path, name, successCall, copyfail) => {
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
}

export const readSLBFileHandle = (file, successCall) => {
  readFileDetail(file, 'hex', successCall)
}

export const readSBHFileHandle = (file, successCall) => {
  readFileDetail(file, 'utf8', successCall)
}

const readFileDetail = (file, encoding, successCall) => {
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
}