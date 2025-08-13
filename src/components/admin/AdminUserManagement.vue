<template>
  <div class="main-content">
    <h1>用户管理</h1>

    <!-- 用户列表卡片 -->
    <div class="card">
      <h3>用户列表</h3>

      <!-- 搜索 & 操作 -->
      <div class="search-controls">
        <input
          v-model="searchText"
          type="text"
          placeholder="请输入用户ID或昵称"
        />
        <button class="el-button el-button--primary" @click="handleSearch">
          搜索
        </button>
        <button class="el-button" @click="handleReset">重置</button>
      </div>

      <!-- 用户表格 -->
      <table class="el-table">
        <thead>
          <tr>
            <th>用户ID</th>
            <th>用户名</th>
            <th>注册时间</th>
            <th>余额</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in userPage" :key="user.id">
            <td>{{ user.id }}</td>
            <td>{{ user.username }}</td>
            <td>{{ user.createTime }}</td>
            <td>{{ user.balance.toFixed(2) }}</td>
            <td>
              <span
                class="el-tag"
                :class="user.isEnabled ? 'el-tag--success' : 'el-tag--danger'"
              >
                {{ user.isEnabled ? '正常' : '已禁用' }}
              </span>
            </td>
            <td>
              <a href="#" class="el-link" @click.prevent="viewUser(user.id)">
                查看
              </a>
              <a href="#" class="el-link" @click.prevent="openEditDialog(user)">
                编辑
              </a>
              <a
                href="#"
                class="el-link"
                :style="{ color: user.isEnabled ? '#f56c6c' : '#67c23a' }"
                @click.prevent="toggleStatus(user)"
              >
                {{ user.isEnabled ? '禁用' : '启用' }}
              </a>
              <a href="#" class="el-link" @click.prevent="openRechargeDialog(user)">
                充值
              </a>
            </td>
          </tr>
          <tr v-if="userPage.length === 0 && !loading">
            <td colspan="6" style="text-align: center; padding: 20px;">
              暂无用户数据
            </td>
          </tr>
          <tr v-if="loading">
            <td colspan="6" style="text-align: center; padding: 20px;">
              加载中...
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 分页 -->
      <div class="pagination">
        <a
          href="#"
          class="page-item"
          :class="{ disabled: currentPage === 1 }"
          @click.prevent="prevPage"
        >
          上一页
        </a>
        <a
          v-for="page in pageArray"
          :key="page"
          href="#"
          class="page-item"
          :class="{ active: page === currentPage }"
          @click.prevent="changePage(page)"
        >
          {{ page }}
        </a>
        <a
          href="#"
          class="page-item"
          :class="{ disabled: currentPage === totalPages }"
          @click.prevent="nextPage"
        >
          下一页
        </a>
      </div>
    </div>

    <!-- 查看用户详情弹窗 -->
    <el-dialog
      title="用户详情"
      v-model="detailDialogVisible"
      width="50%"
    >
      <div v-if="currentUser" class="user-detail">
        <p><strong>用户ID：</strong>{{ currentUser.id }}</p>
        <p><strong>用户名：</strong>{{ currentUser.username }}</p>
        <p><strong>性别：</strong>{{ currentUser.sex ? '男' : '女' }}</p>
        <p><strong>手机号：</strong>{{ currentUser.phone }}</p>
        <p><strong>身份：</strong>{{ currentUser.role === 0 ? '普通用户' : '管理员' }}</p>
        <p><strong>余额：</strong>{{ currentUser.balance.toFixed(2) }}</p>
        <p><strong>状态：</strong>{{ currentUser.isEnabled ? '正常' : '已禁用' }}</p>
        <p><strong>注册时间：</strong>{{ currentUser.createTime }}</p>
        <p><strong>更新时间：</strong>{{ currentUser.updateTime }}</p>
      </div>
      <template #footer>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 编辑用户弹窗 -->
    <el-dialog
      title="编辑用户"
      v-model="editDialogVisible"
      width="50%"
    >
      <el-form :model="editForm" ref="editFormRef" label-width="100px">
        <el-form-item label="用户ID" prop="id">
          <el-input v-model="editForm.id" disabled />
        </el-form-item>
        <el-form-item label="用户名" prop="username" :rules="[{ required: true, message: '请输入用户名', trigger: 'blur' }]">
          <el-input v-model="editForm.username" />
        </el-form-item>
        <el-form-item label="密码" prop="password" :rules="[{ required: true, message: '请输入密码', trigger: 'blur' }]">
          <el-input v-model="editForm.password" type="password" placeholder="不修改请保持原密码" />
        </el-form-item>
        <el-form-item label="性别">
          <el-radio-group v-model="editForm.sex">
            <el-radio :label="true">男</el-radio>
            <el-radio :label="false">女</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="手机号" prop="phone" :rules="[{ required: true, message: '请输入手机号', trigger: 'blur' }]">
          <el-input v-model="editForm.phone" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitEditForm">确定</el-button>
      </template>
    </el-dialog>

    <!-- 充值弹窗 -->
    <el-dialog
      title="用户充值"
      v-model="rechargeDialogVisible"
      width="40%"
    >
      <el-form :model="rechargeForm" ref="rechargeFormRef" label-width="100px">
        <el-form-item label="用户ID">
          <el-input v-model="rechargeForm.userid" disabled />
        </el-form-item>
        <el-form-item label="当前余额">
          <el-input v-model="rechargeForm.balance" disabled />
        </el-form-item>
        <el-form-item label="充值金额" prop="amount" :rules="[
          { required: true, message: '请输入充值金额', trigger: 'blur' },
          { type: 'number', min: 0.01, message: '充值金额不能小于0.01', trigger: 'blur' }
        ]">
          <el-input v-model.number="rechargeForm.amount" placeholder="请输入充值金额" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rechargeDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitRechargeForm">确定充值</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, reactive, toRefs } from 'vue'
