// popup.js - 详情抓取器控制面板
// 插件2 (detail-scout) 专用：导入JSON→抓详情→断点续抓→导出

const captureBtn = document.getElementById('captureBtn')
const resumeBtn = document.getElementById('resumeBtn')
const downloadJsonBtn = document.getElementById('downloadJsonBtn')
const countBtn = document.getElementById('countBtn')
const clearBtn = document.getElementById('clearBtn')
const fileInput = document.getElementById('fileInput')
const importInfo = document.getElementById('importInfo')
const status = document.getElementById('status')
const detailsInput = document.getElementById('detailsInput')
const skipExisting = document.getElementById('skipExisting')
const safeMode = document.getElementById('safeMode')
const dbStats = document.getElementById('dbStats')

const DB_NAME = 'bossScoutDetail'
const DB_VERSION = 1
const STORE = 'details'

// 状态（内存）
let importList = []         // 导入的列表 [{detailUrl, title, ...}]
let queue = []              // 待抓队列
let inProgress = false      // 抓取中标志
let progress = { done: 0, failed: 0 }

// ============= IndexedDB 封装 =============
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = (e) => {
      const db = e.target.result
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'detailUrl' })
        store.createIndex('firstSeenAt', 'firstSeenAt', { unique: false })
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'key' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

// meta: 存"上次抓到的URL索引"等断点信息
async function setMeta(key, value) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('meta', 'readwrite')
    tx.objectStore('meta').put({ key, value })
    tx.oncomplete = () => { db.close(); resolve() }
    tx.onerror = () => { db.close(); reject(tx.error) }
  })
}

async function getMeta(key) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('meta', 'readonly')
    const req = tx.objectStore('meta').get(key)
    req.onsuccess = () => { db.close(); resolve(req.result?.value) }
    req.onerror = () => { db.close(); reject(req.error) }
  })
}

async function saveDetail(detail) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    const data = { ...detail, lastSeenAt: Date.now() }
    const getReq = store.get(detail.detailUrl)
    getReq.onsuccess = () => {
      if (getReq.result) {
        data.firstSeenAt = getReq.result.firstSeenAt
      } else {
        data.firstSeenAt = Date.now()
      }
      store.put(data)
    }
    tx.oncomplete = () => { db.close(); resolve() }
    tx.onerror = () => { db.close(); reject(tx.error) }
  })
}

async function getAllDetails() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).getAll()
    req.onsuccess = () => { db.close(); resolve(req.result || []) }
    req.onerror = () => { db.close(); reject(req.error) }
  })
}

async function hasDetail(url) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).getKey(url)
    req.onsuccess = () => { db.close(); resolve(!!req.result) }
    req.onerror = () => { db.close(); reject(req.error) }
  })
}

async function countDetails() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).count()
    req.onsuccess = () => { db.close(); resolve(req.result) }
    req.onerror = () => { db.close(); reject(req.error) }
  })
}

async function clearDB() {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE, 'meta'], 'readwrite')
    tx.objectStore(STORE).clear()
    tx.objectStore('meta').clear()
    tx.oncomplete = () => { db.close(); resolve() }
    tx.onerror = () => { db.close(); reject(tx.error) }
  })
}

// ============= 导入JSON =============
fileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0]
  if (!file) return
  try {
    const text = await file.text()
    const data = JSON.parse(text)
    if (!data.jobs || !Array.isArray(data.jobs)) {
      throw new Error('JSON 格式不对：缺少 jobs 数组')
    }
    importList = data.jobs.filter(j => j.detailUrl)
    importInfo.style.display = 'block'
    importInfo.innerHTML = `✅ 已导入：<strong>${importList.length}</strong> 个岗位<br>📅 来源：${data.capturedAt?.substring(0, 10) || '未知'}`
    captureBtn.disabled = false
    status.className = 'status success'
    status.textContent = `✅ 导入成功，可以开始抓详情`
  } catch (err) {
    importInfo.style.display = 'block'
    importInfo.innerHTML = `❌ 导入失败：${err.message}`
    status.className = 'status error'
    status.textContent = '❌ ' + err.message
  }
})

