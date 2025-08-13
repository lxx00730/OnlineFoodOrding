<template>
  <div class="meal-management-container">
    <h1>套餐管理</h1>

    <!-- 日期选择器卡片 -->
    <div class="card">
      <h3>选择管理日期</h3>
      <div class="meal-date-selector">
        <label for="meal-date">选择日期：</label>
        <input 
          type="date" 
          id="meal-date" 
          v-model="selectedDate"
          @change="loadMealsByDate"
        >
        <button 
          class="el-button el-button--primary" 
          @click="loadMealsByDate"
        >
          查看此日套餐
        </button>
        <button 
          class="el-button el-button--success" 
          @click="addNewMeal"
          style="margin-left: 10px;"
        >
          新增套餐
        </button>
      </div>
      <div class="quick-date-tabs">
        <div 
          class="date-tab" 
          :class="{ active: quickDate === 'today' }"
          @click="selectQuickDate('today')"
        >
          今天
        </div>
        <div 
          class="date-tab" 
          :class="{ active: quickDate === 'tomorrow' }"
          @click="selectQuickDate('tomorrow')"
        >
          明天
        </div>
        <div 
          class="date-tab" 
          :class="{ active: quickDate === 'next-week' }"
          @click="selectQuickDate('next-week')"
        >
          下周
        </div>
      </div>
    </div>

    <!-- 套餐列表 -->
    <div id="current-date-panel">
      <h2 id="current-date-title">{{ formattedDate }} 套餐管理</h2>
      <div class="meal-type-tabs">
        <div 
          class="meal-tab" 
          :class="{ active: currentType === 'all' }"
          @click="switchMealType('all')"
        >
          全部
        </div>
        <div 
          class="meal-tab" 
          :class="{ active: currentType === 'breakfast' }"
          @click="switchMealType('breakfast')"
        >
          早餐
        </div>
        <div 
          class="meal-tab" 
          :class="{ active: currentType === 'lunch' }"
          @click="switchMealType('lunch')"
        >
          午餐
        </div>
        <div 
          class="meal-tab" 
          :class="{ active: currentType === 'dinner' }"
          @click="switchMealType('dinner')"
        >
          晚餐
        </div>
      </div>

      <!-- 套餐列表表格 -->
      <div class="meal-list-table">
        <table class="statistics-table">
          <thead>
            <tr>
              <th>
                <input 
                  type="checkbox" 
                  v-model="selectAll" 
                  @change="handleSelectAll"
                 class="select-all-checkbox"
                >
              </th>
              <th>ID</th>
              <th>套餐名称</th>
              <th>价格</th>
              <th>类型</th>
              <th>库存</th>
              <th>销量</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="meal in filteredMeals" :key="meal.id">
              <td>
                <input 
                  type="checkbox" 
                  :value="meal.id" 
                  v-model="selectedMealIds"
                  class="select-item-checkbox"
                >
              </td>
              <td>{{ meal.id }}</td>
              <td>{{ meal.name }}</td>
              <td>¥{{ meal.price.toFixed(2) }}</td>
              <td>
                <span v-if="meal.type === 0" class="type-tag breakfast">早餐</span>
                <span v-if="meal.type === 1" class="type-tag lunch">午餐</span>
                <span v-if="meal.type === 2" class="type-tag dinner">晚餐</span>
              </td>
              <td>{{ meal.stock }}</td>
              <td>{{ meal.sales }}</td>
              <td>
                <span class="status-tag" :class="meal.status ? 'status-active' : 'status-inactive'">
                  {{ meal.status ? '在售' : '停售' }}
                </span>
              </td>
              <td class="operation-buttons">
                <button 
                  class="el-button el-button--mini el-button--primary" 
                  @click="editMeal(meal)"
                >
                  编辑
                </button>
                <button 
                  class="el-button el-button--mini" 
                  :class="meal.status ? 'el-button--warning' : 'el-button--success'"
                  @click="changeMealStatus(meal.id, !meal.status)"
                >
                 {{ meal.status ? '停售' : '起售' }}
                </button>
                <button 
                  class="el-button el-button--mini el-button--danger" 
                  @click="deleteMeal(meal.id)"
                >
                  删除
                </button>
              </td>
            </tr>
            <tr v-if="filteredMeals.length === 0">
              <td colspan="8" style="text-align: center;">暂无套餐数据</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 套餐详情编辑面板 -->
    <div 
      class="card meal-type-panel" 
      v-if="isEditing"
    >
      <h3>{{ currentMeal.id ? '编辑套餐' : '新增套餐' }}</h3>
      <div class="form-row">
        <label for="meal-name">套餐名称：</label>
        <div class="input-wrapper">
          <input 
            type="text" 
            id="meal-name" 
            v-model="currentMeal.name"
            required
          >
        </div>
      </div>
      <div class="form-row">
        <label for="meal-price">套餐价格：</label>
        <div class="input-wrapper">
          <input 
            type="number" 
            id="meal-price" 
            v-model="currentMeal.price"
            step="0.01"
            min="0.01"
            required
          >
        </div>
      </div>
      <div class="form-row">
        <label for="meal-desc">套餐描述：</label>
        <div class="input-wrapper">
          <textarea 
            id="meal-desc" 
            v-model="currentMeal.description"
            required
          ></textarea>
        </div>
      </div>
      <div class="form-row">
        <label for="meal-type">套餐类型：</label>
        <div class="input-wrapper">
          <select 
            id="meal-type"
            v-model="currentMeal.mealType"
            required
          >
            <option value="0">早餐</option>
            <option value="1">午餐</option>
            <option value="2">晚餐</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <label for="meal-date">套餐日期：</label>
        <div class="input-wrapper">
          <input 
            type="date" 
            id="meal-date" 
            v-model="currentMeal.date"
            required
          >
        </div>
      </div>
      <div class="form-row">
        <label for="meal-image">套餐图片URL：</label>
        <div class="input-wrapper">
          <input 
            type="text" 
            id="meal-image" 
            v-model="currentMeal.imageUrl"
            required
          >
        </div>
      </div>
      <div class="form-row">
        <label>套餐图片预览：</label>
        <div class="input-wrapper">
          <img 
            v-if="currentMeal.imageUrl" 
            :src="currentMeal.imageUrl" 
            class="image-preview"
            alt="套餐图片预览"
          >
          <div class="image-upload-placeholder" v-else>
            <span class="icon">+</span>
            <span>无预览图</span>
          </div>
        </div>
      </div>

      <!-- 库存设置 -->
      <div class="stock-settings">
        <h4>库存设置</h4>
        <div class="form-row">
          <label for="meal-stock">最大供应量：</label>
          <div class="input-wrapper">
            <input 
              type="number" 
              id="meal-stock" 
              class="stock-input" 
              v-model="currentMeal.stock"
              min="1"
              required
            > 份
          </div>
        </div>
        <div class="form-row">
          <label for="meal-status">销售状态：</label>
          <div class="input-wrapper">
            <select 
              id="meal-status"
              v-model="currentMeal.status"
            >
              <option value="1">起售</option>
              <option value="0">停售</option>
            </select>
          </div>
        </div>
      </div>
      
      <!-- 提交按钮组 -->
      <div class="button-group">
        <button 
          class="el-button el-button--primary" 
          type="button" 
          @click="saveMeal"
        >
          {{ currentMeal.id ? '更新套餐' : '保存套餐' }}
        </button>
        <button 
          class="el-button el-button--default" 
          type="button" 
          @click="cancelEditing"
        >
          取消
        </button>
      </div>
    </div>

    <!-- 批量操作 -->
    <div class="batch-operations" v-if="meals.length > 0">
      <button 
        class="el-button el-button--danger" 
        @click="deleteSelectedMeals"
        :disabled="selectedMealIds.length === 0"
      >
        批量删除选中
      </button>
      <button 
        class="el-button el-button--success" 
        @click="activateSelectedMeals"
        :disabled="selectedMealIds.length === 0"
      >
        批量起售选中
      </button>
      <button 
        class="el-button el-button--warning" 
        @click="deactivateSelectedMeals"
        :disabled="selectedMealIds.length === 0"
      >
        批量停售选中
      </button>
    </div>
  </div>
