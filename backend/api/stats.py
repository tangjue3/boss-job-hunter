"""Stats API: aggregations for the dashboard."""

import re
from fastapi import APIRouter

from ..db import query, query_one

router = APIRouter()


def is_daily_or_hourly(s):
    """Detect 元/天, 元/时, or 元/月 (internship or annual package) salary."""
    if not s:
        return False
    return any(marker in s for marker in [
        '元/天', '元/时', '元/月',
        'Ԫ/��', 'Ԫ/ʱ', 'Ԫ/��'  # corrupted forms from broken utf8
    ])


def parse_salary_min(s):
    if not s:
        return None
    if is_daily_or_hourly(s):
        return None
    s = s.upper().replace('K', '')
    m = re.match(r'^(\d+)\s*[-–~]\s*(\d+)', s)
    if m:
        return int(m.group(1))
    m = re.match(r'^(\d+)', s)
    if m:
        return int(m.group(1))
    return None


def parse_salary_max(s):
    if not s:
        return None
    if is_daily_or_hourly(s):
        return None
    s = s.upper().replace('K', '')
    m = re.match(r'^\d+\s*[-–~]\s*(\d+)', s)
    if m:
        return int(m.group(1))
    return parse_salary_min(s)


@router.get('/overview')
def overview():
    jobs = query_one("SELECT COUNT(*) AS n FROM jobs")['n']
    details = query_one("SELECT COUNT(*) AS n FROM details")['n']
    companies = query_one("SELECT COUNT(DISTINCT company) AS n FROM jobs WHERE company != ''")['n']
    cities = query_one("SELECT COUNT(DISTINCT companyLocation) AS n FROM jobs WHERE companyLocation != ''")['n']
    last = query_one("SELECT MAX(lastSeenAt) AS t FROM jobs")
    return {
        'totalJobs': jobs,
        'totalDetails': details,
        'totalCompanies': companies,
        'totalCities': cities,
        'lastUpdate': last['t'] if last else None
    }


@router.get('/salary')
def salary_distribution():
    rows = query("SELECT salary FROM jobs WHERE salary != ''")
    buckets = {
        '<10K': 0, '10-15K': 0, '15-20K': 0, '20-25K': 0,
        '25-30K': 0, '30-40K': 0, '40-50K': 0, '50K+': 0, '其他': 0
    }
    salaries = []
    daily_count = 0
    for r in rows:
        s = r['salary']
        lo = parse_salary_min(s)
        hi = parse_salary_max(s)
        if lo is None or lo < 3:
            if s and is_daily_or_hourly(s):
                daily_count += 1
            else:
                buckets['其他'] += 1
            continue
        if lo < 3:
            buckets['<10K'] += 1
            continue
        salaries.append((lo, hi))
        if lo < 10:
            buckets['<10K'] += 1
        elif lo < 15:
            buckets['10-15K'] += 1
        elif lo < 20:
            buckets['15-20K'] += 1
        elif lo < 25:
            buckets['20-25K'] += 1
        elif lo < 30:
            buckets['25-30K'] += 1
        elif lo < 40:
            buckets['30-40K'] += 1
        elif lo < 50:
            buckets['40-50K'] += 1
        else:
            buckets['50K+'] += 1
    if salaries:
        los = [s[0] for s in salaries if s[0]]
        his = [s[1] for s in salaries if s[1]]
        avg_lo = sum(los) / len(los) if los else 0
        avg_hi = sum(his) / len(his) if his else 0
    else:
        avg_lo = avg_hi = 0
    return {
        'buckets': list(buckets.keys()),
        'counts': list(buckets.values()),
        'avgMin': round(avg_lo, 1),
        'avgMax': round(avg_hi, 1),
        'avgLabel': f'{int(avg_lo)}-{int(avg_hi)}K' if avg_lo else 'N/A',
        'totalMonthly': len(salaries),
        'totalDaily': daily_count
    }


