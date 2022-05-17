export const formatTime = (date: Date) => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hour = date.getHours()
  const minute = date.getMinutes()
  const second = date.getSeconds()

  return (
    [year, month, day].map(formatNumber).join('/') +
    ' ' +
    [hour, minute, second].map(formatNumber).join(':')
  )
}

const formatNumber = (n: number) => {
  const s = n.toString()
  return s[1] ? s : '0' + s
}


/**
 * 提示弹出框
 * content 提示内容
 * call 回调函数
 * showCancel 是否显示取消按钮
 * title 标题
 */
export const message = (content:string, call?:Function, showCancel = false, title = "提示") => {
  wx.showModal({
    title,
    content,
    showCancel,
    success: (res) => {
      if (res.confirm && call) {
        call()
      }
    }
  })
}

/**
 * 加载进度
 * bool 开关状态
 * title 标题
 * mask 是否显示透明蒙层，防止触摸穿透
 */
export const loading = (bool = true, title = "数据加载中...", mask = true) =>{
  if(bool){
    wx.showLoading({
      title, mask
    })
  }else{
    wx.hideLoading()
  }
}


/**
 * 二进制转十六进制字符
 */
export const ab2hex = (buffer:ArrayBuffer) => {
  let hexArr = Array.prototype.map.call(
    new Uint8Array(buffer), (bit) => {
      return ('00' + bit.toString(16)).slice(-2)
    })
  return hexArr.join('')
}
