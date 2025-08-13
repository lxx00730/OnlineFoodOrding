<template>
  <div class="help-page">
    <div class="page-header">
      <button class="back-btn" @click="goBack">←</button>
      <h1 class="title">帮助与反馈</h1>
    </div>

    <!-- 常见问题 -->
    <div class="faq-section">
      <h2 class="section-title">常见问题</h2>
      <div class="faq-list">
        <div class="faq-item" v-for="(item, index) in faqList" :key="index">
          <div class="faq-question" @click="toggleFaq(index)">
            <span class="question-text">{{ item.question }}</span>
            <span class="faq-arrow">{{ item.expanded ? '↑' : '↓' }}</span>
          </div>
          <div class="faq-answer" v-if="item.expanded">
            {{ item.answer }}
          </div>
        </div>
      </div>
    </div>

    <!-- 联系方式 -->
    <div class="contact-section">
      <h2 class="section-title">联系我们</h2>
      <div class="contact-item">
        <span class="contact-icon">📞</span>
        <span class="contact-info">客服电话：400-123-4567</span>
      </div>
      <div class="contact-item">
        <span class="contact-icon">✉️</span>
        <span class="contact-info">邮箱：support@example.com</span>
      </div>
      <div class="contact-item">
        <span class="contact-icon">🕒</span>
        <span class="contact-info">工作时间：9:00-18:00（周一至周五）</span>
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import request from '@/utils/request';

export default {
  name: 'HelpPage',
  setup() {
    const router = useRouter();

    // 常见问题列表
    const faqList = ref([
      {
        question: '如何取消订单？',
        answer: '在「我的订单」中找到对应订单，点击「取消订单」按钮即可。待支付订单可直接取消，已支付订单取消后将按原路径退款。',
        expanded: false
      },
      {
        question: '取餐码丢失怎么办？',
        answer: '可在「我的订单」中找到对应订单，重新点击「查看取餐码」即可获取。',
        expanded: false
      },
      {
        question: '如何修改个人信息？',
        answer: '进入「设置」-「个人资料」页面，可修改用户名、头像等信息。',
        expanded: false
      },
      {
        question: '退款多久到账？',
        answer: '取消订单后，退款将在1-3个工作日内按原支付路径退回，具体到账时间以银行处理为准。',
        expanded: false
      }
    ]);

    // 返回上一页
    const goBack = () => {
      router.back();
    };

    // 切换FAQ展开状态
    const toggleFaq = (index) => {
      faqList.value[index].expanded = !faqList.value[index].expanded;
    };

    return {
      faqList,
      goBack,
      toggleFaq
    };
  }
};
</script>

<style scoped>
.help-page {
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

.section-title {
  font-size: 16px;
  color: #303133;
  padding: 15px 20px;
  margin: 0;
  background-color: #f5f7fa;
  border-bottom: 1px solid #f2f2f2;
}

/* 常见问题样式 */
.faq-section, .contact-section {
  background-color: #fff;
  border-radius: 10px;
  margin: 0 15px 15px;
  overflow: hidden;
}

.faq-item {
  border-bottom: 1px solid #f2f2f2;
}

.faq-item:last-child {
  border-bottom: none;
}

.faq-question {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  cursor: pointer;
}

.question-text {
  font-size: 15px;
  color: #303133;
  line-height: 1.5;
}

.faq-arrow {
  color: #909399;
  font-size: 14px;
}

.faq-answer {
  padding: 0 20px 15px;
  font-size: 14px;
  color: #606266;
  line-height: 1.6;
  background-color: #fafafa;
}

/* 联系方式样式 */
.contact-item {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  border-bottom: 1px solid #f2f2f2;
}

.contact-item:last-child {
  border-bottom: none;
}

.contact-icon {
  font-size: 20px;
  color: #409EFF;
  margin-right: 15px;
  width: 24px;
  text-align: center;
}

.contact-info {
  font-size: 15px;
  color: #303133;
}
</style>
    