<template>
  <div class="order-management-container">
    <h1>订单管理</h1>

    <!-- 扫码取餐区域 -->
    <div class="card scan-pickup-card">
      <h3>扫码取餐</h3>
      <div class="scan-actions">
        <button class="el-button el-button--primary" @click="activateScanner">
          <span style="margin-right: 5px;">📷</span> 扫描取餐码
        </button>
        <div class="manual-input">
          <input 
            type="text" 
            v-model="pickupCode" 
            placeholder="输入订单号"
          >
          <button class="el-button" @click="verifyPickupCode">确认</button>
        </div>
      </div>
      <div v-if="scannerResult" id="scanner-result">{{ scannerResult }}</div>
    </div>

    <!-- 二维码扫描弹窗 -->
    <div class="dialog-overlay" v-if="isScannerOpen">
      <div class="dialog scanner-dialog">
        <h3>扫描取餐码</h3>
        <div class="scanner-container">
          <!-- 视频容器 -->
          <div class="video-wrapper">
            <video id="scanner-video" autoplay playsinline></video>
            <!-- 扫描框 -->
            <div class="scan-frame"></div>
          </div>
          <p class="scanner-hint">请将二维码对准扫描框</p>
        </div>
        <div class="dialog-footer">
          <button class="el-button" @click="closeScanner">关闭扫描</button>
        </div>
      </div>
    </div>

    <!-- 订单列表卡片 -->
    <div class="card">
      <h3>订单列表</h3>
      <!-- 搜索和筛选区域 -->
      <div class="search-filter-controls">
        <input 
          type="text" 
          v-model="searchText" 
          placeholder="请输入订单id或用户昵称"
        >
        <select v-model="selectedStatus">
          <option value="">所有状态</option>
          <option value="1">待支付</option>
          <option value="2">已支付</option>
          <option value="3">待取餐</option>
          <option value="4">已完成</option>
          <option value="5">已取消</option>
        </select>
        <button class="el-button el-button--primary" @click="searchOrders">搜索</button>
        <button class="el-button" @click="resetSearch">重置</button>
      </div>

      <!-- 订单表格 -->
      <table class="el-table">
        <thead>
          <tr>
            <th>订单号</th>
            <th>用户昵称</th>
            <th>套餐名称</th>
            <th>金额</th>
            <th>支付状态</th>
            <th>取餐状态</th>
            <th>下单时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in filteredOrders" :key="order.id">
            <td>{{ order.orderNumber }}</td>
            <td>{{ order.userName }}</td>
            <td>{{ order.mealName }}</td>
            <td>{{ order.amount.toFixed(2) }}</td>
            <td>
              <span 
                class="el-tag" 
                :class="getPaymentStatusClass(order.payStatus)"
              >
                {{ getPaymentStatusText(order.payStatus) }}
              </span>
            </td>
            <td>
              <span 
                class="el-tag" 
                :class="getPickupStatusClass(order.pickStatus)"
              >
                {{ getPickupStatusText(order.pickStatus) }}
              </span>
            </td>
            <td>{{ order.createTime }}</td>
            <td>
              <a href="#" class="el-link" @click.prevent="viewOrderDetail(order.id)">详情</a>
              <template v-if="order.payStatus === 2 && order.pickStatus === 0">
                <a href="#" class="el-link" @click.prevent="confirmPickup(order)">确认取餐</a>
              </template>
              <template v-if="order.payStatus === 1 && order.pickStatus !== 1">
                <a href="#" class="el-link" style="color: #f56c6c;" @click.prevent="openCancelDialog(order)">取消订单</a>
              </template>
            </td>
          </tr>
          <tr v-if="filteredOrders.length === 0 && !loadingOrders">
            <td colspan="8" style="text-align: center;">暂无订单数据</td>
          </tr>
          <tr v-if="loadingOrders">
            <td colspan="8" style="text-align: center;">加载中...</td>
          </tr>
        </tbody>
      </table>

      <!-- 分页组件 -->
      <div class="pagination">
        <a href="#" class="page-item" @click.prevent="changePage(currentPage - 1)" :class="{ disabled: currentPage === 1 }">上一页</a>
        <a 
          href="#" 
          class="page-item" 
          v-for="page in totalPages" 
          :key="page"
          :class="{ active: currentPage === page }"
          @click.prevent="changePage(page)"
        >
          {{ page }}
        </a>
        <a href="#" class="page-item" @click.prevent="changePage(currentPage + 1)" :class="{ disabled: currentPage === totalPages }">下一页</a>
      </div>
    </div>

    <!-- 退款记录卡片 -->
    <div class="card refund-record-card">
      <h3>退款记录</h3>
      <table class="el-table">
        <thead>
          <tr>
            <th>订单号</th>
            <th>用户昵称</th>
            <th>退款金额</th>
            <th>退款原因</th>
            <th>退款方式</th>
            <th>处理时间</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="refund in refundRecords" :key="refund.id">
            <td>{{ refund.orderName }}</td>
            <td>{{ refund.userName }}</td>
            <td>{{ refund.refundAmount.toFixed(2) }}</td>
            <td>{{ refund.refundReason }}</td>
            <td>{{ refund.refundMethod }}</td>
            <td>{{ refund.refundTime }}</td>
            <td>
              <span class="el-tag el-tag--success">{{ getRefundStatusText(refund.refundStatus) }}</span>
            </td>
          </tr>
          <tr v-if="refundRecords.length === 0 && !loadingRefunds">
            <td colspan="7" style="text-align: center;">暂无退款记录</td>
          </tr>
          <tr v-if="loadingRefunds">
            <td colspan="7" style="text-align: center;">加载中...</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 确认取餐弹窗 -->
    <div class="dialog-overlay" v-if="showPickupDialog">
      <div class="dialog">
        <h3>确认订单已取餐</h3>
        <div class="dialog-content">
          <p><strong>订单号：</strong><span>{{ currentOrder.orderNumber }}</span></p>
          <p><strong>用户：</strong><span>{{ currentOrder.userName }}</span></p>
          <p><strong>套餐：</strong><span>{{ currentOrder.mealName }}</span></p>
        </div>
        <div class="dialog-footer">
          <button class="el-button el-button--primary" @click="confirmPickupSubmit">确认已取餐</button>
          <button class="el-button" @click="showPickupDialog = false">取消</button>
        </div>
      </div>
    </div>

    <!-- 取消订单弹窗 -->
    <div class="dialog-overlay" v-if="isCancelDialogVisible">
      <div class="dialog">
        <h3>取消订单</h3>
        <div class="dialog-content">
          <p><strong>订单号：</strong><span>{{ currentOrder.orderNumber }}</span></p>
          
          <div class="form-group">
            <label for="cancel-reason">取消原因：</label>
            <select 
              id="cancel-reason" 
              v-model="cancelReason"
              @change="toggleOtherReason"
            >
              <option value="customer_request">用户主动取消</option>
              <option value="out_of_stock">套餐已售罄</option>
              <option value="system_error">系统错误</option>
              <option value="other">其他原因</option>
            </select>
          </div>
          
          <div class="form-group" v-if="showOtherReason">
            <label for="other-reason">其他原因：</label>
            <textarea 
              id="other-reason" 
              rows="3"
              v-model="otherReason"
            ></textarea>
          </div>
          
          <div class="form-group">
            <label>退款处理：</label>
            <div class="refund-options">
              <label>
                <input 
                  type="radio" 
                  name="refund" 
                  value="full" 
                  v-model="refundType"
                  @change="togglePartialRefund"
                > 全额退款
              </label>
              <label>
                <input 
                  type="radio" 
                  name="refund" 
                  value="partial" 
                  v-model="refundType"
                  @change="togglePartialRefund"
                > 部分退款
              </label>
            </div>
          </div>
          
          <div class="partial-refund" v-if="showPartialRefund">
            <label for="refund-amount">退款金额：</label>
            <input 
              type="number" 
              id="refund-amount" 
              step="0.01" 
              v-model="refundAmount"
              :max="currentOrder.amount"
              :min="0.01"
              required
            >
            <span>订单总额：¥{{ currentOrder.amount.toFixed(2) }}</span>
          </div>
        </div>
        <div class="dialog-footer">
          <button class="el-button el-button--danger" @click="processCancelOrder">确认取消订单</button>
          <button class="el-button" @click="isCancelDialogVisible = false">返回</button>
        </div>
      </div>
    </div>
  </div>
  <!-- 订单详情弹窗 -->
