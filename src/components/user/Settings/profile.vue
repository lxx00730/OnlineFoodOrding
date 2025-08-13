<template>
  <div class="profile-page">
    <div class="page-header">
      <button class="back-btn" @click="goBack">←</button>
      <h1 class="title">个人资料</h1>
    </div>

    <div class="profile-form">
      <!-- 头像设置 -->
      <div class="form-item avatar-item">
        <div class="label">头像</div>
        <div class="avatar-container">
          <img :src="formData.isNewAvatar ? formData.avatarUrl : userInfo.avatarUrl" 
     alt="用户头像" class="avatar" 
     v-if="formData.isNewAvatar ? formData.avatarUrl : userInfo.avatarUrl">
          <div class="avatar-placeholder" v-else>{{ userInfo.username?.substring(0, 1) || 'U' }}</div>
          <input type="file" id="avatar-upload" class="avatar-upload" @change="handleAvatarSelect">
          <label for="avatar-upload" class="upload-btn">更换头像</label>
          <span class="avatar-hint" v-if="isAvatarProcessing">上传中...</span>
        </div>
      </div>

      <!-- 用户名设置 -->
      <div class="form-item">
        <div class="label">用户名</div>
        <div class="input-container">
          <input 
            type="text" 
            v-model="formData.username" 
            class="form-input"
            :maxlength="50"
            :minlength="2"
            placeholder="请输入用户名（2-50字符）"
          >
        </div>
      </div>

      <!-- 手机号设置 -->
      <div class="form-item">
        <div class="label">手机号</div>
        <div class="input-container">
          <input 
            type="tel" 
            v-model="formData.phone" 
            class="form-input"
            placeholder="请输入手机号"
          >
          <span class="input-hint" v-if="phoneError">{{ phoneError }}</span>
        </div>
      </div>

      <!-- 性别设置 -->
      <div class="form-item">
        <div class="label">性别</div>
        <div class="radio-group">
          <label class="radio-label">
            <input 
              type="radio" 
              value="1" 
              v-model="formData.sex"
            >
            男
          </label>
          <label class="radio-label">
            <input 
              type="radio" 
              value="0" 
              v-model="formData.sex"
            >
            女
          </label>
          <label class="radio-label">
            <input 
              type="radio" 
              value="" 
              v-model="formData.sex"
            >
            未设置
          </label>
        </div>
      </div>

      <!-- 余额信息（只读） -->
      <div class="form-item">
        <div class="label">账户余额</div>
        <div class="read-only-value">
          ¥{{ (userInfo.balance || 0).toFixed(2) }}
        </div>
      </div>

      <!-- 保存按钮 -->
      <button 
        class="save-btn" 
        @click="saveProfile"
        :disabled="!hasChanged || isSaving || phoneError || isAvatarProcessing"
      >
        <span v-if="!isSaving">保存修改</span>
        <span v-if="isSaving">保存中...</span>
      </button>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElLoading } from 'element-plus';
import request from '@/utils/request';

