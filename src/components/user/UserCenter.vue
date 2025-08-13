<template>
  <div class="main-content">
    <!-- 用户信息卡片 -->
    <div class="user-info-card">
      <div class="avatar">
        <img 
          :src="userInfo.avatarUrl || 'https://picsum.photos/70/70?text=头像'" 
          alt="用户头像"
          @error="handleImgError" 
        >
      </div>
      <div class="details">
        <!-- 用户名 -->
        <div class="nickname">{{ userInfo.username || '用户' }}</div>
        <!-- 性别和余额 -->
        <div class="user-details">
          <div class="gender">
            <!-- 调整为true显示男，false显示女 -->
            {{ userInfo.sex !== null ? (userInfo.sex ? '男' : '女') : '未设置' }}
          </div>
          <div class="balance">余额：<span>￥{{ userInfo.balance || '0.00' }}</span></div>
        </div>
      </div>
    </div>

    <!-- 功能列表卡片 -->
    <div class="feature-list-card">
      <router-link to="/app/order" class="feature-item">  
        <span class="icon icon-order"></span>
        <span class="text">我的订单</span>
        <span class="arrow">></span>
       </router-link>
      <router-link to="/settings" class="feature-item">
        <span class="icon icon-settings"></span>
        <span class="text">设置</span>
        <span class="arrow">></span>
      </router-link>
      <router-link to="/help" class="feature-item">
        <span class="icon icon-help"></span>
        <span class="text">帮助与反馈</span>
        <span class="arrow">></span>
      </router-link>
    </div>

    <!-- 退出登录按钮 -->
    <button class="logout-button" @click="handleLogout" :disabled="isLoading">
      <span v-if="!isLoading">退出登录</span>
      <span v-if="isLoading">退出中...</span>
    </button>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import request from '@/utils/request';
import { useRouter } from 'vue-router';

export default {
  name: 'UserCenter',
  setup() {
    const router = useRouter();
    const isLoading = ref(false);
    const userInfo = ref({}); // 存储需要展示的字段

    // 图片加载错误处理函数
    const handleImgError = (e) => {
      // 如果头像加载失败，使用默认图片
      e.target.src = 'https://picsum.photos/70/70?text=头像';
    };

    // 获取个人信息（性别为布尔值：true=男，false=女）
    const fetchUserInfo = async () => {
      try {
        const response = await request.get('/user/person');
        userInfo.value = {
          username: response.username,
          balance: response.balance,
          sex: response.sex, // 布尔值：true=男，false=女
          avatarUrl: response.avatarUrl
        };
      } catch (error) {
        console.error('获取用户信息失败:', error);
        localStorage.removeItem('token');
        router.push('/');
      }
    };

    // 退出登录逻辑
    const handleLogout = async () => {
      if (!confirm('确定退出？')) return;
      try {
        isLoading.value = true;
        await request.post('/user/person/logout');
        localStorage.removeItem('token');
        router.push('/');
      } catch (error) {
        console.error('退出失败:', error);
        localStorage.removeItem('token');
        router.push('/');
      } finally {
        isLoading.value = false;
      }
    };

    onMounted(fetchUserInfo);

    return {
      userInfo,
      isLoading,
      handleLogout,
      handleImgError
    };
  }
};
</script>

<style scoped>
.main-content {
  margin-top: -60px; 
}

.user-info-card {
  background: linear-gradient(to right, #409EFF, #66b1ff);
  color: #ffffff;
  padding: 25px;
  border-radius: 10px;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.user-info-card .avatar {
  width: 70px;
  height: 70px;
  border-radius: 50%;
  background-color: #ffffff;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 30px;
  color: #409EFF;
  margin-right: 20px;
  overflow: hidden;
}

.user-info-card .avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-info-card .details {
  flex: 1;
}

.user-info-card .nickname {
  font-size: 22px;
  font-weight: bold;
  margin-bottom: 5px;
}

.user-details {
  display: flex;
  gap: 20px;
}

.gender {
  font-size: 16px;
  opacity: 0.9;
  padding: 3px 10px;
  background-color: rgba(255, 255, 255, 0.2);
  border-radius: 12px;
}

.user-info-card .balance {
  font-size: 16px;
  opacity: 0.9;
}

.user-info-card .balance span {
  font-size: 20px;
  font-weight: bold;
  margin-left: 5px;
}

.feature-list-card {
  background-color: #ffffff;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  margin-bottom: 20px;
  padding: 10px 0;
}

.feature-item {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  text-decoration: none;
  color: #303133;
  border-bottom: 1px solid #f2f2f2;
  transition: background-color 0.2s ease;
}

.feature-item:last-child {
  border-bottom: none;
}

.feature-item:hover {
  background-color: #f5f7fa;
}

.feature-item .icon {
  font-size: 24px;
  margin-right: 15px;
  color: #409EFF;
}

.feature-item .text {
  flex: 1;
  font-size: 16px;
}

.feature-item .arrow {
  font-size: 18px;
  color: #909399;
}

.logout-button {
  width: calc(100% - 40px);
  background-color: #f56c6c;
  color: #ffffff;
  border: none;
  padding: 15px;
  border-radius: 25px;
  font-size: 18px;
  cursor: pointer;
  margin: 0 20px 20px 20px;
  box-shadow: 0 2px 8px rgba(245, 108, 108, 0.2);
  transition: background-color 0.3s ease, box-shadow 0.3s ease;
}

.logout-button:hover {
  background-color: #ec7d7d;
  box-shadow: 0 4px 10px rgba(245, 108, 108, 0.3);
}

.icon-settings::before { content: '⚙️'; }
.icon-help::before { content: '❓'; }
.icon-order::before { content: '📋'; }
</style>
    