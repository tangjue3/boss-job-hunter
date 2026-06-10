import { defineStore } from 'pinia'
import api from '@/api'

export const useJobsStore = defineStore('jobs', {
  state: () => ({
    // Top stats
    overview: { totalJobs: 0, totalDetails: 0, totalCompanies: 0, totalCities: 0, lastUpdate: null },
    salaryStats: { avgLabel: '-', buckets: [], counts: [] },

    // List & filters
    filters: { q: '', city: '', salary_bucket: '' },
    page: 1,
    size: 200,
    total: 0,
    jobs: [],
    loading: false,
    cityOptions: [],

    // Detail
    currentJob: null,
    detailLoading: false
  }),

  actions: {
    async loadOverview() {
      const [ov, sa] = await Promise.all([api.getOverview(), api.getSalary()])
      this.overview = ov
      this.salaryStats = sa
    },

    async loadFilterOptions() {
      const f = await api.getFilters()
      this.cityOptions = f.cities.map(c => ({ value: c.companyLocation, label: `${c.companyLocation} (${c.n})` }))
    },

    async loadJobs() {
      this.loading = true
      try {
        const params = { ...this.filters, page: this.page, size: this.size }
        Object.keys(params).forEach(k => params[k] === '' && delete params[k])
        const data = await api.listJobs(params)
        this.jobs = data.jobs
        this.total = data.total
      } finally {
        this.loading = false
      }
    },

    setFilter(key, value) {
      this.filters[key] = value
      this.page = 1
      this.loadJobs()
    },

    resetFilters() {
      this.filters = { q: '', city: '', salary_bucket: '' }
      this.page = 1
      this.loadJobs()
    },

    setPage(p) {
      this.page = p
      this.loadJobs()
    },

    async openJob(url) {
      this.detailLoading = true
      this.currentJob = null
      try {
        this.currentJob = await api.getJob(url)
      } finally {
        this.detailLoading = false
      }
    },

    closeJob() {
      this.currentJob = null
    }
  }
})
