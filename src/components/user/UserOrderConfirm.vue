<!--支付页面-->
<template>
  <div class="order-confirm-page">
    <!-- 顶部导航栏 -->
    <div class="header">
      <div class="back-icon" @click="$router.back()">←</div>
      <div class="title">确认订单</div>
    </div>

    <!-- 主内容区域 -->
    <div class="main-content" ref="mainContent">
      <div v-if="loading" class="loading">
        <div class="spinner"></div>
        <div class="text">加载中...</div>
      </div>
      
      <div class="error-message" v-if="showError">
        无法获取订单信息，请返回重新操作
      </div>
      
      <template v-if="orderInfo && orderInfo.actualAmount !== undefined && order && !loading && !showError">
        <!-- 订单详情卡片 -->
        <div class="order-detail-card">
          <h3>订单详情</h3>
          <div class="order-item">
              <img 
                    :src="orderInfo.imageUrl || ''" 
                    :alt="orderInfo.mealName || '套餐图片'" 
                    class="image-placeholder" 
                    v-if="orderInfo.imageUrl"
                  >
              <div class="image-placeholder" v-else>
                {{ orderInfo.mealName || '未知套餐' }}
              </div>
              <div class="info">
                  <div class="name">{{ orderInfo.mealName || '未知套餐' }}</div>
                  <span class="tag">{{ getTypeName(orderInfo.mealType) }}</span>
              </div>
              <div class="price">￥{{ orderInfo.actualAmount.toFixed(2) }}</div>
          </div>
          <div class="detail-row">
              <span class="label">订单编号：</span>
              <span class="value">{{ order.orderNo || '未知编号'}}</span>
          </div>
          <!-- 取餐方式选择 -->
          <div class="dining-type-selector">
              <span class="label">取餐方式：</span>
              <div class="options">
                  <label class="dining-option">
                      <input type="radio" v-model="diningType" value="0" checked>
                      <span class="option-text">堂食</span>
                  </label>
                  <label class="dining-option">
                      <input type="radio" v-model="diningType" value="1">
                      <span class="option-text">打包</span>
                  </label>
              </div>
          </div>
          <div class="detail-row">
              <span class="label">订餐日期：</span>
              <span class="value">{{ orderInfo.date ? formatDateDisplay(orderInfo.date) : '未知日期' }}</span>
          </div>
          <div class="total-price">
              实付：<span>￥{{ orderInfo.actualAmount.toFixed(2) }}</span>
          </div>
        </div>
        
        <!-- 备注区域 -->
        <div class="remarks-section">
            <h3>备注信息</h3>
            <textarea v-model="remarks" placeholder="如有特殊需求，请在此备注（选填）"></textarea>
        </div>
        
        <!-- 支付方式卡片 -->
        <div class="payment-method-card">
            <h3>支付方式</h3>
            <div class="payment-option">
                <input type="radio" name="payment-method" id="balance-pay" v-model="paymentMethod" value="balance" checked disabled>
                <span class="icon icon-balance"></span>
                <div class="text">余额支付</div>
                <span class="balance-info">（当前余额：￥{{ userBalance.toFixed(2) }}）</span>
            </div>
        </div>
      </template>

      <!-- 数据加载中但未显示的过渡状态 -->
          <div v-if="!loading && !showError && (!orderInfo || !order)" class="empty-state">
            订单信息加载中...
          </div>
    </div>

    <!-- 底部操作栏 -->
    <div class="footer-bar" v-if="orderInfo && orderInfo.actualAmount !== undefined && order && !loading && !showError">
          <div class="amount-display">应付：<span>￥{{ orderInfo.actualAmount.toFixed(2) }}</span></div>
          <button 
            class="confirm-button" 
            :disabled="isProcessingPayment || userBalance < orderInfo.actualAmount"
            @click="submitPayment"
          >
            {{ isProcessingPayment ? '处理中...' : '确认支付' }}
          </button>
    </div>
  </div>
</template>

<script>
import request from '@/utils/request';
import { ElMessage, ElLoading } from 'element-plus';

