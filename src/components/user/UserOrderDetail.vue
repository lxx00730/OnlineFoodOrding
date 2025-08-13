<!--订单页面的查看详情按钮（完成订单后）-->
<template>
  <div class="order-detail-container" v-if="order">
    <!-- 订单状态卡片 -->
    <div class="order-status-card" :style="{ backgroundColor: getStatusColor(order.status) }">
      <div class="status-text">{{ getStatusText(order.status) }}</div>
      <div class="tip-text">{{ getStatusTip(order.status) }}</div>
    </div>
    
    <!-- 订单状态流程 -->
    <div class="order-progress" v-if="order.status !== 0">
      <div class="progress-bar">
        <div class="progress-line" :style="{ width: progressWidth }"></div>
        
        <!-- 步骤1 -->
        <div class="step" :class="{ completed: isStepCompleted(1), active: currentStep === 1 }">
          <div class="step-number">1</div>
          <div class="step-text">待支付</div>
        </div>
        
        <!-- 步骤2 -->
        <div class="step" :class="{ completed: isStepCompleted(2), active: currentStep === 2 }">
          <div class="step-number">2</div>
          <div class="step-text">待取餐</div>
        </div>
        
        <!-- 步骤3 -->
        <div class="step" :class="{ completed: isStepCompleted(3), active: currentStep === 3 }">
          <div class="step-number">3</div>
          <div class="step-text">已完成</div>
        </div>
      </div>
    </div>
    
    <!-- 如果是待取餐状态，添加取餐码卡片 -->
    <div v-if="order.status === 2 && pickupCodeInfo" class="qr-code-card">
      <h3>取餐码</h3>
      <div class="qr-container">
        <img :src="pickupCodeInfo.qrCodeUrl" alt="取餐二维码" v-if="pickupCodeInfo.qrCodeUrl">
        <div v-else class="qr-placeholder">加载二维码中...</div>
      </div>
      <div class="code-text">{{ pickupCodeInfo.orderNumber }}</div>
      <div class="code-tip">请出示此二维码向工作人员取餐</div>
    </div>
    
    <!-- 订单信息卡片 -->
    <div class="order-info-card">
      <h3>订单信息</h3>
      
      <div class="order-item">
        <img :src="order.imageUrl || 'https://via.placeholder.com/80x80?text=餐品图片'" :alt="order.mealName">
        <div class="info">
          <div class="name">{{ order.mealName }}</div>
          <span class="tag">{{ getMealTypeText(order.mealType) }}</span>
        </div>
        <div class="price">￥{{ parseFloat(order.actualAmount).toFixed(2) }}</div>
      </div>
      
      <div class="detail-row">
        <span class="label">订单号：</span>
        <span class="value">{{ order.orderNumber }}</span>
      </div>
      <div class="detail-row">
        <span class="label">下单时间：</span>
        <span class="value">{{ order.createTime }}</span>
      </div>
      <div class="detail-row">
        <span class="label">订单状态：</span>
        <span class="value" :style="{ color: getStatusColor(order.status) }">{{ getStatusText(order.status) }}</span>
      </div>
      <div class="detail-row">
        <span class="label">支付方式：</span>
        <span class="value">{{ order.paymentMethod || (order.status === 1 ? '未支付' : '微信支付') }}</span>
      </div>
      <div class="detail-row">
        <span class="label">取餐方式：</span>
        <span class="value">自取</span>
      </div>
      <div class="detail-row">
        <span class="label">订餐日期：</span>
        <span class="value">{{ order.date }}</span>
      </div>
      <div class="total-price">
        {{ order.status === 0 ? '应付：' : '实付：' }}
        <span>￥{{ parseFloat(order.actualAmount).toFixed(2) }}</span>
      </div>
    </div>
    
    <!-- 根据状态添加不同的操作按钮 -->
    <div class="action-buttons">
      <button v-if="order.status === 1" class="el-button el-button--primary" @click="goToPay(order.id)">
        立即支付
      </button>
      <button class="el-button" @click="goBack">返回订单列表</button>
    </div>
  </div>
  <!-- 加载失败提示 -->
  <div class="error-message" v-else-if="error">
    无法获取订单信息，请返回订单列表重新查看
  </div>
  <!-- 加载中 -->
  <div class="loading" v-else>
    <div class="spinner"></div>
    <div class="text">加载中...</div>
  </div>
</template>

