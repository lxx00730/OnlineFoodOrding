import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [
    vue() // 只保留核心 Vue 插件
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)) // 确保别名正确
    }
  },
  server: {
    port: 80, // 前端开发服务器端口改为80（可选，默认是5173）
  open: true, // 启动后自动打开浏览器
  proxy: {
    '/api': {
      target: 'http://111.229.142.232:8088', // 后端实际地址
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, '') // 去掉/api前缀
    }
  }
  }
})