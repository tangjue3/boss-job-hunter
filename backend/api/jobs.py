"""Jobs API: list, filter, search, paginate."""

from typing import Optional
from urllib.parse import unquote

from fastapi import APIRouter, Query
from pydantic import BaseModel

from ..db import query, query_one

router = APIRouter()


class JobItem(BaseModel):
    detailUrl: str
    title: Optional[str] = None
    salary: Optional[str] = None
    company: Optional[str] = None
    companyLocation: Optional[str] = None
    tags: Optional[str] = None
    labels: Optional[str] = None
    hr: Optional[str] = None
    lastSeenAt: Optional[str] = None


class JobListResponse(BaseModel):
    total: int
    page: int
    size: int
    jobs: list


def _build_where(city: str, q: str, min_salary: str, salary_bucket: str):
    """Build WHERE clause and params from query args."""
    clauses = []
    params = []
    if city:
        clauses.append("companyLocation LIKE %s")
        params.append(f'%{city}%')
    if q:
        clauses.append("(title LIKE %s OR company LIKE %s)")
        params.append(f'%{q}%')
        params.append(f'%{q}%')
    if min_salary and min_salary.isdigit():
        clauses.append("(salary LIKE %s OR salary LIKE %s OR salary LIKE %s)")
        params.append(f'{min_salary}-%')
        params.append(f'{min_salary}-%K%')
        params.append(f'%{min_salary}%')
    if salary_bucket and '-' in salary_bucket:
        try:
            lo, hi = salary_bucket.split('-', 1)
            lo, hi = int(lo), int(hi)
            clauses.append("(" + " OR ".join(["salary LIKE %s"] * (hi - lo)) + ")")
            for n in range(lo, hi):
                params.append(f'{n}-%')
        except ValueError:
            pass
    return (' WHERE ' + ' AND '.join(clauses)) if clauses else '', params


@router.get("", response_model=JobListResponse)
def list_jobs(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=500),
    city: str = "",
    q: str = "",
    min_salary: str = "",
    salary_bucket: str = ""
):
    offset = (page - 1) * size
    where_sql, params = _build_where(city, q, min_salary, salary_bucket)

    total_row = query_one(f"SELECT COUNT(*) AS n FROM jobs{where_sql}", params)
    total = total_row['n'] if total_row else 0

    rows = query(
        f"""SELECT j.detailUrl, j.title, j.salary, j.company, j.companyLocation,
                   j.tags, j.hr, j.lastSeenAt,
                   (d.detailUrl IS NOT NULL) AS hasDetail
            FROM jobs j
            LEFT JOIN details d ON j.detailUrl = d.detailUrl
            {where_sql}
            ORDER BY j.lastSeenAt DESC
            LIMIT %s OFFSET %s""",
        params + [size, offset]
    )
    return {
        'total': total,
        'page': page,
        'size': size,
        'jobs': rows
    }


@router.get("/filters")
def get_filters():
    cities = query("""
        SELECT companyLocation, COUNT(*) AS n FROM jobs
        WHERE companyLocation != ''
        GROUP BY companyLocation ORDER BY n DESC LIMIT 50
    """)
    industries = query("""
        SELECT companyIndustry, COUNT(*) AS n FROM details
        WHERE companyIndustry != ''
        GROUP BY companyIndustry ORDER BY n DESC LIMIT 30
    """)
    scales = query("""
        SELECT companyScale, COUNT(*) AS n FROM details
        WHERE companyScale != ''
        GROUP BY companyScale ORDER BY n DESC LIMIT 20
    """)
    return {
        'cities': cities,
        'industries': industries,
        'scales': scales,
    }


@router.get("/{url:path}")
def get_job(url: str):
    detail_url = unquote(url)
    row = query_one("""
        SELECT j.*, d.jobDescription, d.jobRequirements, d.welfare,
               d.companyIndustry, d.companyScale, d.companyStage, d.companyIntro
        FROM jobs j
        LEFT JOIN details d ON j.detailUrl = d.detailUrl
        WHERE j.detailUrl = %s
    """, (detail_url,))
    if not row:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail='Job not found')
    return row
