#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
merge.py - merge exported JSON files from the Boss plugin into database.
Default backend: MySQL (for visualization web project).
Use --sqlite to fall back to local SQLite.

Usage:
    python merge.py                     # merge into MySQL
    python merge.py --sqlite            # merge into SQLite
    python merge.py --dry-run           # preview, do not write
    python merge.py --file x.json       # merge a specific file
    python merge.py --stats             # show statistics only
"""

import argparse
import json
import os
import sqlite3
import sys
import io
from pathlib import Path
from datetime import datetime

# 强制 UTF-8 输出（Windows GBK 兼容）
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# 路径
BASE_DIR = Path(__file__).parent.parent
DATA_DIR = BASE_DIR / "data"
DB_PATH = DATA_DIR / "jobs.db"
LIST_DIR = DATA_DIR / "list"
DETAIL_DIR = DATA_DIR / "detail"

# MySQL 配置（可被环境变量覆盖）
MYSQL_CONFIG = {
    'host': os.environ.get('BOSS_DB_HOST', 'localhost'),
    'port': int(os.environ.get('BOSS_DB_PORT', '3306')),
    'user': os.environ.get('BOSS_DB_USER', 'root'),
    'password': os.environ.get('BOSS_DB_PASSWORD', '123456'),
    'database': os.environ.get('BOSS_DB_NAME', 'boss'),
    'charset': 'utf8mb4',
}

# SQLite 表结构
SQLITE_SCHEMA = """
CREATE TABLE IF NOT EXISTS jobs (
  detailUrl        TEXT PRIMARY KEY,
  title            TEXT,
  salary           TEXT,
  company          TEXT,
  companyLocation  TEXT,
  tags             TEXT,
  labels           TEXT,
  hr               TEXT,
  firstSeenAt      TEXT,
  lastSeenAt       TEXT,
  source           TEXT
);
CREATE TABLE IF NOT EXISTS details (
  detailUrl         TEXT PRIMARY KEY,
  jobDescription    TEXT,
  jobRequirements   TEXT,
  jobDescriptionFull TEXT,
  welfare           TEXT,
  hr                TEXT,
  companyIndustry   TEXT,
  companyScale      TEXT,
  companyStage      TEXT,
  companyIntro      TEXT,
  fetchedAt         TEXT
);
CREATE TABLE IF NOT EXISTS imports (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  filename   TEXT UNIQUE,
  importedAt TEXT,
  listCount  INTEGER,
  detailCount INTEGER
);
CREATE INDEX IF NOT EXISTS idx_jobs_company ON jobs(company);
CREATE INDEX IF NOT EXISTS idx_jobs_location ON jobs(companyLocation);
CREATE INDEX IF NOT EXISTS idx_jobs_salary ON jobs(salary);
"""


class Backend:
    """数据库后端抽象 - 兼容 SQLite 和 MySQL"""
    def __init__(self, use_mysql=False):
        self.use_mysql = use_mysql
        if use_mysql:
            import pymysql
            self.conn = pymysql.connect(**MYSQL_CONFIG, autocommit=False)
            self.cur = self.conn.cursor()
            self.placeholder = '%s'
        else:
            DATA_DIR.mkdir(parents=True, exist_ok=True)
            self.conn = sqlite3.connect(DB_PATH)
            self.conn.executescript(SQLITE_SCHEMA)
            self.cur = self.conn.cursor()
            self.placeholder = '?'

    def commit(self):
        self.conn.commit()

    def close(self):
        self.cur.close()
        self.conn.close()

    def execute(self, sql, params=None):
        # 把 ? 替换成 %s (MySQL 风格)
        if self.use_mysql:
            sql = sql.replace('?', '%s')
        if params is None:
            self.cur.execute(sql)
        else:
            self.cur.execute(sql, params)

    def executemany(self, sql, seq):
        if self.use_mysql:
            sql = sql.replace('?', '%s')
        self.cur.executemany(sql, seq)

    def fetchone(self):
        return self.cur.fetchone()

    def fetchall(self):
        return self.cur.fetchall()


def get_backend(use_mysql):
    print(f"📁 数据库：{'MySQL' if use_mysql else 'SQLite'} "
          f"{MYSQL_CONFIG['host'] if use_mysql else DB_PATH}")
    return Backend(use_mysql)


def merge_list_file(be: Backend, filepath: Path, dry_run=False):
    with open(filepath, 'r', encoding='utf-8') as f:
        data = json.load(f)
    jobs = data.get('jobs', [])
    if not jobs:
        return 0, 0

    added, updated = 0, 0
    now = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    filename = filepath.name
    is_dry = "（预览）" if dry_run else ""

    for job in jobs:
        url = job.get('detailUrl')
        if not url:
            continue
        be.execute("SELECT firstSeenAt FROM jobs WHERE detailUrl=?", (url,))
        row = be.fetchone()
        if row:
            updated += 1
            if not dry_run:
                be.execute("""
                    UPDATE jobs SET title=?, salary=?, company=?, companyLocation=?,
                      tags=?, labels=?, hr=?, lastSeenAt=?, source=?
                    WHERE detailUrl=?
                """, (
                    job.get('title', ''), job.get('salary', ''),
                    job.get('company', ''), job.get('companyLocation', ''),
                    job.get('tags', ''), job.get('labels', ''),
                    job.get('hr', ''), now, filename, url
                ))
        else:
            added += 1
            if not dry_run:
                be.execute("""
                    INSERT INTO jobs (detailUrl, title, salary, company, companyLocation,
                                      tags, labels, hr, firstSeenAt, lastSeenAt, source)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    url, job.get('title', ''), job.get('salary', ''),
                    job.get('company', ''), job.get('companyLocation', ''),
                    job.get('tags', ''), job.get('labels', ''),
                    job.get('hr', ''), now, now, filename
                ))

    if not dry_run:
        be.execute("""
            INSERT INTO imports (filename, importedAt, listCount)
            VALUES (?, ?, ?)
            ON DUPLICATE KEY UPDATE importedAt=VALUES(importedAt), listCount=VALUES(listCount)
        """ if be.use_mysql else """
            INSERT OR REPLACE INTO imports (filename, importedAt, listCount)
            VALUES (?, ?, ?)
        """, (filename, now, len(jobs)))

    print(f"  📄 {filename}: {len(jobs)} 条 {is_dry} → 新增 {added}, 更新 {updated}")
    return added, updated