<div class="dialog-overlay" v-if="showDetailDialog">
  <div class="dialog detail-dialog">
    <h3>订单详情</h3>
    <div class="dialog-content detail-content">
      <div class="detail-item">
        <label>订单ID：</label>
        <span>{{ currentDetail?.id || '--' }}</span>
      </div>
      <div class="detail-item">
        <label>订单号：</label>
        <span>{{ currentDetail?.orderNumber || '--' }}</span>
      </div>
      <div class="detail-item">
        <label>用户ID：</label>
        <span>{{ currentDetail?.userId || '--' }}</span>
      </div>
      <div class="detail-item">
        <label>用户昵称：</label>
        <span>{{ currentDetail?.userName || '--' }}</span>
      </div>
      <div class="detail-item">
        <label>套餐名称：</label>
        <span>{{ currentDetail?.mealName || '--' }}</span>
      </div>
      <div class="detail-item">
        <label>订单总金额：</label>
        <span>¥{{ (currentDetail?.totalAmount || 0).toFixed(2) }}</span>
      </div>
      <div class="detail-item">
        <label>实付金额：</label>
        <span>¥{{ (currentDetail?.actualAmount || 0).toFixed(2) }}</span>
      </div>
      <div class="detail-item">
        <label>取餐码二维码：</label>
        <span v-if="currentDetail?.qrCodeUrl">
          <img :src="currentDetail.qrCodeUrl" alt="取餐码二维码" class="qr-code-img">
        </span>
        <span v-else>--</span>
      </div>
      <div class="detail-item">
        <label>支付状态：</label>
        <span>{{ getPaymentStatusText(currentDetail?.payStatus) }}</span>
      </div>
      <div class="detail-item">
        <label>取餐状态：</label>
        <span>{{ getPickupStatusText(currentDetail?.pickupStatus) }}</span>
      </div>
      <div class="detail-item">
        <label>是否满意：</label>
        <span>
          {{ currentDetail?.isSatisfied !== undefined 
      ? (currentDetail.isSatisfied ? '是' : '否') 
      : '--' }}
        </span>
      </div>
    </div>
    <div class="dialog-footer">
      <button class="el-button" @click="showDetailDialog = false">关闭</button>
    </div>
  </div>
