<template>
  <ChartCard title="薪资分布" subtitle="按最低薪资分桶统计" :loading="loading" :has-data="hasData" empty-text="暂无薪资数据">
    <v-chart class="echarts" :option="option" autoresize />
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
import { useJobsStore } from '@/stores/jobs'
import ChartCard from '@/components/ChartCard.vue'
import { baseOption, axisStyle, splitLineStyle } from './_theme.js'

use([CanvasRenderer, BarChart, GridComponent, TooltipComponent])

const store = useJobsStore()
const data = ref(null)
const loading = ref(false)
const hasData = computed(() => data.value && data.value.counts.some(c => c > 0))

onMounted(async () => {
  loading.value = true
  try { data.value = await api.getSalary() }
  finally { loading.value = false }
})

const option = computed(() => {
  if (!data.value) return baseOption
  return {
    ...baseOption,
    tooltip: {
      ...baseOption.tooltip,
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 113, 227, 0.04)' } },
      formatter: (p) => `<div style="font-size:11px;opacity:0.7">${p[0].name}</div><div style="font-size:14px;font-weight:600;margin-top:2px">${p[0].value} <span style="font-size:11px;opacity:0.7">岗位</span></div>`
    },
    grid: { left: 40, right: 16, top: 16, bottom: 36 },
    xAxis: {
      type: 'category', data: data.value.buckets,
      ...axisStyle,
      axisLabel: { ...axisStyle.axisLabel, rotate: 30 }
    },
    yAxis: { type: 'value', ...axisStyle, splitLine: splitLineStyle },
    series: [{
      type: 'bar',
      data: data.value.counts,
      barWidth: '55%',
      itemStyle: {
        color: '#0071e3',
        borderRadius: [6, 6, 0, 0]
      },
      label: { show: true, position: 'top', color: '#6e6e73', fontSize: 11, fontWeight: 500 }
    }]
  }
})
</script>
