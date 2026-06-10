"""
Chat API: HR对话助手的后端接口
"""

import json
import asyncio
import logging
from typing import Optional
from datetime import datetime

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..db import query, query_one, execute
from ..services.ai_client import ai_client
from ..services.prompts import build_system_prompt

router = APIRouter()
logger = logging.getLogger(__name__)


# ============================================
# 请求/响应模型
# ============================================

class CreateSessionRequest(BaseModel):
    hr_name: Optional[str] = ""
    hr_company: Optional[str] = ""
    job_title: Optional[str] = ""
    job_id: Optional[int] = None


class SendMessageRequest(BaseModel):
    session_id: int
    hr_message: str


class SelectOptionRequest(BaseModel):
    message_id: int
    option_id: int


class SessionResponse(BaseModel):
    id: int
    hr_name: Optional[str]
    hr_company: Optional[str]
    job_title: Optional[str]
    session_title: Optional[str]
    negotiation_stage: str
    created_at: str
    updated_at: str


class MessageResponse(BaseModel):
    id: int
    role: str
    content: str
    ai_options: Optional[list] = None
    selected_option_id: Optional[int] = None
    ai_analysis: Optional[dict] = None
    created_at: str


# ============================================
# 会话管理接口
# ============================================

@router.get("/sessions")
async def list_sessions():
    """获取所有会话列表"""
    sessions = query("""
        SELECT id, hr_name, hr_company, job_title, session_title,
               negotiation_stage, created_at, updated_at
        FROM chat_sessions
        ORDER BY updated_at DESC
    """)
    return {"sessions": sessions}


@router.post("/sessions")
async def create_session(req: CreateSessionRequest):
    """创建新会话"""
    # 自动生成会话标题
    if req.job_title and req.hr_company:
        session_title = f"{req.job_title} - {req.hr_company}"
    elif req.hr_company:
        session_title = req.hr_company
    elif req.job_title:
        session_title = req.job_title
    else:
        session_title = f"新会话 {datetime.now().strftime('%m-%d %H:%M')}"

    session_id = execute("""
        INSERT INTO chat_sessions (job_id, hr_name, hr_company, job_title, session_title)
        VALUES (%s, %s, %s, %s, %s)
    """, (req.job_id, req.hr_name, req.hr_company, req.job_title, session_title))

    return {
        "id": session_id,
        "session_title": session_title
    }


@router.get("/sessions/{session_id}")
async def get_session(session_id: int):
    """获取单个会话详情"""
    session = query_one("""
        SELECT * FROM chat_sessions WHERE id = %s
    """, (session_id,))

    if not session:
        raise HTTPException(status_code=404, detail="会话不存在")

    # 获取消息历史
    messages = query("""
        SELECT id, role, content, ai_options, selected_option_id,
               ai_analysis, created_at
        FROM chat_messages
        WHERE session_id = %s
        ORDER BY created_at
    """, (session_id,))

    # 解析JSON字段
    for msg in messages:
        if msg.get('ai_options'):
            msg['ai_options'] = json.loads(msg['ai_options']) if isinstance(msg['ai_options'], str) else msg['ai_options']
        if msg.get('ai_analysis'):
            msg['ai_analysis'] = json.loads(msg['ai_analysis']) if isinstance(msg['ai_analysis'], str) else msg['ai_analysis']

    return {
        "session": session,
        "messages": messages
    }


@router.delete("/sessions/{session_id}")
async def delete_session(session_id: int):
    """删除会话"""
    result = execute("DELETE FROM chat_sessions WHERE id = %s", (session_id,))
    return {"success": True, "deleted": result}


# ============================================
# 消息接口
# ============================================

