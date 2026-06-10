// charts.js - ECharts visualizations

const Charts = {
  instances: {},

  init(id) {
    if (this.instances[id]) {
      this.instances[id].dispose()
    }
    const el = document.getElementById(id)
    if (!el) return null
    const chart = echarts.init(el, 'light', { renderer: 'canvas' })
    this.instances[id] = chart
    return chart
  },

  resizeAll() {
    Object.values(this.instances).forEach(c => c && c.resize())
  },

  async renderSalary() {
    const data = await API.getSalary()
    const chart = this.init('chartSalary')
    if (!chart) return
    chart.setOption({
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 16, top: 30, bottom: 30 },
      xAxis: { type: 'category', data: data.buckets, axisLabel: { rotate: 30 } },
      yAxis: { type: 'value', name: '岗位数' },
      series: [{
        type: 'bar',
        data: data.counts,
        itemStyle: {
          color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: '#7c3aed' },
              { offset: 1, color: '#a78bfa' }
            ]}
        },
        label: { show: true, position: 'top', fontSize: 11 }
      }]
    })
  },

  async renderLocations() {
    const data = await API.getLocations()
    const chart = this.init('chartLocations')
    if (!chart) return
    chart.setOption({
      tooltip: { trigger: 'item' },
      grid: { left: 100, right: 16, top: 16, bottom: 30 },
      xAxis: { type: 'value' },
      yAxis: { type: 'category', data: data.cities.map(c => c.name).reverse(), axisLabel: { fontSize: 11 } },
      series: [{
        type: 'bar',
        data: data.cities.map(c => c.count).reverse(),
        itemStyle: { color: '#06b6d4' },
        label: { show: true, position: 'right', fontSize: 11 }
      }]
    })
  },

  async renderIndustries() {
    const data = await API.getIndustries()
    const chart = this.init('chartIndustries')
    if (!chart) return
    if (!data.industries.length) {
      chart.setOption({ title: { text: '暂无数据\n（详情数据不足）', left: 'center', top: 'center', textStyle: { color: '#94a3b8', fontSize: 13 } } })
      return
    }
    chart.setOption({
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      series: [{
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: true,
        label: { show: true, formatter: '{b}\n{d}%', fontSize: 11 },
        data: data.industries
      }]
    })
  },

  async renderScales() {
    const data = await API.getScales()
    const chart = this.init('chartScales')
    if (!chart) return
    if (!data.scales.length) {
      chart.setOption({ title: { text: '暂无数据', left: 'center', top: 'center', textStyle: { color: '#94a3b8', fontSize: 13 } } })
      return
    }
    chart.setOption({
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      series: [{
        type: 'pie',
        radius: '70%',
        label: { formatter: '{b}\n{c}', fontSize: 11 },
        data: data.scales
      }]
    })
  },

  async renderCompanies() {
    const data = await API.getCompanies()
    const chart = this.init('chartCompanies')
    if (!chart) return
    const names = data.companies.map(c => c.name).reverse()
    const counts = data.companies.map(c => c.count).reverse()
    chart.setOption({
      tooltip: { trigger: 'axis' },
      grid: { left: 140, right: 30, top: 16, bottom: 30 },
      xAxis: { type: 'value' },
      yAxis: { type: 'category', data: names, axisLabel: { fontSize: 11 } },
      series: [{
        type: 'bar',
        data: counts,
        itemStyle: { color: '#f59e0b' },
        label: { show: true, position: 'right', fontSize: 11 }
      }]
    })
  },

  async renderSkills() {
    const data = await API.getSkills()
    const chart = this.init('chartSkills')
    if (!chart) return
    if (!data.skills.length) {
      chart.setOption({ title: { text: '暂无数据（需要更多详情JD）', left: 'center', top: 'center', textStyle: { color: '#94a3b8', fontSize: 13 } } })
      return
    }
    const items = data.skills.slice(0, 30)
    chart.setOption({
      tooltip: {},
      series: [{
        type: 'wordCloud',
        shape: 'circle',
        left: 'center', top: 'center',
        width: '95%', height: '95%',
        sizeRange: [12, 42],
        rotationRange: [-30, 30],
        gridSize: 6,
        textStyle: { fontFamily: 'sans-serif', color: () => {
          const colors = ['#7c3aed', '#4f46e5', '#06b6d4', '#f59e0b', '#10b981', '#ec4899']
          return colors[Math.floor(Math.random() * colors.length)]
        }},
        data: items.map(s => ({ name: s.name, value: s.count }))
      }]
    })
  },

  async renderWelfare() {
    const data = await API.getWelfare()
    const chart = this.init('chartWelfare')
    if (!chart) return
    if (!data.tags.length) {
      chart.setOption({ title: { text: '暂无数据', left: 'center', top: 'center', textStyle: { color: '#94a3b8', fontSize: 13 } } })
      return
    }
    const items = data.tags.slice(0, 12)
    chart.setOption({
      tooltip: { trigger: 'item' },
      series: [{
        type: 'pie',
        radius: '60%',
        label: { formatter: '{b}\n{c}', fontSize: 10 },
        data: items
      }]
    })
  },

  async renderStages() {
    const data = await API.getStages()
    const chart = this.init('chartStages')
    if (!chart) return
    if (!data.stages.length) {
      chart.setOption({ title: { text: '暂无数据', left: 'center', top: 'center', textStyle: { color: '#94a3b8', fontSize: 13 } } })
      return
    }
    chart.setOption({
      tooltip: { trigger: 'item' },
      series: [{
        type: 'pie',
        radius: ['40%', '70%'],
        label: { formatter: '{b}\n{d}%', fontSize: 11 },
        data: data.stages
      }]
    })
  },

  async renderAll() {
    // Render in parallel; failures shouldn't break the page
    const tasks = [
      this.renderSalary(),
      this.renderLocations(),
      this.renderIndustries(),
      this.renderScales(),
      this.renderCompanies(),
      this.renderSkills(),
      this.renderWelfare(),
      this.renderStages(),
    ]
    const results = await Promise.allSettled(tasks)
    results.forEach((r, i) => {
      if (r.status === 'rejected') {
        console.error('Chart render failed:', i, r.reason)
      }
    })
  }
}

// ECharts wordCloud extension
if (typeof echarts !== 'undefined') {
  echarts.registerLoading = echarts.registerLoading || function() {}
}

// Load wordCloud extension
;(async () => {
  try {
    await loadScript('https://cdn.jsdelivr.net/npm/echarts-wordcloud@2.1.0/dist/echarts-wordcloud.min.js')
  } catch (e) {
    console.warn('wordCloud lib not loaded', e)
  }
})()

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = src
    s.onload = resolve
    s.onerror = reject
    document.head.appendChild(s)
  })
}
