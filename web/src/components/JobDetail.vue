<template>
  <el-dialog
    v-model="visible"
    width="720px"
    top="6vh"
    :show-close="true"
    @close="store.closeJob"
    class="detail-dialog"
  >
    <template #header>
      <span>{{ store.currentJob?.title || '岗位详情' }}</span>
    </template>

    <div v-loading="store.detailLoading" element-loading-text="加载中...">
      <template v-if="store.currentJob">
        <div class="detail-meta">
          <span class="detail-meta-pill salary">{{ store.currentJob.salary || '-' }}</span>
          <span class="detail-meta-pill">{{ store.currentJob.company }}</span>
          <span class="detail-meta-pill">{{ store.currentJob.companyLocation }}</span>
          <span v-if="store.currentJob.tags" class="detail-meta-pill">{{ store.currentJob.tags }}</span>
        </div>

        <div class="detail-section">
          <h4 class="detail-section-title">公司信息</h4>
          <div class="detail-info-grid">
            <div class="row"><span class="k">行业</span><span class="v">{{ store.currentJob.companyIndustry || '-' }}</span></div>
            <div class="row"><span class="k">规模</span><span class="v">{{ store.currentJob.companyScale || '-' }}</span></div>
            <div class="row"><span class="k">融资</span><span class="v">{{ store.currentJob.companyStage || '-' }}</span></div>
            <div class="row"><span class="k">HR</span><span class="v">{{ store.currentJob.hr || '-' }}</span></div>
          </div>
        </div>

        <template v-if="store.currentJob.jobDescription || store.currentJob.jobDescriptionFull">
          <div class="detail-section">
            <h4 class="detail-section-title">职位描述</h4>
            <div class="detail-jd">{{ store.currentJob.jobDescription || store.currentJob.jobDescriptionFull }}</div>
          </div>
        </template>

        <template v-if="store.currentJob.jobRequirements">
          <div class="detail-section">
            <h4 class="detail-section-title">任职要求</h4>
            <div class="detail-jd">{{ store.currentJob.jobRequirements }}</div>
          </div>
        </template>

        <template v-if="welfareList.length">
          <div class="detail-section">
            <h4 class="detail-section-title">福利</h4>
            <div class="detail-welfare">
              <span v-for="t in welfareList" :key="t" class="detail-welfare-tag">{{ t }}</span>
            </div>
          </div>
        </template>

        <template v-if="store.currentJob.companyIntro">
          <div class="detail-section">
            <h4 class="detail-section-title">公司介绍</h4>
            <div class="detail-jd">{{ store.currentJob.companyIntro }}</div>
          </div>
        </template>

        <div style="margin-top: 24px; display: flex; gap: 12px; justify-content: flex-end;">
          <el-button @click="store.closeJob">关闭</el-button>
          <el-button type="primary" @click="openOriginal">打开原页</el-button>
        </div>
      </template>
    </div>
  </el-dialog>
</template>

<script setup>
import { computed } from 'vue'
import { useJobsStore } from '@/stores/jobs'

const store = useJobsStore()
const visible = computed({
  get: () => !!store.currentJob || store.detailLoading,
  set: (v) => { if (!v) store.closeJob() }
})
const welfareList = computed(() => {
  if (!store.currentJob?.welfare) return []
  return store.currentJob.welfare.split(' / ').filter(Boolean)
})
const openOriginal = () => {
  if (store.currentJob?.detailUrl) window.open(store.currentJob.detailUrl, '_blank')
}
</script>
