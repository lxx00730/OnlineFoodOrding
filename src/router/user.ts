import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router';
import UserLayout from '@/layouts/UserLayout.vue'; // 引入用户端布局
import UserHome from '@/components/user/UserHome.vue';
import UserLogin from '@/components/user/UserLogin.vue';
import UserCenter from '@/components/user/UserCenter.vue';
import UserOrder from '@/components/user/UserOrder.vue';
import UserOrderDetail from '@/components/user/UserOrderDetail.vue';
import UserOrderConfirm from '@/components/user/UserOrderConfirm.vue'
import UserHomeMealDetail from '@/components/user/UserHomeMealDetail.vue'
import Settings from '@/components/user/Settings.vue';
import Help from '@/components/user/Help.vue';
import profile from '@/components/user/Settings/profile.vue';
import security from '@/components/user/Settings/security.vue';

const routes: Array<RouteRecordRaw> = [
  // 登录页：设为默认页面（path: '/'）
  {
    path: '/', // 默认路径指向登录页
    name: 'UserLogin',
    component: UserLogin,
    meta: { requiresAuth: false } // 登录页无需认证
  },
  // 原首页路径重定向到登录页（可选，确保旧路径也跳转）
  {
    path: '/home',
    redirect: '/', // 访问/home时也跳转到登录页
  },
  {
    path: '/app', // 用新路径作为应用主入口
    component: UserLayout,
    children: [
      {
        path: '',
        name: 'UserHome',
        component: UserHome,
        meta: { 
          requiresAuth: true, // 登录后才能访问首页
          title: '饭堂订餐'
        }
      },
      // 个人中心
      {
        path: 'user',
        name: 'UserCenter',
        component: UserCenter,
        meta: { 
          requiresAuth: true, // 需登录
          title: '个人中心'
        }
      },
      // 订单页
      {
        path: 'order',
        name: 'UserOrder',
        component: UserOrder,
        meta: { 
          requiresAuth: true, // 需登录
          title: '我的订单'
        } 
      },
      // 我的订单-查看取餐码
      {
        path: 'order/detail/:id',
        name: 'UserOrderDetail',
        component: UserOrderDetail,
        meta: { 
          requiresAuth: true, // 需登录
          title: '订单详情'
        }
      }
    ]
  },
  // 首页-套餐详情（独立路由，不使用UserLayout）
  {
    path: '/app/meal/:id',
    name: 'UserHomeMealDetail',
    component: UserHomeMealDetail,
    meta: { 
      requiresAuth: true, // 需登录
      title: '套餐详情'
    },
    props: true  // 允许通过props接收路由参数
  },
  // 饭堂订餐-订单确认
  {
    path: '/order-confirm/:orderId',
    name: 'OrderConfirm',
    component: () => import('@/components/user/UserOrderConfirm.vue'),
    meta: { 
      requiresAuth: true, // 需登录
      title: '确认订单' 
    },
    props: true // 允许通过props接收路由参数
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/components/user/Settings.vue'),
    meta: { 
      requiresAuth: true, // 需登录
      title: '设置'
    },
  },
  {
  path: '/settings/profile',
  name: 'Profile',
  component: () => import('@/components/user/Settings/profile.vue'),
  meta: { 
      requiresAuth: true, // 需登录
      title: '修改个人资料'
    },
  },
  {
  path: '/settings/security',
  name: 'Security',
  component: () => import('@/components/user/Settings/security.vue'),
  meta: { 
      requiresAuth: true, // 需登录
      title: '修改账户'
    },
  },
  {
    path: '/help',
    name: 'Help',
    component: Help,
    meta: { 
      requiresAuth: true, // 需登录
      title: '帮助中心'
    },
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

// 添加路由守卫：未登录用户访问需要授权的页面时跳回登录页
router.beforeEach((to, from, next) => {
  // 检查页面是否需要登录
  if (to.meta.requiresAuth) {
    // 检查本地是否有token（根据实际存储方式调整）
    const token = localStorage.getItem('token');
    if (token) {
      next(); // 已登录，允许访问
    } else {
      next('/'); // 未登录，跳转到登录页
    }
  } else {
    next(); // 不需要登录的页面直接访问
  }
});

export default router;