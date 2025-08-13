<template>
  <div class="login-container">
    <h2>欢迎来到饭堂订餐</h2>
    <!-- 登录表单 -->
    <form @submit.prevent="handleLogin">
      <!-- 用户名/账号输入组 -->
      <div class="input-group">
        <input 
          type="text" 
          v-model="loginForm.username"
          placeholder="请输入账号" 
          :class="{ 'invalid': usernameError }"
          @blur="validateUsername"
          required
        >
        <p class="error-message" v-if="usernameError">{{ usernameError }}</p>
      </div>
      <!-- 密码输入组 -->
      <div class="input-group">
        <input 
          type="password" 
          v-model="loginForm.password"
          placeholder="请输入密码" 
          :class="{ 'invalid': passwordError }"
          @blur="validatePassword"
          required
        >
        <p class="error-message" v-if="passwordError">{{ passwordError }}</p>
      </div>
      <!-- 登录按钮 -->
      <button type="submit" class="login-button" :disabled="isLoading">
        <span v-if="!isLoading">登录</span>
        <span v-if="isLoading">登录中...</span>
      </button>
    </form>
  </div>
</template>

<script>
import { ref } from 'vue';
import request from '@/utils/request'; // 导入请求工具
import { useRouter } from 'vue-router'; // 导入路由工具

export default {
  name: 'UserLogin',
  setup() {
    const router = useRouter(); // 初始化路由实例
    // 登录表单数据
    const loginForm = ref({
      username: '',
      password: ''
    });
    
    // 表单验证相关
    const usernameError = ref('');
    const passwordError = ref('');
    const isLoading = ref(false);
    
    // 验证用户名
    const validateUsername = () => {
      if (!loginForm.value.username) {
        usernameError.value = '用户名不能为空';
        return false;
      }
      if (loginForm.value.username.length < 4 || loginForm.value.username.length > 20) {
        usernameError.value = '用户名长度必须在4-20个字符之间';
        return false;
      }
      usernameError.value = '';
      return true;
    };
    
    // 验证密码
    const validatePassword = () => {
      if (!loginForm.value.password) {
        passwordError.value = '密码不能为空';
        return false;
      }
      if (loginForm.value.password.length < 6 || loginForm.value.password.length > 20) {
        passwordError.value = '密码长度必须在6-20个字符之间';
        return false;
      }
      passwordError.value = '';
      return true;
    };

    // 处理登录逻辑
    const handleLogin = async () => {
      // 表单验证
      const isUsernameValid = validateUsername();
      const isPasswordValid = validatePassword();
      
      if (!isUsernameValid || !isPasswordValid) {
        console.log('表单验证失败', {
          usernameValid: isUsernameValid,
          passwordValid: isPasswordValid,
          formData: loginForm.value
        });
        return;
      }
      
      try {
        isLoading.value = true;
        console.log('开始登录请求', {
          url: '/user/person/login',
          data: loginForm.value
        });
        
        // 调用登录接口
        const response = await request.post('/user/person/login', {
          username: loginForm.value.username,
          password: loginForm.value.password
        });
        
        // 打印完整响应数据（关键调试信息）
        console.log('登录请求成功，后端返回数据:', response);
        
        // 验证token是否存在
        if (response.token) {
          console.log('获取到有效token:', response.token.substring(0, 10) + '...'); // 只显示前10位，保护敏感信息
          localStorage.setItem('token', response.token);
          console.log('token已保存到localStorage');
          
          // 跳转到首页
          router.push('/app').then(() => {
            console.log('路由跳转成功，目标路径: /app');
          }).catch(err => {
            console.error('路由跳转失败:', err);
          });
        } else {
          throw new Error('登录失败，未获取到token');
        }
      } catch (error) {
        // 打印错误详情
        console.error('登录过程发生错误:', {
          message: error.message,
          stack: error.stack,
          response: error.response?.data // 可能的响应数据
        });
      } finally {
        isLoading.value = false;
        console.log('登录流程结束');
      }
    };

    return {
      loginForm,
      usernameError,
      passwordError,
      isLoading,
      handleLogin,
      validateUsername,
      validatePassword
    };
  }
};
</script>

<style>
/* 全局样式 */
body {
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
  margin: 0;
  padding: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh !important;
  background-color: #f8f8f8 !important; /* 页面背景色 */
}

/* 登录容器样式 */
.login-container {
  background-color: #ffffff; /* 登录框背景色 */
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1); /* 阴影效果 */
  width: 90%; /* 宽度适应移动端 */
  max-width: 360px; /* 最大宽度 */
  text-align: center;
  box-sizing: border-box;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

/* 标题样式 */
.login-container h2 {
  color: #303133;
  margin-bottom: 40px;
  font-size: 26px;
  font-weight: bold;
}

/* 输入组样式 */
.input-group {
  margin-bottom: 20px;
  text-align: left;
}

.input-group input {
  width: calc(100% - 20px); /* 宽度计算 */
  padding: 12px 10px;
  border: 1px solid #e5e5e5; /* 边框颜色 */
  border-radius: 6px;
  font-size: 16px;
  color: #333333;
  outline: none;
  transition: border-color 0.3s ease;
}

.input-group input:focus {
  border-color: #409EFF; /* 聚焦时边框颜色 */
}

.input-group input.invalid {
  border-color: #F56C6C; /* 验证错误时边框颜色 */
}

.error-message {
  color: #F56C6C;
  font-size: 12px;
  margin: 5px 0 0 0;
  min-height: 16px;
}

/* 登录按钮样式 */
.login-button {
  width: 100%;
  padding: 14px;
  background-color: #409EFF; /* 主色调蓝色 */
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 18px;
  cursor: pointer;
  margin-top: 15px; /* 调整按钮上边距 */
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
  transition: background-color 0.3s ease, box-shadow 0.3s ease;
}

.login-button:hover:not(:disabled) {
  background-color: #3688e6;
  box-shadow: 0 4px 10px rgba(64, 158, 255, 0.3);
}

.login-button:disabled {
  background-color: #a0cfff;
  cursor: not-allowed;
}
</style>
    