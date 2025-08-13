<template>
  <div class="dashboard-container">
    <h1>仪表盘</h1>
    
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-overlay">
      <div class="loading-spinner">加载中...</div>
    </div>
    
    <!-- 订餐截止提醒 -->
    <div class="alert-card">
      <div class="icon">📢</div>
      <div class="content">
        <div class="title">次日餐食订餐截止提醒</div>
        <div class="description">今日订餐将于晚上 20:00 自动截止，距离截止还剩 {{ countdownTime }}</div>
      </div>
    </div>
    
    <!-- 快速概览卡片 -->
    <div class="dashboard-cards">
      <div class="dashboard-card">
        <div class="icon" :style="{ color: '#409EFF' }">🍽️</div>
        <div class="number">{{ businessData.todayMealOrderCount || 0 }}</div>
        <div class="title">今日订单总数</div>
      </div>
      <div class="dashboard-card">
        <div class="icon" :style="{ color: '#67C23A' }">👥</div>
        <div class="number">{{ formatNumber(businessData.usersNumber || 0) }}</div>
        <div class="title">注册用户数</div>
      </div>
      <div class="dashboard-card">
        <div class="icon" :style="{ color: '#E6A23C' }">💰</div>
        <div class="number">¥{{ formatNumber(businessData.todayTurnover || 0) }}</div>
        <div class="title">今日营业额</div>
      </div>
      <div class="dashboard-card">
        <div class="icon" :style="{ color: '#F56C6C' }">📊</div>
        <div class="number">{{ (businessData.orderSatisfactionForWeek || 0)}}%</div>
        <div class="title">订餐满意度</div>
      </div>
    </div>

    <!-- 每日订单统计 -->
    <div class="card">
      <h3>
        每日订单统计
        <button class="refresh-btn" @click="refreshOrderStats">
          <span style="margin-right: 5px;">🔄</span> 刷新数据
        </button>
      </h3>
      
      <div class="date-selector">
        <label for="stats-date">选择日期：</label>
        <input type="date" id="stats-date" v-model="selectedDate">
        <button @click="loadStatsByDate">查询</button>
      </div>
      
      <table class="statistics-table">
        <thead>
          <tr>
            <th>餐型</th>
            <th>支付订单数</th>
            <th>已取餐数</th>
            <th>未取餐数</th>
            <th>取餐率</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(mealType, index) in orderStats" :key="index">
            <td class="meal-type-cell">{{ getMealTypeName(mealType.mealType) }}</td>
            <td>{{ mealType.paiedOrderNumber || 0 }}</td>
            <td>{{ mealType.pickedOrderNumber || 0 }}</td>
            <td>{{ mealType.unpickOrderNumber || 0 }}</td>
            <td>{{ mealType.pickPercentage || '0%' }}</td>
          </tr>
          <tr class="total-row" v-if="orderStats.length > 0">
            <td>总计</td>
            <td>{{ calculateTotal('paiedOrderNumber') }}</td>
            <td>{{ calculateTotal('pickedOrderNumber') }}</td>
            <td>{{ calculateTotal('unpickOrderNumber') }}</td>
            <td>{{ calculateOverallPickRate() }}</td>
          </tr>
        </tbody>
      </table>
      
      <div class="chart-container">
        <div ref="orderChart" class="chart" style="width: 100%; height: 100%;"></div>
      </div>
    </div>

    <!-- 热门套餐排行 -->
    <div class="card">
      <h3>热门套餐排行</h3>
      <table class="statistics-table">
        <thead>
          <tr>
            <th>排名</th>
            <th>套餐名称</th>
            <th>餐型</th>
            <th>订购次数</th>
            <th>累计金额</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(pkg, index) in popularPackages" :key="pkg.mealId || index">
            <td>{{ pkg.rank || index + 1 }}</td>
            <td>{{ pkg.mealName }}</td>
            <td>{{ getMealTypeName(pkg.mealType) }}</td>
            <td>{{ pkg.orderCount || 0 }}</td>
            <td>¥{{ formatNumber(pkg.totalAmount || 0) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
import request from '@/utils/request'; 
import { ElMessage } from 'element-plus';
import * as echarts from 'echarts';

export default {
  name: 'Dashboard',
  data() {
    return {
      selectedDate: '',
      countdownTime: '6小时35分钟',
      countdownInterval: null,
      loading: true,
      
      // 今日运营数据
      businessData: {
        todayMealOrderCount: 0,
        usersNumber: 0,
        todayTurnover: 0,
        orderSatisfactionForWeek: 0
      },
      
      // 订单统计数据
      orderStats: [],
      
      // 热门套餐数据
      popularPackages: [],

      orderChart: null  // 图表实例
    }
  },
  mounted() {
    // 设置今天的日期作为默认值
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    this.selectedDate = `${year}-${month}-${day}`;
    
    // 初始化倒计时
    this.initCountdown();
    
    // 加载所有数据
    this.loadAllData();

     this.$nextTick(() => {
    this.initOrderChart();  // 添加这行
  });
  },
  methods: {
    // 加载所有数据
    async loadAllData() {
      this.loading = true;
      try {
        // 并行加载多个接口数据
        const [businessDataRes, orderStatsRes, popularPackagesRes] = await Promise.all([
          this.fetchBusinessData(),
          this.fetchOrderStats(this.selectedDate),
          this.fetchPopularPackages()
        ]);
        
        this.businessData = businessDataRes;
        this.orderStats = orderStatsRes;
        this.popularPackages = popularPackagesRes;
      } catch (error) {
        console.error('数据加载失败:', error);
        ElMessage.error('数据加载失败，请稍后重试');
      } finally {
        this.loading = false;
      }
    },
    
    // 刷新订单统计数据
    async refreshOrderStats() {
      this.loading = true;
      try {
        const data = await this.fetchOrderStats(this.selectedDate);
        this.orderStats = data;
        this.updateOrderChart();
        ElMessage.success('订单统计数据已更新！');
      } catch (error) {
        console.error('刷新订单统计失败:', error);
        ElMessage.error('刷新失败，请稍后重试');
      } finally {
        this.loading = false;
      }
    },
    
    // 按日期加载统计数据
    async loadStatsByDate() {
      if (!this.selectedDate) {
        ElMessage.warning('请选择日期');
        return;
      }
      
      this.loading = true;
      try {
        const data = await this.fetchOrderStats(this.selectedDate);
        this.orderStats = data;
        this.updateOrderChart();  // 添加这行
        ElMessage.success(`${this.selectedDate} 的订单统计数据已加载！`);
      } catch (error) {
        console.error('加载日期数据失败:', error);
        ElMessage.error('加载失败，请稍后重试');
      } finally {
        this.loading = false;
      }
    },
    
    // 初始化倒计时
    initCountdown() {
      // 获取今天20:00的时间
      const now = new Date();
      const deadline = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        20, 0, 0
      );
      
      // 如果已经超过今天的截止时间，不显示倒计时
      if (now > deadline) {
        this.countdownTime = "已截止";
        return;
      }
      
      // 更新倒计时
      const updateCountdown = () => {
        const now = new Date();
        const diff = deadline - now;
        
        if (diff <= 0) {
          this.countdownTime = "已截止";
          return;
        }
        
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        
        this.countdownTime = `${hours}小时${minutes}分钟`;
      }
      
      // 立即更新一次
      updateCountdown();
      
      // 每分钟更新一次
      this.countdownInterval = setInterval(updateCountdown, 60000);
    },
    
    // 获取今日运营数据
    async fetchBusinessData() {
      try {
        const response = await request.get('/admin/workspace/businessData');
        return response || {};
      } catch (error) {
        console.error('获取运营数据失败:', error);
        throw error;
      }
    },
    
    // 获取订单统计数据
    async fetchOrderStats(date) {
      try {
        const response = await request.get('/admin/workspace/overviewOrders', {
          params: { date }
        });
        return response || [];
      } catch (error) {
        console.error('获取订单统计数据失败:', error);
        throw error;
      }
    },
    
    // 获取热门套餐排行
    async fetchPopularPackages() {
      try {
        const response = await request.get('/admin/workspace/hot-meals');
        return response || [];
      } catch (error) {
        console.error('获取热门套餐失败:', error);
        throw error;
      }
    },
    
    // 格式化数字（千位分隔符）
    formatNumber(num) {
      if (typeof num !== 'number') return '0';
      
      // 处理小数
      if (num % 1 !== 0) {
        return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      }
      
      // 处理整数
      return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    },
    
    // 将餐型数字转换为名称
    getMealTypeName(type) {
      switch (type) {
        case 0: return '早餐';
        case 1: return '午餐';
        case 2: return '晚餐';
        default: return '未知';
      }
    },
    
    // 计算总计
    calculateTotal(field) {
      return this.orderStats.reduce((sum, item) => sum + (item[field] || 0), 0);
    },
    
    // 计算整体取餐率
    calculateOverallPickRate() {
      const totalPaied = this.calculateTotal('paiedOrderNumber');
      const totalPicked = this.calculateTotal('pickedOrderNumber');
      
      if (totalPaied === 0) return '0%';
      
      const rate = (totalPicked / totalPaied) * 100;
      return `${rate.toFixed(1)}%`;
    },
    initOrderChart() {
  // 初始化图表实例
  this.orderChart = echarts.init(this.$refs.orderChart);
  
  // 准备图表数据
  const mealTypes = this.orderStats.map(item => this.getMealTypeName(item.mealType));
  const paidOrders = this.orderStats.map(item => item.paiedOrderNumber || 0);
  const pickedOrders = this.orderStats.map(item => item.pickedOrderNumber || 0);
  
  // 配置图表选项
  const option = {
    title: {
      text: '订单统计对比',
      left: 'center'
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    legend: {
      data: ['已支付订单', '已取餐订单'],
      bottom: 10
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      top: '15%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: mealTypes
    },
    yAxis: {
      type: 'value',
      name: '订单数量'
    },
    series: [
      {
        name: '已支付订单',
        type: 'bar',
        data: paidOrders,
        itemStyle: {
          color: '#409EFF'
        }
      },
      {
        name: '已取餐订单',
        type: 'bar',
        data: pickedOrders,
        itemStyle: {
          color: '#67C23A'
        }
      }
    ]
  };
  
  // 设置图表选项
  this.orderChart.setOption(option);
  
  // 监听窗口大小变化，调整图表尺寸
  window.addEventListener('resize', this.handleChartResize);
},

// 处理图表尺寸调整
handleChartResize() {
  if (this.orderChart) {
    this.orderChart.resize();
  }
},

// 更新图表数据
updateOrderChart() {
  if (!this.orderChart) {
    this.initOrderChart();
    return;
  }
  
  // 更新图表数据
  const mealTypes = this.orderStats.map(item => this.getMealTypeName(item.mealType));
  const paidOrders = this.orderStats.map(item => item.paiedOrderNumber || 0);
  const pickedOrders = this.orderStats.map(item => item.pickedOrderNumber || 0);
  
  this.orderChart.setOption({
    xAxis: {
      data: mealTypes
    },
    series: [
      {
        data: paidOrders
      },
      {
        data: pickedOrders
      }
    ]
  });
}
  },
  beforeDestroy() {
  // 清理倒计时定时器
  if (this.countdownInterval) {
    clearInterval(this.countdownInterval);
  }
  
  // 清理ECharts图表实例
  if (this.orderChart) {
    // 销毁图表实例，释放资源
    this.orderChart.dispose();
    // 移除窗口大小变化的监听事件
    window.removeEventListener('resize', this.handleChartResize);
  }
}
}
</script>

<style scoped>
/* 仪表盘内容样式 */
.dashboard-container {
  width: 100%;
  min-height: 100%; /* 至少占满主内容区域高度 */
  box-sizing: border-box; /* 避免padding挤压内容 */
  overflow-x: hidden; /* 防止子元素撑出 */
  padding: 20px;
}

h1 {
  margin-top: 0;
  color: var(--text-color);
}

/* 加载状态样式 */
.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.loading-spinner {
  font-size: 18px;
  color: #409EFF;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 订餐截止提醒 */
.alert-card {
  background-color: #fffbe6;
  border-left: 4px solid #faad14;
  padding: 15px;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  border-radius: 4px;
}

.alert-card .icon {
  font-size: 24px;
  margin-right: 15px;
}

.alert-card .title {
  font-weight: bold;
  margin-bottom: 5px;
}

/* 快速概览卡片样式 */
.dashboard-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 30px;
}

.dashboard-card {
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  padding: 20px;
  text-align: center;
}

.dashboard-card .icon {
  font-size: 36px;
  margin-bottom: 10px;
}

.dashboard-card .number {
  font-size: 28px;
  font-weight: bold;
  margin-bottom: 5px;
  color: var(--primary-color);
}

.dashboard-card .title {
  color: #606266;
  font-size: 14px;
}

/* 卡片容器样式 */
.card {
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  padding: 25px;
  margin-bottom: 30px;
}

.card h3 {
  color: var(--text-color);
  font-size: 20px;
  margin-top: 0;
  margin-bottom: 20px;
  border-bottom: 1px solid #ebeef5;
  padding-bottom: 15px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card h3 .refresh-btn {
  font-size: 14px;
  color: var(--primary-color);
  cursor: pointer;
  background: none;
  border: none;
  display: flex;
  align-items: center;
}

.card h3 .refresh-btn:hover {
  text-decoration: underline;
}

/* 日期选择器 */
.date-selector {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  gap: 10px;
}

.date-selector label {
  color: #606266;
}

.date-selector input[type="date"] {
  padding: 8px 12px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
}

.date-selector button {
  padding: 8px 15px;
  background-color: var(--primary-color);
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.date-selector button:hover {
  background-color: #66b1ff;
}

/* 订单统计表格 */
.statistics-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 20px;
  font-size: 14px;
}

.statistics-table th, 
.statistics-table td {
  border: 1px solid #ebeef5;
  padding: 12px;
  text-align: center;
}

.statistics-table th {
  background-color: #f5f7fa;
  color: #606266;
  font-weight: 600;
}

.statistics-table tr:hover {
  background-color: #f5f7fa;
}

.meal-type-cell {
  font-weight: 600;
}

.total-row {
  background-color: #ecf5ff;
  font-weight: 600;
}

/* 图表容器样式 */
.chart-container {
  width: 100%;
  height: 300px;
  background-color: #f9f9f9;
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: 4px;
  color: #909399;
  margin-top: 20px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .dashboard-cards {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 480px) {
  .dashboard-cards {
    grid-template-columns: 1fr;
  }
}
</style>