@router.post("/messages")
async def send_message(req: SendMessageRequest):
    """
    发送HR消息，获取AI回复

    流程：
    1. 保存HR消息到数据库
    2. 加载会话历史上下文
    3. 调用AI生成3个选项
    4. 保存AI回复到数据库
    5. 返回给前端
    """
    # 1. 检查会话是否存在
    session = query_one("SELECT * FROM chat_sessions WHERE id = %s", (req.session_id,))
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在")

    # 2. 保存HR消息
    hr_msg_id = execute("""
        INSERT INTO chat_messages (session_id, role, content)
        VALUES (%s, 'hr', %s)
    """, (req.session_id, req.hr_message))

    # 3. 加载历史消息
    history = query("""
        SELECT role, content FROM chat_messages
        WHERE session_id = %s AND role IN ('hr', 'you')
        ORDER BY created_at
    """, (req.session_id,))

    # 4. 构建AI上下文
    user_context = {
        "hr_profile": session.get('hr_profile'),
        "negotiation_stage": session.get('negotiation_stage', 'initial_contact')
    }
    system_prompt = build_system_prompt(user_context)

    messages = [{"role": "system", "content": system_prompt}]

    # 加入历史对话
    for msg in history:
        role = "user" if msg['role'] == 'hr' else "assistant"
        messages.append({"role": role, "content": msg['content'][:500]})

    # 加入当前HR消息
    messages.append({"role": "user", "content": f"[HR最新消息] {req.hr_message}"})

    # 5. 调用AI生成回复（带重试）
    max_retries = 3
    ai_response = None
    last_error = None

    for attempt in range(max_retries):
        try:
            ai_response = await ai_client.chat_json(messages)
            break
        except Exception as e:
            last_error = e
            logger.warning(f"AI调用失败 (尝试 {attempt+1}/{max_retries}): {e}")
            if attempt < max_retries - 1:
                await asyncio.sleep(2 ** attempt)  # 指数退避

    if ai_response is None:
        raise HTTPException(status_code=500, detail=f"AI调用失败: {str(last_error)}")

    # 6. 保存AI回复
    ai_msg_id = execute("""
        INSERT INTO chat_messages (session_id, role, content, ai_options, ai_analysis)
        VALUES (%s, 'ai_options', %s, %s, %s)
    """, (
        req.session_id,
        ai_response.get('options', [{}])[0].get('reply', ''),  # 默认内容
        json.dumps(ai_response.get('options', []), ensure_ascii=False),
        json.dumps(ai_response.get('analysis', {}), ensure_ascii=False)
    ))

    # 7. 更新会话时间
    execute("UPDATE chat_sessions SET updated_at = NOW() WHERE id = %s", (req.session_id,))

    return {
        "message_id": ai_msg_id,
        "analysis": ai_response.get('analysis', {}),
        "options": ai_response.get('options', [])
    }


@router.patch("/messages/{message_id}/select")
async def select_option(message_id: int, req: SelectOptionRequest):
    """
    选择AI生成的某个选项

    流程：
    1. 更新消息的selected_option_id
    2. 获取选中的回复内容
    3. 保存为"你发送的消息"
    """
    # 1. 获取AI消息
    ai_msg = query_one("""
        SELECT id, session_id, ai_options FROM chat_messages WHERE id = %s
    """, (message_id,))

    if not ai_msg:
        raise HTTPException(status_code=404, detail="消息不存在")

    # 2. 解析选项
    options = ai_msg.get('ai_options', [])
    if isinstance(options, str):
        options = json.loads(options)

    # 找到选中的选项
    selected_option = None
    for opt in options:
        if opt.get('id') == req.option_id:
            selected_option = opt
            break

    if not selected_option:
        raise HTTPException(status_code=400, detail="选项不存在")

    # 3. 更新AI消息的选中状态
    execute("""
        UPDATE chat_messages SET selected_option_id = %s WHERE id = %s
    """, (req.option_id, message_id))

    # 4. 保存为"你发送的消息"
    you_msg_id = execute("""
        INSERT INTO chat_messages (session_id, role, content, selected_option_id)
        VALUES (%s, 'you', %s, %s)
    """, (ai_msg['session_id'], selected_option.get('reply', ''), req.option_id))

    # 5. 更新会话时间
    execute("UPDATE chat_sessions SET updated_at = NOW() WHERE id = %s", (ai_msg['session_id'],))

    return {
        "success": True,
        "message_id": you_msg_id,
        "selected_reply": selected_option.get('reply', '')
    }


@router.get("/messages/{session_id}")
async def get_messages(session_id: int):
    """获取会话的消息历史"""
    messages = query("""
        SELECT id, role, content, ai_options, selected_option_id,
               ai_analysis, created_at
        FROM chat_messages
        WHERE session_id = %s
        ORDER BY created_at
    """, (session_id,))

    # 解析JSON字段
    for msg in messages:
        if msg.get('ai_options'):
            msg['ai_options'] = json.loads(msg['ai_options']) if isinstance(msg['ai_options'], str) else msg['ai_options']
        if msg.get('ai_analysis'):
            msg['ai_analysis'] = json.loads(msg['ai_analysis']) if isinstance(msg['ai_analysis'], str) else msg['ai_analysis']

    return {"messages": messages}


# ============================================
# 辅助接口
# ============================================

@router.get("/export/{session_id}")
async def export_session(session_id: int):
    """导出会话记录"""
    session = query_one("SELECT * FROM chat_sessions WHERE id = %s", (session_id,))
    messages = query("""
        SELECT * FROM chat_messages WHERE session_id = %s ORDER BY created_at
    """, (session_id,))

    return {
        "session": session,
        "messages": messages
    }


@router.get("/search")
async def search_messages(q: str, session_id: Optional[int] = None):
    """搜索对话内容"""
    sql = """
        SELECT m.id, m.session_id, m.role, m.content, m.created_at,
               s.session_title, s.hr_company
        FROM chat_messages m
        JOIN chat_sessions s ON m.session_id = s.id
        WHERE m.content LIKE %s
    """
    params = [f'%{q}%']

    if session_id:
        sql += " AND m.session_id = %s"
        params.append(session_id)

    sql += " ORDER BY m.created_at DESC LIMIT 50"

    return {"results": query(sql, params)}