<script>
import request from '@/utils/request';
import { ElMessage } from 'element-plus';

export default {
  name: 'UserOrderDetail',
  data() {
    return {
      order: null, // 订单数据
      pickupCodeInfo: null, // 取餐码信息
      error: false,
      // 映射订单状态码到进度步骤
      statusToStep: {
        1: 1, // 待支付
        2: 2, // 待取餐
        3: 3  // 已完成
      }
    };
  },
  computed: {
    // 计算当前步骤
    currentStep() {
      if (!this.order || this.order.status === 0) { // 已取消
        return 0;
      }
      return this.statusToStep[this.order.status] || 1;
    },
    // 计算进度条宽度
    progressWidth() {
      const progress = ((this.currentStep-1) / 2) * 100;
      return `${progress}%`;
    }
  },
  watch: {
    // 监听路由变化，当路由参数变化时重新加载数据
    '$route.params.id': {
      immediate: true,
      handler() {
        this.loadOrderData();
      }
    }
  },
  methods: {
    // 加载订单数据
    async loadOrderData() {
      // 从路由参数中获取订单ID
      const orderId = this.$route.params.id;
      
      if (!orderId) {
        console.error('订单ID为空');
        this.error = true;
        return;
      }
      
      try {
        this.order = null;
        this.error = false;
        
        // 调用API获取订单详情
        const response = await request.get(`/user/order/${orderId}`);
        this.order = response;
        
        // 如果是待取餐状态，获取取餐码
        if (this.order.status === 2) {
          await this.loadPickupCode(orderId);
        }
      } catch (error) {
        console.error('获取订单失败:', error);
        this.error = true;
        ElMessage.error('获取订单详情失败');
      }
    },
    
    // 加载取餐码
    async loadPickupCode(orderId) {
      try {
        const response = await request.get(`/user/order/code/${orderId}`);
        this.pickupCodeInfo = response;
      } catch (error) {
        console.error('获取取餐码失败:', error);
        ElMessage.warning('获取取餐码失败');
      }
    },
    
    // 判断步骤是否已完成
    isStepCompleted(stepNumber) {
      return stepNumber < this.currentStep;
    },
    
    // 获取订单状态对应的颜色
    getStatusColor(status) {
      switch(status) {
        case 1: return '#e6a23c'; // 待支付
        case 2: return '#409EFF';  // 待取餐
        case 3: return '#67c23a'; // 已完成
        case 0: return '#f56c6c'; // 已取消
        default: return '#409EFF';
      }
    },
    
    // 获取订单状态文本
    getStatusText(status) {
      switch(status) {
        case 0: return '已取消';
        case 1: return '待支付';
        case 2: return '待取餐';
        case 3: return '已完成';
        default: return '未知状态';
      }
    },
    
    // 获取订单状态对应的提示
    getStatusTip(status) {
      switch(status) {
        case 1: 
          return '请在15分钟内完成支付，否则订单将自动取消';
        case 2: 
          return '请在取餐时间内前往取餐点出示取餐码';
        case 3: 
          return '感谢您的用餐，期待您的下次光临！';
        case 0: 
          return '订单已取消，如有需要请重新下单';
        default: 
          return '';
      }
    },
    
    // 获取餐品类型文本
    getMealTypeText(type) {
      switch(type) {
        case 0: return '早餐';
        case 1: return '午餐';
        case 2: return '晚餐';
        default: return '未知类型';
      }
    },
    
    // 跳转到支付页面
    goToPay(orderId) {
      this.$router.push({ name: 'OrderConfirm', params: { orderId: orderId } });
    },
    
    // 返回上一页
    goBack() {
      this.$router.back();
    }
  }
}
</script>

<style scoped>
/* 订单详情页样式 */
.order-detail-container {
  padding: 20px;
}

/* 订单状态卡片 */
.order-status-card {
  color: #ffffff;
  padding: 20px;
  border-radius: 10px;
  margin-bottom: 20px;
  text-align: center;
  box-shadow: 0 4px 15px rgba(64, 158, 255, 0.2);
  position: relative;
  overflow: hidden;
}

.order-status-card::after {
  content: '';
  position: absolute;
  width: 150px;
  height: 150px;
  background-color: rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  bottom: -50px;
  right: -50px;
}

.order-status-card .status-text {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 5px;
}

.order-status-card .tip-text {
  font-size: 14px;
  opacity: 0.9;
}