</template>

<script>
import request from '@/utils/request';
import { ElMessage, ElMessageBox, ElLoading} from 'element-plus';

export default {
  name: 'AdminMealPackageManagement',
  data() {
    return {
      // 全选绑定值
      selectAll: false,
      // 当前选择的日期
      selectedDate: '',
      // 快速选择日期标识
      quickDate: 'today',
      // 当前选中的套餐类型
      currentType: 'all',
      // 套餐列表数据
      meals: [],
      // 选中的套餐ID
      selectedMealIds: [],
      // 编辑状态
      isEditing: false,
      // 当前编辑的套餐
      currentMeal: {
        id: null,
        name: '',
        description: '',
        price: 0.01,
        mealType: 0,
        date: '',
        imageUrl: '',
        stock: 1,
        status: 1
      },
      // 分页参数
      pageNo: 1,
      pageSize: 20,
      total: 0
    }
  },
  computed: {
    // 格式化显示的日期
    formattedDate() {
      if (!this.selectedDate) return '';
      const date = new Date(this.selectedDate);
      return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
    },
    // 根据当前类型筛选套餐
    filteredMeals() {
      if (this.currentType === 'all') {
        return this.meals;
      }
      
      const typeMap = {
        'breakfast': 0,
        'lunch': 1,
        'dinner': 2
      };
      
      return this.meals.filter(meal => meal.type === typeMap[this.currentType]);
    }
  },
  mounted() {
    // 初始化日期为今天
    const today = new Date();
    this.selectedDate = this.formatDate(today);
    this.loadMealsByDate();
  },
  methods: {
    // 格式化日期为 yyyy-mm-dd
    formatDate(date) {
      const year = date.getFullYear();
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      return `${year}-${month}-${day}`;
    },

    // 根据日期加载套餐数据
    async loadMealsByDate() {
      try {
        let mealType = undefined;
        if (this.currentType === 'breakfast') mealType = 0;
        if (this.currentType === 'lunch') mealType = 1;
        if (this.currentType === 'dinner') mealType = 2;

        const response = await request.get('/admin/meal/page', {
          params: {
            pageNo: this.pageNo,
            pageSize: this.pageSize,
            date: this.selectedDate,
             mealType: this.currentType !== 'all' ? mealType : undefined
          }
        });
        
        this.meals = response.list || [];
        this.total = response.total || 0;
      } catch (error) {
        console.error('加载套餐数据失败:', error);
        ElMessage.error('加载套餐数据失败，请重试');
      }
    },

    // 快速选择日期
    selectQuickDate(type) {
      this.quickDate = type;
      let selectedDate = new Date();

      switch (type) {
        case 'today':
          // 保持今天
          break;
        case 'tomorrow':
          selectedDate.setDate(selectedDate.getDate() + 1);
          break;
        case 'next-week':
          selectedDate.setDate(selectedDate.getDate() + 7);
          break;
      }

      this.selectedDate = this.formatDate(selectedDate);
      this.loadMealsByDate();
    },

    // 切换套餐类型
    switchMealType(type) {
      this.currentType = type;
      this.loadMealsByDate();
    },

    // 新增套餐
    addNewMeal() {
      this.isEditing = true;
      this.currentMeal = {
        id: null,
        name: '',
        description: '',
        price: 0.01,
        mealType: 0,
        date: this.selectedDate,
        imageUrl: '',
        stock: 1,
        status: 1
      };
    },

    // 编辑套餐
    async editMeal(meal) {
      try {
        const response = await request.get(`/admin/meal/${meal.id}`);
        this.currentMeal = {
          id: response.id,
          name: response.name,
          description: response.description,
          price: response.price,
          mealType: response.type,
          date: response.date,
          imageUrl: response.image,
          stock: response.stock,
          status: response.status
        };
        this.isEditing = true;
      } catch (error) {
        console.error('获取套餐详情失败:', error);
        ElMessage.error('获取套餐详情失败，请重试');
      }
    },

    // 保存套餐（新增或更新）
    async saveMeal() {
      // 简单验证
      if (!this.currentMeal.name) {
        return ElMessage.warning('请输入套餐名称');
      }
      if (this.currentMeal.price < 0.01) {
        return ElMessage.warning('套餐价格必须大于等于0.01');
      }
      if (!this.currentMeal.description) {
        return ElMessage.warning('请输入套餐描述');
      }
      if (!this.currentMeal.date) {
        return ElMessage.warning('请选择套餐日期');
      }
      if (!this.currentMeal.imageUrl) {
        return ElMessage.warning('请输入套餐图片URL');
      }
      if (this.currentMeal.stock < 1) {
        return ElMessage.warning('最大供应量必须大于等于1');
      }

      try {
        if (this.currentMeal.id) {
          // 更新套餐
          await request.put('/admin/meal', {
            id: this.currentMeal.id,
            date: this.currentMeal.date,
            name: this.currentMeal.name,
            description: this.currentMeal.description,
            price: this.currentMeal.price,
            mealType: this.currentMeal.mealType,
            imageUrl: this.currentMeal.imageUrl,
            stock: this.currentMeal.stock
          });
          ElMessage.success('套餐更新成功');
        } else {
          // 新增套餐
          await request.post('/admin/meal', {
            date: this.currentMeal.date,
            name: this.currentMeal.name,
            description: this.currentMeal.description,
            price: this.currentMeal.price,
            mealType: this.currentMeal.mealType,
            imageUrl: this.currentMeal.imageUrl,
            stock: this.currentMeal.stock
          });
          ElMessage.success('套餐新增成功');
        }
        
        this.isEditing = false;
        this.loadMealsByDate(); // 重新加载数据
      } catch (error) {
        console.error('保存套餐失败:', error);
        ElMessage.error(this.currentMeal.id ? '更新套餐失败' : '新增套餐失败');
      }
    },

    // 取消编辑
    cancelEditing() {
      this.isEditing = false;
    },

    // 更改套餐状态（起售/停售）
    async changeMealStatus(id, status) {
      // 将true/false转换为1/0，适应后端接口
      const statusCode = status ? 1 : 0;
      try {
        await request.post(`/admin/meal/status/${statusCode}`, {}, {
          params: { id }
        });
        ElMessage.success(`套餐已${status ? '起售' : '停售'}`);
        this.loadMealsByDate(); // 重新加载数据
      } catch (error) {
        console.error(`更改套餐状态失败:`, error);
        ElMessage.error(`操作失败，请重试`);
      }
    },

    // 删除单个套餐
    deleteMeal(id) {
      ElMessageBox.confirm('确认删除', '确定要删除这个套餐吗？此操作不可撤销。', {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning',
      }).then(async () => {
        try {
          await request.delete('/admin/meal', {
            params: { ids: [id] }
          });
          ElMessage.success('套餐删除成功');
          this.loadMealsByDate(); // 重新加载数据
        } catch (error) {
          console.error('删除套餐失败:', error);
          ElMessage.error('删除套餐失败，请重试');
        }
      }).catch(() => {
        // 取消删除
      });
    },

    // 批量删除选中套餐
    deleteSelectedMeals() {
      if (this.selectedMealIds.length === 0) {
        return ElMessage.warning('请先选择要删除的套餐');
      }

      ElMessageBox.confirm('批量删除', `确定要删除选中的${this.selectedMealIds.length}个套餐吗？此操作不可撤销。`, {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning',
      }).then(async () => {
        let loading;
        try {
          loading = ElLoading.service({
            message: '正在处理...',
            background: 'rgba(0, 0, 0, 0.7)'
          });
          await request.delete('/admin/meal', {
            params: { ids: this.selectedMealIds }
          });
           // 成功时关闭
           loading.close();
          ElMessage.success('批量删除成功');
          this.selectedMealIds = [];
          this.loadMealsByDate(); // 重新加载数据
        } catch (error) {
          if (loading) loading.close();
          console.error('批量删除套餐失败:', error);
          ElMessage.error('批量删除失败，请重试');
        }
      }).catch(() => {
        // 取消删除
      });
    },

    // 批量起售选中套餐
    async activateSelectedMeals() {
      if (this.selectedMealIds.length === 0) {
        return ElMessage.warning('请先选择要操作的套餐');
      }

       let loading;
      try {
        // 创建加载实例
        loading = ElLoading.service({
          message: '正在处理...',
          background: 'rgba(0, 0, 0, 0.7)'
        });

        for (const id of this.selectedMealIds) {
          await request.post(`/admin/meal/status/1`, {}, {
            params: { id }
          });
        }
        // 成功时关闭
        loading.close();
        ElMessage.success('批量起售成功');
        this.selectedMealIds = [];
        this.loadMealsByDate(); // 重新加载数据
      } catch (error) {
        // 失败时强制关闭（关键修复）
        if (loading) loading.close();
        console.error('批量起售失败:', error);
        ElMessage.error('批量起售失败，请重试');
      }
    },

    // 批量停售选中套餐
    async deactivateSelectedMeals() {
      if (this.selectedMealIds.length === 0) {
        return ElMessage.warning('请先选择要操作的套餐');
      }

      let loading;
      try {
        // 创建加载实例
        loading = ElLoading.service({
          message: '正在处理...',
          background: 'rgba(0, 0, 0, 0.7)'
        });

        for (const id of this.selectedMealIds) {
          await request.post(`/admin/meal/status/0`, {}, {
            params: { id }
          });
        }

        // 成功时关闭
        loading.close();
        ElMessage.success('批量停售成功');
        this.selectedMealIds = [];
        this.loadMealsByDate(); // 重新加载数据
      } catch (error) {
        if (loading) loading.close();
        console.error('批量停售失败:', error);
        ElMessage.error('批量停售失败，请重试');
      }
    },
    // 全选处理方法
    handleSelectAll() {
      if (this.selectAll) {
        // 全选：将当前筛选结果的所有ID添加到选中列表
        this.selectedMealIds = this.filteredMeals.map(meal => meal.id);
      } else {
        // 取消全选：清空选中列表
        this.selectedMealIds = [];
      }
    },
  }
}
</script>

