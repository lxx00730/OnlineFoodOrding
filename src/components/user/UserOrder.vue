<template>
  <div>
    <!-- 订单筛选标签 -->
    <div class="order-tabs">
      <a href="#all" :class="{ active: currentFilter === 'all' }" @click="filterOrders('all')">全部</a>
      <a href="#pending" :class="{ active: currentFilter === 'pending' }" @click="filterOrders('pending')">待支付</a>
      <a href="#pickup" :class="{ active: currentFilter === 'pickup' }" @click="filterOrders('pickup')">待取餐</a>
      <a href="#completed" :class="{ active: currentFilter === 'completed' }" @click="filterOrders('completed')">已完成</a>
      <a href="#cancelled" :class="{ active: currentFilter === 'cancelled' }" @click="filterOrders('cancelled')">已取消</a>
    </div>

    <!-- 订单列表区域 -->
    <div id="orderListContainer">
      <div v-if="loading" class="loading">
        <div class="spinner"></div>
        <div class="text">加载中...</div>
      </div>
      
      <div 
        v-for="order in filteredOrders" 
        :key="order.id" 
        class="order-card"
      >
        <div class="order-header">
          <span class="order-id">订单号：{{ order.orderNumber }}</span>
          <span :class="['order-status', getStatusClass(order.status)]">{{ getStatusText(order.status) }}</span>
        </div>
        
        <div class="meal-info">
          <img :src="order.imageUrl" :alt="order.mealName">
          <div class="meal-details">
            <div class="meal-name">{{ order.mealName }}</div>
            <div class="meal-price">￥{{ order.totalAmount?.toFixed(2) ?? '0.00' }}</div>
            <div class="meal-date">
              <span class="date-icon icon-date"></span>
              <span class="date-text">订餐日期: {{ order.date }}</span>
              <span class="meal-type">{{ getMealTypeText(order.mealType) }}</span>
            </div>
          </div>
        </div>
        
        <div class="order-footer">
          <span class="total-amount">实付：￥{{ order.actualAmount.toFixed(2) }}</span>
          <template v-if="order.status === 1"> <!-- 待支付 -->
            <button class="action-button" @click="goToPay(order.id)">立即支付</button>
            <button class="action-button outline" @click="cancelOrder(order.id)">取消订单</button>
          </template>
          <template v-if="order.status === 2"> <!-- 待取餐 -->
            <button class="action-button" @click="viewPickupCode(order.id)">查看取餐码</button>
          </template>
          <template v-if="order.status === 3"> <!-- 已完成 -->
            <!-- 显示评价按钮 -->
            <button 
              class="action-button" 
              @click="openRatingDialog(order.id)"
              :disabled="order.isSatisfied !== null"
            >
              {{ order.isSatisfied !== null ? '已评价' : '评价' }}
            </button>
          </template>
        </div>
      </div>
    </div>

    <!-- 无订单时显示 -->
    <div id="noOrdersView" class="no-orders" v-if="!loading && !filteredOrders.length">
      <div class="icon icon-empty"></div>
      <div class="text">暂无相关订单</div>
      <button class="action-button" @click="goToHome">去点餐</button>
    </div>
    
    <!-- 分页控件 -->
    <div class="pagination" v-if="!loading && total > 0">
      <button 
        class="page-btn" 
        @click="changePage(pageNo - 1)" 
        :disabled="pageNo <= 1"
      >
        上一页
      </button>
      <span class="page-info">
        第 {{ pageNo }} 页 / 共 {{ pages }} 页
      </span>
      <button 
        class="page-btn" 
        @click="changePage(pageNo + 1)" 
        :disabled="pageNo >= pages"
      >
        下一页
      </button>
    </div>

    <!-- 评价弹窗 -->
    <div class="rating-modal" v-if="showRatingDialog">
      <div class="modal-content">
        <div class="modal-title">请评价您的用餐体验</div>
        <div class="rating-options">
          <button 
            class="rating-btn satisfied" 
            @click="submitRating(true)"
          >
            满意
          </button>
          <button 
            class="rating-btn unsatisfied" 
            @click="submitRating(false)"
          >
            不满意
          </button>
        </div>
        <button class="cancel-btn" @click="closeRatingDialog">取消</button>
      </div>
    </div>

    <!-- 取餐码弹窗 -->
