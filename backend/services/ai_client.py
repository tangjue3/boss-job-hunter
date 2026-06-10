"""
AI Client - OpenAI兼容API调用服务
"""

import json
import httpx
from typing import Optional

from ..config import AI_CONFIG


class AIClient:
    """OpenAI兼容API客户端"""

    def __init__(self):
        self.base_url = AI_CONFIG.get("base_url", "").rstrip("/")
        self.api_key = AI_CONFIG.get("api_key", "")
        self.model = AI_CONFIG.get("model", "gpt-4o")

    async def chat(
        self,
        messages: list[dict],
        temperature: float = 0.7,
        max_tokens: int = 2000
    ) -> str:
        """
        调用AI生成回复（带重试）

        Args:
            messages: 对话历史 [{"role": "system/user/assistant", "content": "..."}]
            temperature: 温度参数
            max_tokens: 最大token数

        Returns:
            AI回复文本
        """
        if not self.base_url or not self.api_key:
            raise ValueError("请先配置AI API信息 (base_url 和 api_key)")

        # 如果base_url已经包含/v1，直接用/chat/completions
        # 否则加/v1/chat/completions
        if self.base_url.endswith('/v1'):
            url = f"{self.base_url}/chat/completions"
        else:
            url = f"{self.base_url}/v1/chat/completions"

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens
        }

        # 带重试的请求
        import asyncio
        import logging
        logger = logging.getLogger(__name__)

        max_attempts = 3
        last_error = None

        for attempt in range(max_attempts):
            try:
                async with httpx.AsyncClient(timeout=90.0) as client:
                    response = await client.post(url, headers=headers, json=payload)
                    response.raise_for_status()
                    result = response.json()
                    return result["choices"][0]["message"]["content"]
            except (httpx.HTTPStatusError, httpx.RequestError) as e:
                last_error = e
                if attempt < max_attempts - 1:
                    wait = 2 ** attempt
                    logger.warning(f"AI请求失败 (第{attempt+1}次)，{wait}秒后重试: {e}")
                    await asyncio.sleep(wait)
                continue

        # 所有重试都失败
        raise Exception(f"AI请求失败（已重试{max_attempts}次）: {last_error}")

    async def chat_json(
        self,
        messages: list[dict],
        temperature: float = 0.7,
        max_tokens: int = 2000
    ) -> dict:
        """
        调用AI并解析JSON响应

        Returns:
            解析后的JSON对象
        """
        response_text = await self.chat(messages, temperature, max_tokens)

        # 尝试多种方式提取JSON
        json_str = response_text.strip()

        # 处理markdown代码块
        if "```json" in response_text:
            json_str = response_text.split("```json")[1].split("```")[0].strip()
        elif "```" in response_text:
            json_str = response_text.split("```")[1].split("```")[0].strip()
        else:
            # 尝试找到JSON开始和结束
            start = json_str.find("{")
            end = json_str.rfind("}")
            if start != -1 and end != -1 and end > start:
                json_str = json_str[start:end+1]

        try:
            return json.loads(json_str)
        except json.JSONDecodeError:
            # 如果解析失败，返回一个默认结构
            return {
                "analysis": {
                    "hr_intent": "无法解析AI回复",
                    "risk_level": "low"
                },
                "options": [
                    {
                        "id": 1,
                        "strategy_name": "默认回复",
                        "reply": response_text[:500]  # 原始文本作为回复
                    }
                ]
            }


# 单例
ai_client = AIClient()
