
var deviceId: string
var appmac : string
var path: string
var progressCallback: Function | undefined = undefined
var OTACompleteCallback: Function | undefined = undefined


export const SBHAppModeStart = (filename: string) => {

}

export const readAppMAC = (mac: string) => {
  appmac = mac
}