<div class="pickup-code-modal" v-if="showPickupCodeDialog">
  <div class="modal-content">
    <div class="modal-header">
      <div class="modal-title">取餐码</div>
      <button class="close-btn" @click="showPickupCodeDialog = false">×</button>
    </div>
    
    <div class="modal-body">
      <!-- 加载状态 -->
      <div v-if="isLoadingPickupCode" class="loading">
        <div class="spinner"></div>
        <div class="text">加载中...</div>
      </div>
      
      <!-- 取餐码内容 -->
      <div v-else-if="pickupCodeData" class="code-content">
        <div class="order-number">订单号：{{ pickupCodeData.orderNumber }}</div>
        <div class="qr-code-container">
          <!-- 二维码图片 -->
          <img 
            :src="pickupCodeData.qrCodeUrl" 
            alt="取餐码二维码" 
            class="qr-code"
            @error="handleQrCodeError"
          >
        </div>
        <div class="tips">请向工作人员出示此二维码取餐</div>
      </div>
      
      <!-- 加载失败 -->
      <div v-else class="load-fail">
        <div class="icon icon-error">⚠️</div>
        <div class="text">取餐码加载失败</div>
        <button 
          class="retry-btn" 
          @click="viewPickupCode(pickupCodeData?.orderId)"
        >
          重试
        </button>
      </div>
    </div>
  </div>
</div>
  </div>
</template>

<script>
import request from '@/utils/request';
import { ElMessage , ElLoading } from 'element-plus';

