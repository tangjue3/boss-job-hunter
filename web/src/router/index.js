import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'overview',
    component: () => import('@/views/Overview.vue'),
    meta: { title: '数据概览', icon: 'DataAnalysis' }
  },
  {
    path: '/positions',
    name: 'positions',
    component: () => import('@/views/Positions.vue'),
    meta: { title: '岗位分析', icon: 'DataLine' }
  },
  {
    path: '/jobs',
    name: 'jobs',
    component: () => import('@/views/JobListPage.vue'),
    meta: { title: '岗位列表', icon: 'List' }
  },
  {
    path: '/skills',
    name: 'skills',
    component: () => import('@/views/Skills.vue'),
    meta: { title: '技能洞察', icon: 'Cpu' }
  },
  {
    path: '/hr-chat',
    name: 'hr-chat',
    component: () => import('@/views/HrChat.vue'),
    meta: { title: 'HR对话助手', icon: 'ChatDotRound' }
  },
  {
    path: '/favorites',
    name: 'favorites',
    component: () => import('@/views/Favorites.vue'),
    meta: { title: '我的收藏', icon: 'Star' }
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('@/views/Admin.vue'),
    meta: { title: '数据导入', icon: 'Upload' }
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})

export { routes }
export default router