import { ElMessageBox, ElMessage, ElDialog, ElForm, ElFormItem, ElInput, ElRadioGroup, ElRadio } from 'element-plus'
import request from '@/utils/request'

/* 搜索 */
const searchText = ref('')

/* 分页 */
const pageSize = ref(3)
const currentPage = ref(1)
const totalUsers = ref(0)
const totalPages = ref(0)
const loading = ref(false)

/* 用户列表 */
const userList = ref([])

/* 弹窗控制 */
const detailDialogVisible = ref(false)
const editDialogVisible = ref(false)
const rechargeDialogVisible = ref(false)

/* 当前操作的用户 */
const currentUser = ref(null)

/* 编辑表单数据 */
const editForm = reactive({
  id: '',
  username: '',
  password: '',
  sex: true,
  phone: ''
})

/* 充值表单数据 */
const rechargeForm = reactive({
  userid: '',
  balance: 0,
  amount: 0
})

/* 表单引用 */
const editFormRef = ref(null)
const rechargeFormRef = ref(null)

/* 当前页用户 */
const userPage = computed(() => {
  return userList.value
})

/* 页码数组（最多显示 5 个按钮） */
const pageArray = computed(() => {
  const pages = []
  const max = Math.min(totalPages.value, 5)
  let start = Math.max(1, currentPage.value - Math.floor(max / 2))
  if (start + max - 1 > totalPages.value) {
    start = totalPages.value - max + 1
  }
  for (let i = 0; i < max; i++) {
    pages.push(start + i)
  }
  return pages
})

/* 获取用户列表 */
const fetchUserList = async () => {
  try {
    loading.value = true
    const response = await request.get('/admin/user/page', {
      params: {
        pageNo: currentPage.value,
        pageSize: pageSize.value,
        idOrUsername: searchText.value || undefined
      }
    })
    
    userList.value = response.list || []
    totalUsers.value = response.total || 0
    totalPages.value = response.pages || 0
  } catch (error) {
    console.error('获取用户列表失败:', error)
    ElMessage.error('获取用户列表失败')
  } finally {
    loading.value = false
  }
}

/* 搜索 */
const handleSearch = () => {
  currentPage.value = 1
  fetchUserList()
}

/* 重置 */
const handleReset = () => {
  searchText.value = ''
  currentPage.value = 1
  fetchUserList()
}

/* 翻页 */
const changePage = (page) => {
  currentPage.value = page
  fetchUserList()
}

const prevPage = () => {
  if (currentPage.value > 1) {
    currentPage.value--
    fetchUserList()
  }
}

const nextPage = () => {
  if (currentPage.value < totalPages.value) {
    currentPage.value++
    fetchUserList()
  }
}

/* 查看用户详情 */
const viewUser = async (id) => {
  try {
    loading.value = true
    const response = await request.get(`/admin/user/${id}`)
    currentUser.value = response
    detailDialogVisible.value = true
  } catch (error) {
    console.error('获取用户详情失败:', error)
    ElMessage.error('获取用户详情失败')
  } finally {
    loading.value = false
  }
}

/* 打开编辑弹窗 */
const openEditDialog = async (user) => {
  try {
    loading.value = true
    const response = await request.get(`/admin/user/${user.id}`)
    const userDetail = response
    
    // 填充表单数据
    editForm.id = userDetail.id
    editForm.username = userDetail.username
    editForm.password = userDetail.password // 注意：实际应用中可能不返回密码，需要处理
    editForm.sex = userDetail.sex
    editForm.phone = userDetail.phone
    
    editDialogVisible.value = true
  } catch (error) {
    console.error('获取用户详情失败:', error)
    ElMessage.error('获取用户详情失败')
  } finally {
    loading.value = false
  }
}

