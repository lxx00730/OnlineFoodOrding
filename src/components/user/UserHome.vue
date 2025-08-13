<template>
  <div class="user-home-scroll-container">
    <!-- 日期选择区域 -->
    <div class="date-selector">
      <h3>选择订餐日期</h3>
      
      <!-- 订餐截止时间提示 -->
      <div :class="deadlineClass" ref="deadlineNotice">
        {{ deadlineMessage }}
        <div v-if="showCountdown" class="deadline-countdown">{{ countdownText }}</div>
      </div>
      
      <div class="date-picker">
        <div 
          v-for="(dateItem, index) in dateItems" 
          :key="index"
          :class="['date-item', { active: currentDateStr === dateItem.date }, { closed: dateItem.closed }]"
          :data-date="dateItem.date"
          :data-closed="dateItem.closed"
          @click="!dateItem.closed && selectDate(index)"
        >
          <div v-if="dateItem.closed" class="closed-tag">已截止</div>
          <div class="weekday">{{ dateItem.weekday }}</div>
          <div class="day">{{ dateItem.day }}</div>
          <div class="month">{{ dateItem.month }}</div>
        </div>
      </div>
    </div>

    <!-- 套餐分类标签 -->
    <div class="meal-tabs">
      <div 
        class="meal-tab" 
        :class="{ active: currentType === 'breakfast' }"
        @click="switchMealType('breakfast')"
      >早餐</div>
      <div 
        class="meal-tab" 
        :class="{ active: currentType === 'lunch' }"
        @click="switchMealType('lunch')"
      >午餐</div>
      <div 
        class="meal-tab" 
        :class="{ active: currentType === 'dinner' }"
        @click="switchMealType('dinner')"
      >晚餐</div>
    </div>

    <!-- 套餐卡片区域 -->
    <div class="meal-container">
      <div v-if="loading" class="loading">
        <div class="spinner"></div>
        <div class="text">加载中...</div>
      </div>
      
      <div v-else-if="meals.length === 0" class="no-meal">
        <div class="icon icon-empty"></div>
        <div class="text">该日期暂无{{ getTypeName(currentType) }}套餐</div>
      </div>
      
      <div v-else class="meal-cards">
        <div 
          v-for="meal in meals" 
          :key="meal.id" 
          class="meal-card"
        >
          <img :src="meal.imageUrl" :alt="meal.name" class="image-placeholder" v-if="meal.imageUrl">
          <div class="image-placeholder" v-else>{{ meal.name }}</div>
          <div class="content">
            <h3>{{ meal.name }}</h3>
            <div class="tags-container">
              <span class="tag">{{ getTypeName(currentType) }}</span>
              <span class="tag stock-tag">剩余: {{ meal.stock }}份</span>
            </div>
            <p class="description">{{ meal.description }}</p>
            <div class="price-buy">
              <span class="price">￥{{ meal.price.toFixed(2) }}</span>
              <button 
                class="buy-button" 
                :disabled="isOrderClosed || meal.stock <= 0"
                @click="orderMeal(meal.id, currentDateStr)"
              >
                {{ meal.stock <= 0 ? '已售罄' : (isOrderClosed ? '已截止' : '立即订购') }}
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 分页控件 -->
      <div class="pagination" v-if="total > 0">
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
    </div>
  </div>
</template>

<script>
import request from '@/utils/request';
import { ElMessage } from 'element-plus';

