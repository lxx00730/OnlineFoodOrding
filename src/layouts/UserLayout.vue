<template>
  <div class="user-layout">
    <!-- 顶部导航栏 -->
    <header class="header">
      <div class="title">{{ $route.meta.title || '饭堂订餐' }}</div>
    </header>

    <!-- 主内容区域 -->
    <main class="main-content">
      <router-view /> <!-- 子组件内容将在这里渲染 -->
    </main>

    <!-- 底部导航栏 -->
    <footer class="footer-nav">
      <!-- 修改为路由路径 -->
      <router-link to="/app" :class="{ active: $route.path === '/app' }">
        <span class="icon icon-home"></span>
        <span>首页</span>
      </router-link>
      <router-link to="/app/order" :class="{ active: $route.path === '/app/order' }">
        <span class="icon icon-order"></span>
        <span>订单</span>
      </router-link>
      <router-link to="/app/user" :class="{ active: $route.path === '/app/user' }">
        <span class="icon icon-user"></span>
        <span>我的</span>
      </router-link>
    </footer>
  </div>
</template>

<script>
export default {
  name: 'UserLayout'
}
</script>

<style>
/* 全局样式 */
.user-layout {
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
  margin: 0;
  padding: 0;
  background-color: #f8f8f8;
  color: #303133;
  position: relative;
  min-height: 100vh;
  padding-bottom: 60px; /* 预留底部导航栏高度，防止内容被遮挡 */
  box-sizing: border-box; /* 确保padding不影响整体高度 */

}

/* 顶部导航栏 */
.header {
  height: 60px; 
  background-color: #ffffff;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
  padding: 15px 20px;
  text-align: center;
  position: sticky;
  top: 0;
  z-index: 100;
  box-sizing: border-box; 
}

.header .title {
  font-size: 18px;
  font-weight: bold;
}

/* 主内容区域 */
.main-content {
  padding: 60px 20px 20px 20px; /* 上 右 下 左 */
  min-height: calc(100vh - 120px); 
  max-height: calc(100vh - 120px); /* 限制最大高度，超出则滚动 */
  overflow-y: auto;
  -webkit-overflow-scrolling: touch; /* 优化iOS滚动 */
  box-sizing: border-box; /* 确保 padding 不增加总高度 */
}

/* 底部导航栏 */
.footer-nav {
  height: 60px; 
  background-color: #ffffff;
  border-top: 1px solid #e0e0e0;
  display: flex;
  justify-content: space-around;
  align-items: center; /* 垂直居中内容 */
  padding: 10px 0;
  box-shadow: 0 -2px 4px rgba(0, 0, 0, 0.05);
  position: sticky; /* 关键：固定在底部 */
  bottom: 0;
  z-index: 100; /* 避免被内容遮挡 */
  box-sizing: border-box; 
}

.footer-nav a {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-decoration: none;
  color: #909399;
  font-size: 12px;
}

.footer-nav a.active {
  color: #409EFF;
}

.footer-nav .icon {
  font-size: 24px;
  margin-bottom: 5px;
}

/* 仅作演示，实际图标需要引入字体图标库或图片 */
.icon-home::before { content: '🏠'; }
.icon-order::before { content: '📋'; }
.icon-user::before { content: '👤'; }
</style>