</div>
</template>

<script>
import request from '@/utils/request.js';
// 引入二维码解析库
import jsQR from 'jsqr';

export default {
  name: 'OrderManagement',
  data() {
    return {
      // 取餐码相关
      pickupCode: '',
      scannerResult: '',

      // 扫描相关状态
      isScannerOpen: false,
      videoElement: null,
      canvasElement: null,
      scanInterval: null,
      
      // 搜索条件（对应后端参数）
      searchText: '', // 对应idOrUsername
      selectedStatus: '', // 对应status（1-5）
      
      // 分页相关（对应后端pageNo/pageSize）
      currentPage: 1, // pageNo
      pageSize: 4,    // pageSize
      
      // 加载状态
      loadingOrders: false,
      loadingRefunds: false,
      
      // 弹窗控制
      showPickupDialog: false,
      isCancelDialogVisible: false,
      currentOrder: null,
      
      // 取消订单相关（对应后端参数）
      cancelReason: 'customer_request',
      otherReason: '',
      refundType: 'full',
      refundAmount: 0.01,
      showOtherReason: false,      // 控制"其他原因"文本框的显示
      showPartialRefund: false,    // 控制"部分退款"金额输入框的显示

      // 数据存储
      orders: [],         // 订单列表（后端返回的list）
      totalOrders: 0,     // 总记录数（后端total）
      totalPages: 0,      // 总页数（后端pages）
      refundRecords: [],   // 退款记录

      //订单详情
      showDetailDialog: false,
      currentDetail: null
    };
  },
  computed: {
    // 前端筛选后的订单（仅做本地分页，实际筛选由后端完成）
    filteredOrders() {
      return this.orders;
    }
  },
  created() {
    // 组件创建时加载数据
    this.fetchOrders();
    this.fetchRefundRecords();
  },
   beforeUnmount() {
    // 组件卸载时关闭扫描器
    this.closeScanner();
  },
  methods: {
    // 1. 订单分页查询（GET /admin/order/page）
    async fetchOrders() {
  console.log('===== 开始查询订单列表 =====');
  let pageNo = Number(this.currentPage);
  pageNo = isNaN(pageNo) || pageNo < 1 ? 1 : pageNo;

  let pageSize = Number(this.pageSize);
  pageSize = isNaN(pageSize) || pageSize < 1 ? 4 : pageSize;

  this.loadingOrders = true;
  try {
    const params = {
      pageNo,
      pageSize,
    };

    if (this.searchText) params.idOrUsername = this.searchText;
    if (this.selectedStatus) params.status = parseInt(this.selectedStatus, 10);

    const response = await request.get('/admin/order/page', { params });

    // 解析 data 字段
    const data = response || {};
    this.orders = data.list || [];
    this.totalOrders = data.total || 0;
    this.totalPages = data.pages || 0;

    console.log('订单列表加载成功:', this.orders);
  } catch (error) {
    console.error('订单查询失败:', error);
    this.orders = [];
    this.totalOrders = 0;
    this.totalPages = 0;
  } finally {
    this.loadingOrders = false;
  }
},
    
    // 2. 退款记录分页查询（GET /admin/order/refund/page）
    async fetchRefundRecords() {
      console.log('===== 开始查询退款记录 =====');
      this.loadingRefunds = true;
      try {
        // 严格按照文档传递必需参数
        const params = {
          pageNo: 1,      // 文档要求>=1，默认1
          pageSize: 10    // 文档要求>=1，默认20，这里用10
        };
        
        console.log('退款记录请求参数:', params);
        const response = await request.get('/admin/order/refund/page', { params });
        
        // 解析响应（增加null安全检查）
        this.refundRecords = response?.list || [];
        console.log('退款记录查询成功，数量:', this.refundRecords.length);
      } catch (error) {
        console.error('退款记录查询失败:', error);
        this.refundRecords = [];
      } finally {
        this.loadingRefunds = false;
      }
    },
    
    // 1. 启动扫描器
    async activateScanner() {
      // 打开扫描弹窗
      this.isScannerOpen = true;
      
      // 等待DOM更新后初始化视频
      this.$nextTick(async () => {
        try {
          // 获取视频元素
          this.videoElement = document.getElementById('scanner-video');
          
          // 请求摄像头权限
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' } // 使用后置摄像头
          });
          
          // 设置视频源
          this.videoElement.srcObject = stream;
          
          // 创建画布用于二维码解析
          this.canvasElement = document.createElement('canvas');
          
          // 开始扫描循环
          this.startScanLoop();
        } catch (error) {
          console.error('摄像头访问失败:', error);
          this.$alert('无法访问摄像头，请检查权限设置', '错误');
          this.closeScanner();
        }
      });
    },
    
    // 2. 开始扫描循环
    startScanLoop() {
      // 清除之前的扫描循环
      if (this.scanInterval) {
        clearInterval(this.scanInterval);
      }
      
      // 每100ms扫描一次
      this.scanInterval = setInterval(() => {
        this.detectQRCode();
      }, 100);
    },
    
    // 3. 检测并解析二维码
    detectQRCode() {
      if (!this.videoElement || !this.canvasElement) return;
      
      // 设置画布尺寸与视频一致
      this.canvasElement.width = this.videoElement.videoWidth;
      this.canvasElement.height = this.videoElement.videoHeight;
      
      // 在画布上绘制视频帧
      const ctx = this.canvasElement.getContext('2d');
      ctx.drawImage(
        this.videoElement, 
        0, 0, 
        this.canvasElement.width, 
        this.canvasElement.height
      );
      
      // 获取图像数据
      const imageData = ctx.getImageData(
        0, 0, 
        this.canvasElement.width, 
        this.canvasElement.height
      );
      
      // 解析二维码
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "dontInvert",
      });
      
      // 如果解析到二维码
      if (code) {
        this.handleQRCodeResult(code.data);
      }
    },
    
    // 4. 处理二维码解析结果
    handleQRCodeResult(result) {
      // 关闭扫描器
      this.closeScanner();
      
      // 显示解析结果
      this.scannerResult = `扫描成功，订单号: ${result}`;
      
      // 将解析到的订单号填入输入框
      this.pickupCode = result;
      
      // 自动验证取餐码
      setTimeout(() => {
        this.verifyPickupCode();
      }, 500);
    },
    
    // 5. 关闭扫描器
    closeScanner() {
      // 关闭弹窗
      this.isScannerOpen = false;
      
      // 清除扫描循环
      if (this.scanInterval) {
        clearInterval(this.scanInterval);
        this.scanInterval = null;
      }
      
      // 停止视频流
      if (this.videoElement && this.videoElement.srcObject) {
        this.videoElement.srcObject.getTracks().forEach(track => {
          track.stop();
        });
        this.videoElement.srcObject = null;
      }
      
      // 清除画布
      this.canvasElement = null;
    },

    // 3. 验证取餐码
    async verifyPickupCode() {
      if (!this.pickupCode) {
        this.$alert('请输入订单号', '提示');
        return;
      }
      
      console.log('===== 开始验证订单号 =====');
      try {
        console.log(`发送请求: PUT /admin/order/get/${this.pickupCode}`);
        const response = await request.put(`/admin/order/get/${this.pickupCode}`);
        
        // 验证成功后刷新订单列表并提示
        this.scannerResult = `订单号 ${this.pickupCode} 已确认取餐`;
        this.fetchOrders();  // 刷新订单列表
        this.$alert(`订单号 ${this.pickupCode} 取餐成功`, '成功');
        
      } catch (error) {
        console.error('订单号验证失败:', {
          orderNumber: this.pickupCode,
          message: error.message
        });
        this.$alert('无效的订单号或取餐失败，请重新输入', '提示');
      }
    },
    
    // 5. 取消订单（PUT /admin/order/cancel）
    async processCancelOrder() {
  if (!this.currentOrder?.id) { // 检查订单ID是否存在
    this.$alert('订单ID不存在，无法取消订单', '错误');
    return;
  }

  // 严格校验退款金额（文档要求>=0.01）
  const refundAmount = parseFloat(this.refundAmount);
  if (isNaN(refundAmount) || refundAmount < 0.01 || refundAmount > this.currentOrder.amount) {
    this.$alert(`退款金额必须在0.01到${this.currentOrder.amount.toFixed(2)}之间`, '提示');
    return;
  }

  try {
    const cancelData = {
      id: this.currentOrder.id, // 正确使用订单ID（整数）
      cancelReason: this.showOtherReason ? this.otherReason : this.cancelReason,
      refundAmount: refundAmount // 确保为数字类型
    };

    console.log('取消订单参数:', cancelData);
    await request.put('/admin/order/cancel', cancelData);
    
    // 刷新数据
    this.fetchOrders();
    this.fetchRefundRecords();
    this.$alert(`订单 ${this.currentOrder.orderNumber} 已成功取消`, '成功');
    this.isCancelDialogVisible = false;
  } catch (error) {
    console.error('取消订单失败:', error);
    this.$alert('取消订单失败，请稍后重试', '错误');
  }
},
    
    // 6. 查看订单详情（GET /admin/order/details/{id}）
    async viewOrderDetail(orderId) {
      console.log('===== 开始查询订单详情 =====');
      try {
        console.log(`发送请求: GET /admin/order/details/${orderId}`);
        
        const detail = await request.get(`/admin/order/details/${orderId}`);
        this.currentDetail = detail;
        this.showDetailDialog = true;
        }catch (error) {
        this.$alert('获取订单详情失败', '错误');
        }   
      },
    
    // 搜索订单（触发重新查询）
    searchOrders() {
      console.log('执行订单搜索:', {
        searchText: this.searchText,
        selectedStatus: this.selectedStatus
      });
      this.currentPage = 1; // 重置到第一页
      this.fetchOrders();
    },
    
    // 重置搜索条件
    resetSearch() {
      console.log('重置搜索条件');
      this.searchText = '';
      this.selectedStatus = '';
      this.currentPage = 1;
      this.fetchOrders();
    },
    
    // 切换页码
    changePage(page) {
      if (page < 1 || page > this.totalPages) return;
      console.log(`切换页码: ${this.currentPage} -> ${page}`);
      this.currentPage = page;
      this.fetchOrders();
    },
    
    // 支付状态映射（后端用整数0-2）
    getPaymentStatusText(status) {
      const statusMap = {
        0: '待支付',
        1: '已支付',
        2: '已退款',
      };
      return statusMap[status] || '未知';
    },
    
    getPaymentStatusClass(status) {
      const classMap = {
        0: 'el-tag--warning',
        1: 'el-tag--success',
        2: 'el-tag--info',
      };
      return classMap[status] || 'el-tag--info';
    },
    
    // 取餐状态映射（后端用0-2）
    getPickupStatusText(status) {
      const statusMap = {
        0: '待取餐',
        1: '已取餐',
        2: '已取消'
      };
      return statusMap[status] || '未知';
    },
    
    getPickupStatusClass(status) {
      const classMap = {
        0: 'el-tag--info',
        1: 'el-tag--success',
        2: 'el-tag--danger'
      };
      return classMap[status] || 'el-tag--info';
    },
    
    // 退款状态映射
    getRefundStatusText(status) {
      const statusMap = {
        0: '处理中',
        1: '已完成',
        2: '已拒绝'
      };
      return statusMap[status] || '未知';
    },
    
    // 弹窗控制辅助方法
    confirmPickup(order) {
      this.currentOrder = order;
      this.showPickupDialog = true;
    },
    
    openCancelDialog(order) {
      console.log('===== 打开取消订单弹窗 =====');
      if (!order?.id) {
      this.$alert('选中的订单缺少ID信息，无法操作', '提示');
      return;
      }
      console.log('当前订单数据:', order); // 确认订单数据是否正确
      this.currentOrder = order;
      this.cancelReason = 'customer_request';
      this.otherReason = '';
      this.refundType = 'full';
      this.refundAmount = order.amount;
      this.isCancelDialogVisible = true;
      console.log('弹窗状态已设置为:', this.isCancelDialogVisible); // 确认状态为true
    },
    
    toggleOtherReason() {
      this.showOtherReason = this.cancelReason === 'other';
    },
    
    togglePartialRefund() {
      this.showPartialRefund = this.refundType === 'partial';
      if (this.refundType === 'full' && this.currentOrder) {
        this.refundAmount = this.currentOrder.amount;
      }
    }
  }
};
</script>

