<template>
  <div class="financial-management-container">
    <h1>财务管理</h1>

    <!-- 充值记录卡片 -->
    <div class="card">
      <h3>充值记录</h3>
      <!-- 搜索和筛选区域 -->
      <div class="search-filter-controls">
        <input 
          type="text" 
          placeholder="请输入交易ID或用户名"
          v-model="rechargeSearchParams.keyword"
          @keyup.enter="searchRechargeRecords"
        >
        <input 
          type="date" 
          v-model="rechargeSearchParams.date"
        >
        <button class="el-button el-button--primary" @click="searchRechargeRecords" :disabled="loading">
          <span v-if="!loading">搜索</span>
          <span v-if="loading">搜索中...</span>
        </button>
        <button class="el-button" @click="resetRechargeSearch" :disabled="loading">重置</button>
      </div>

      <!-- 充值记录表格 -->
      <table class="el-table" v-if="!loading || rechargeRecords.length > 0">
        <thead>
          <tr>
            <th>交易ID</th>
            <th>用户昵称</th>
            <th>充值金额</th>
            <th>充值时间</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in rechargeRecords" :key="record.transactionId">
            <td>{{ record.transactionId }}</td>
            <td>{{ record.userName }}</td>
            <td>{{ formatAmount(record.amount) }}</td>
            <td>{{ formatDateTime(record.rechargeTime) }}</td>
            <td>
              <span class="el-tag" :class="getStatusClass(record.status)">
                {{ getStatusText(record.status) }}
              </span>
            </td>
          </tr>
          <tr v-if="rechargeRecords.length === 0 && !loading">
            <td colspan="5" style="text-align: center; padding: 20px;">
              暂无充值记录
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 加载状态 -->
      <div class="loading-state" v-if="loading">
        <div class="spinner"></div>
        <p>加载中...</p>
      </div>

      <!-- 分页组件 -->
      <div class="pagination" v-if="total > 0 && !loading">
        <a href="#" class="page-item" @click.prevent="changePage(rechargePage - 1)" :class="{ disabled: rechargePage === 1 }">上一页</a>
        <a 
          href="#" 
          class="page-item" 
          :class="{ active: rechargePage === page }"
          @click.prevent="changePage(page)"
          v-for="page in totalPages" 
          :key="page"
        >
          {{ page }}
        </a>
        <a href="#" class="page-item" @click.prevent="changePage(rechargePage + 1)" :class="{ disabled: rechargePage === totalPages }">下一页</a>
      </div>
    </div>
  </div>
</template>

<script>
import request from '@/utils/request';
import { ElMessage } from 'element-plus';

export default {
  name: 'AdminFinancialManagement',
  data() {
    return {
      // 搜索参数
      rechargeSearchParams: {
        keyword: '',
        date: ''
      },
      // 分页参数
      rechargePage: 1,
      pageSize: 10,
      
      // 数据存储
      rechargeRecords: [],
      total: 0,
      totalPages: 0,
      
      // 状态控制
      loading: false,
      
      // 状态映射表 - 0:成功 1:失败 2:处理中
      statusMap: {
        0: { text: '成功', class: 'el-tag--success' },
        1: { text: '失败', class: 'el-tag--danger' },
        2: { text: '处理中', class: 'el-tag--warning' }
      }
    }
  },
  created() {
    // 设置默认日期为当天
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    this.rechargeSearchParams.date = `${year}-${month}-${day}`;

    // 组件初始化时加载第一页数据
    this.fetchRechargeRecords();
  },
  methods: {
    /**
     * 格式化金额显示为两位小数
     */
    formatAmount(amount) {
      // 处理可能的字符串类型金额
      return parseFloat(amount).toFixed(2);
    },
    
    /**
     * 格式化日期时间显示
     */
    formatDateTime(dateTime) {
      if (!dateTime) return '';
      // 如果后端返回的是毫秒时间戳，转换为日期对象
      if (!isNaN(dateTime)) {
        dateTime = parseInt(dateTime);
        return new Date(dateTime).toLocaleString();
      }
      // 如果是ISO格式字符串，处理为本地时间格式
      return new Date(dateTime).toLocaleString();
    },
    
    /**
     * 根据状态码获取状态文本
     */
    getStatusText(status) {
      return this.statusMap[status]?.text || `未知(${status})`;
    },
    
    /**
     * 根据状态码获取状态标签样式类
     */
    getStatusClass(status) {
      return this.statusMap[status]?.class || 'el-tag--info';
    },
    
    /**
     * 从后端获取充值记录
     */
    async fetchRechargeRecords() {
      try {
        this.loading = true;
        
        // 构建请求参数
        const params = {
          pageNo: this.rechargePage,
          pageSize: this.pageSize,
          transactionIdOrUsername: this.rechargeSearchParams.keyword || undefined,
          date: this.rechargeSearchParams.date || undefined
        };
        
        // 调用后端API
        const response = await request.get('/admin/finance/page', { params });
        
        // 处理响应数据
        if (response) {
          this.rechargeRecords = response.list || [];
          this.total = response.total || 0;
          this.totalPages = response.pages || 0;
        } else {
          ElMessage.warning('获取充值记录失败');
          this.rechargeRecords = [];
          this.total = 0;
          this.totalPages = 0;
        }
      } catch (error) {
        console.error('获取充值记录异常:', error);
        ElMessage.error('网络错误，获取充值记录失败');
        this.rechargeRecords = [];
        this.total = 0;
        this.totalPages = 0;
      } finally {
        this.loading = false;
      }
    },
    
    /**
     * 搜索充值记录
     */
    searchRechargeRecords() {
      // 重置到第一页再搜索
      this.rechargePage = 1;
      this.fetchRechargeRecords();
    },
    
    /**
     * 重置搜索条件
     */
    resetRechargeSearch() {
      this.rechargeSearchParams = {
        keyword: '',
        date: ''
      };
      this.rechargePage = 1;
      this.fetchRechargeRecords();
    },
    
    /**
     * 切换分页
     */
    changePage(page) {
      // 防止重复点击和越界
      if (page < 1 || page > this.totalPages || this.loading || page === this.rechargePage) {
        return;
      }
      this.rechargePage = page;
      this.fetchRechargeRecords();
    }
  }
}
</script>