export default {
  name: 'ProfilePage',
  setup() {
   const router = useRouter();
   const isLoaded = ref(false);
   const isAvatarProcessing = ref(false);
   const isSaving = ref(false);

    const userInfo = ref({
      id: '',
      username: '',
      avatarUrl: '',
      phone: '',
      sex: null, // 1:男 0:女 null:未设置
      balance: 0,
      createTime: '',
      updateTime: ''
    });
    
    // 表单数据
    const formData = ref({
      username: '',
      phone: '',
      sex: '',
      avatarUrl: '',
      isNewAvatar: false // 标记是否是新上传的头像
    });
    
    // 原始数据，用于检测变化
    const originalData = ref({
      username: '',
      phone: '',
      sex: '',
      avatarUrl: ''
    });
    
    const phonePattern = /^1[3-9]\d{9}$/;
    const phoneError = ref('');

    // 格式化日期
    const formatDate = (dateString) => {
      if (!dateString) return '未知';
      const date = new Date(dateString);
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    // 检查手机号格式
    const validatePhone = (value) => {
      if (!value) {
        phoneError.value = '';
        return true;
      }
      if (phonePattern.test(value)) {
        phoneError.value = '';
        return true;
      } else {
        phoneError.value = '请输入有效的手机号';
        return false;
      }
    };

    // 监听手机号变化，实时验证
    watch(
      () => formData.value.phone,
      (newVal) => {
        validatePhone(newVal);
      }
    );

    // 检查是否有修改
    const hasChanged = computed(() => {
      return JSON.stringify({
        username: formData.value.username,
        phone: formData.value.phone,
        sex: formData.value.sex,
        avatarUrl: formData.value.isNewAvatar ? 'new_avatar' : formData.value.avatarUrl
      }) !== JSON.stringify(originalData.value);
    });

    // 获取用户资料 - 对接GET /user/person接口
    const fetchUserProfile = async () => {
      try {
        // 调用查询个人信息接口
        const response = await request.get('/user/person');
        if (!response || typeof response !== 'object') {
          throw new Error('接口返回格式错误');
        }
        const userData = response;
        
        // 更新用户信息
        userInfo.value = {
          id: userData.id || '',
          username: userData.username || '',
          avatarUrl: userData.avatarUrl || '',
          phone: userData.phone || '',
          sex: userData.sex !== undefined ? userData.sex : null,
          balance: userData.balance || 0,
          createTime: userData.createTime || '',
          updateTime: userData.updateTime || ''
        };
        
        // 初始化表单数据
        formData.value = {
          username: userInfo.value.username,
          phone: userInfo.value.phone,
          sex: userInfo.value.sex !== null ? userInfo.value.sex.toString() : '',
          avatarUrl: userInfo.value.avatarUrl,
          isNewAvatar: false
        };
        
        originalData.value = JSON.parse(JSON.stringify({
          username: formData.value.username,
          phone: formData.value.phone,
          sex: formData.value.sex,
          avatarUrl: formData.value.avatarUrl
        }));

       isLoaded.value = true; // 标记加载完成
      } catch (error) {
        console.error('获取个人资料失败:', error);
        ElMessage.error('加载个人资料失败，请稍后重试');
        // 加载失败也标记完成，避免页面一直卡在加载中
        isLoaded.value = true;
        // 失败后1.5秒返回上一页
        setTimeout(() => {
          goBack();
        }, 1500);
      }
    };

    // 返回上一页
    const goBack = () => {
      try {
        router.back();
        // 检查是否有历史记录
        setTimeout(() => {
          if (window.history.length <= 1) {
            router.push('/user').catch(() => {});
          }
        }, 100);
      } catch (err) {
        console.warn('返回上一页失败:', err);
        router.push('/user').catch(() => {});
      }
    };

    // 处理头像选择（转换为Base64）
    const handleAvatarSelect = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      // 验证文件类型
      if (!file.type.startsWith('image/')) {
        ElMessage.error('请上传图片文件');
        return;
      }

      // 验证文件大小（限制5MB以内）
      if (file.size > 5 * 1024 * 1024) {
        ElMessage.error('图片大小不能超过5MB');
        e.target.value = '';
        return;
      }

      isAvatarProcessing.value = true;
      
      try {
        // 创建FormData对象用于文件上传
        const avatarFormData = new FormData();
        avatarFormData.append('file', file);
        
        // 调用上传接口获取图片URL（修复变量名错误）
        const response = await request.post('/common/upload', avatarFormData, {
          headers: {
            'Content-Type': 'multipart/form-data' // 重要：设置正确的内容类型
          }
        });
        
        if (response && typeof response === 'string') {
          formData.value.avatarUrl = response;
          formData.value.isNewAvatar = true;
          ElMessage.success('头像上传成功');
        } else {
          throw new Error('上传接口返回格式不正确');
        }
      } catch (error) {
        console.error('头像上传失败:', error);
        ElMessage.error(error.response?.data?.message || '头像上传失败，请重试');
      } finally {
        isAvatarProcessing.value = false;
        e.target.value = ''; // 重置文件输入
      }
    };

    // 保存个人资料 - 对接PUT /user/person接口
    const saveProfile = async () => {
      // 验证用户名
      if (formData.value.username.trim() && 
          (formData.value.username.length < 2 || formData.value.username.length > 50)) {
        ElMessage.warning('用户名长度必须在2-50个字符之间');
        return;
      }
      
      // 验证手机号
      if (!validatePhone(formData.value.phone)) {
        return;
      }

      try {
        isSaving.value = true;
        
        // 准备提交的数据
        const submitData = {
          username: formData.value.username.trim() || undefined,
          phone: formData.value.phone.trim() || undefined,
          sex: formData.value.sex !== '' ? parseInt(formData.value.sex) : undefined,
          avatarUrl: formData.value.isNewAvatar ? formData.value.avatarUrl : undefined
        };
        
        // 调用修改个人信息接口
        await request.put('/user/person', submitData);
        
        // 更新原始数据
        originalData.value = JSON.parse(JSON.stringify({
          username: formData.value.username,
          phone: formData.value.phone,
          sex: formData.value.sex,
          avatarUrl: formData.value.avatarUrl
        }));
        
        // 更新用户信息显示
        userInfo.value.username = formData.value.username;
        userInfo.value.phone = formData.value.phone;
        userInfo.value.sex = formData.value.sex !== '' ? parseInt(formData.value.sex) : null;
        if (formData.value.isNewAvatar) {
          userInfo.value.avatarUrl = formData.value.avatarUrl;
        }

        ElMessage.success('资料保存成功');
        
        // 延迟一点再返回，让用户看到成功提示
        setTimeout(goBack, 1000);
      } catch (error) {
        console.error('保存资料失败:', error);
        ElMessage.error(error.response?.data?.message || '保存失败，请重试');
      } finally {
        isSaving.value = false;
      }
    };

    // 组件挂载时获取个人信息
    onMounted(fetchUserProfile);

    return {
      userInfo,
      formData,
      isSaving,
      isAvatarProcessing,
      isLoaded,
      hasChanged,
      phoneError,
      formatDate,
      goBack,
      handleAvatarSelect,
      saveProfile
    };
  }
};
</script>