<style scoped>
/* 页面特有样式 */
.order-management-container {
  width: 100%;
  box-sizing: border-box;
  margin-top: -35px;
}

/* 扫码取餐区域 */
.scan-pickup-card {
  background-color: #ecf5ff;
  border: 1px solid #d9ecff;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
}

.scan-pickup-card h3 {
  margin-top: 0;
  border-bottom: none;
  color: #409EFF;
}

.scan-actions {
  display: flex;
  gap: 20px;
  margin-bottom: 15px;
}

.manual-input {
  display: flex;
  align-items: center;
  margin-top: 15px;
  gap: 10px;
}

.manual-input input {
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 16px;
  width: 200px;
  outline: none;
}

.manual-input input:focus {
  border-color: #409EFF;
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
.search-filter-controls select {
  flex: 1;
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 16px;
  outline: none;
  transition: border-color 0.2s cubic-bezier(0.645, 0.045, 0.355, 1);
  min-width: 150px;
}

.search-filter-controls input:focus,
.search-filter-controls select:focus {
  border-color: #409EFF;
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
}

.el-table th {
  color: #909399;
  font-weight: bold;
  background-color: #f5f7fa;
}

.el-table tbody tr:hover {
  background-color: #f5f7fa;
}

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

.el-tag--info {
  background-color: #909399;
}
.el-tag--success {
  background-color: #67c23a;
}
.el-tag--warning {
  background-color: #e6a23c;
}
.el-tag--danger {
  background-color: #f56c6c;
}

.el-link {
  color: #409EFF;
  text-decoration: none;
  margin-right: 10px;
  cursor: pointer;
}

.el-link:hover {
  text-decoration: underline;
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
}

.pagination .page-item:hover,
.pagination .page-item.active {
  background-color: #409EFF;
  color: #ffffff;
  border-color: #409EFF;
}

/* 弹窗样式 */
.dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex; /* 默认改为flex，通过v-if控制显示/隐藏 */
  justify-content: center;
  align-items: center;
  z-index: 1000;
  opacity: 1; /* 增加过渡效果 */
  visibility: visible;
  transition: opacity 0.3s, visibility 0.3s;
}

