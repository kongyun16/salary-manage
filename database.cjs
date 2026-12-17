const { DatabaseSync } = require('node:sqlite')
module.exports = function open(file) {
  const db = new DatabaseSync(file)
  db.exec(`
    CREATE TABLE IF NOT EXISTS people (
      id INTEGER PRIMARY KEY, identity TEXT UNIQUE NOT NULL, data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS payroll (
      id INTEGER PRIMARY KEY, title TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP, data TEXT NOT NULL
    )
  `)
  const actions = {
    record({ title, items }) {
      db.prepare('INSERT INTO payroll(title,data) VALUES(?,?)').run(
        title,
        JSON.stringify(items),
      )
    },
    history() {
      return db
        .prepare('SELECT * FROM payroll ORDER BY id DESC')
        .all()
        .map(({ id, title, data }) => ({ id, title, items: JSON.parse(data) }))
    },
    list() {
      return db
        .prepare('SELECT id,data FROM people ORDER BY id DESC')
        .all()
        .map((row) => ({ ...JSON.parse(row.data), id: row.id }))
    },
    save({ id, name, identity, phone, cards, note }) {
      if (!name.trim() || !/^\d{17}[0-9X]$/.test(identity))
        throw Error('请填写姓名和18位身份证号码')
      if (phone && !/^1\d{10}$/.test(phone)) throw Error('请核对手机号')
      if (cards.some((c) => !/^\d{12,19}$/.test(c.number) || !c.owner.trim()))
        throw Error('请填写银行卡号和户名，或移除空卡')
      if (new Set(cards.map((c) => c.number)).size !== cards.length)
        throw Error('银行卡重复')
      const duplicate = db
        .prepare('SELECT id FROM people WHERE identity=?')
        .get(identity)
      if (duplicate && duplicate.id !== id) throw Error('身份证号已存在')
      const data = JSON.stringify({ name, identity, phone, cards, note })
      if (id)
        db.prepare('UPDATE people SET identity=?,data=? WHERE id=?').run(
          identity,
          data,
          id,
        )
      else
        db.prepare('INSERT INTO people(identity,data) VALUES(?,?)').run(
          identity,
          data,
        )
    },
    remove(id) {
      db.prepare('DELETE FROM people WHERE id=?').run(id)
    },
  }
  return actions
}