export default {
  name: 'UserHome',
  data() {
    return {
      currentDate: new Date(),
      currentType: 'breakfast', // breakfast, lunch, dinner
      dateItems: [],
      meals: [],
      total: 0,
      pages: 0,
      pageNo: 1,
      pageSize: 10,
      loading: false,
      countdownInterval: null,
      countdownText: '',
      showCountdown: false,
      deadlineClass: 'deadline-notice',
      deadlineMessage: '次日餐食请于今晚20:00前完成预订，截止后将无法订购',
      isOrderClosed: false
    };
  },
  computed: {
    currentDateStr() {
      return this.formatDate(this.currentDate);
    },
    // 将mealType转换为后端需要的整数类型
    mealTypeCode() {
      switch(this.currentType) {
        case 'breakfast': return 0;
        case 'lunch': return 1;
        case 'dinner': return 2;
        default: return 0;
      }
    }
  },
  mounted() {
    this.initDatePicker();
    this.loadMeals();
  },
  beforeDestroy() {
    // 清理定时器
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
  },
  methods: {
    // 初始化日期选择器
    initDatePicker() {
      const now = new Date();
      const currentHour = now.getHours();
      const isTodayDeadlinePassed = currentHour >= 20;
      
      this.updateDeadlineNotice(isTodayDeadlinePassed);
      this.dateItems = [];
      
      // 生成今天和未来6天的日期选项
      for (let i = 0; i < 7; i++) {
        const date = new Date();
        date.setDate(date.getDate() + i);
        
        const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
        const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
        
        // 检查此日期是否可订餐
        const isNextDay = i === 1;
        const isClosed = isNextDay && isTodayDeadlinePassed;
        
        this.dateItems.push({
          date: this.formatDate(date),
          weekday: i === 0 ? '今天' : weekdays[date.getDay()],
          day: date.getDate(),
          month: months[date.getMonth()],
          closed: isClosed
        });
      }
      
      // 初始化倒计时
      this.initCountdown();
    },
    
    // 更新截止时间提示
    updateDeadlineNotice(isDeadlinePassed) {
      if (isDeadlinePassed) {
        this.deadlineClass = 'closed-notice';
        this.deadlineMessage = '今日已过订餐截止时间(20:00)，明日餐食已截止预订';
        this.showCountdown = false;
      } else {
        this.deadlineClass = 'deadline-notice';
        this.showCountdown = true;
      }
    },
    
    // 初始化倒计时
    initCountdown() {
      if (!this.showCountdown) return;
      
      const now = new Date();
      const deadline = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        20, 0, 0
      );
      
      // 如果已经超过今天的截止时间，不显示倒计时
      if (now > deadline) {
        this.showCountdown = false;
        return;
      }
      
      // 更新倒计时
      const updateCountdown = () => {
        const now = new Date();
        const diff = deadline - now;
        
        if (diff <= 0) {
          this.countdownText = "订餐已截止";
          this.initDatePicker(); // 重新初始化日期选择器
          return;
        }
        
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        
        this.countdownText = `距离订餐截止还剩：${hours}小时${minutes}分钟${seconds}秒`;
      };
      
      // 立即更新一次
      updateCountdown();
      
      // 每秒更新一次
      this.countdownInterval = setInterval(updateCountdown, 1000);
    },
    
    // 格式化日期为 yyyy-mm-dd
    formatDate(date) {
      const year = date.getFullYear();
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      return `${year}-${month}-${day}`;
    },
    
    // 选择日期
    selectDate(index) {
      this.currentDate = new Date(this.dateItems[index].date);
      this.pageNo = 1; // 重置页码
      this.loadMeals();
    },
    
    // 切换套餐类型
    switchMealType(type) {
      this.currentType = type;
      this.pageNo = 1; // 重置页码
      this.loadMeals();
    },
    
    // 切换页码
    changePage(page) {
      if (page < 1 || page > this.pages) return;
      this.pageNo = page;
      this.loadMeals();
    },
    
    // 加载套餐数据 - 使用真实接口
    async loadMeals() {
      // 检查是否是明天且已过订餐截止时间
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const isTomorrow = this.currentDateStr === this.formatDate(tomorrow);
      const now = new Date();
      const isDeadlinePassed = now.getHours() >= 20;
      this.isOrderClosed = isTomorrow && isDeadlinePassed;
      
      try {
        this.loading = true;
        // 调用后端API获取套餐数据
        const response = await request.get('/user/meal/page', {
          params: {
            pageNo: this.pageNo,
            pageSize: this.pageSize,
            mealType: this.mealTypeCode,
            date: this.currentDateStr
          }
        });
        
        // 处理返回数据
        this.meals = response.list || [];
        this.total = response.total || 0;
        this.pages = response.pages || 0;
      } catch (error) {
        console.error('加载套餐数据失败:', error);
        ElMessage.error('加载套餐失败，请稍后重试');
        this.meals = [];
        this.total = 0;
        this.pages = 0;
      } finally {
        this.loading = false;
      }
    },
    
    // 获取套餐类型名称
    getTypeName(type) {
      switch(type) {
        case 'breakfast': return '早餐';
        case 'lunch': return '午餐';
        case 'dinner': return '晚餐';
        default: return '';
      }
    },
    
    // 订购套餐
    async orderMeal(mealId, date) {
  // 检查是否已截止订购
  if (this.isOrderClosed) {
    ElMessage.warning('订餐已截止，请选择其他日期');
    return;
  }
  
  try {
    // 显示加载状态
    this.loadingOrder = true;
    
    // 先查询套餐详情，确认库存等信息
    const mealDetail = await request.get(`/user/meal/${mealId}`);
    
    // 检查库存状态
    if (mealDetail.stock <= 0) {
      ElMessage.warning('该套餐已售罄');
      // 刷新当前页面的套餐列表，确保数据同步
      this.loadMeals();
      return;
    }
    
    // 检查所选日期是否与套餐可用日期匹配
    if (mealDetail.date !== date) {
      ElMessage.warning('该套餐在所选日期不可用，请重新选择');
      return;
    }
    
    // 将选择的套餐信息存入sessionStorage
    sessionStorage.setItem('selectedMealId', mealId);
    sessionStorage.setItem('selectedDate', date);
    sessionStorage.setItem('selectedMealType', this.currentType);
    // 存储套餐基本信息，减少后续页面的请求
    sessionStorage.setItem('selectedMealInfo', JSON.stringify({
      name: mealDetail.name,
      price: mealDetail.price,
      imageUrl: mealDetail.imageUrl
    }));
    
    // 跳转到套餐详情页面
    this.$router.push({ name: 'UserHomeMealDetail', params: { id: mealId } });
    
  } catch (error) {
    console.error('获取套餐详情失败:', error);
    // 根据错误类型显示不同提示
    if (error.response && error.response.status === 404) {
      ElMessage.error('未找到该套餐信息');
    } else {
      ElMessage.error('操作失败，请稍后重试');
    }
  } finally {
    // 无论成功失败，都关闭加载状态
    this.loadingOrder = false;
  }
}

  }
}
</script>

