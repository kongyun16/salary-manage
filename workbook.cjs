const Excel = require('exceljs')
module.exports = ({ title, items }) => {
  const book = new Excel.Workbook()
  const s = book.addWorksheet('工资表', {
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      printTitlesRow: '1:6',
    },
  })
  s.mergeCells('A1:K2')
  s.getCell('A1').value = title
  s.mergeCells('A3:K4')
  s.getCell('A3').value = '年    月    日'
  const labels = [
    '序号',
    '姓名',
    '身份证号码',
    '银行卡号',
    '开户行',
    '联系电话',
    '应发工资金额（元）',
    '已发工资金额（元）',
    '下欠工资金额（元）',
    '签字',
    '备注',
  ]
  labels.forEach((label, i) => {
    s.getColumn(i + 1).width = [7, 12, 24, 25, 30, 16, 13, 13, 13, 12, 20][i]
    s.mergeCells(5, i + 1, 6, i + 1)
    s.getCell(5, i + 1).value = label
  })
  items.forEach(({ name, identity, phone, card, due, sent }, i) => {
    const row = s.getRow(i + 7)
    row.values = [
      i + 1,
      name,
      identity,
      card.number,
      card.bank + card.branch,
      phone,
      due / 100,
      sent === null ? null : sent / 100,
      sent === null ? null : (due - sent) / 100,
      null,
      card.owner === name ? '' : '户名：' + card.owner,
    ]
    row.height = 36
    for (const col of [3, 4, 6]) row.getCell(col).numFmt = '@'
  })
  const end = items.length + 7
  s.mergeCells(end, 1, end, 5)
  s.getCell(end, 1).value =
    '制表人：             此表由本人提供，如有虚假负法律责任'
  s.getCell(end, 6).value = '合计'
  for (const col of ['G', 'H', 'I']) {
    const range = col + '7:' + col + (end - 1)
    s.getCell(col + end).value = {
      formula: 'IF(COUNT(' + range + ')=0,"",SUM(' + range + '))',
    }
  }
  const line = { style: 'thin' }
  for (let i = 1; i <= end; i++) {
    for (let j = 1; j <= 11; j++) {
      const cell = s.getCell(i, j)
      cell.font = {
        name: '宋体',
        size: i <= 2 ? 18 : 11,
        bold: i <= 2 || i === end,
      }
      cell.alignment = {
        vertical: 'middle',
        horizontal: 'center',
        wrapText: true,
      }
      if (i >= 5)
        cell.border = { left: line, right: line, top: line, bottom: line }
      if (i >= 7 && j >= 7 && j <= 9) cell.numFmt = '#,##0.00'
    }
  }
  return book
}
