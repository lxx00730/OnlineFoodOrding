<template>
  <div class="security-page">
    <div class="page-header">
      <button class="back-btn" @click="goBack">←</button>
      <h1 class="title">账户安全</h1>
    </div>

    <div class="security-list">
      <!-- 修改密码 -->
      <div class="security-item" @click="showPasswordDialog = true">
        <div class="item-icon">🔑</div>
        <div class="item-content">
          <div class="item-title">修改密码</div>
          <div class="item-desc">修改登录密码，增强账户安全性</div>
        </div>
        <div class="item-arrow">→</div>
      </div>
    </div>

    <!-- 修改密码弹窗 -->
    <el-dialog 
      title="修改密码" 
      v-model="showPasswordDialog" 
      width="90%" 
      max-width="400px"
    >
      <div class="password-form">
        <!-- 模板中修改 -->
          <el-form ref="passwordFormRef" :model="passwordForm" :rules="passwordRules">
          <el-form-item label="原密码" prop="oldPassword">
            <el-input 
              type="password" 
              v-model="passwordForm.oldPassword" 
              placeholder="请输入原密码"
            ></el-input>
          </el-form-item>
          <el-form-item label="新密码" prop="newPassword">
            <el-input 
              type="password" 
              v-model="passwordForm.newPassword" 
              placeholder="请输入新密码（6-50位）"
            ></el-input>
          </el-form-item>
          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input 
              type="password" 
              v-model="passwordForm.confirmPassword" 
              placeholder="请再次输入新密码"
            ></el-input>
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="showPasswordDialog = false">取消</el-button>
        <el-button 
        type="primary" 
        @click="submitPasswordChange"
        :loading="isSubmitting"
        native-type="button"
      >
        确认修改
      </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { ref, onMounted, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElDialog, ElForm, ElFormItem, ElInput, ElButton } from 'element-plus';
import request from '@/utils/request';

export default {
  name: 'SecurityPage',
  components: {
    ElDialog,
    ElForm,
    ElFormItem,
    ElInput,
    ElButton
  },
  setup() {
    const router = useRouter();
    const showPasswordDialog = ref(false);
    const isSubmitting = ref(false);

    const passwordFormRef = ref(null);

    // 密码表单数据
    const passwordForm = reactive({
      oldPassword: '',
      newPassword: '',
      confirmPassword: ''
    });

    // 密码验证规则（根据后端要求调整为6-50位）
    const passwordRules = {
      oldPassword: [
        { required: true, message: '请输入原密码', trigger: 'blur' }
      ],
      newPassword: [
        { required: true, message: '请输入新密码', trigger: 'blur' },
        { min: 6, max: 50, message: '密码长度在6-50位之间', trigger: 'blur' }
      ],
      confirmPassword: [
        { required: true, message: '请确认新密码', trigger: 'blur' },
        { 
          validator: (rule, value, callback) => {
            if (value !== passwordForm.newPassword) {
              callback(new Error('两次输入的密码不一致'));
            } else {
              callback();
            }
          },
          trigger: 'blur'
        }
      ]
    };

    // 2. 优化：添加表单验证方法
    const validateForm = async () => {
      if (passwordFormRef.value) {
        return await passwordFormRef.value.validate();
      }
      return false;
    };

      // 获取用户信息（使用正确的接口）
    const fetchUserInfo = async () => {
      try {
        // 调用查询个人信息接口
        const userData = await request.get('/user/person');
        console.log('获取用户信息成功:', userData);
        // 这里可以根据需要处理用户信息
      } catch (error) {
        console.error('获取用户信息失败:', error);
        ElMessage.error('获取账户信息失败');
      }
    };

    // 返回上一页
    const goBack = () => {
      router.back();
    };

    // 提交密码修改（使用正确的接口）
    const submitPasswordChange = async () => {
      try {
        // 3. 先进行表单验证
        await validateForm();

        isSubmitting.value = true;
        
        // 调用修改密码接口
        await request.put('/user/person/password', {
          oldPassword: passwordForm.oldPassword,
          newPassword: passwordForm.newPassword
        });
        
        ElMessage.success('密码修改成功，请重新登录');
        showPasswordDialog.value = false;
        
        // 清空表单
        passwordForm.oldPassword = '';
        passwordForm.newPassword = '';
        passwordForm.confirmPassword = '';
         // 重置表单验证状态
        if (passwordFormRef.value) {
          passwordFormRef.value.resetFields();
        }
        
        // 跳转到登录页
        setTimeout(() => {
          localStorage.removeItem('token');
           router.push('/').catch(() => {}); // 根路径
        }, 1500);
      } catch (error) {
        console.error('修改密码失败:', error);
        if (error.name !== 'ValidationError') {
            ElMessage.error(error.response?.data?.message || '修改密码失败，请重试');
        }
      } finally {
        isSubmitting.value = false;
      }
    };

    onMounted(fetchUserInfo);

    return {
      showPasswordDialog,
      isSubmitting,
      passwordForm,
      passwordRules,
      passwordFormRef,
      goBack,
      submitPasswordChange
    };
  }
};
</script>

<style scoped>
.security-page {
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

.security-list {
  background-color: #fff;
  border-radius: 10px;
  margin: 0 15px;
  overflow: hidden;
}

.security-item {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  border-bottom: 1px solid #f2f2f2;
  cursor: pointer;
  transition: background-color 0.2s;
}

.security-item:last-child {
  border-bottom: none;
}

.security-item:hover {
  background-color: #f5f7fa;
}

.item-icon {
  font-size: 22px;
  color: #409EFF;
  margin-right: 15px;
  width: 24px;
  text-align: center;
}

.item-content {
  flex: 1;
}

.item-title {
  font-size: 16px;
  color: #303133;
  margin-bottom: 3px;
}

.item-desc {
  font-size: 12px;
  color: #909399;
}

.item-arrow {
  font-size: 18px;
  color: #c0c4cc;
}

/* 密码表单样式 */
.password-form {
  margin-top: 10px;
}

.el-form-item {
  margin-bottom: 15px;
}
</style>
    