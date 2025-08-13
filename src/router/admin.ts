import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router';
import AdminLayout from '@/layouts/AdminLayout.vue'; // 引入管理端布局
import AdminLogin from '@/components/admin/AdminLogin.vue';
import AdminDashboard from '@/components/admin/AdminDashboard.vue';
import AdminMealPackageManagement from '@/components/admin/AdminMealPackageManagement.vue';
import AdminOrderManagement from '@/components/admin/AdminOrderManagement.vue';
import AdminFinancialManagement from '@/components/admin/AdminFinancialManagement.vue';
import AdminUserManagement from '@/components/admin/AdminUserManagement.vue';

const routes: Array<RouteRecordRaw> = [
  {
    path: '/admin',
    component: AdminLayout, // 使用管理端布局
    meta: { requiresAuth: true }, // 管理端页面需要登录
    children: [
      { path: '', redirect: 'dashboard' }, // 管理端默认子路由
      { path: 'dashboard', name: 'AdminDashboard', component: AdminDashboard },
      { path: 'meal-package-management', name: 'AdminMealPackageManagement', component: AdminMealPackageManagement },
      { path: 'order-management', name: 'AdminOrderManagement', component: AdminOrderManagement },
      { path: 'financial-management', name: 'AdminFinancialManagement', component: AdminFinancialManagement },
      { path: 'user-management', name: 'AdminUserManagement', component: AdminUserManagement }
    ]
  },
  {
    path: '/login',
    name: 'AdminLogin',
    component: AdminLogin,
    meta: { requiresAuth: false } // 登录页无需认证
  },
  {
    path: '/',
    redirect: '/login' // 根路径默认重定向到登录页
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

// 添加路由守卫：未登录时访问管理端页面强制跳转登录页
router.beforeEach((to, from, next) => {
  if (to.meta.requiresAuth) {
    // 检查本地是否有管理员token（根据实际存储键名调整）
    const adminToken = localStorage.getItem('adminToken');
    if (adminToken) {
      next(); // 已登录，允许访问
    } else {
      next('/login'); // 未登录，跳转登录页
    }
  } else {
    next(); // 无需登录的页面直接访问
  }
});

export default router;