<style scoped>
.profile-page {
  padding-top: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
}

.page-header {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  background-color: #fff;
  border-bottom: 1px solid #f2f2f2;
  margin-bottom: 15px;
}

.back-btn {
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #303133;
  margin-right: 15px;
}

.title {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
  margin: 0;
}

.profile-form {
  background-color: #fff;
  border-radius: 10px;
  margin: 0 15px;
  padding: 20px;
}

.form-item {
  display: flex;
  align-items: center;
  padding: 15px 0;
  border-bottom: 1px solid #f2f2f2;
}

.form-item:last-child {
  border-bottom: none;
}

.form-item .label {
  flex: 0 0 80px;
  font-size: 16px;
  color: #303133;
}

.input-container {
  flex: 1;
  position: relative;
}

.form-input {
  width: 100%;
  padding: 10px 15px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  font-size: 16px;
  box-sizing: border-box;
}

.form-input:focus {
  outline: none;
  border-color: #409EFF;
}

.input-hint {
  position: absolute;
  left: 15px;
  bottom: -20px;
  font-size: 12px;
  color: #f56c6c;
}

.read-only-value {
  flex: 1;
  font-size: 16px;
  color: #606266;
  padding: 10px 0;
}

/* 性别选择样式 */
.radio-group {
  flex: 1;
  display: flex;
  gap: 20px;
}

.radio-label {
  display: flex;
  align-items: center;
  cursor: pointer;
  color: #303133;
}

.radio-label input {
  margin-right: 5px;
}

/* 头像设置样式 */
.avatar-item {
  flex-direction: column;
  align-items: flex-start;
}

.avatar-container {
  width: 100%;
  margin-top: 10px;
  display: flex;
  align-items: center;
}

.avatar {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid #f0f0f0;
}

.avatar-placeholder {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background-color: #409EFF;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40px;
  font-weight: bold;
}

.avatar-upload {
  display: none;
}

.upload-btn {
  margin-left: 20px;
  padding: 8px 16px;
  background-color: #409EFF;
  color: white;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.upload-btn:hover {
  background-color: #66b1ff;
}

/* 保存按钮 */
.save-btn {
  width: 100%;
  margin-top: 20px;
  padding: 12px;
  background-color: #409EFF;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.save-btn:disabled {
  background-color: #c0c4cc;
  cursor: not-allowed;
}

.save-btn:not(:disabled):hover {
  background-color: #66b1ff;
}

.avatar-hint {
  margin-left: 10px;
  font-size: 14px;
  color: #606266;
}

.loading {
  text-align: center;
  padding: 50px;
  color: #606266;
  font-size: 16px;
}
</style>
    