/* 提交编辑表单 */
const submitEditForm = async () => {
  try {
    // 表单验证
    await editFormRef.value.validate()
    
    loading.value = true
    await request.put('/admin/user', {
      id: editForm.id,
      username: editForm.username,
      password: editForm.password,
      sex: editForm.sex,
      phone: editForm.phone
    })
    
    ElMessage.success('用户编辑成功')
    editDialogVisible.value = false
    fetchUserList() // 重新加载列表
  } catch (error) {
    if (error.name === 'ValidationError') {
      return // 表单验证失败不做处理
    }
    console.error('编辑用户失败:', error)
    ElMessage.error('编辑用户失败')
  } finally {
    loading.value = false
  }
}

/* 打开充值弹窗 */
const openRechargeDialog = (user) => {
  rechargeForm.userid = user.id
  rechargeForm.balance = user.balance
  rechargeForm.amount = 0
  rechargeDialogVisible.value = true
}

/* 提交充值表单 */
const submitRechargeForm = async () => {
  try {
    // 表单验证
    await rechargeFormRef.value.validate()
    
    loading.value = true
    await request.put('/admin/user/recharge', {
      userid: rechargeForm.userid,
      balance: rechargeForm.balance,
      amount: rechargeForm.amount
    })
    
    ElMessage.success('充值成功')
    rechargeDialogVisible.value = false
    fetchUserList() // 重新加载列表
  } catch (error) {
    if (error.name === 'ValidationError') {
      return // 表单验证失败不做处理
    }
    console.error('充值失败:', error)
    ElMessage.error('充值失败')
  } finally {
    loading.value = false
  }
}

/* 启用 / 禁用 */
const toggleStatus = async (user) => {
  const newStatus = !user.isEnabled
  const action = newStatus ? '启用' : '禁用'
  
  try {
    await ElMessageBox.confirm(`确认${action}用户 ${user.username} 吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    loading.value = true
    await request.post(`/admin/user/status/${newStatus ? 1 : 0}`, {}, {
      params: {
        id: user.id
      }
    })
    
    ElMessage.success(`${action}成功`)
    fetchUserList() // 重新加载列表
  } catch (error) {
    if (error === 'cancel') {
      return // 用户取消操作
    }
    console.error(`${action}用户失败:`, error)
    ElMessage.error(`${action}用户失败`)
  } finally {
    loading.value = false
  }
}

/* 挂载时拉取列表 */
onMounted(() => {
  fetchUserList()
})
</script>

<style scoped>
.main-content {
  margin-left: 0 !important;   /* 去掉左侧留白 */
}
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
.search-controls {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
  align-items: center;
  flex-wrap: wrap;
}
.search-controls input[type='text'] {
  flex: 1;
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 16px;
  outline: none;
  transition: border-color 0.2s;
  min-width: 180px;
}
.search-controls input[type='text']:focus {
  border-color: #409eff;
}
.el-button {
  padding: 10px 20px;
  font-size: 16px;
  border-radius: 4px;
  cursor: pointer;
  transition: 0.2s;
  border: 1px solid #dcdfe6;
  background-color: #ffffff;
  color: #606266;
}
.el-button--primary {
  background-color: #409eff;
  color: #ffffff;
  border-color: #409eff;
}
.el-button:hover {
  color: #409eff;
  border-color: #c6e2ff;
  background-color: #ecf5ff;
}
.el-button--primary:hover {
  background-color: #66b1ff;
  border-color: #66b1ff;
  color: #ffffff;
}
.el-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  color: #606266;
}
.el-table th,
.el-table td {
  padding: 12px 15px;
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
.el-tag--success {
  background-color: #67c23a;
}
.el-tag--danger {
  background-color: #f56c6c;
}
.el-link {
  color: #409eff;
  text-decoration: none;
  margin-right: 10px;
  cursor: pointer;
}
.el-link:hover {
  text-decoration: underline;
}
.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
.page-item {
  padding: 8px 12px;
  margin-left: 5px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
  text-decoration: none;
  color: #606266;
}
.page-item:hover:not(.disabled),
.page-item.active {
  background-color: #409eff;
  color: #ffffff;
  border-color: #409eff;
}
.page-item.disabled {
  cursor: not-allowed;
  opacity: 0.4;
}
.user-detail p {
  margin: 10px 0;
  line-height: 1.6;
}
</style>