/* 订单信息卡片 */
.order-info-card {
  background-color: #ffffff;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  padding: 20px;
  margin-bottom: 20px;
}

.order-info-card h3 {
  font-size: 20px;
  color: #303133;
  margin-top: 0;
  margin-bottom: 15px;
  border-bottom: 1px solid #ebeef5;
  padding-bottom: 10px;
}

.order-item {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
}

.order-item img {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  margin-right: 15px;
  object-fit: cover;
}

.order-item .info {
  flex: 1;
}

.order-item .info .name {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 5px;
}

.order-item .info .tag {
  display: inline-block;
  background-color: #ecf5ff;
  color: #409EFF;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
  margin-bottom: 5px;
}

.order-item .price {
  font-size: 20px;
  color: #ff4949;
  font-weight: bold;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  font-size: 15px;
  color: #606266;
}

.detail-row .label {
  color: #909399;
}

.detail-row .value {
  font-weight: 500;
}

.total-price {
  text-align: right;
  font-size: 22px;
  font-weight: bold;
  color: #ff4949;
  margin-top: 20px;
  padding-top: 15px;
  border-top: 1px dashed #ebeef5;
}

/* 操作按钮组 */
.action-buttons {
  display: flex;
  justify-content: space-around;
  gap: 15px;
  margin-top: 30px;
}

.action-buttons .el-button {
  flex: 1;
  padding: 12px 0;
  font-size: 16px;
  border-radius: 25px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 1px solid #dcdfe6;
  background-color: #ffffff;
  color: #606266;
}

.action-buttons .el-button--primary {
  background-color: #409EFF;
  color: #ffffff;
  border-color: #409EFF;
}

.action-buttons .el-button:hover {
  opacity: 0.9;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

/* 取餐码卡片 */
.qr-code-card {
  background-color: #ffffff;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  padding: 20px;
  margin-bottom: 20px;
  text-align: center;
}

.qr-code-card h3 {
  font-size: 20px;
  color: #303133;
  margin-top: 0;
  margin-bottom: 15px;
}

.qr-code-card .code-text {
  font-size: 20px;
  font-weight: bold;
  color: #409EFF;
  margin: 15px 0 5px;
  letter-spacing: 2px;
}

.qr-code-card .qr-container {
  margin: 15px auto;
  width: 180px;
  height: 180px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.qr-code-card .qr-placeholder {
  width: 100%;
  height: 100%;
  border: 2px dashed #409EFF;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #409EFF;
}

.qr-code-card .code-tip {
  font-size: 14px;
  color: #909399;
  margin-top: 10px;
}

/* 订单进度条 */
.order-progress {
  margin: 20px 0;
  padding: 0 20px;
}

.progress-bar {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 80px;
}

.progress-line {
  position: absolute;
  top: 50%;
  left: 0;
  height: 2px;
  background-color: #e5e7eb;
  transition: width 0.3s ease;
}

.step {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  z-index: 1;
}

.step-number {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background-color: #e5e7eb;
  color: #9ca3af;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  margin-bottom: 8px;
  transition: all 0.3s ease;
}

.step-text {
  color: #9ca3af;
  font-size: 14px;
  transition: color 0.3s ease;
}

/* 已完成步骤样式 */
.step.completed .step-number {
  background-color: #10b981; /* 绿色 */
  color: white;
}

.step.completed .step-text {
  color: #10b981;
}

/* 当前步骤样式 */
.step.active .step-number {
  background-color: #3b82f6; /* 蓝色 */
  color: white;
}

.step.active .step-text {
  color: #3b82f6;
}

/* 未完成步骤样式 */
.step:not(.completed):not(.active) .step-number {
  background-color: #e5e7eb;
  color: #9ca3af;
}

.step:not(.completed):not(.active) .step-text {
  color: #9ca3af;
}

/* 错误提示 */
.error-message {
  background-color: #fff6f6;
  color: #f56c6c;
  padding: 15px;
  border-radius: 10px;
  margin-bottom: 20px;
  text-align: center;
}

/* 加载中样式 */
.loading {
  background-color: #ffffff;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  padding: 60px 20px;
  text-align: center;
  color: #909399;
}

.spinner {
  width: 40px;
  height: 40px;
  margin: 0 auto 20px;
  border: 4px solid rgba(64, 158, 255, 0.2);
  border-radius: 50%;
  border-top-color: #409EFF;
  animation: spin 1s ease-in-out infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
