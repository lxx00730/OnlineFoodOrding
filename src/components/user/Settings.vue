<template>
  <div class="settings-page">
    <div class="page-header">
      <button class="back-btn" @click="goBack">←</button>
      <h1 class="title">设置</h1>
    </div>

    <div class="settings-list">
      <!-- 个人资料设置 -->
      <div class="setting-item" @click="goToProfile">
        <div class="item-icon">👤</div>
        <div class="item-content">
          <div class="item-title">个人资料</div>
          <div class="item-desc">修改用户名、头像等信息</div>
        </div>
        <div class="item-arrow">→</div>
      </div>

      <!-- 账户安全 -->
      <div class="setting-item" @click="goToSecurity">
        <div class="item-icon">🔒</div>
        <div class="item-content">
          <div class="item-title">账户安全</div>
          <div class="item-desc">修改密码、绑定手机</div>
        </div>
        <div class="item-arrow">→</div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import request from '@/utils/request';

export default {
  name: 'SettingsPage',
  setup() {
    const router = useRouter();

    // 返回上一页
    const goBack = () => {
      router.back();
    };

    // 跳转个人资料页
    const goToProfile = () => {
      router.push('/settings/profile');
    };

    // 跳转账户安全页
    const goToSecurity = () => {
      router.push('/settings/security');
    };

    return {
      goBack,
      goToProfile,
      goToSecurity
    };
  }
};
</script>

<style scoped>
.settings-page {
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

.settings-list {
  background-color: #fff;
  border-radius: 10px;
  margin: 0 15px;
  overflow: hidden;
}

.setting-item {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  border-bottom: 1px solid #f2f2f2;
  cursor: pointer;
  transition: background-color 0.2s;
}

.setting-item:last-child {
  border-bottom: none;
}

.setting-item:hover {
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
</style>
    