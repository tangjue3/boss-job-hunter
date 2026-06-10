// main.js - Top-level controller

const State = {
  page: 1,
  size: 20,
  total: 0,
  filters: {
    q: '',
    city: '',
    salary_bucket: '',
  },
}

// ==== Init ====
window.addEventListener('DOMContentLoaded', async () => {
  bindEvents()
  await loadOverview()
  await loadFilterOptions()
  await loadJobs()
  await Charts.renderAll()
  window.addEventListener('resize', () => Charts.resizeAll())
})

function bindEvents() {
  document.getElementById('searchInput').addEventListener('input', debounce((e) => {
    State.filters.q = e.target.value
    State.page = 1
    loadJobs()
  }, 400))
  document.getElementById('cityFilter').addEventListener('change', (e) => {
    State.filters.city = e.target.value
    State.page = 1
    loadJobs()
  })
  document.getElementById('salaryFilter').addEventListener('change', (e) => {
    State.filters.salary_bucket = e.target.value
    State.page = 1
    loadJobs()
  })
  document.getElementById('resetBtn').addEventListener('click', () => {
    State.filters = { q: '', city: '', salary_bucket: '' }
    State.page = 1
    document.getElementById('searchInput').value = ''
    document.getElementById('cityFilter').value = ''
    document.getElementById('salaryFilter').value = ''
    loadJobs()
  })
  document.getElementById('modalClose').addEventListener('click', closeModal)
  document.getElementById('modalMask').addEventListener('click', (e) => {
    if (e.target.id === 'modalMask') closeModal()
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal()
  })
}

// ==== Top stats ====
async function loadOverview() {
  try {
    const data = await API.getOverview()
    document.getElementById('statJobs').textContent = data.totalJobs
    document.getElementById('statCompanies').textContent = data.totalCompanies
    document.getElementById('statCities').textContent = data.totalCities
    document.getElementById('statDetails').textContent = data.totalDetails
    const salary = await API.getSalary()
    document.getElementById('statAvg').textContent = salary.avgLabel
    if (data.lastUpdate) {
      const d = new Date(data.lastUpdate)
      document.getElementById('lastUpdate').textContent =
        `数据更新时间：${d.toLocaleString('zh-CN')}`
    }
  } catch (e) {
    console.error('loadOverview', e)
  }
}

async function loadFilterOptions() {
  try {
    const f = await API.getFilters()
    const sel = document.getElementById('cityFilter')
    f.cities.forEach(c => {
      const opt = document.createElement('option')
      opt.value = c.companyLocation
      opt.textContent = `${c.companyLocation} (${c.n})`
      sel.appendChild(opt)
    })
  } catch (e) { console.error('loadFilterOptions', e) }
}

// ==== Job list ====
async function loadJobs() {
  const list = document.getElementById('jobsList')
  list.innerHTML = '<div class="loading">加载中...</div>'
  try {
    const data = await API.listJobs({ ...State.filters, page: State.page, size: State.size })
    State.total = data.total
    document.getElementById('jobsCount').textContent = data.total
    renderJobs(data.jobs)
    renderPagination()
  } catch (e) {
    list.innerHTML = '<div class="loading">加载失败: ' + e.message + '</div>'
  }
}

function renderJobs(jobs) {
  const list = document.getElementById('jobsList')
  if (!jobs.length) {
    list.innerHTML = '<div class="loading">没有匹配的岗位</div>'
    return
  }
  list.innerHTML = jobs.map(j => `
    <div class="job-item" data-url="${escapeHtml(j.detailUrl)}">
      <div class="job-title">${escapeHtml(j.title || '-')}</div>
      <div class="job-salary">${escapeHtml(j.salary || '-')}</div>
      <div class="job-company">${escapeHtml(j.company || '-')}</div>
      <div class="job-location">${escapeHtml(j.companyLocation || '-')}</div>
      <div class="job-action">查看 ›</div>
    </div>
  `).join('')
  list.querySelectorAll('.job-item').forEach(el => {
    el.addEventListener('click', () => openJobDetail(el.dataset.url))
  })
}

