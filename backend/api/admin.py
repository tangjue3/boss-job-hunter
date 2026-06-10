"""Admin API: import JSON files via drag & drop upload."""

import json
from datetime import datetime
from io import BytesIO
from typing import Optional

from fastapi import APIRouter, File, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse

from ..db import get_db, query

router = APIRouter()


def _import_list_jobs(jobs: list) -> tuple:
    """Insert/update list jobs, return (added, updated, skipped)."""
    conn = get_db()
    added = updated = skipped = 0
    now = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    try:
        with conn.cursor() as cur:
            for job in jobs:
                url = job.get('detailUrl')
                if not url:
                    skipped += 1
                    continue
                cur.execute("SELECT firstSeenAt FROM jobs WHERE detailUrl=%s", (url,))
                row = cur.fetchone()
                if row:
                    cur.execute("""
                        UPDATE jobs SET
                          title=%s, salary=%s, company=%s, companyLocation=%s,
                          tags=%s, labels=%s, hr=%s, lastSeenAt=%s, source=%s
                        WHERE detailUrl=%s
                    """, (
                        job.get('title', ''), job.get('salary', ''),
                        job.get('company', ''), job.get('companyLocation', ''),
                        job.get('tags', ''), job.get('labels', ''),
                        job.get('hr', ''), now, 'web-upload', url
                    ))
                    updated += 1
                else:
                    cur.execute("""
                        INSERT INTO jobs (detailUrl, title, salary, company, companyLocation,
                                          tags, labels, hr, firstSeenAt, lastSeenAt, source)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    """, (
                        url, job.get('title', ''), job.get('salary', ''),
                        job.get('company', ''), job.get('companyLocation', ''),
                        job.get('tags', ''), job.get('labels', ''),
                        job.get('hr', ''), now, now, 'web-upload'
                    ))
                    added += 1
        conn.commit()
    finally:
        conn.close()
    return added, updated, skipped


def _import_detail_jobs(jobs: list) -> tuple:
    """Insert/update detail jobs, return (added, updated, skipped)."""
    conn = get_db()
    added = updated = skipped = 0
    now = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    try:
        with conn.cursor() as cur:
            for job in jobs:
                url = job.get('detailUrl')
                if not url:
                    skipped += 1
                    continue
                if not any(job.get(k) for k in ['jobDescription', 'jobRequirements',
                                                  'welfare', 'companyIndustry',
                                                  'companyScale', 'companyStage']):
                    skipped += 1
                    continue
                cur.execute("SELECT fetchedAt FROM details WHERE detailUrl=%s", (url,))
                row = cur.fetchone()
                if row:
                    cur.execute("""
                        UPDATE details SET
                          jobDescription=%s, jobRequirements=%s, jobDescriptionFull=%s,
                          welfare=%s, hr=%s, companyIndustry=%s, companyScale=%s,
                          companyStage=%s, companyIntro=%s, fetchedAt=%s
                        WHERE detailUrl=%s
                    """, (
                        job.get('jobDescription', ''), job.get('jobRequirements', ''),
                        job.get('jobDescriptionFull', ''), job.get('welfare', ''),
                        job.get('hr', ''), job.get('companyIndustry', ''),
                        job.get('companyScale', ''), job.get('companyStage', ''),
                        job.get('companyIntro', ''), now, url
                    ))
                    updated += 1
                else:
                    cur.execute("""
                        INSERT INTO details (detailUrl, jobDescription, jobRequirements, jobDescriptionFull,
                                             welfare, hr, companyIndustry, companyScale, companyStage,
                                             companyIntro, fetchedAt)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    """, (
                        url, job.get('jobDescription', ''), job.get('jobRequirements', ''),
                        job.get('jobDescriptionFull', ''), job.get('welfare', ''),
                        job.get('hr', ''), job.get('companyIndustry', ''),
                        job.get('companyScale', ''), job.get('companyStage', ''),
                        job.get('companyIntro', ''), now
                    ))
                    added += 1
        conn.commit()
    finally:
        conn.close()
    return added, updated, skipped