<style scoped>
/* 页面特有样式 */
.meal-management-container {
  width: 100%;
  box-sizing: border-box;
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

/* 日期选择器样式 */
.meal-date-selector {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  gap: 10px;
}

.meal-date-selector label {
  font-size: 16px;
  color: #606266;
}

.meal-date-selector input[type="date"] {
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 16px;
  color: #606266;
  outline: none;
  transition: border-color 0.2s cubic-bezier(0.645, 0.045, 0.355, 1);
}

.meal-date-selector input[type="date"]:focus {
  border-color: var(--primary-color);
}

/* 快速日期选择标签 */
.quick-date-tabs {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.quick-date-tabs .date-tab {
  padding: 8px 16px;
  border-radius: 4px;
  background-color: #f5f7fa;
  color: #606266;
  cursor: pointer;
  transition: all 0.3s;
  text-align: center;
}

.quick-date-tabs .date-tab:hover {
  color: var(--primary-color);
  background-color: #ecf5ff;
}

.quick-date-tabs .date-tab.active {
  color: var(--primary-color);
  background-color: #ecf5ff;
  font-weight: bold;
}

/* 套餐类型标签 */
.meal-type-tabs {
  display: flex;
  border-bottom: 2px solid #ebeef5;
  margin-bottom: 20px;
}

.meal-type-tabs .meal-tab {
  padding: 10px 20px;
  margin-right: 5px;
  cursor: pointer;
  transition: all 0.3s;
  border-bottom: 3px solid transparent;
  font-weight: 500; /* 加粗文字 */
}

.meal-type-tabs .meal-tab:hover {
  color: var(--primary-color);
}

.meal-type-tabs .meal-tab.active {
  color: var(--primary-color);
  border-bottom: 3px solid var(--primary-color); /* 加粗边框 */
  background-color: rgba(64, 158, 255, 0.05); /* 增加背景色 */
}

/* 表单行样式 */
.form-row {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.form-row label {
  width: 120px;
  font-size: 16px;
  color: #606266;
  text-align: right;
  margin-right: 20px;
}

.form-row .input-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
}

.form-row input[type="text"],
.form-row input[type="number"],
.form-row textarea,
.form-row select,
.form-row input[type="date"] {
  width: calc(100% - 24px);
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 16px;
  color: #606266;
  outline: none;
  transition: border-color 0.2s cubic-bezier(0.645, 0.045, 0.355, 1);
}

.form-row input:focus,
.form-row textarea:focus,
.form-row select:focus {
  border-color: var(--primary-color);
}

.form-row textarea {
  resize: vertical;
  min-height: 80px;
}

/* 图片上传和预览 */
.image-upload-placeholder {
  width: 120px;
  height: 120px;
  border: 1px dashed #d9d9d9;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #8c939d;
  font-size: 14px;
  margin-left: 20px;
}

.image-upload-placeholder:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
}

.image-upload-placeholder .icon {
  font-size: 30px;
  margin-bottom: 5px;
}

.image-preview {
  width: 120px;
  height: 120px;
  object-fit: cover;
  border-radius: 6px;
  margin-left: 20px;
}

/* 按钮样式 */
.el-button {
  padding: 10px 20px;
  font-size: 16px;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s, border-color 0.2s, color 0.2s;
}

.el-button--primary {
  background-color: #409eff;;
  color: #ffffff;
  border: 1px solid var(--primary-color);
  box-shadow: 0 2px 4px rgba(64, 158, 255, 0.2); /* 增加轻微阴影提升立体感 */
}

.el-button--primary:hover {
  background-color: #66b1ff;
  border-color: #66b1ff;
}

.el-button--success {
  background-color: #52c41a;
  color: #ffffff;
  border: 1px solid #52c41a;
  box-shadow: 0 2px 4px rgba(82, 196, 26, 0.2);
}

.el-button--success:hover {
  background-color: #73d13d;
  border-color: #73d13d;
}

.el-button--warning {
  background-color: #faad14;
  color: #ffffff;
  border: 1px solid #faad14;
}

.el-button--warning:hover {
  background-color: #ffc53d;
  border-color: #ffc53d;
}

.el-button--danger {
  background-color: #ff4d4f;
  color: #ffffff;
  border: 1px solid #ff4d4f;
}

.el-button--danger:hover {
  background-color: #ff7875;
  border-color: #ff7875;
}

.el-button--default {
  background-color: #f5f7fa;
  color: #606266;
  border: 1px solid #dcdfe6;
  margin-left: 10px;
}

.el-button--default:hover {
  color: var(--primary-color);
  border-color: #c6e2ff;
  background-color: #ecf5ff;
}

.el-button--mini {
  padding: 4px 8px;
  font-size: 12px;
  margin-right: 5px;
}

/* 按钮组样式 */
.button-group {
  text-align: center;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #ebeef5;
}

/* 套餐库存设置 */
.stock-settings {
  margin-top: 25px;
  border-top: 1px dashed #ebeef5;
  padding-top: 15px;
}

.stock-settings h4 {
  font-size: 16px;
  margin-bottom: 15px;
  color: #606266;
}

.stock-settings .form-row {
  margin-bottom: 15px;
}

.stock-settings .stock-input {
  width: 80px;
}

/* 表格样式 */
.statistics-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  margin-bottom: 20px;
}