export default {
  name: 'OrderConfirm',
  data() {
    return {
      order: null,
      orderInfo: null, // 存储订单基本信息（从sessionStorage获取）
      userBalance: 0,
      showError: false,
      loading: false,
      isProcessingPayment: false,
      remarks: '',
      paymentMethod: 'balance', // 固定为余额支付
      diningType: '0' // 取餐方式：0=堂食（默认），1=打包
    };
  },
  mounted() {
    // 从路由参数获取订单ID并验证
    const orderId = this.$route.params.orderId;
    console.log('接收的orderId:', orderId, '类型:', typeof orderId);
    
    // 验证订单ID有效性
    if (orderId && !isNaN(Number(orderId)) && Number(orderId) > 0) {
      this.loadOrderFromStorage(Number(orderId)); // 转为数字类型
      this.loadUserBalance();
    } else {
      this.showError = true;
      ElMessage.error('未获取到有效的订单ID');
    }
  },

  methods: {
    // 格式化日期显示
    formatDateDisplay(dateStr) {
      const date = new Date(dateStr);
      const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      const day = date.getDate();
      const weekday = weekdays[date.getDay()];
      
      return `${year}年${month}月${day}日 ${weekday}`;
    },

    // 获取套餐类型名称
    getTypeName(type) {
      // 处理可能的类型未定义情况
      if (type === undefined || type === null) return '未知类型';

      switch(type) {
        case 0: return '早餐';
        case 1: return '午餐';
        case 2: return '晚餐';
        default: return '';
      }
    },

    // 从本地存储加载订单信息（创建订单时已保存）
    loadOrderFromStorage(orderId) {
      try {
        this.loading = true;

        // 1. 从本地存储获取订单数据
        const orderDataStr = sessionStorage.getItem('orderData_' + orderId);
        if (!orderDataStr) {
          throw new Error('订单信息不存在，请重新下单');
        }
        
        const orderData = JSON.parse(orderDataStr);
        
        // 增强的金额验证逻辑，允许0但给出警告
            if (orderData.actualAmount === undefined) {
              // 尝试从其他字段推断金额
              if (orderData.price !== undefined) {
                console.warn('使用price字段作为金额 fallback');
                orderData.actualAmount = orderData.price;
              } else {
                throw new Error('订单信息不完整，缺少金额信息');
              }
            }
            
            // 对异常金额给出警告但允许继续
            if (orderData.actualAmount <= 0) {
              ElMessage.warning('订单金额异常，可能影响支付流程');
            }

        // 存储订单基本信息（用于页面展示）
        this.orderInfo = orderData;
        this.order = {
          id: orderId,
          orderNo: orderData.orderNo || `未知编号-${orderId}`
        };

      } catch (error) {
        console.error('获取订单信息失败:', error);
        this.showError = true;
        ElMessage.error('获取订单信息失败');
      } finally {
        this.loading = false;
      }
    },
    
    // 加载用户余额
    async loadUserBalance() {
      try {
        const response = await request.get('/user/person');
        this.userBalance = response.balance || 0;
      } catch (error) {
        console.error('获取用户余额失败:', error);
        ElMessage.warning('获取余额信息失败，可能影响支付判断');
        this.userBalance = 0; // 默认为0，避免支付时出错
      }
    },

    // 提交支付
    async submitPayment() {
      // 1. 首先验证订单ID是否存在
      if (!this.order || typeof this.order.id !== 'number' || this.order.id <= 0) {
          ElMessage.error('订单ID无效，无法支付');
          return;
      }
      
      // 2. 检查余额是否充足
      if (this.userBalance < this.orderInfo.actualAmount) {
        ElMessage.warning('余额不足，无法完成支付');
        return;
      }
      
      try {
        this.isProcessingPayment = true;
        // 显示加载动画
        const loading = ElLoading.service({
          lock: true,
          text: '正在处理支付...',
          background: 'rgba(0, 0, 0, 0.7)'
        });
        
        // 调用支付接口
        await request.put('/user/order/pay', {
          id: this.order.id,
          diningType: Number(this.diningType), // 转为数字：0=堂食，1=打包
          remark: this.remarks || ''
        });
        
        // 关闭加载动画
        loading.close();
        
        // 支付成功
        ElMessage.success('支付成功');
        this.$router.push({ name: 'UserOrder' });
      } catch (error) {
        console.error('支付失败:', error);
        ElMessage.error(error.response?.data?.message || '支付失败，请重试');
      } finally {
        this.isProcessingPayment = false;
      }
    },
    
    // 前往订单详情
    gotoOrderDetail() {
      this.$router.push({ name: 'UserOrderDetail', params: { id: this.order.id } });
    }
  }
}
</script>
    
<style scoped>
/* 全局样式 */
.order-confirm-page {
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
  margin: 0;
  padding: 0;
  background-color: #f8f8f8;
  color: #303133;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 顶部导航栏 */
.header {
  background-color: #ffffff;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
  padding: 15px 20px;
  display: flex;
  align-items: center;
  position: sticky;
  top: 0;
  z-index: 100;
}

.back-icon {
  font-size: 24px;
  color: #303133;
  margin-right: 15px;
  cursor: pointer;
}

.header .title {
  font-size: 18px;
  font-weight: bold;
  flex: 1;
  text-align: center;
}

/* 主内容区域 */
.main-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}

