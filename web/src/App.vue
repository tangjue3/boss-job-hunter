<template>
  <div class="page-wrap">
    <!-- 顶部导航栏 - macOS Finder 风格 -->
    <nav class="top-nav">
      <div class="top-nav-inner">
        <div class="brand">
          <div class="brand-logo">🐍</div>
          <span>Python Jobs</span>
        </div>

        <div class="nav-tabs">
          <router-link
            v-for="r in routes"
            :key="r.path"
            :to="r.path"
            custom
            v-slot="{ navigate, isActive }"
          >
            <button
              class="nav-tab"
              :class="{ active: isActive }"
              @click="navigate"
            >
              {{ r.meta.title }}
            </button>
          </router-link>
        </div>

        <div class="nav-actions">
          <div class="search-trigger" @click="goSearch">
            <el-icon><Search /></el-icon>
            <span>搜索</span>
          </div>
          <div class="user-avatar">L</div>
        </div>
      </div>
    </nav>

    <!-- 路由出口 -->
    <main class="page-main">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { Search } from '@element-plus/icons-vue'
import { routes } from './router'

const router = useRouter()
const goSearch = () => router.push('/positions')
</script>

<style>
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.fade-enter-from { opacity: 0; transform: translateY(8px); }
.fade-leave-to { opacity: 0; transform: translateY(-4px); }
</style>