export default {
  name: 'OrderList',
  data() {
    return {
      currentFilter: 'all',
      orders: [],
      total: 0,
      pages: 0,
      pageNo: 1,
      pageSize: 10,
      loading: false,
      showRatingDialog: false, // 评价弹窗显示状态
      currentRatingOrderId: null, // 当前评价的订单ID
      refreshCount: 0,
      maxRefreshTimes: 2,
      showPickupCodeDialog: false, // 控制取餐码弹窗显示
      pickupCodeData: null, // 存储取餐码接口返回数据
      isLoadingPickupCode: false // 取餐码加载状态
    };
  },
  computed: {
    filteredOrders() {
      // 转换状态码以匹配过滤器
      const statusMap = {
        'all': null,
        'pending': 1,
        'pickup': 2,
        'completed': 3,
        'cancelled': 0
      };
      
      const status = statusMap[this.currentFilter];
      return status === null 
        ? this.orders 
        : this.orders.filter(order => order.status === status);
    }
  },
  mounted() {
    this.loadOrders();
  },
  methods: {
    // 获取订单状态文本（已存在的方法）
  getStatusText(status) {
    switch(status) {
      case 0: return '已取消';
      case 1: return '待支付';
      case 2: return '待取餐';
      case 3: return '已完成';
      default: return '未知状态';
    }
  },

  // 新增：获取订单状态对应的CSS类名
  getStatusClass(status) {
    const classMap = {
      0: 'cancelled', // 已取消
      1: 'pending',   // 待支付
      2: 'pickup',    // 待取餐
      3: 'completed'  // 已完成
    };
    return classMap[status] || '';
  },

    filterOrders(filter) {
      this.currentFilter = filter;
      this.pageNo = 1; // 重置页码
      this.loadOrders();
    },
    
    // 加载订单数据
    async loadOrders() {
      // 转换状态码以匹配后端
      const statusMap = {
        'all': null,
        'pending': 1,
        'pickup': 2,
        'completed': 3,
        'cancelled': 0
      };
      
      try {
        this.loading = true;
        const response = await request.get('/user/order/page', {
          params: {
            pageNo: this.pageNo,
            pageSize: this.pageSize,
            status: statusMap[this.currentFilter]
          }
        });
        
        this.orders = (response.list || []).map(order => ({
          ...order,
          actualAmount: order.actualAmount ?? 0,
        }));

        this.total = response.total || 0;
        this.pages = response.pages || 0;
      } catch (error) {
        console.error('加载订单数据失败:', error);
        ElMessage.error('加载订单失败，请稍后重试');
        this.orders = [];
        this.total = 0;
        this.pages = 0;
      } finally {
        this.loading = false;
      }
    },
    
    // 切换页码
    changePage(page) {
      if (page < 1 || page > this.pages) return;
      this.pageNo = page;
      this.loadOrders();
    },
    
    // 取消订单
    async cancelOrder(orderId) {
      if (confirm('确定要取消该订单吗？')) {
        try {
          await request.put(`/user/order/cancel/${orderId}`);
          ElMessage.success('订单已取消');
          this.loadOrders(); // 重新加载订单列表
        } catch (error) {
          console.error('取消订单失败:', error);
          ElMessage.error('取消订单失败，请稍后重试');
        }
      }
    },
    
    // 前往支付
    goToPay(orderId) {
      this.refreshCount = 0;
      const numericOrderId = Number(orderId);
      
      if (isNaN(numericOrderId) || numericOrderId <= 0) {
        ElMessage.error('无效的订单ID');
        return;
      }
      
      // 从已加载的订单列表中直接获取当前订单信息
      const currentOrder = this.orders.find(order => order.id === numericOrderId);
      if (!currentOrder) {
        ElMessage.error('未找到该订单信息');
        // 尝试重新加载订单列表
        this.reloadOrderAndPay(numericOrderId);
        return;
      }

      this.checkOrderComplete(currentOrder, numericOrderId);
    },
    
    // 检查订单是否完整，不完整则尝试重新加载
    checkOrderComplete(currentOrder, orderId) {
      // 检查关键字段
      const missingFields = [];
      if (!currentOrder.orderNumber) missingFields.push('订单编号');
      if (currentOrder.actualAmount === undefined) missingFields.push('订单金额');
      if (!currentOrder.mealName) missingFields.push('套餐名称');

      if (missingFields.length > 0) {
        ElMessage.warning(`订单信息不完整（缺少：${missingFields.join('、')}），正在尝试刷新...`);

        if (this.refreshCount < this.maxRefreshTimes) {
          this.reloadOrderAndPay(orderId);
        } else {
          this.handlePermanentMissingFields(orderId, missingFields);
        }
        return false;
      }
      
      // 订单信息完整，继续支付流程
      this.prepareOrderForPayment(orderId, currentOrder);
      return true;
    },

    // 重新加载订单列表并尝试支付
    async reloadOrderAndPay(orderId) {
      this.refreshCount++;

      try {
        // 显示加载动画
        const loading = ElLoading.service({
          lock: true,
          text: '正在刷新订单信息...',
          background: 'rgba(0, 0, 0, 0.7)'
        });
        
        await this.loadOrders();
        
        const refreshedOrder = this.orders.find(order => order.id === orderId);
        if (refreshedOrder) {
          this.checkOrderComplete(refreshedOrder, orderId);
        } else {
          ElMessage.error('无法获取完整的订单信息，请稍后再试');
        }
        
        loading.close();
      } catch (error) {
        console.error('刷新订单信息失败:', error);
        ElMessage.error('刷新订单信息失败，请稍后再试');
      }
    },

    // 处理多次刷新后仍缺失字段的情况
    handlePermanentMissingFields(orderId, missingFields) {
      // 显示无法修复的错误提示，并提供操作选项
      ElMessage.error(`订单信息缺失关键数据（${missingFields.join('、')}），无法完成支付`);
      
      // 可以在这里显示一个确认对话框，提供更多操作选项
      if (confirm('订单信息不完整，可能是系统数据异常。是否尝试重新加载订单列表？')) {
        this.refreshCount = 0; // 重置计数
        this.reloadOrderAndPay(orderId);
      } else {
        // 用户取消，返回订单列表
        ElMessage.info('已取消支付流程');
      }
    },

    // 为支付准备订单信息
    async prepareOrderForPayment(orderId, currentOrder) {
      try {
        if (!orderId || !currentOrder) {
          throw new Error('订单信息不完整');
        }

        const loading = ElLoading.service({
          lock: true,
          text: '正在加载订单信息...',
          background: 'rgba(0, 0, 0, 0.7)'
        });
        
        // 仅使用订单列表中已有的数据，不调用额外接口
        sessionStorage.setItem(`orderData_${orderId}`, JSON.stringify({
          orderNo: currentOrder.orderNumber,
          actualAmount: currentOrder.totalAmount,
          date: currentOrder.date,
          mealName: currentOrder.mealName,
          imageUrl: currentOrder.imageUrl,
          mealType: currentOrder.mealType
        }));
        
        // 关闭加载动画并跳转
        loading.close();
        this.$router.push({ name: 'OrderConfirm', params: { orderId: orderId } });
        
      } catch (error) {
        console.error('准备支付失败:', error);
        ElMessage.error('加载订单信息失败，请重试');
      }
    },
    
    // 查看取餐码
  async viewPickupCode(orderId) {
    if (!orderId) {
      ElMessage.error('无效的订单ID');
      return;
    }

    this.isLoadingPickupCode = true;
    try {
      // 调用取餐码接口
      const response = await request.get(`/user/order/code/${orderId}`);
      this.pickupCodeData = response; // 存储接口返回的orderNumber和qrCodeUrl
      this.showPickupCodeDialog = true; // 显示弹窗
    } catch (error) {
      console.error('获取取餐码失败:', error);
      ElMessage.error('获取取餐码失败，请稍后重试');
    } finally {
      this.isLoadingPickupCode = false;
    }
  },
    
    // 立即订购
    async orderMeal(mealId) {
      try {
        // 查询套餐详情
        const mealDetail = await request.get(`/user/meal/${mealId}`);
        
        // 检查库存
        if (mealDetail.stock <= 0) {
          ElMessage.warning('该套餐已售罄');
          return;
        }
        
        // 调用下单接口
        const response = await request.post('/user/order', {
          mealId: mealId
        });
        
        const orderId = response.id || response; // 兼容不同的接口返回格式
            
            // 4. 关键修复：获取刚创建的订单详情，确保包含金额信息
            const orderDetail = await request.get(`/user/order/${orderId}`);
            
            // 5. 存储完整的订单信息到sessionStorage（包含金额信息）
            sessionStorage.setItem(`orderData_${orderId}`, JSON.stringify({
              orderNo: orderDetail.orderNo || `NEW-${orderId}`,
              actualAmount: orderDetail.actualAmount || mealDetail.price, // 确保金额存在
              date: orderDetail.date || new Date().toISOString().split('T')[0],
              mealName: mealDetail.name,
              imageUrl: mealDetail.imageUrl,
              mealType: orderDetail.mealType || 1 // 默认午餐
            }));

        // 跳转到支付页面
        this.$router.push({
          name: 'OrderConfirm',
          params: { orderId: orderId }
        });
        
      } catch (error) {
        console.error('订购失败:', error);
        ElMessage.error(error.response?.data?.message || '订购失败，请稍后重试');
      }
    },

    // 前往首页
    goToHome() {
      this.$router.push('/');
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
    
    // 获取餐品类型文本
    getMealTypeText(type) {
      switch(type) {
        case 0: return '早餐';
        case 1: return '午餐';
        case 2: return '晚餐';
        default: return '未知类型';
      }
    },

    // 打开评价弹窗
    openRatingDialog(orderId) {
      this.currentRatingOrderId = orderId;
      this.showRatingDialog = true;
    },

    // 关闭评价弹窗
    closeRatingDialog() {
      this.showRatingDialog = false;
      this.currentRatingOrderId = null;
    },

    // 提交评价
    async submitRating(isSatisfied) {
  if (!this.currentRatingOrderId) return;
  
  try {
    await request.put('/user/order/rating', {
      id: this.currentRatingOrderId,
      isSatisfied: isSatisfied
    });
    
    ElMessage.success('评价成功，感谢您的反馈');
    this.closeRatingDialog();
    
    // 1. 本地即时更新，提升用户体验
    const orderIndex = this.orders.findIndex(order => order.id === this.currentRatingOrderId);
    if (orderIndex !== -1) {
      this.orders[orderIndex].isSatisfied = isSatisfied;
    }
    
    // 2. 重新加载订单列表，确保数据最终一致性
    this.loadOrders();
    
  } catch (error) {
    console.error('提交评价失败:', error);
    ElMessage.error(error.response?.data?.message || '评价提交失败，请稍后重试');
  }
}
  }
}
</script>

<style>
/* 订单筛选标签 */
.order-tabs {
  display: flex;
  justify-content: space-around;
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  margin-bottom: 20px;
  padding: 10px 0;
}

.order-tabs a {
  flex: 1;
  text-align: center;
  padding: 8px 0;
  text-decoration: none;
  color: #909399;
  font-size: 15px;
  border-bottom: 2px solid transparent;
  transition: all 0.3s ease;
}

.order-tabs a.active {
  color: #409EFF;
  border-color: #409EFF;
  font-weight: bold;
}

/* 订单卡片样式 */
.order-card {
  background-color: #ffffff;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  margin-bottom: 15px;
  padding: 15px;
}

.order-card .order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  padding-bottom: 10px;
  border-bottom: 1px dashed #f2f2f2;
}

