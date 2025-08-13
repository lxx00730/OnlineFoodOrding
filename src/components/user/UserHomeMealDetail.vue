<template>
  <div class="meal-detail-page">
    <!-- 顶部导航栏 -->
    <div class="header">
      <div class="back-icon" @click="$router.back()">←</div>
      <div class="title">套餐详情</div>
    </div>

    <!-- 主内容区域 -->
    <div class="main-content">
      <div v-if="loading" class="loading">
        <div class="spinner"></div>
        <div class="text">加载中...</div>
      </div>
      
      <div class="error-message" v-if="showError">
        无法获取套餐信息，请返回重新选择
      </div>
      
      <template v-if="meal && !loading && !showError">
        <!-- 套餐图片 -->
        <div class="meal-image-container">
          <img :src="meal.imageUrl" :alt="meal.name" class="meal-image" v-if="meal.imageUrl">
          <div class="image-placeholder" v-else>{{ meal.name }}</div>
        </div>
        
        <!-- 套餐基本信息 -->
        <div class="meal-basic-info">
          <h1 class="meal-name">{{ meal.name }}</h1>
          <div class="meal-tag">{{ getTypeName(meal.mealType) }}</div>
          
          <div class="price-container">
            <span class="price">￥{{ meal.price.toFixed(2) }}</span>
            <span class="stock" v-if="meal.stock > 0">剩余: {{ meal.stock }}份</span>
            <span class="stock out-of-stock" v-else>已售罄</span>
          </div>
        </div>
        
        <!-- 套餐详情 -->
        <div class="meal-details">
          <h3>套餐详情</h3>
          <div class="description">{{ meal.description || '暂无详细描述' }}</div>
          
          <div class="detail-item">
            <span class="label">供应日期：</span>
            <span class="value">{{ formatDateDisplay(meal.date) }}</span>
          </div>
          
          <div class="detail-item">
            <span class="label">取餐时间：</span>
            <span class="value">{{ getPickupTimeRange(meal.mealType) }}</span>
          </div>
        </div>
      </template>
    </div>

    <!-- 底部操作栏 -->
    <div class="footer-bar" v-if="meal && !loading && !showError">
      <button 
        class="order-button" 
        :disabled="meal.stock <= 0 || isOrderClosed"
        @click="gotoOrderConfirm"
      >
        {{ meal.stock <= 0 ? '已售罄' : (isOrderClosed ? '已截止' : '立即下单') }}
      </button>
    </div>
  </div>
</template>

<script>
import request from '@/utils/request';
import { ElMessage , ElLoading} from 'element-plus';

export default {
  name: 'UserHomeMealDetail',
   props: ['id'],
  data() {
    return {
      meal: null,
      loading: false,
      showError: false,
      isOrderClosed: false,
      isCreatingOrder: false // 创建订单的加载状态
    };
  },
  mounted() {
    // 2. 使用this.id获取套餐ID
    if (this.id) {  
      this.loadMealDetail(this.id);
    } else {
      this.showError = true;
      ElMessage.error('未找到套餐信息');
    }
  },
  methods: {
    // 加载套餐详情
    async loadMealDetail(mealId) {
          try {
            this.loading = true;
            const response = await request.get(`/user/meal/${mealId}`);
            this.meal = response;
            
            // 检查是否已过订餐时间
            this.checkOrderStatus();
          } catch (error) {
            console.error('获取套餐详情失败:', error);
            this.showError = true;
            ElMessage.error('获取套餐信息失败');
          } finally {
            this.loading = false;
          }
        },
        
        // 检查是否已过订餐时间
        checkOrderStatus() {
          const mealDate = new Date(this.meal.date);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          
          // 计算日期差（天数）
          const dayDiff = Math.ceil((mealDate - today) / (1000 * 60 * 60 * 24));
          
          // 如果是明天的餐，且当前时间已过晚上8点，则已截止
          const now = new Date();
          if (dayDiff === 1 && now.getHours() >= 20) {
            this.isOrderClosed = true;
          }
        },
    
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
    
    // 根据mealType获取类型名称
    getTypeName(type) {
      switch(type) {
        case 0: return '早餐';
        case 1: return '午餐';
        case 2: return '晚餐';
        default: return '未知类型';
      }
    },
    
    // 获取取餐时间范围
    getPickupTimeRange(type) {
      switch(type) {
        case 0: return '07:30 - 09:00';
        case 1: return '11:30 - 13:30';
        case 2: return '17:30 - 19:30';
        default: return '请咨询工作人员';
      }
    },
    
    // 前往订单确认页面
    async gotoOrderConfirm() {
      if (!this.meal || !this.meal.id) {
            ElMessage.error('无效的套餐信息');
            return;
          }

      try {
        this.loading = true;
            const loadingInstance = ElLoading.service({
              lock: true,
              text: '正在创建订单...',
              background: 'rgba(0, 0, 0, 0.7)'
            });
        
        // 1. 创建订单
            const createResponse = await request.post('/user/order', {
              mealId: this.meal.id
            });

            // 兼容不同的接口返回格式
            const orderId = createResponse.id || createResponse;
            if (!orderId || (typeof orderId !== 'number' && typeof orderId !== 'string')) {
              throw new Error('创建订单失败，未返回有效的订单ID');
            }

            // 2. 尝试获取订单详情（确保获取金额信息）
            let mealDetail;
            try {
              mealDetail = await request.get(`/user/meal/${this.meal.id}`);
            } catch (mealError) {
              console.warn('获取套餐详情失败，使用缓存数据:', mealError);
              mealDetail = this.meal; // 使用缓存的套餐信息
            }

            // 3. 构建订单数据，确保金额信息存在
            const orderData = {
              orderNo: `ORDER-${orderId}-${Date.now()}`, // 生成临时订单号
              // 使用套餐价格作为金额
              actualAmount: mealDetail.price !== undefined ? mealDetail.price : 0,
              date: mealDetail.date || new Date().toISOString().split('T')[0],
              mealName: mealDetail.name || '未知套餐',
              imageUrl: mealDetail.imageUrl || '',
              mealType: mealDetail.mealType !== undefined ? mealDetail.mealType : 1
            };

            // 4. 强制验证金额是否有效
            if (orderData.actualAmount <= 0) {
              console.warn('订单金额异常:', orderData.actualAmount);
              // 可以在这里提示用户，但仍然继续流程
              ElMessage.warning('检测到异常金额，可能影响支付');
            }

            // 5. 存储到sessionStorage
            sessionStorage.setItem(`orderData_${orderId}`, JSON.stringify(orderData));

            // 6. 跳转确认页
            this.$router.push({
              name: 'OrderConfirm',
              params: { orderId: orderId }
            });

            loadingInstance.close();
          } catch (error) {
            console.error('创建订单失败:', error);
            ElMessage.error(error.message || '创建订单失败，请重试');
            this.loading = false;
          } finally {
            ElLoading.service().close(); // 确保加载动画关闭
          }
        }
      }
    }
