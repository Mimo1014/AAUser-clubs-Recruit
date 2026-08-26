const cloud = require('wx-server-sdk')
const axios = require('axios')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

const MAX_CONTEXT = 10
const sessionStore = new Map()

const FALLBACK_QA = [
  {
    question: '报名流程',
    answer: '报名流程：进入社团详情页 -> 选择报名类型（社员/干事）-> 填写申请信息并上传照片 -> 提交后等待审核。'
  },
  {
    question: '社员和干事区别',
    answer: '社员侧重参与活动；干事通常需要承担组织工作，审核流程更严格，可能包含面试。'
  },
  {
    question: '照片要求',
    answer: '建议上传清晰正脸照，避免过度遮挡，大小通常控制在 2MB 以内。'
  },
  {
    question: '招新时间',
    answer: '招新时间以学校和社团公告为准，一般会在开学季集中开放。'
  }
]

function nowText() {
  const now = new Date()
  return `${`${now.getHours()}`.padStart(2, '0')}:${`${now.getMinutes()}`.padStart(2, '0')}`
}

function pickRelatedQA(question, qaList) {
  if (!question) return []
  const q = question.toLowerCase()
  return (qaList || [])
    .filter(item => {
      const target = `${item.question || ''}${item.answer || ''}`.toLowerCase()
      return q.split('').some(ch => ch && target.includes(ch))
    })
    .slice(0, 5)
}

async function loadKnowledge(question) {
  try {
    const res = await db.collection('ai_knowledge').where({
      type: 'faq',
      enabled: true
    }).limit(50).get()

    const qaList = (res.data || []).map(item => ({
      question: item.question,
      answer: item.answer
    }))

    if (!qaList.length) return pickRelatedQA(question, FALLBACK_QA)
    return pickRelatedQA(question, qaList)
  } catch (e) {
    console.error('加载知识库失败:', e)
    return pickRelatedQA(question, FALLBACK_QA)
  }
}

async function loadClubData(question) {
  if (!question) return []

  const hitKeywords = ['社团', '部门', '招新', '联系方式', '社员', '干事']
  const shouldQuery = hitKeywords.some(k => question.includes(k))
  if (!shouldQuery) return []

  try {
    const res = await db.collection('clubs')
      .field({ name: true, description: true, departments: true, contact: true, recruitCount: true, status: true })
      .limit(20)
      .get()

    return (res.data || []).filter(c => c.status !== 'inactive').map(item => ({
      name: item.name,
      description: item.description,
      departments: item.departments || [],
      contact: item.contact || '',
      recruitCount: item.recruitCount || 0,
      status: item.status || 'active'
    }))
  } catch (e) {
    console.error('查询社团数据失败:', e)
    return []
  }
}

async function loadMyApplications(openid, question) {
  if (!openid || !question) return []
  if (!/申请|审核|进度|面试/.test(question)) return []

  try {
    const res = await db.collection('applications')
      .where({ openid })
      .field({ clubId: true, status: true, rejectReason: true, interviewTime: true, interviewLocation: true, updateTime: true })
      .limit(20)
      .get()
    return res.data || []
  } catch (e) {
    console.error('查询申请记录失败:', e)
    return []
  }
}

function buildSystemPrompt({ relatedQA, clubs, myApplications }) {
  return `你是“百团大战”小程序的智能助手“团团助手”。\n请用简洁、友好的中文回答。\n\n知识库FAQ：${JSON.stringify(relatedQA)}\n\n社团数据：${JSON.stringify(clubs)}\n\n当前用户申请数据：${JSON.stringify(myApplications)}\n\n规则：\n1) 只回答与社团招新相关的问题；\n2) 若用户问申请进度，只能基于当前用户申请数据回答；\n3) 若信息不足，明确说明并给出可操作建议；\n4) 不要编造不存在的社团或审核结果。`
}

async function callVolcEngine({ messages }) {
  const endpoint = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions'
  const apiKey = '05a78d3b-1a13-447f-aba9-70dc4b2a22a8'
  const model = 'ep-20260327221007-jmp2z'

  const response = await axios.post(
    endpoint,
    {
      model,
      messages,
      temperature: 0.6,
      max_tokens: 800
    },
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      timeout: 25000
    }
  )

  const content = response?.data?.choices?.[0]?.message?.content
  return content || ''
}

async function chat(event, wxContext) {
  const openid = wxContext.OPENID
  if (!openid) return { success: false, error: '请先登录后再使用团团助手' }

  const { message = '', sessionId = '' } = event || {}
  const userMessage = (message || '').trim()
  if (!userMessage) return { success: false, error: '请输入问题后再发送' }

  const sid = sessionId || `${openid}-default`
  const history = sessionStore.get(sid) || []

  const relatedQA = await loadKnowledge(userMessage)
  const clubs = await loadClubData(userMessage)
  const myApplications = await loadMyApplications(openid, userMessage)

  const contextHistory = history.slice(-MAX_CONTEXT)
  const messages = [
    { role: 'system', content: buildSystemPrompt({ relatedQA, clubs, myApplications }) },
    ...contextHistory.map(item => ({ role: item.role, content: item.content })),
    { role: 'user', content: userMessage }
  ]

  try {
    const reply = await callVolcEngine({ messages })

    const newHistory = [
      ...contextHistory,
      { role: 'user', content: userMessage, time: nowText() },
      { role: 'assistant', content: reply || '抱歉，我暂时没有整理出合适答案，请稍后重试。', time: nowText() }
    ].slice(-MAX_CONTEXT)

    sessionStore.set(sid, newHistory)

    return {
      success: true,
      data: {
        reply: newHistory[newHistory.length - 1].content,
        sessionId: sid,
        contextCount: newHistory.length
      }
    }
  } catch (error) {
    const errDetail = error?.response?.data || error?.message || String(error)
    console.error('AI API 调用失败, status:', error?.response?.status, '详情:', JSON.stringify(errDetail))
    if (error.code === 'ECONNABORTED') return { success: false, error: '团团助手响应超时，请稍后重试' }
    const statusCode = error?.response?.status
    if (statusCode === 401) return { success: false, error: 'API密钥无效，请检查VOLCENGINE_API_KEY配置' }
    if (statusCode === 404) return { success: false, error: `模型ID不存在，请在环境变量VOLCENGINE_MODEL中设置正确的推理接入点ID（ep-xxx格式），当前: ${process.env.VOLCENGINE_MODEL || '未设置'}` }
    if (statusCode === 400) return { success: false, error: `请求参数错误: ${JSON.stringify(errDetail)}` }
    return { success: false, error: `AI服务错误(${statusCode || 'unknown'}): ${typeof errDetail === 'string' ? errDetail : JSON.stringify(errDetail)}` }
  }
}

exports.main = async (event) => {
  const wxContext = cloud.getWXContext()
  const action = event?.action || 'chat'

  if (action === 'chat') return chat(event, wxContext)

  if (action === 'clearSession') {
    const sid = event?.sessionId
    if (sid) sessionStore.delete(sid)
    return { success: true }
  }

  return { success: false, error: '不支持的操作类型' }
}