.order-card .order-id {
  font-size: 14px;
  color: #909399;
}

.order-card .order-status {
  font-size: 15px;
  font-weight: bold;
  color: #409EFF; /* 默认状态颜色 */
}

.order-card .order-status.pending { color: #e6a23c; } /* 待支付 */
.order-card .order-status.completed { color: #67c23a; } /* 已完成 */
.order-card .order-status.cancelled { color: #f56c6c; } /* 已取消 */
.order-card .order-status.pickup { color: #409EFF; } /* 待取餐 */

.order-card .meal-info {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}

.order-card .meal-info img {
  width: 60px;
  height: 60px;
  border-radius: 6px;
  margin-right: 10px;
  object-fit: cover;
}

.order-card .meal-details {
  flex: 1;
}

.order-card .meal-name {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 5px;
}

.order-card .meal-price {
  font-size: 15px;
  color: #ff4949;
  font-weight: bold;
}

/* 添加订餐日期样式 */
.order-card .meal-date {
  display: flex;
  align-items: center;
  margin-top: 5px;
  font-size: 14px;
  color: #606266;
}

.order-card .meal-date .date-icon {
  margin-right: 5px;
  font-size: 16px;
}

.order-card .meal-date .date-text {
  margin-right: 10px;
}

.order-card .meal-type {
  display: inline-block;
  background-color: #ecf5ff;
  color: #409EFF;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
}

.order-card .order-footer {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  padding-top: 10px;
  border-top: 1px dashed #f2f2f2;
  margin-top: 10px;
}

.order-card .total-amount {
  font-size: 16px;
  color: #303133;
  margin-right: 15px;
}

.order-card .action-button {
  background-color: #409EFF;
  color: #ffffff;
  border: none;
  padding: 8px 15px;
  border-radius: 18px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.order-card .action-button.outline {
  background-color: transparent;
  color: #409EFF;
  border: 1px solid #409EFF;
}

.order-card .action-button:hover {
  background-color: #66b1ff;
}
.order-card .action-button.outline:hover {
  background-color: #ecf5ff;
}

/* 无订单提示 */
.no-orders {
  background-color: #ffffff;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  padding: 40px 20px;
  text-align: center;
  color: #909399;
  margin-top: 30px;
}

.no-orders .icon {
  font-size: 60px;
  margin-bottom: 20px;
  color: #dcdfe6;
}

.no-orders .text {
  font-size: 16px;
  margin-bottom: 20px;
}

.no-orders .action-button {
  background-color: #409EFF;
  color: #ffffff;
  border: none;
  padding: 10px 20px;
  border-radius: 20px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

/* 图标样式 */
.icon-date::before { content: '🗓️'; }
.icon-empty::before { content: '📝'; }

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

/* 分页样式 */
.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 15px;
  padding: 10px;
}

.page-btn {
  padding: 6px 12px;
  background-color: #409EFF;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.page-btn:disabled {
  background-color: #c0c4cc;
  cursor: not-allowed;
}

.page-info {
  color: #606266;
}

/* 评价弹窗样式 */
.rating-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.rating-modal .modal-content {
  background-color: white;
  border-radius: 10px;
  padding: 30px;
  width: 80%;
  max-width: 300px;
  text-align: center;
}

.rating-modal .modal-title {
  font-size: 18px;
  font-weight: bold;
  margin-bottom: 25px;
  color: #303133;
}

.rating-modal .rating-options {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-bottom: 20px;
}

.rating-modal .rating-btn {
  padding: 10px 20px;
  border-radius: 20px;
  border: none;
  font-size: 16px;
  cursor: pointer;
  width: 100px;
  transition: all 0.3s ease;
}

.rating-modal .satisfied {
  background-color: #67c23a;
  color: white;
}

.rating-modal .unsatisfied {
  background-color: #f56c6c;
  color: white;
}

.rating-modal .cancel-btn {
  background-color: transparent;
  color: #409EFF;
  border: 1px solid #409EFF;
  padding: 8px 20px;
  border-radius: 18px;
  font-size: 14px;
  cursor: pointer;
  margin-top: 10px;
}

/* 已评价按钮样式 */
.order-card .action-button:disabled {
  background-color: #c0c4cc;
  cursor: not-allowed;
}

/* 取餐码弹窗 */
.pickup-code-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1001; /* 比评价弹窗层级高 */
}

.pickup-code-modal .modal-content {
  background-color: white;
  border-radius: 10px;
  width: 90%;
  max-width: 350px;
  overflow: hidden;
}

.pickup-code-modal .modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  border-bottom: 1px solid #f2f2f2;
}

.pickup-code-modal .modal-title {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

.pickup-code-modal .close-btn {
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #909399;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: background-color 0.2s;
}

.pickup-code-modal .close-btn:hover {
  background-color: #f5f5f5;
}

.pickup-code-modal .modal-body {
  padding: 20px;
  text-align: center;
}

/* 取餐码内容 */
.pickup-code-modal .code-content {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.pickup-code-modal .order-number {
  font-size: 14px;
  color: #606266;
  margin-bottom: 15px;
  word-break: break-all; /* 防止长订单号溢出 */
}

.pickup-code-modal .qr-code-container {
  width: 200px;
  height: 200px;
  border: 1px solid #f2f2f2;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 15px;
  background-color: white;
}

.pickup-code-modal .qr-code {
  width: 180px;
  height: 180px;
  object-fit: contain; /* 确保二维码完整显示 */
}

.pickup-code-modal .tips {
  font-size: 14px;
  color: #909399;
  line-height: 1.5;
}

/* 加载失败样式 */
.pickup-code-modal .load-fail {
  padding: 30px 0;
}

.pickup-code-modal .icon-error {
  font-size: 40px;
  margin-bottom: 15px;
  color: #f56c6c;
}

.pickup-code-modal .retry-btn {
  margin-top: 15px;
  background-color: #409EFF;
  color: white;
  border: none;
  padding: 8px 15px;
  border-radius: 4px;
  cursor: pointer;
}
</style>