.statistics-table th,
.statistics-table td {
  border: 1px solid #ebeef5;
  padding: 12px 15px;
  text-align: center;
}

.statistics-table th {
  background-color: #f5f7fa;
  font-weight: bold;
}

.statistics-table tr:hover {
  background-color: #f5f7fa;
}

/* 状态标签 */
.status-tag {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
}

.status-active {
  background-color: #f6ffed;
  color: #52c41a;
  border: 1px solid #b7eb8f;
}

.status-inactive {
  background-color: #fff2f0;
  color: #f5222d;
  border: 1px solid #ffa39e;
}

/* 操作按钮列 */
.operation-buttons {
  display: flex;
  justify-content: center;
  gap: 5px;
}

/* 批量操作区 */
.batch-operations {
  margin-top: 15px;
  padding: 15px;
  background-color: #f5f7fa;
  border-radius: 4px;
  display: flex;
  gap: 10px;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .operation-buttons {
    flex-direction: column;
  }
  
  .el-button--mini {
    margin-bottom: 5px;
    margin-right: 0;
  }
}

@media (max-width: 768px) {
  .meal-date-selector {
    flex-direction: column;
    align-items: flex-start;
  }

  .quick-date-tabs {
    width: 100%;
    overflow-x: auto;
    padding-bottom: 10px;
  }

  .form-row {
    flex-direction: column;
    align-items: flex-start;
  }

  .form-row label {
    width: auto;
    text-align: left;
    margin-bottom: 5px;
    margin-right: 0;
  }

  .form-row .input-wrapper {
    width: 100%;
    flex-direction: column;
    align-items: flex-start;
  }

  .form-row input[type="text"],
  .form-row input[type="number"],
  .form-row textarea,
  .form-row select,
  .form-row input[type="date"] {
    width: 100%;
  }

  .image-upload-placeholder,
  .image-preview {
    margin-left: 0;
    margin-top: 10px;
  }

  .batch-operations {
    flex-direction: column;
  }
  
  /* 表格响应式处理 */
  .statistics-table {
    font-size: 12px;
  }
  
  .statistics-table th,
  .statistics-table td {
    padding: 8px 5px;
  }
}

.type-tag {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 12px;
  color: #fff;
  font-weight: 500;
}

.type-tag.breakfast {
  background-color: #409eff; /* 蓝色 - 早餐 */
}

.type-tag.lunch {
  background-color: #52c41a; /* 绿色 - 午餐 */
}

.type-tag.dinner {
  background-color: #faad14; /* 橙色 - 晚餐 */
}

/* 添加复选框样式 */
.select-all-checkbox, .select-item-checkbox {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

/* 批量操作按钮样式优化 */
.batch-operations .el-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background-color: #ccc;
  border-color: #ccc;
  color: #666;
}

.batch-operations .el-button:not(:disabled):hover {
  transform: translateY(-2px);
  transition: transform 0.2s;
}
</style>
