<template>
  <div>
    <header class="page-header fade-in">
      <p class="page-eyebrow">我的收藏</p>
      <h1 class="page-title">收藏的岗位</h1>
      <p class="page-subtitle">收藏感兴趣的岗位，方便后续查看</p>
    </header>

    <div class="card fade-in" style="text-align: center; padding: 80px 24px;">
      <el-icon :size="48" color="var(--text-quaternary)"><Star /></el-icon>
      <h3 style="margin: 16px 0 8px; color: var(--text-primary);">收藏功能开发中</h3>
      <p style="color: var(--text-tertiary); max-width: 480px; margin: 0 auto;">
        后续会在岗位详情页添加"收藏"按钮，所有收藏的岗位会显示在这里。
      </p>
    </div>
  </div>
</template>

<script setup>
import { Star } from '@element-plus/icons-vue'
</script>