/* 订单详情卡片 */
.order-detail-card {
  background-color: #ffffff;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  padding: 20px;
  margin-bottom: 20px;
}

.order-detail-card h3 {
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

.image-placeholder {
  width: 80px;
  height: 80px;
  background-color: #e9e9e9;
  border-radius: 8px;
  margin-right: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
  font-size: 14px;
  text-align: center;
  padding: 5px;
  box-sizing: border-box;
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

.order-item .info .description {
  font-size: 14px;
  color: #909399;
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
  font-weight: bold;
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

/* 支付方式卡片 */
.payment-method-card {
  background-color: #ffffff;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  padding: 20px;
  margin-bottom: 20px;
}

.payment-method-card h3 {
  font-size: 20px;
  color: #303133;
  margin-top: 0;
  margin-bottom: 15px;
  border-bottom: 1px solid #ebeef5;
  padding-bottom: 10px;
}

.payment-option {
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f2f2f2;
  cursor: pointer;
}

.payment-option input[type="radio"] {
  margin-right: 10px;
  transform: scale(1.2); /* 放大单选框 */
  accent-color: #409EFF; /* 改变选中颜色 */
}

.payment-option .icon {
  font-size: 24px;
  margin-right: 10px;
}

.payment-option .text {
  flex: 1;
  font-size: 16px;
  color: #303133;
}

.payment-option .balance-info {
  font-size: 14px;
  color: #909399;
}

/* 备注区域 */
.remarks-section {
  background-color: #ffffff;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  padding: 20px;
  margin-bottom: 20px;
}

.remarks-section h3 {
  font-size: 20px;
  color: #303133;
  margin-top: 0;
  margin-bottom: 15px;
  border-bottom: 1px solid #ebeef5;
  padding-bottom: 10px;
}

.remarks-section textarea {
  width: 100%;
  height: 80px;
  border: 1px solid #dcdfe6;
  border-radius: 5px;
  padding: 10px;
  font-size: 15px;
  color: #606266;
  resize: none;
  background-color: #f5f7fa;
}

/* 底部操作栏 */
.footer-bar {
  background-color: #ffffff;
  border-top: 1px solid #e0e0e0;
  padding: 15px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 -2px 4px rgba(0, 0, 0, 0.05);
}

.footer-bar .amount-display {
  font-size: 22px;
  color: #ff4949;
  font-weight: bold;
}

.footer-bar .confirm-button {
  background-color: #409EFF;
  color: #ffffff;
  border: none;
  padding: 12px 30px;
  border-radius: 25px;
  font-size: 18px;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.footer-bar .confirm-button:hover:not(:disabled) {
  background-color: #66b1ff;
}

.footer-bar .confirm-button:disabled {
  background-color: #c0c4cc;
  cursor: not-allowed;
}

/* 支付成功弹窗 */
.payment-success-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.6);
  z-index: 200;
  display: flex;
  justify-content: center;
  align-items: center;
}

.modal-content {
  background-color: #ffffff;
  border-radius: 10px;
  padding: 30px;
  text-align: center;
  width: 80%;
  max-width: 320px;
}

.success-icon {
  font-size: 60px;
  color: #67c23a;
  margin-bottom: 20px;
}

.success-title {
  font-size: 22px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 15px;
}

.success-message {
  font-size: 16px;
  color: #606266;
  margin-bottom: 30px;
  line-height: 1.6;
}

.modal-button {
  background-color: #409EFF;
  color: #ffffff;
  border: none;
  padding: 10px 25px;
  border-radius: 20px;
  font-size: 16px;
  cursor: pointer;
  margin: 0 10px;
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

.dining-type-selector {
  margin: 15px 0;
  padding: 8px 0;
  border-top: 1px solid #f2f2f2;
  border-bottom: 1px solid #f2f2f2;
}

.dining-type-selector .label {
  display: inline-block;
  margin-right: 15px;
  font-size: 15px;
  color: #909399;
}

.dining-type-selector .options {
  display: inline-block;
}

.dining-option {
  margin-right: 20px;
  cursor: pointer;
}

.dining-option input[type="radio"] {
  margin-right: 5px;
  transform: scale(1.1);
  accent-color: #409EFF;
}

.option-text {
  color: #303133;
  font-size: 15px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 图标样式 */
.icon-balance::before { content: '💰'; }
.success-icon::before { content: '✅'; }
</style>
