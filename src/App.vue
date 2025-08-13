<template>
  <router-view /> <!-- 所有路由页面将在这里渲染 -->
</template>

<script>
export default {
  name: 'App'
}
</script>

<style>
/* 全局样式 */
body, html {
  margin: 0;
  padding: 0;
  height: 100%;
  overflow: hidden; /* 防止页面整体滚动 */
}
</style>