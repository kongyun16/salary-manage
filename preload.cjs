const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('salary', {
  invoke: (method, payload) => ipcRenderer.invoke('salary', method, payload),
})