@router.post('/import/list')
async def import_list(file: UploadFile = File(...)):
    try:
        content = await file.read()
        data = json.loads(content.decode('utf-8'))
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=400, detail=f'JSON 解析失败: {e}')
    except Exception as e:
        raise HTTPException(status_code=400, detail=f'读取失败: {e}')

    jobs = data.get('jobs', [])
    if not jobs:
        raise HTTPException(status_code=400, detail='JSON 里没有 jobs 数组')

    added, updated, skipped = _import_list_jobs(jobs)
    return {
        'ok': True,
        'type': 'list',
        'filename': file.filename,
        'total': len(jobs),
        'added': added,
        'updated': updated,
        'skipped': skipped
    }


@router.post('/import/detail')
async def import_detail(file: UploadFile = File(...)):
    try:
        content = await file.read()
        data = json.loads(content.decode('utf-8'))
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=400, detail=f'JSON 解析失败: {e}')
    except Exception as e:
        raise HTTPException(status_code=400, detail=f'读取失败: {e}')

    jobs = data.get('jobs', [])
    if not jobs:
        raise HTTPException(status_code=400, detail='JSON 里没有 jobs 数组')

    added, updated, skipped = _import_detail_jobs(jobs)
    return {
        'ok': True,
        'type': 'detail',
        'filename': file.filename,
        'total': len(jobs),
        'added': added,
        'updated': updated,
        'skipped': skipped
    }


@router.get('/stats')
def stats():
    jobs = query("SELECT COUNT(*) AS n FROM jobs")[0]['n']
    details = query("SELECT COUNT(*) AS n FROM details")[0]['n']
    return {
        'jobs': jobs,
        'details': details,
        'lastUpdate': str(datetime.now())
    }


@router.get('/history')
def history():
    rows = query("""
        SELECT filename, importedAt, listCount, detailCount
        FROM imports ORDER BY importedAt DESC LIMIT 20
    """)
    return {'history': rows}


@router.get('/export/no-detail')
def export_no_detail(limit: int = Query(20, ge=1, le=500)):
    """Export jobs that don't have details yet, for fetching in detail-scout plugin."""
    rows = query("""
        SELECT j.detailUrl, j.title, j.salary, j.company, j.companyLocation,
               j.tags, j.labels, j.hr, j.lastSeenAt
        FROM jobs j
        LEFT JOIN details d ON j.detailUrl = d.detailUrl
        WHERE d.detailUrl IS NULL
        ORDER BY j.lastSeenAt DESC
        LIMIT %s
    """, (limit,))

    data = {
        'url': 'admin-export',
        'capturedAt': datetime.now().isoformat(),
        'count': len(rows),
        'jobs': [
            {
                'detailUrl': r['detailUrl'],
                'title': r['title'],
                'salary': r['salary'],
                'company': r['company'],
                'companyLocation': r['companyLocation'],
                'tags': r['tags'],
                'labels': r['labels'],
                'hr': r['hr'],
                'lastSeenAt': r['lastSeenAt'].isoformat() if r['lastSeenAt'] else None
            } for r in rows
        ]
    }

    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    filename = f'boss-list-no-detail-{len(rows)}-{timestamp}.json'
    json_bytes = json.dumps(data, ensure_ascii=False, indent=2).encode('utf-8')

    return StreamingResponse(
        BytesIO(json_bytes),
        media_type='application/json',
        headers={'Content-Disposition': f'attachment; filename="{filename}"'}
    )


@router.get('/count/no-detail')
def count_no_detail():
    row = query("""
        SELECT COUNT(*) AS n FROM jobs j
        LEFT JOIN details d ON j.detailUrl = d.detailUrl
        WHERE d.detailUrl IS NULL
    """)
    return {'count': row[0]['n'] if row else 0}


@router.get('/detail-urls')
def detail_urls():
    """Return all detailUrls that have details. Used by frontend to mark rows."""
    rows = query("SELECT detailUrl FROM details")
    return {'urls': [r['detailUrl'] for r in rows]}
