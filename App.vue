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
</script>
<template>
  <header><strong>工薪助手</strong><span>人员管理</span></header>
  <main>
    <section>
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
