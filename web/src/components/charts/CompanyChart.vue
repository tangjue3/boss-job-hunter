<template>
  <ChartCard title="热门招聘公司" subtitle="按岗位数量 Top 20" :loading="loading" :has-data="hasData" empty-text="暂无数据">
    <v-chart class="echarts-tall" :option="option" autoresize />
  </ChartCard>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import api from '@/api'
import ChartCard from '@/components/ChartCard.vue'
import { baseOption, axisStyle, splitLineStyle } from './_theme.js'

use([CanvasRenderer, BarChart, GridComponent, TooltipComponent])

const data = ref(null)
const loading = ref(false)
const hasData = computed(() => data.value && data.value.companies.length > 0)

onMounted(async () => {
  loading.value = true
  try { data.value = await api.getCompanies() }
  finally { loading.value = false }
})

const option = computed(() => {
  if (!data.value) return baseOption
  const items = data.value.companies.slice(0, 20).reverse()
  return {
    ...baseOption,
    tooltip: { ...baseOption.tooltip, trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 140, right: 30, top: 8, bottom: 24 },
    xAxis: { type: 'value', ...axisStyle, splitLine: splitLineStyle },
    yAxis: { type: 'category', data: items.map(c => c.name), ...axisStyle },
    series: [{
      type: 'bar',
      data: items.map(c => c.count),
      barWidth: '60%',
      itemStyle: { color: '#ff9500', borderRadius: [0, 6, 6, 0] },
      label: { show: true, position: 'right', color: '#6e6e73', fontSize: 11, fontWeight: 500 }
    }]
  }
})
</script>
