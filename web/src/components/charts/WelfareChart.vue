<template>
  <ChartCard title="福利标签" subtitle="Top 12" :loading="loading" :has-data="hasData" empty-text="暂无福利数据">
    <v-chart class="echarts-tall" :option="option" autoresize />
  </ChartCard>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { PieChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import api from '@/api'
import ChartCard from '@/components/ChartCard.vue'
import { appleTheme, baseOption } from './_theme.js'

use([CanvasRenderer, PieChart, TooltipComponent])

const data = ref(null)
const loading = ref(false)
const hasData = computed(() => data.value && data.value.tags.length > 0)

onMounted(async () => {
  loading.value = true
  try { data.value = await api.getWelfare() }
  finally { loading.value = false }
})

const option = computed(() => {
  if (!data.value) return baseOption
  return {
    ...baseOption,
    tooltip: { ...baseOption.tooltip, trigger: 'item' },
    series: [{
      type: 'pie',
      radius: ['45%', '72%'],
      center: ['50%', '50%'],
      roseType: 'radius',
      label: { show: false },
      labelLine: { show: false },
      data: data.value.tags.slice(0, 12).map((d, i) => ({ ...d, itemStyle: { color: appleTheme.series[i % appleTheme.series.length] } }))
    }]
  }
})
</script>
