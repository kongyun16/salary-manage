const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('node:path')

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 1260,
    height: 820,
    minWidth: 980,
    minHeight: 640,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      sandbox: true,
    },
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event) => event.preventDefault())
  const actions = require('./database.cjs')(
    path.join(app.getPath('userData'), 'salary.sqlite'),
  )
  actions.export = async (record) => {
    const { filePath, canceled } =
      await require('electron').dialog.showSaveDialog(win, {
        defaultPath: record.title.replace(/[\\/:*?"<>|]/g, '_') + '.xlsx',
        filters: [{ name: 'Excel', extensions: ['xlsx'] }],
      })
    if (!canceled)
      await require('./workbook.cjs')(record).xlsx.writeFile(filePath)
  }
  ipcMain.handle('salary', (event, method, payload) => {
    if (
      event.senderFrame !== win.webContents.mainFrame ||
      !Object.hasOwn(actions, method)
    )
      throw Error('无效请求')
    return actions[method](payload)
  })
  win.loadFile('dist/index.html')
})
app.on('window-all-closed', () => app.quit())
