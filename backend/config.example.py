"""
Boss Dashboard 后端配置 - 模板文件

【使用方法】
1. 把本文件复制一份，重命名为 config.py
2. 把下面的 your-xxx-here 改成你的真实值
3. config.py 已被 .gitignore 屏蔽，不会泄露到 GitHub

也可以全部走环境变量，把对应 os.environ 的默认值设为占位符即可。
"""

import os

# ============================================
# MySQL 数据库
# ============================================
DB_CONFIG = {
    'host': os.environ.get('BOSS_DB_HOST', 'localhost'),
    'port': int(os.environ.get('BOSS_DB_PORT', '3306')),
    'user': os.environ.get('BOSS_DB_USER', 'root'),
    'password': os.environ.get('BOSS_DB_PASSWORD', 'your-db-password-here'),
    'database': os.environ.get('BOSS_DB_NAME', 'boss'),
    'charset': 'utf8mb4',
}

# ============================================
# 服务器
# ============================================
HOST = os.environ.get('BOSS_HOST', '0.0.0.0')
PORT = int(os.environ.get('BOSS_PORT', '8000'))
DEBUG = os.environ.get('BOSS_DEBUG', '1') == '1'

# ============================================
# AI 服务（OpenAI 兼容协议）
# ============================================
# 任何兼容 OpenAI 协议的 LLM 都行：
#   - OpenAI:   base_url=https://api.openai.com/v1
#   - NVIDIA:   base_url=https://integrate.api.nvidia.com/v1
#   - DeepSeek: base_url=https://api.deepseek.com/v1
#   - 通义/Ollama 本地等都支持
AI_CONFIG = {
    'base_url': os.environ.get('AI_BASE_URL', 'https://api.openai.com/v1'),
    'api_key': os.environ.get('AI_API_KEY', 'your-api-key-here'),
    'model': os.environ.get('AI_MODEL', 'gpt-4o'),
}
