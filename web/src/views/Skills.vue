<template>
  <div>
    <header class="page-header fade-in">
      <p class="page-eyebrow">技能洞察</p>
      <h1 class="page-title">技能与福利</h1>
      <p class="page-subtitle">从岗位JD中提取的技能要求与公司福利</p>
    </header>

    <el-row :gutter="20" class="fade-in-stagger" style="margin-bottom: 20px;">
      <el-col :xs="24" :md="12">
        <SkillChart />
      </el-col>
      <el-col :xs="24" :md="12">
        <WelfareChart />
      </el-col>
    </el-row>

    <el-row :gutter="20" class="fade-in-stagger">
      <el-col :xs="24" :md="12">
        <StageChart />
      </el-col>
      <el-col :xs="24" :md="12">
        <IndustryChart />
      </el-col>
    </el-row>

    <JobDetail />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useJobsStore } from '@/stores/jobs'
import JobDetail from '@/components/JobDetail.vue'
import SkillChart from '@/components/charts/SkillChart.vue'
import WelfareChart from '@/components/charts/WelfareChart.vue'
import StageChart from '@/components/charts/StageChart.vue'
import IndustryChart from '@/components/charts/IndustryChart.vue'

const store = useJobsStore()
onMounted(() => store.loadOverview())
</script>