def merge_detail_file(be: Backend, filepath: Path, dry_run=False):
    with open(filepath, 'r', encoding='utf-8') as f:
        data = json.load(f)
    jobs = data.get('jobs', [])
    if not jobs:
        return 0, 0

    added, updated = 0, 0
    now = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    filename = filepath.name
    is_dry = "（预览）" if dry_run else ""

    for job in jobs:
        url = job.get('detailUrl')
        if not url:
            continue
        if not any(job.get(k) for k in ['jobDescription', 'jobRequirements', 'welfare',
                                          'companyIndustry', 'companyScale', 'companyStage']):
            continue
        be.execute("SELECT fetchedAt FROM details WHERE detailUrl=?", (url,))
        row = be.fetchone()
        if row:
            updated += 1
            if not dry_run:
                be.execute("""
                    UPDATE details SET
                      jobDescription=?, jobRequirements=?, jobDescriptionFull=?,
                      welfare=?, hr=?, companyIndustry=?, companyScale=?,
                      companyStage=?, companyIntro=?, fetchedAt=?
                    WHERE detailUrl=?
                """, (
                    job.get('jobDescription', ''), job.get('jobRequirements', ''),
                    job.get('jobDescriptionFull', ''), job.get('welfare', ''),
                    job.get('hr', ''), job.get('companyIndustry', ''),
                    job.get('companyScale', ''), job.get('companyStage', ''),
                    job.get('companyIntro', ''), now, url
                ))
        else:
            added += 1
            if not dry_run:
                be.execute("""
                    INSERT INTO details (detailUrl, jobDescription, jobRequirements, jobDescriptionFull,
                                         welfare, hr, companyIndustry, companyScale, companyStage,
                                         companyIntro, fetchedAt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    url, job.get('jobDescription', ''), job.get('jobRequirements', ''),
                    job.get('jobDescriptionFull', ''), job.get('welfare', ''),
                    job.get('hr', ''), job.get('companyIndustry', ''),
                    job.get('companyScale', ''), job.get('companyStage', ''),
                    job.get('companyIntro', ''), now
                ))

    if not dry_run:
        be.execute("""
            UPDATE imports SET detailCount = ? WHERE filename = ?
        """, (len(jobs), filename))

    print(f"  📋 {filename}: {len(jobs)} 条 {is_dry} → 新增 {added}, 更新 {updated}")
    return added, updated


def show_stats(be: Backend):
    be.execute("SELECT COUNT(*) FROM jobs")
    jobs_n = be.fetchone()[0]
    be.execute("SELECT COUNT(*) FROM details")
    details_n = be.fetchone()[0]
    be.execute("SELECT COUNT(DISTINCT company) FROM jobs")
    companies_n = be.fetchone()[0]
    print(f"\n📊 数据库统计：")
    print(f"  岗位（jobs）    : {jobs_n} 条")
    print(f"  详情（details）: {details_n} 条")
    print(f"  独立公司        : {companies_n} 个")
    if jobs_n > 0:
        print(f"\n📍 Top 5 城市：")
        be.execute("""
            SELECT companyLocation, COUNT(*) as n FROM jobs
            WHERE companyLocation != ''
            GROUP BY companyLocation ORDER BY n DESC LIMIT 5
        """)
        for row in be.fetchall():
            print(f"  {str(row[0]):30s}  {row[1]}")
    if details_n > 0:
        print(f"\n🏢 Top 5 行业：")
        be.execute("""
            SELECT companyIndustry, COUNT(*) as n FROM details
            WHERE companyIndustry != ''
            GROUP BY companyIndustry ORDER BY n DESC LIMIT 5
        """)
        for row in be.fetchall():
            print(f"  {str(row[0]):30s}  {row[1]}")


def main():
    parser = argparse.ArgumentParser(description='合并 Boss JSON 到数据库')
    parser.add_argument('--dry-run', action='store_true', help='预览，不写入')
    parser.add_argument('--file', type=str, help='合并指定 JSON 文件')
    parser.add_argument('--stats', action='store_true', help='只显示统计')
    parser.add_argument('--sqlite', action='store_true', help='使用 SQLite（默认 MySQL）')
    args = parser.parse_args()

    use_mysql = not args.sqlite
    be = get_backend(use_mysql)

    try:
        if args.stats:
            show_stats(be)
            return

        # 决定要处理的文件
        if args.file:
            files = [Path(args.file)]
        else:
            LIST_DIR.mkdir(parents=True, exist_ok=True)
            DETAIL_DIR.mkdir(parents=True, exist_ok=True)
            files = sorted(list(LIST_DIR.glob("*.json"))) + sorted(list(DETAIL_DIR.glob("*.json")))

        if not files:
            print(f"⚠️ 没找到 JSON 文件")
            print(f"  列表放到：{LIST_DIR}")
            print(f"  详情放到：{DETAIL_DIR}")
            return

        print(f"📂 找到 {len(files)} 个 JSON 文件")
        list_files = [f for f in files if f.parent.name == 'list']
        detail_files = [f for f in files if f.parent.name == 'detail']

        total_added, total_updated = 0, 0
        if list_files:
            print(f"\n🔵 合并列表文件（{len(list_files)} 个）：")
            for f in list_files:
                a, u = merge_list_file(be, f, args.dry_run)
                total_added += a
                total_updated += u
        if detail_files:
            print(f"\n🟢 合并详情文件（{len(detail_files)} 个）：")
            for f in detail_files:
                a, u = merge_detail_file(be, f, args.dry_run)
                total_added += a
                total_updated += u

        if not args.dry_run:
            be.commit()

        if not args.dry_run:
            show_stats(be)
            print(f"\n✅ 合并完成：新增 {total_added}, 更新 {total_updated}")
        else:
            print(f"\n🔍 预览模式：未写入。新增 {total_added}, 更新 {total_updated}")
    finally:
        be.close()


if __name__ == '__main__':
    main()