// ============= 主流程 =============
captureBtn.addEventListener('click', () => startCapture(false))
resumeBtn.addEventListener('click', () => startCapture(true))

async function startCapture(isResume) {
  if (inProgress) {
    status.textContent = '⚠️ 正在抓取中，请先停止'
    return
  }
  if (importList.length === 0) {
    status.className = 'status error'
    status.textContent = '❌ 请先导入列表JSON'
    return
  }

  // 构建待抓队列
  const maxCount = parseInt(detailsInput.value, 10) || 0
  let candidates = importList.slice()
  if (maxCount > 0) candidates = candidates.slice(0, maxCount)

  // 跳过已抓（可选）
  if (skipExisting.checked) {
    const filtered = []
    let skipped = 0
    for (const job of candidates) {
      const exists = await hasDetail(job.detailUrl)
      if (!exists) {
        filtered.push(job)
      } else {
        skipped++
      }
    }
    if (skipped > 0) {
      status.textContent = `⏭️ 已跳过 ${skipped} 个抓过的，待抓 ${filtered.length} 个`
      await sleep(1500)
    }
    candidates = filtered
  }

  if (candidates.length === 0) {
    status.className = 'status success'
    status.textContent = '🎉 所有岗位都已抓过'
    return
  }

  const safe = safeMode?.checked ?? true

  // 反检测: 单批最多 30 个（仅安全模式，避免一次抓太多触发风控）
  if (safe && candidates.length > 30) {
    candidates = candidates.slice(0, 30)
    status.textContent = `🛡️ 安全模式: 单批最多 30 个，本批只抓 30 个`
    await sleep(2000)
  }

  // 反检测: 启动延迟 5-15 秒（仅安全模式，看起来像"点完按钮先去倒水"）
  if (safe) {
    const startDelay = 5 + Math.floor(Math.random() * 11)  // 5-15 秒
    for (let s = startDelay; s > 0; s--) {
      status.textContent = `🛡️ ${s} 秒后开始抓取（反检测延迟）...`
      await sleep(1000)
    }
  }

  queue = candidates.slice()
  inProgress = true
  progress = { done: 0, failed: 0 }
  captureBtn.disabled = true
  resumeBtn.disabled = true
  downloadJsonBtn.disabled = true

  // 记断点（保存当前队列的URL列表）
  await setMeta('queue', queue.map(j => j.detailUrl))
  await setMeta('listSource', importList)

  for (let i = 0; i < queue.length; i++) {
    const job = queue[i]
    status.textContent = `🔍 [${i + 1}/${queue.length}] ${job.title?.substring(0, 16)}...`
    try {
      const newTab = await chrome.tabs.create({ url: job.detailUrl, active: false })
      // 反检测: 安全模式用 3-7 秒；激进模式用 2-3 秒
      const waitTime = safe
        ? 3000 + Math.random() * 4000
        : 2000 + Math.random() * 1000
      await sleep(waitTime)
      const result = await extractDetailFromTab(newTab.id)

      // 反检测: 模拟停留再关 Tab（安全模式）
      if (safe) {
        await sleep(1000 + Math.random() * 2000)
      }

      await chrome.tabs.remove(newTab.id)

      if (result.ok && result.data.isDetail) {
        const merged = { ...job, ...result.data, detailUrl: job.detailUrl }
        delete merged.diagnose
        await saveDetail(merged)
        progress.done++
      } else {
        progress.failed++
      }
    } catch (e) {
      console.error('抓详情失败:', job.title, e)
      progress.failed++
    }

    // 反检测: 连续失败暂停（仅安全模式）
    if (safe && progress.failed >= 3 && (progress.failed % 3 === 0)) {
      status.textContent = `⚠️ 连续失败 ${progress.failed} 个，暂停 5 分钟防风控...`
      for (let s = 0; s < 300; s++) {
        if (!inProgress) break
        await sleep(1000)
      }
      // 连续失败 5 次自动停止
      if (progress.failed >= 5) {
        status.textContent = `🛑 连续失败过多，自动停止。已抓 ${progress.done}，失败 ${progress.failed}`
        break
      }
    }

    // 反检测: 随机休息间隔
    const nextBreakIn = safe ? (3 + Math.floor(Math.random() * 3)) : 5
    if ((i + 1) % nextBreakIn === 0 && i < queue.length - 1) {
      const breakTime = safe ? (5000 + Math.random() * 7000) : 4000
      status.textContent = `⏸️ [${i + 1}/${queue.length}] 休息 ${Math.round(breakTime/1000)} 秒防验证码...`
      await sleep(breakTime)
    }
  }

  // 抓完清队列
  await setMeta('queue', [])

  const totalCount = await countDetails()
  status.className = 'status success'
  status.textContent = `🎉 完成：成功 ${progress.done}，失败 ${progress.failed}，数据库共 ${totalCount} 个`
  dbStats.style.display = 'block'
  dbStats.innerHTML = `📦 数据库：<strong>${totalCount}</strong> 个详情`
  downloadJsonBtn.disabled = false

  inProgress = false
  captureBtn.disabled = false
  resumeBtn.disabled = false
}