<style>
/* 日期选择区域 */
.date-selector {
  background-color: #ffffff;
  padding: 15px;
  border-radius: 10px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.date-selector h3 {
  font-size: 16px;
  color: #606266;
  margin-top: 0;
  margin-bottom: 10px;
}

/* 订餐截止时间提示 */
.deadline-notice {
  background-color: #fff8e6;
  border-left: 4px solid #ff9800;
  padding: 10px 15px;
  margin-bottom: 15px;
  border-radius: 4px;
  font-size: 14px;
  color: #e6a23c;
}

.deadline-countdown {
  font-weight: bold;
  color: #f56c6c;
}

.closed-notice {
  background-color: #fee;
  border-left: 4px solid #f56c6c;
  padding: 10px 15px;
  margin-bottom: 15px;
  border-radius: 4px;
  font-size: 14px;
  color: #f56c6c;
  font-weight: bold;
}

.date-picker {
  display: flex;
  overflow-x: auto;
  padding-bottom: 10px;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}

.date-picker::-webkit-scrollbar { 
  display: none;
}

.date-item {
  flex: 0 0 auto;
  width: 70px;
  height: 80px;
  border-radius: 8px;
  margin-right: 10px;
  background-color: #f5f7fa;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 1px solid #e0e0e0;
  position: relative;
}

.date-item.active {
  background-color: #409EFF;
  color: white;
  border-color: #409EFF;
  box-shadow: 0 2px 10px rgba(64, 158, 255, 0.3);
}

.date-item.closed {
  opacity: 0.6;
  background-color: #f5f5f5;
  cursor: not-allowed;
}

.date-item .closed-tag {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  background-color: #f56c6c;
  color: white;
  font-size: 10px;
  padding: 2px 0;
  text-align: center;
  border-radius: 8px 8px 0 0;
}

.date-item .weekday {
  font-size: 14px;
  margin-bottom: 5px;
}

.date-item .day {
  font-size: 22px;
  font-weight: bold;
}

.date-item .month {
  font-size: 12px;
  margin-top: 2px;
}

/* 套餐分类标签 */
.meal-tabs {
  display: flex;
  background-color: #ffffff;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.meal-tab {
  flex: 1;
  text-align: center;
  padding: 12px 0;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.3s ease;
  border-bottom: 2px solid transparent;
}

.meal-tab.active {
  color: #409EFF;
  border-color: #409EFF;
  font-weight: bold;
}

/* 套餐卡片容器 */
.meal-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); /* 自动适应屏幕，最小宽度280px */
  gap: 15px; /* 缩小间距，避免图片孤立感 */
  padding: 0 5px; /* 边缘留白，避免贴边 */
}

.meal-card {
  background-color: #ffffff;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

.meal-card .image-placeholder {
  width: 100%;
  height: 160px; /* 适当降低高度，避免图片过大 */
  object-fit: cover; /* 保持图片比例，裁剪多余部分 */
  background-color: #f5f5f5; /* 浅灰色背景，提升未加载时的美观度 */
  display: flex;
  justify-content: center;
  align-items: center;
  color: #999;
  font-size: 16px;
}

.meal-card .image-placeholder:not(img) {
  font-size: 14px;
  padding: 10px;
  text-align: center;
  line-height: 1.5;
}

.meal-card .content {
  padding: 15px;
}

.meal-card h3 {
  font-size: 20px;
  color: #303133;
  margin-top: 0;
  margin-bottom: 10px;
}

.meal-card .tag {
  display: inline-block;
  background-color: #ecf5ff;
  color: #409EFF;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
  margin-bottom: 10px;
  margin-right: 5px;
}

.meal-card .tag.stock-tag {
  background-color: #f0f9eb;
  color: #67c23a;
}

.tags-container {
  margin-bottom: 10px;
}

.meal-card .description {
  font-size: 14px;
  color: #606266;
  margin-bottom: 15px;
  line-height: 1.5;
}

.meal-card .price-buy {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.meal-card .price {
  font-size: 24px;
  color: #ff4949;
  font-weight: bold;
}

.meal-card .buy-button {
  background-color: #409EFF;
  color: #ffffff;
  border: none;
  padding: 10px 20px;
  border-radius: 20px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.meal-card .buy-button:hover {
  background-color: #66b1ff;
}

.meal-card .buy-button:disabled {
  background-color: #c0c4cc;
  cursor: not-allowed;
}

/* 无套餐提示 */
.no-meal {
  background-color: #ffffff;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
  padding: 40px 20px;
  text-align: center;
  color: #909399;
}

.no-meal .icon {
  font-size: 60px;
  margin-bottom: 20px;
  color: #dcdfe6;
}

.no-meal .text {
  font-size: 16px;
}

.icon-empty::before { content: '🍽️'; }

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
</style>
