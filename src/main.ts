import { createApp } from 'vue'
import './style.css'
import App from './App.vue' // 保留 .vue 扩展名
import 'element-plus/dist/index.css'
// import Router from './router/admin.js' // 保留 .js 扩展名
import Router from './router/user.js'

// 引入Element Plus核心库
import ElementPlus from 'element-plus'

createApp(App)
  .use(Router)
  .use(ElementPlus) // 注册Element Plus，带中文配置
  .mount('#app')
