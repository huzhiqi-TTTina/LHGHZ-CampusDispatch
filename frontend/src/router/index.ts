import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'scene',
      component: () => import('@/views/SceneView.vue'),  //懒加载
    }
  ],
})

export default router
