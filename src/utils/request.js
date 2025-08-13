import axios from 'axios';
import { ElMessage } from 'element-plus';
// import router from '@/router/admin.ts'; 
import router from '@/router/user.ts'; 

const request = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json;charset=utf-8'
  }
});

// 请求拦截器
request.interceptors.request.use(
  (config) => {
    // 打印请求信息
    console.log('请求拦截器 - 准备发送请求:', {
      url: config.url,
      method: config.method,
      headers: { ...config.headers },
      data: config.data,
      params: config.params
    });

    // 处理认证信息
    const isLoginApi = 
      config.url === '/admin/employee/login' || 
      config.url === '/user/person/login';
      
    if (!isLoginApi) {
      const isAdminApi = config.url.startsWith('/admin');
      const tokenKey = isAdminApi ? 'adminToken' : 'token';
      const token = localStorage.getItem(tokenKey);

      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
        console.log('已添加Authorization头:', 'Bearer ' + token.substring(0, 10) + '...');
      } else {
        console.log('未找到有效token，不添加Authorization头');
      }
    } else {
      console.log('登录接口，无需添加Authorization头');
    }
    
    // 处理DELETE请求的数组参数
    if (config.method === 'delete' && config.params && Array.isArray(config.params.ids)) {
      console.log('处理DELETE请求的ids参数:', config.params.ids);
      config.params.ids = config.params.ids.join(',');
      console.log('处理后的ids参数:', config.params.ids);
    }

    // 处理PUT请求的参数格式
    if (config.method === 'put' && config.data && typeof config.data !== 'object') {
      console.warn('PUT请求数据格式不正确，自动转换为对象');
      config.data = { data: config.data };
    }
    
    return config;
  },
  (error) => {
    console.error('请求拦截器 - 请求发送失败:', error);
    ElMessage.error('请求发送失败，请稍后重试');
    return Promise.reject(error);
  }
);

request.interceptors.response.use(
  (response) => {
    console.log('响应拦截器 - 收到响应:', {
      status: response.status,
      statusText: response.statusText,
      url: response.config.url,
      data: response.data
    });

    const res = response.data;
    
    // 1. 处理后端返回消息（修复null的trim问题）
    if (typeof res.message === 'string' && res.message.trim() !== '') {
      console.log('后端返回消息:', res.message);
      // 成功状态（后端文档：成功码为200）
      if (res.code === '200') {
        ElMessage.success(res.message);
      } else {
        ElMessage.error(res.message);
      }
    }
    
    // 2. 处理错误状态码
    if (res.code !== '200') {
      console.warn('业务逻辑错误:', {
        code: res.code,
        message: res.message,
        url: response.config.url
      });

      // 未授权访问
      if (res.code === '401' || res.code === 'UNAUTHORIZED') {
        const isAdminApi = response.config.url.startsWith('/admin');
        const tokenKey = isAdminApi ? 'adminToken' : 'token';
        localStorage.removeItem(tokenKey);
        const loginPath = isAdminApi ? '/admin/login' : '/user/login';
        console.log(`未授权访问，跳转至${loginPath}`);
        router.push(loginPath).catch(() => {});
        return Promise.reject(new Error(res.message || '未授权访问'));
      }
      
      // 处理参数验证失败
      if (res.code === '400001') {
        if (res.message.includes('页码')) {
          console.error('分页参数错误:', res.message);
        }
        return Promise.reject(new Error(res.message || '参数验证失败，请检查输入'));
      }
      
      // 其他错误
      return Promise.reject(new Error(res.message || `操作失败（${res.code}）`));
    }
    
    // 3. 确保返回正确的数据结构
    console.log('响应处理完成，返回核心数据:', res.data);
    return res.data !== undefined ? res.data : res;
  },
  (error) => {
    console.error('响应拦截器 - 网络或服务器错误:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      url: error.config?.url
    });

    let errorMsg = '网络请求失败，请检查网络连接';
    
    if (error.response) {
      const { status, data } = error.response;
      errorMsg = data?.message || `请求错误 (${status})`;
      
      // 处理HTTP 401状态码
      if (status === 401) {
        errorMsg = '登录已过期，请重新登录';
        const isAdminApi = error.config.url.startsWith('/admin');
        const tokenKey = isAdminApi ? 'adminToken' : 'token';
        localStorage.removeItem(tokenKey);
        const loginPath = isAdminApi ? '/admin/login' : '/user/login';
        router.push(loginPath).catch(() => {});
      }
    } else if (error.message.includes('timeout')) {
      errorMsg = '请求超时，请稍后重试';
    }
    
    ElMessage.error(errorMsg);
    return Promise.reject(error);
  }
);

export default request;
