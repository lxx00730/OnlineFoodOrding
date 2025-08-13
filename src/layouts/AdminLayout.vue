<template>
  <div class="admin-container">
    <!-- 顶部导航栏 -->
    <div class="header">
      <div class="logo">饭堂订餐管理</div>
      <div class="user-info">
        <span>{{ adminName || '管理员' }}</span>
        <button class="logout-btn" @click="handleLogout" :disabled="isLoggingOut">
          <span v-if="!isLoggingOut">退出</span>
          <span v-if="isLoggingOut">退出中...</span>
        </button>
      </div>
    </div>

    <!-- 侧边导航栏 -->
    <div class="sidebar">
      <h3>订餐系统管理</h3>
      <ul>
        <li><router-link to="/admin/dashboard"><span class="nav-icon">📊</span>仪表盘</router-link></li>
        <li><router-link to="/admin/meal-package-management"><span class="nav-icon">🍱</span>套餐管理</router-link></li>
        <li><router-link to="/admin/order-management"><span class="nav-icon">📝</span>订单管理</router-link></li>
        <li><router-link to="/admin/financial-management"><span class="nav-icon">💰</span>财务管理</router-link></li>
        <li><router-link to="/admin/user-management"><span class="nav-icon">👥</span>用户管理</router-link></li>
      </ul>
    </div>

    <!-- 主内容区域 -->
    <div class="main-content">
      <router-view />
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import request from '@/utils/request';
import { useRouter } from 'vue-router';

export default {
  name: 'AdminLayout',
  setup() {
    const router = useRouter();
    const adminName = ref('');
    const isLoggingOut = ref(false); // 退出加载状态

    // 初始化时获取管理员名称
    const initAdminInfo = () => {
      // 从本地存储获取管理员名称
      const storedName = localStorage.getItem('adminName');
      if (storedName) {
        adminName.value = storedName;
      }
    };

    // 处理退出登录
    const handleLogout = async () => {
      if (!confirm('确定要退出登录吗？')) {
        return;
      }

      try {
        isLoggingOut.value = true;
        console.log('开始调用管理员退出接口');
        
        // 调用后端退出接口
        await request.post('/admin/employee/logout');
        console.log('退出接口调用成功');
        
      } catch (error) {
        console.error('退出接口调用失败:', error);
        // 接口失败仍继续执行退出流程，保证本地状态正确
      } finally {
        // 清除所有管理员相关存储
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminName');
        
        // 跳转到登录页
        router.push({ name: 'AdminLogin' }).catch(err => {
          console.warn('退出跳转失败:', err);
        });
        
        isLoggingOut.value = false;
      }
    };

    // 组件挂载时初始化管理员信息
    onMounted(initAdminInfo);

    return {
      adminName,
      isLoggingOut,
      handleLogout
    };
  }
};
</script>

<style scoped>
/* 全局样式 - 与HTML保持一致 */
.admin-container {
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
  background-color: #f0f2f5;
  color: #303133;
  min-height: 100vh;
  box-sizing: border-box;
}

/* 头部导航栏样式 - 完全复制HTML的.header样式 */
.header {
  background-color: #ffffff;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
  padding: 15px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: relative;
  z-index: 20;
}

.header .logo {
  font-size: 24px;
  font-weight: bold;
  color: #409EFF;
}

.header .user-info {
  font-size: 16px;
  color: #606266;
}

.header .user-info span {
  margin-right: 10px;
}

/* 侧边导航栏样式 - 完全复制HTML的.sidebar样式 */
.sidebar {
  width: 190px;
  background-color: #263253;
  color: #ffffff;
  position: fixed;
  top: 0;
  left: 0;
  height: 100%;
  padding-top: 60px; /* 与顶部栏高度匹配 */
  box-shadow: 2px 0 6px rgba(0, 0, 0, 0.15);
  box-sizing: border-box;
  z-index: 30;
}

.sidebar h3 {
  text-align: center;
  margin: 0 0 20px 0;
  color: rgba(255, 255, 255, 0.85);
  font-weight: normal;
  font-size: 15px;
  padding: 0 20px 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.sidebar ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.sidebar ul li {
  margin-bottom: 1px;
}

.sidebar ul li a {
  display: flex;
  align-items: center;
  padding: 12px 15px;
  color: rgba(255, 255, 255, 0.8);
  text-decoration: none;
  transition: all 0.3s ease;
  font-size: 14px;
}

.sidebar ul li a:hover {
  background-color: rgba(255, 255, 255, 0.1);
  color: #ffffff;
}

/* 匹配HTML中的.active类效果 */
.sidebar ul li .router-link-exact-active {
  background-color: #1E90FF;
  color: #ffffff;
}

.sidebar ul li a .nav-icon {
  margin-right: 10px;
  font-size: 16px;
  width: 18px;
  text-align: center;
}

/* 主内容区域样式 - 添加滚动条功能 */
.main-content {
  margin-left: 190px;
  padding: 20px;
  min-height: calc(100vh - 60px); /* 减去顶部栏高度 */
  max-height: calc(100vh - 60px); /* 最大高度限制为视口高度减去顶部栏 */
  box-sizing: border-box;
  overflow-y: auto; /* 内容超出时显示垂直滚动条 */
  /* 美化滚动条 */
  scrollbar-width: thin;
  scrollbar-color: #c1c1c1 #f0f0f0;
}

/* 滚动条样式 (WebKit浏览器) */
.main-content::-webkit-scrollbar {
  width: 8px;
}

.main-content::-webkit-scrollbar-track {
  background: #f0f0f0;
  border-radius: 4px;
}

.main-content::-webkit-scrollbar-thumb {
  background-color: #c1c1c1;
  border-radius: 4px;
}

.main-content::-webkit-scrollbar-thumb:hover {
  background-color: #a8a8a8;
}

/* 退出按钮样式 */
.logout-btn {
  background-color: #f56c6c;
  color: white;
  border: none;
  padding: 8px 15px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.logout-btn:disabled {
  background-color: #f8a4a4;
  cursor: not-allowed;
}

/* 响应式设计 - 与HTML保持一致 */
@media (max-width: 768px) {
  .sidebar {
    width: 100%;
    height: auto;
    position: relative;
    padding-top: 0;
  }

  .sidebar ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
  }

  .sidebar ul li a {
    padding: 10px 15px;
  }

  .main-content {
    margin-left: 0;
    padding: 15px;
    min-height: calc(100vh - 120px);
    max-height: calc(100vh - 120px);
  }
}
</style>
