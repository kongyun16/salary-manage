import { createApp } from 'vue'
import App from './App.vue'
const app = createApp(App)
app.config.errorHandler = (error) => alert(String(error))
app.mount('#app')
