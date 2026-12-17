<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import './style.css'
const api = window.salary
const people = ref<any[]>([])
const selected = ref<number[]>([])
const query = ref('')
const draft = ref<any>()
const editor = ref<HTMLDialogElement>()
const visible = computed(() =>
  people.value.filter((p) =>
    [p.name, p.phone, p.identity].some((field) =>
      field.includes(query.value.trim()),
    ),
  ),
)
const mask = (value = '') => (value ? '•••• ' + value.slice(-4) : '—')
async function refresh() {
  people.value = await api.invoke('list')
  selected.value = selected.value.filter((id) =>
    people.value.some((p) => p.id === id),
  )
}
onMounted(refresh)
function edit(person?) {
  draft.value = person
    ? JSON.parse(JSON.stringify(person))
    : { name: '', identity: '', phone: '', cards: [], note: '' }
  editor.value.showModal()
}
async function save() {
  await api.invoke('save', JSON.parse(JSON.stringify(draft.value)))
  editor.value.close()
  await refresh()
}
async function remove(person) {
  if (!confirm('删除 ' + person.name + ' 的人员档案？')) return
  await api.invoke('remove', person.id)
  await refresh()
}
const page = ref('人员管理')
const rows = ref<any[]>([])
const title = ref('')
const batch = ref('')
const history = ref<any[]>([])
function start() {
  rows.value = people.value
    .filter((p) => selected.value.includes(p.id))
    .map((p) => ({ ...p, card: p.cards[0], amount: '', paid: '' }))
  title.value =
    new Date().toLocaleDateString('zh-CN').replaceAll('/', '-') + ' 工资表'
  batch.value = ''
  page.value = '制作工资表'
}
function cents(value) {
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(String(value)))
    throw Error('金额请填写非负数字，最多两位小数')
  return Math.round(Number(value) * 100)
}
function applyBatch() {
  cents(batch.value)
  rows.value.forEach((r) => (r.amount = batch.value))
}
function snapshot() {
  if (!title.value.trim() || !rows.value.length)
    throw Error('请填写标题并选择人员')
  const items = rows.value.map(
    ({ name, identity, phone, card, amount, paid }) => {
      if (!card) throw Error(name + ' 缺少银行卡')
      const due = cents(amount)
      const sent = paid === '' ? null : cents(paid)
      if (sent !== null && sent > due)
        throw Error(name + ' 已发金额超过应发金额')
      return { name, identity, phone, card, due, sent }
    },
  )
  return JSON.parse(JSON.stringify({ title: title.value, items }))
}
async function showHistory() {
  history.value = await api.invoke('history')
  page.value = '历史记录'
}
async function saveBatch() {
  await api.invoke('record', snapshot())
  await showHistory()
}
</script>
<template>
  <header>
    <strong>工薪助手</strong><button @click="page = '人员管理'">人员管理</button
    ><button v-if="rows.length" @click="page = '制作工资表'">工资草稿</button
    ><button @click="showHistory">历史记录</button>
  </header>
  <main>
    <section v-if="page === '人员管理'">
      <div class="bar">
        <h1>人员档案 · {{ people.length }}</h1>
        <input v-model="query" placeholder="姓名、手机号或身份证号" />
        <button class="primary" @click="edit()">＋ 新增人员</button>
      </div>
      <table>
        <thead>
          <tr>
            <th>选择</th>
            <th>姓名</th>
            <th>身份证号</th>
            <th>联系电话</th>
            <th>默认收款卡</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in visible" :key="p.id">
            <td>
              <input
                type="checkbox"
                v-model="selected"
                :value="p.id"
                :aria-label="p.name"
              />
            </td>
            <td>{{ p.name }}</td>
            <td>{{ mask(p.identity) }}</td>
            <td>{{ mask(p.phone) }}</td>
            <td>{{ p.cards[0]?.bank }} {{ mask(p.cards[0]?.number) }}</td>
            <td>
              <button @click="edit(p)">编辑</button>
              <button @click="remove(p)">删除</button>
            </td>
          </tr>
          <tr v-if="!visible.length">
            <td colspan="6">
              {{
                people.length
                  ? '未找到匹配人员'
                  : '点击「新增人员」建立第一份档案'
              }}
            </td>
          </tr>
        </tbody>
      </table>
      <div class="bar">
        <span>已选 {{ selected.length }} 人</span
        ><button @click="selected = visible.map((p) => p.id)">
          全选当前结果</button
        ><button @click="selected = []">清空选择</button
        ><button class="primary" :disabled="!selected.length" @click="start">
          制作工资表
        </button>
      </div>
    </section>
    <section v-else-if="page === '制作工资表'">
      <div class="bar">
        <input v-model="title" aria-label="工资表标题" /><input
          v-model="batch"
          placeholder="统一应发金额"
        /><button @click="applyBatch">应用到全部</button>
      </div>
      <table>
        <thead>
          <tr>
            <th>姓名</th>
            <th>收款卡 / 户名</th>
            <th>应发（元）</th>
            <th>已发（选填）</th>
            <th>下欠</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.id">
            <td>{{ r.name }}</td>
            <td>
              <select v-if="r.cards.length" v-model="r.card">
                <option v-for="c in r.cards" :value="c">
                  {{ c.bank }} {{ mask(c.number) }} · {{ c.owner }}
                </option></select
              ><span v-else>请返回档案补卡后重新选择</span>
            </td>
            <td>
              <input type="number" min="0" step=".01" v-model="r.amount" />
            </td>
            <td><input type="number" min="0" step=".01" v-model="r.paid" /></td>
            <td>
              {{
                r.paid === '' || r.amount === ''
                  ? '—'
                  : (r.amount - r.paid).toFixed(2)
              }}
            </td>
          </tr>
        </tbody>
      </table>
      <div class="bar">
        <b
          >应发合计 ¥
          {{
            (
              rows.reduce(
                (sum, r) => sum + Math.round(Number(r.amount) * 100),
                0,
              ) / 100
            ).toFixed(2)
          }}</b
        ><button @click="api.invoke('export', snapshot())">导出 Excel</button
        ><button class="primary" @click="saveBatch">保存到历史记录</button>
      </div>
    </section>
    <section v-else>
      <h1>历史记录</h1>
      <p v-if="!history.length">还没有保存过工资表</p>
      <article v-for="record in history" :key="record.id">
        <div class="bar">
          <b
            >{{ record.title }} · {{ record.items.length }} 人 · ¥
            {{
              (record.items.reduce((sum, r) => sum + r.due, 0) / 100).toFixed(2)
            }}</b
          ><button
            class="primary"
            @click="api.invoke('export', JSON.parse(JSON.stringify(record)))"
          >
            导出 Excel
          </button>
        </div>
        <details>
          <summary>查看明细</summary>
          <p v-for="r in record.items">
            {{ r.name }} · {{ r.card.bank }} {{ mask(r.card.number) }} · 应发
            {{ r.due / 100 }} 元 · 已发
            {{ r.sent === null ? '未填' : r.sent / 100 }}
          </p>
        </details>
      </article>
    </section>
    <dialog ref="editor">
      <form v-if="draft" @submit.prevent="save">
        <h2>{{ draft.id ? '编辑' : '新增' }}人员</h2>
        <div class="grid">
          <label>姓名<input required v-model.trim="draft.name" /></label>
          <label
            >身份证号<input
              required
              maxlength="18"
              v-model.trim="draft.identity"
              @change="draft.identity = draft.identity.toUpperCase()"
          /></label>
          <label>手机号<input v-model.trim="draft.phone" /></label>
          <label>备注<input v-model="draft.note" /></label>
        </div>
        <fieldset v-for="(c, i) in draft.cards" :key="i">
          <legend>{{ i ? '备用卡' : '默认收款卡' }}</legend>
          <div class="grid">
            <label>银行卡号<input required v-model.trim="c.number" /></label>
            <label>户名<input required v-model.trim="c.owner" /></label>
            <label>开户银行<input v-model.trim="c.bank" /></label>
            <label>开户支行<input v-model.trim="c.branch" /></label>
          </div>
          <button
            type="button"
            v-if="i"
            @click="draft.cards.unshift(...draft.cards.splice(i, 1))"
          >
            设为默认
          </button>
          <button type="button" @click="draft.cards.splice(i, 1)">移除</button>
        </fieldset>
        <div class="bar">
          <button
            type="button"
            @click="
              draft.cards.push({
                number: '',
                owner: draft.name,
                bank: '',
                branch: '',
              })
            "
          >
            ＋ 添加银行卡
          </button>
          <button type="button" @click="editor.close()">取消</button
          ><button class="primary">保存</button>
        </div>
      </form>
    </dialog>
  </main>
</template>