.dialog-overlay.active {
  display: flex;
}

.dialog {
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  padding: 20px;
  width: 400px;
  max-width: 90%;
}

.dialog h3 {
  margin-top: 0;
  border-bottom: 1px solid #ebeef5;
  padding-bottom: 15px;
}

.dialog-content {
  margin-bottom: 20px;
}

.dialog-content .form-group {
  margin-bottom: 15px;
}

.dialog-content .form-group label {
  display: block;
  margin-bottom: 5px;
  color: #606266;
}

.dialog-content .form-group select,
.dialog-content .form-group textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 14px;
}

.dialog-content .refund-options {
  margin: 10px 0;
}

.dialog-content .refund-options label {
  display: block;
  margin-bottom: 8px;
}

.dialog-content .partial-refund {
  margin-top: 10px;
  padding: 10px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.dialog-content .partial-refund input {
  width: 100px;
  padding: 5px;
  margin-right: 10px;
}

.dialog-footer {
  text-align: right;
  padding-top: 15px;
  border-top: 1px solid #ebeef5;
}

/* 退款记录卡片 */
.refund-record-card {
  margin-top: 30px;
}

.refund-record-card h3 {
  border-bottom: 1px solid #ebeef5;
  padding-bottom: 15px;
  margin-bottom: 20px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .search-filter-controls {
    flex-direction: column;
    align-items: stretch;
  }

  .search-filter-controls input[type="text"],
  .search-filter-controls select {
    width: 100%;
    min-width: unset;
  }

  .scan-actions {
    flex-direction: column;
  }
}
/* 订单详情弹窗美化 */
.detail-dialog {
  width: 480px;
  max-width: 95%;
}

.detail-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #ebeef5;
}

.detail-item label {
  font-weight: 600;
  color: #606266;
  min-width: 100px;
}

.detail-item span {
  color: #303133;
}

/* 新增二维码扫描器样式 */
.scanner-dialog {
  width: 360px;
  max-width: 90%;
}

.scanner-container {
  position: relative;
}

.video-wrapper {
  position: relative;
  width: 100%;
  padding-top: 100%; /* 1:1 比例 */
  overflow: hidden;
  background-color: #000;
  border-radius: 4px;
}

#scanner-video {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 扫描框样式 */
.scan-frame {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 200px;
  height: 200px;
  margin-top: -100px;
  margin-left: -100px;
  border: 2px solid #409EFF;
  box-shadow: 0 0 0 1000px rgba(0, 0, 0, 0.5);
  background: linear-gradient(
    to bottom,
    transparent 49%,
    #409EFF 49%,
    #409EFF 51%,
    transparent 51%
  );
  background-size: 100% 200%;
  animation: scanAnimation 2s linear infinite;
}

@keyframes scanAnimation {
  0% {
    background-position: 0 -100%;
  }
  100% {
    background-position: 0 100%;
  }
}

.scanner-hint {
  text-align: center;
  margin-top: 15px;
  color: #606266;
  font-size: 14px;
}
</style>