<style scoped>
/* 页面容器样式 */
.financial-management-container {
  width: 100%;
  min-height: 100%;
  box-sizing: border-box;
  margin-top: -35px;
  padding: 20px;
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
  color: #303133;
  font-size: 20px;
  margin-top: 0;
  margin-bottom: 20px;
  border-bottom: 1px solid #ebeef5;
  padding-bottom: 15px;
}

/* 搜索和筛选区域 */
.search-filter-controls {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
  align-items: center;
  flex-wrap: wrap;
}

.search-filter-controls input[type="text"],
.search-filter-controls input[type="date"] {
  flex: 1;
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 16px;
  outline: none;
  transition: border-color 0.2s;
  min-width: 150px;
}

.search-filter-controls input:focus {
  border-color: #409EFF;
}

/* 按钮样式 */
.el-button {
  padding: 10px 20px;
  font-size: 16px;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s, border-color 0.2s, color 0.2s;
  border: 1px solid #dcdfe6;
  background-color: #ffffff;
  color: #606266;
}

.el-button:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.el-button--primary {
  background-color: #409EFF;
  color: #ffffff;
  border-color: #409EFF;
}

.el-button:hover:not(:disabled) {
  color: #409EFF;
  border-color: #c6e2ff;
  background-color: #ecf5ff;
}

.el-button--primary:hover:not(:disabled) {
  background-color: #66b1ff;
  border-color: #66b1ff;
  color: #ffffff;
}

/* 表格样式 */
.el-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  color: #606266;
}

.el-table th,
.el-table td {
  padding: 12px 0;
  border-bottom: 1px solid #ebeef5;
  text-align: left;
  padding-left: 15px;
}

.el-table th {
  color: #909399;
  font-weight: bold;
  background-color: #f5f7fa;
}

.el-table tbody tr:hover {
  background-color: #f5f7fa;
}

/* 状态标签样式 */
.el-tag {
  display: inline-block;
  padding: 0 10px;
  height: 32px;
  line-height: 30px;
  font-size: 12px;
  color: #fff;
  border-radius: 4px;
  box-sizing: border-box;
  white-space: nowrap;
}

.el-tag--success {
  background-color: #67c23a;
}

.el-tag--danger {
  background-color: #f56c6c;
}

.el-tag--warning {
  background-color: #e6a23c;
}

.el-tag--info {
  background-color: #909399;
}

/* 分页样式 */
.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

.pagination .page-item {
  padding: 8px 12px;
  margin-left: 5px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
  text-decoration: none;
  color: #606266;
}

.pagination .page-item:hover:not(.disabled),
.pagination .page-item.active {
  background-color: #409EFF;
  color: #ffffff;
  border-color: #409EFF;
}

.pagination .page-item.disabled {
  color: #c0c4cc;
  cursor: not-allowed;
  background-color: #f5f5f5;
}

/* 加载状态样式 */
.loading-state {
  text-align: center;
  padding: 40px 0;
}

.spinner {
  width: 40px;
  height: 40px;
  margin: 0 auto;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #409EFF;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 响应式适配 */
@media (max-width: 768px) {
  .search-filter-controls {
    flex-direction: column;
    align-items: stretch;
  }

  .search-filter-controls input[type="text"],
  .search-filter-controls input[type="date"] {
    width: 100%;
    min-width: unset;
  }
  
  /* 表格响应式调整 */
  .el-table th,
  .el-table td {
    padding: 8px 5px;
    font-size: 12px;
  }
}
</style>
    