downloadJsonBtn.addEventListener('click', async () => {
  const details = await getAllDetails()
  if (details.length === 0) {
    status.className = 'status error'
    status.textContent = '❌ 数据库为空'
    return
  }
  const data = {
    capturedAt: new Date().toISOString(),
    count: details.length,
    jobs: details
  }
  const json = JSON.stringify(data, null, 2)
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const ts = formatTimestamp()
  a.download = `boss-detail-${ts}.json`
  a.click()
  URL.revokeObjectURL(url)
  status.className = 'status success'
  status.textContent = `📄 已下载 boss-detail-${ts}.json（${details.length} 个）`
})

// 格式：2026-06-05_143052（精确到秒）
function formatTimestamp() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

countBtn.addEventListener('click', async () => {
  const n = await countDetails()
  const remainingQueue = (await getMeta('queue')) || []
  dbStats.style.display = 'block'
  dbStats.innerHTML = `📦 已抓：<strong>${n}</strong> 个 · ⏳ 队列中：<strong>${remainingQueue.length}</strong> 个`
})

clearBtn.addEventListener('click', async () => {
  if (!confirm('确定要清空数据库吗？此操作不可恢复！')) return
  await clearDB()
  dbStats.style.display = 'none'
  status.className = 'status success'
  status.textContent = '🗑️ 数据库已清空'
  downloadJsonBtn.disabled = true
  resumeBtn.disabled = true
})

// ============= 工具函数 =============
async function extractDetailFromTab(tabId) {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, { action: 'extractDetail' }, (resp) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error: '页面没响应' })
        return
      }
      resolve(resp || { ok: false, error: '无响应' })
    })
  })
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms))
}

// 启动时检查断点
;(async () => {
  try {
    const n = await countDetails()
    const remainingQueue = (await getMeta('queue')) || []
    if (n > 0 || remainingQueue.length > 0) {
      dbStats.style.display = 'block'
      dbStats.innerHTML = `📦 已抓：<strong>${n}</strong> 个 · ⏳ 队列中：<strong>${remainingQueue.length}</strong> 个`
      if (remainingQueue.length > 0) {
        resumeBtn.disabled = false
        status.className = 'status success'
        status.textContent = `▶️ 发现 ${remainingQueue.length} 个未完成的，可点"断点续抓"继续`
      } else {
        downloadJsonBtn.disabled = false
      }
    }
  } catch (e) { /* DB 还没建, 忽略 */ }
})()
