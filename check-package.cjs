const assert = require('node:assert/strict')
const path = require('node:path')
const root = path.resolve('release/SalaryManage-win32-x64/resources/app')
const workbook = require(path.join(root, 'workbook.cjs'))
const Excel = require(path.join(root, 'node_modules/exceljs'))

async function check() {
  const card = { number: '0000000000000000001', bank: '测试', branch: '', owner: '示例' }
  const item = { name: card.owner, card, identity: '000000000000000001', phone: '', due: 12345, sent: 2000 }
  const book = workbook({ title: '导出验证', items: [item] })
  const copy = await new Excel.Workbook().xlsx.load(await book.xlsx.writeBuffer())
  const sheet = copy.worksheets[0]
  assert.equal(sheet.getCell('D7').value, card.number)
  assert.equal(sheet.getCell('I7').value, 103.45)
  console.log('Packaged Excel export OK')
}
check().catch(error => {
  console.error(error)
  process.exitCode = 1
})