function renderPagination() {
  const totalPages = Math.ceil(State.total / State.size) || 1
  const html = []
  html.push(`<button ${State.page <= 1 ? 'disabled' : ''} data-page="1">« 首页</button>`)
  html.push(`<button ${State.page <= 1 ? 'disabled' : ''} data-page="${State.page - 1}">‹ 上一页</button>`)
  html.push(`<span class="page-info">${State.page} / ${totalPages}（共 ${State.total} 条）</span>`)
  html.push(`<button ${State.page >= totalPages ? 'disabled' : ''} data-page="${State.page + 1}">下一页 ›</button>`)
  html.push(`<button ${State.page >= totalPages ? 'disabled' : ''} data-page="${totalPages}">末页 »</button>`)
  document.getElementById('pagination').innerHTML = html.join('')
  document.querySelectorAll('#pagination button').forEach(b => {
    b.addEventListener('click', () => {
      State.page = parseInt(b.dataset.page)
      loadJobs()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    })
  })
}

// ==== Modal ====
async function openJobDetail(url) {
  const mask = document.getElementById('modalMask')
  const content = document.getElementById('modalContent')
  content.innerHTML = '<div class="loading">加载中...</div>'
  mask.style.display = 'flex'
  try {
    const job = await API.getJob(url)
    content.innerHTML = renderJobDetail(job)
  } catch (e) {
    content.innerHTML = '<div class="loading">加载失败: ' + e.message + '</div>'
  }
}

function closeModal() {
  document.getElementById('modalMask').style.display = 'none'
}

function renderJobDetail(j) {
  const welfare = (j.welfare || '').split(' / ').filter(Boolean)
    .map(t => `<span class="welfare-tag">${escapeHtml(t)}</span>`).join('')
  return `
    <h2>${escapeHtml(j.title || '-')}</h2>
    <div class="meta">
      <span>💰 ${escapeHtml(j.salary || '-')}</span>
      <span>🏢 ${escapeHtml(j.company || '-')}</span>
      <span>📍 ${escapeHtml(j.companyLocation || '-')}</span>
      ${j.tags ? `<span>📌 ${escapeHtml(j.tags)}</span>` : ''}
    </div>

    <div class="section">
      <h4>🏢 公司信息</h4>
      <div class="company-info">
        <div class="row"><span class="key">行业</span><span class="val">${escapeHtml(j.companyIndustry || '-')}</span></div>
        <div class="row"><span class="key">规模</span><span class="val">${escapeHtml(j.companyScale || '-')}</span></div>
        <div class="row"><span class="key">融资</span><span class="val">${escapeHtml(j.companyStage || '-')}</span></div>
        <div class="row"><span class="key">HR</span><span class="val">${escapeHtml(j.hr || '-')}</span></div>
      </div>
    </div>

    ${j.jobDescription || j.jobDescriptionFull ? `
    <div class="section">
      <h4>📝 职位描述</h4>
      <div class="jd-text">${escapeHtml(j.jobDescription || j.jobDescriptionFull)}</div>
    </div>` : ''}

    ${j.jobRequirements ? `
    <div class="section">
      <h4>📋 任职要求</h4>
      <div class="jd-text">${escapeHtml(j.jobRequirements)}</div>
    </div>` : ''}

    ${welfare ? `
    <div class="section">
      <h4>🎁 福利</h4>
      <div class="welfare-tags">${welfare}</div>
    </div>` : ''}

    ${j.companyIntro ? `
    <div class="section">
      <h4>🏛️ 公司介绍</h4>
      <div class="jd-text">${escapeHtml(j.companyIntro)}</div>
    </div>` : ''}

    <a class="apply-link" href="${escapeHtml(j.detailUrl)}" target="_blank">→ 打开 Boss直聘原页</a>
  `
}

// ==== Utils ====
function escapeHtml(s) {
  if (s == null) return ''
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function debounce(fn, ms) {
  let t
  return (...args) => {
    clearTimeout(t)
    t = setTimeout(() => fn(...args), ms)
  }
}