@router.get('/locations')
def locations():
    rows = query("""
        SELECT companyLocation, COUNT(*) AS n FROM jobs
        WHERE companyLocation != ''
        GROUP BY companyLocation ORDER BY n DESC LIMIT 30
    """)
    city_count = {}
    for r in rows:
        loc = r['companyLocation']
        first = loc.split('·')[0] if '·' in loc else loc
        city_count[first] = city_count.get(first, 0) + r['n']
    city_list = sorted(city_count.items(), key=lambda x: -x[1])[:20]
    return {
        'cities': [{'name': c[0], 'count': c[1]} for c in city_list],
        'details': [{'name': r['companyLocation'], 'count': r['n']} for r in rows]
    }


@router.get('/companies')
def top_companies():
    rows = query("""
        SELECT company, COUNT(*) AS n FROM jobs
        WHERE company != ''
        GROUP BY company ORDER BY n DESC LIMIT 20
    """)
    return {'companies': [{'name': r['company'], 'count': r['n']} for r in rows]}


@router.get('/industries')
def industries():
    rows = query("""
        SELECT companyIndustry, COUNT(*) AS n FROM details
        WHERE companyIndustry != ''
        GROUP BY companyIndustry ORDER BY n DESC
    """)
    return {'industries': [{'name': r['companyIndustry'], 'count': r['n']} for r in rows]}


@router.get('/scales')
def scales():
    rows = query("""
        SELECT companyScale, COUNT(*) AS n FROM details
        WHERE companyScale != ''
        GROUP BY companyScale
        ORDER BY n DESC
    """)
    return {'scales': [{'name': r['companyScale'], 'count': r['n']} for r in rows]}


@router.get('/stages')
def stages():
    rows = query("""
        SELECT companyStage, COUNT(*) AS n FROM details
        WHERE companyStage != ''
        GROUP BY companyStage ORDER BY n DESC
    """)
    return {'stages': [{'name': r['companyStage'], 'count': r['n']} for r in rows]}


@router.get('/welfare')
def welfare():
    rows = query("SELECT welfare FROM details WHERE welfare != ''")
    counter = {}
    for r in rows:
        if not r['welfare']:
            continue
        for tag in r['welfare'].split(' / '):
            tag = tag.strip()
            if tag:
                counter[tag] = counter.get(tag, 0) + 1
    sorted_tags = sorted(counter.items(), key=lambda x: -x[1])[:30]
    return {'tags': [{'name': t[0], 'count': t[1]} for t in sorted_tags]}


@router.get('/skills')
def skills():
    rows = query("SELECT jobRequirements, jobDescriptionFull FROM details")
    skill_keywords = [
        'Python', 'Java', 'Go', 'C++', 'JavaScript', 'TypeScript', 'SQL', 'Shell',
        'FastAPI', 'Django', 'Flask', 'Spring', 'MySQL', 'PostgreSQL', 'Redis',
        'MongoDB', 'Elasticsearch', 'Kafka', 'RabbitMQ', 'Docker', 'Kubernetes',
        'Linux', 'Git', 'AWS', '阿里云', '腾讯云', 'Spark', 'Hadoop', 'Flink',
        '机器学习', '深度学习', 'NLP', 'LLM', '大模型', 'RAG', 'Agent', 'LangChain',
        'PyTorch', 'TensorFlow', 'Pandas', 'NumPy', 'Scikit-learn',
        'Scrapy', 'Selenium', 'Playwright', 'RPA',
        '爬虫', '自动化', '数据分析', '数据挖掘', 'ETL', '数据仓库',
        'Vue', 'React', 'Node.js', '前端', '后端', '全栈', 'DevOps', 'CI/CD',
        '微服务', '分布式', '高并发', '性能优化'
    ]
    counter = {kw: 0 for kw in skill_keywords}
    for r in rows:
        text = (r.get('jobRequirements') or '') + ' ' + (r.get('jobDescriptionFull') or '')
        for kw in skill_keywords:
            if kw in text:
                counter[kw] += 1
    sorted_skills = sorted(counter.items(), key=lambda x: -x[1])
    sorted_skills = [s for s in sorted_skills if s[1] > 0]
    return {'skills': [{'name': s[0], 'count': s[1]} for s in sorted_skills]}
