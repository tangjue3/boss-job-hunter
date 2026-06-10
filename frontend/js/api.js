// api.js - Backend API client

const API = {
  base: '',

  async get(path, params = {}) {
    const url = new URL(this.base + path, location.origin)
    Object.entries(params).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) {
        url.searchParams.set(k, v)
      }
    })
    const res = await fetch(url)
    if (!res.ok) throw new Error(`API ${path} failed: ${res.status}`)
    return res.json()
  },

  // Jobs
  listJobs: (opts) => API.get('/api/jobs', opts),
  getJob: (url) => API.get('/api/jobs/' + encodeURIComponent(url)),
  getFilters: () => API.get('/api/jobs/filters'),

  // Stats
  getOverview: () => API.get('/api/stats/overview'),
  getSalary: () => API.get('/api/stats/salary'),
  getLocations: () => API.get('/api/stats/locations'),
  getCompanies: () => API.get('/api/stats/companies'),
  getIndustries: () => API.get('/api/stats/industries'),
  getScales: () => API.get('/api/stats/scales'),
  getStages: () => API.get('/api/stats/stages'),
  getWelfare: () => API.get('/api/stats/welfare'),
  getSkills: () => API.get('/api/stats/skills'),
}