</script>

<style scoped>
.meal-detail-page {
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
  padding-bottom: 80px; /* 为底部按钮留出空间 */
}

/* 套餐图片 */
.meal-image-container {
  width: 100%;
  padding: 20px; /* 增加内边距，缩小视觉占比 */
  background-color: #f5f5f5;
  box-sizing: border-box; /* 确保padding不会撑大容器 */
  display: flex;
  justify-content: center; /* 图片居中显示 */
}

.meal-image {
  width: 80%; /* 图片宽度为容器的80%（可根据需要调整） */
  max-width: 400px; /* 限制最大宽度，避免在大屏幕上过大 */
  height: auto; /* 保持宽高比 */
  border-radius: 8px; /* 增加圆角，优化视觉效果 */
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1); /* 轻微阴影，突出图片 */
}

.image-placeholder {
  width: 80%; /* 与图片宽度一致 */
  max-width: 400px; /* 与图片最大宽度一致 */
  height: 180px; /* 缩小高度 */
  background-color: #e9e9e9;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
  font-size: 16px;
  text-align: center;
  padding: 20px;
  box-sizing: border-box;
  border-radius: 8px;
}

/* 套餐基本信息 */
.meal-basic-info {
  background-color: #ffffff;
  padding: 20px;
  border-bottom: 1px solid #f2f2f2;
}

.meal-name {
  font-size: 22px;
  font-weight: bold;
  color: #303133;
  margin: 0 0 10px 0;
}

.meal-tag {
  display: inline-block;
  background-color: #ecf5ff;
  color: #409EFF;
  font-size: 14px;
  padding: 3px 10px;
  border-radius: 4px;
  margin-bottom: 15px;
}

.price-container {
  display: flex;
  align-items: center;
}

.price {
  font-size: 24px;
  color: #ff4949;
  font-weight: bold;
  margin-right: 15px;
}

.stock {
  font-size: 14px;
  color: #67c23a;
}

.out-of-stock {
  color: #f56c6c;
}

/* 套餐详情 */
.meal-details {
  background-color: #ffffff;
  padding: 20px;
  margin-top: 10px;
}

.meal-details h3 {
  font-size: 18px;
  color: #303133;
  margin: 0 0 15px 0;
  padding-bottom: 10px;
  border-bottom: 1px solid #f2f2f2;
}

.description {
  font-size: 16px;
  color: #606266;
  line-height: 1.6;
  margin-bottom: 20px;
  white-space: pre-line;
}

.detail-item {
  display: flex;
  padding: 10px 0;
  border-bottom: 1px solid #f2f2f2;
}

.detail-item:last-child {
  border-bottom: none;
}

.detail-item .label {
  flex: 0 0 100px;
  color: #909399;
  font-size: 15px;
}

.detail-item .value {
  flex: 1;
  font-size: 15px;
  color: #303133;
}

/* 底部操作栏 */
.footer-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: #ffffff;
  padding: 15px 20px;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.05);
}

.order-button {
  width: 100%;
  background-color: #409EFF;
  color: #ffffff;
  border: none;
  padding: 15px;
  border-radius: 8px;
  font-size: 18px;
  font-weight: bold;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.order-button:hover:not(:disabled) {
  background-color: #66b1ff;
}

.order-button:disabled {
  background-color: #c0c4cc;
  cursor: not-allowed;
}

/* 加载中样式 */
.loading {
  padding: 60px 20px;
  text-align: center;
  color: #909399;
  background-color: #ffffff;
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

/* 错误提示 */
.error-message {
  background-color: #fff6f6;
  color: #f56c6c;
  padding: 15px;
  text-align: center;
  margin: 10px;
  border-radius: 8px;
}
</style>
