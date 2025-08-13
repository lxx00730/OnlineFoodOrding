<template>
  <div class="login-page">
    <!-- 登录容器 -->
    <div class="login-container">
      <h2>饭堂订餐后台管理系统</h2>
      <!-- 登录表单 -->
      <form @submit.prevent="handleLogin">
        <!-- 用户名/账号输入组 -->
        <div class="form-group">
          <input 
            type="text" 
            v-model="username"
            placeholder="请输入用户名/账号"
            @input="clearError"
            :class="{ 'invalid': errorMessage && !username }"
            required
          >
        </div>
        <!-- 密码输入组 -->
        <div class="form-group">
          <input 
            type="password" 
            v-model="password"
            placeholder="请输入密码"
            @input="clearError"
            :class="{ 'invalid': errorMessage && !password }"
            required
          >
        </div>
        
        <!-- 错误提示 -->
        <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
        
        <!-- 登录按钮 -->
        <button type="submit" class="login-button" :disabled="isLoading">
          <span v-if="!isLoading">登录</span>
          <span v-if="isLoading">登录中...</span>
        </button>
      </form>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue';
import request from '@/utils/request';
import { useRouter } from 'vue-router';

export default {
  name: 'AdminLogin',
  setup() {
    const router = useRouter();
    const username = ref('');
    const password = ref('');
    const errorMessage = ref('');
    const isLoading = ref(false);

    // 清除错误提示
    const clearError = () => {
      errorMessage.value = '';
    };

    // 处理登录逻辑
    const handleLogin = async () => {
      // 表单验证
      if (!username.value.trim()) {
        errorMessage.value = '请输入用户名';
        return;
      }
      if (!password.value.trim()) {
        errorMessage.value = '请输入密码';
        return;
      }

      try {
        isLoading.value = true;
        clearError();

        // 调用管理端登录接口
        const response = await request.post('/admin/employee/login', {
          username: username.value.trim(),
          password: password.value.trim()
        });

        // 验证响应数据（根据接口文档，token在data中）
        if (response && response.token) {
          // 存储管理员token（与用户端区分，使用adminToken键名）
          localStorage.setItem('adminToken', response.token);
          console.log('管理员登录成功，token已保存');
          
          // 登录成功跳转到管理端首页
          router.push({ name: 'AdminDashboard' });
        } else {
          throw new Error('登录失败，未获取到有效token');
        }
      } catch (error) {
        // 优先显示后端返回的错误信息，否则显示默认信息
        errorMessage.value = error.message || '登录失败，请检查账号密码';
        console.error('登录错误:', error);
      } finally {
        isLoading.value = false;
      }
    };

    return {
      username,
      password,
      errorMessage,
      isLoading,
      handleLogin,
      clearError
    };
  }
};
</script>

<style scoped>
/* 全局样式 */
.login-page {
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
  margin: 0;
  padding: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f0f2f5; /* 页面背景色 */
}

/* 登录容器样式 */
.login-container {
  background-color: #ffffff; /* 登录框背景色 */
  padding: 40px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1); /* 阴影效果 */
  width: 100%;
  max-width: 400px; /* 最大宽度 */
  text-align: center;
  box-sizing: border-box; /* 边框盒模型 */
}

/* 标题样式 */
.login-container h2 {
  color: #303133; /* 标题颜色 */
  margin-bottom: 30px;
  font-size: 28px;
  font-weight: normal;
}

/* 表单组样式 */
.form-group {
  margin-bottom: 25px;
  text-align: left;
}

/* 输入框样式 */
.form-group input {
  width: calc(100% - 24px); /* 宽度计算，减去padding */
  padding: 12px;
  border: 1px solid #dcdfe6; /* 边框颜色 */
  border-radius: 4px;
  font-size: 16px;
  color: #606266; /* 字体颜色 */
  outline: none; /* 移除聚焦时的外边框 */
  transition: border-color 0.2s cubic-bezier(0.645, 0.045, 0.355, 1); /* 动画效果 */
}

/* 输入框聚焦样式 */
.form-group input:focus {
  border-color: #409EFF; /* 聚焦时边框颜色 */
  outline: none;
}

/* 登录按钮样式 */
.login-button {
  width: 100%;
  padding: 12px;
  background-color: #409EFF; /* 按钮背景色，系统主题色 */
  color: #ffffff; /* 按钮文字颜色 */
  border: none;
  border-radius: 4px;
  font-size: 18px;
  cursor: pointer; /* 鼠标指针样式 */
  transition: background-color 0.2s; /* 动画效果 */
}

/* 登录按钮悬停样式 */
.login-button:hover {
  background-color: #66b1ff; /* 悬停时背景色 */
}

/* 错误提示样式 */
.error-message {
  color: #f56c6c;
  margin-bottom: 20px;
  text-align: left;
  font-size: 14px;
  height: 20px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .login-container {
    margin: 20px;
    padding: 30px;
  }
}
</style>
