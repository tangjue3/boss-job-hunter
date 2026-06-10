"""MySQL connection pool for the Flask app."""

import pymysql
from pymysql.cursors import DictCursor
from contextlib import contextmanager
from .config import DB_CONFIG


def get_connection():
    return pymysql.connect(**DB_CONFIG, cursorclass=DictCursor, autocommit=False)


# Alias for direct connection access
get_db = get_connection


@contextmanager
def db_cursor(commit=False):
    """Usage:
        with db_cursor() as cur:
            cur.execute("SELECT ...")
            rows = cur.fetchall()
    """
    conn = get_connection()
    try:
        cur = conn.cursor()
        yield cur
        if commit:
            conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def query(sql, params=None):
    with db_cursor() as cur:
        cur.execute(sql, params or ())
        return cur.fetchall()


def query_one(sql, params=None):
    with db_cursor() as cur:
        cur.execute(sql, params or ())
        return cur.fetchone()


def execute(sql, params=None):
    """Execute INSERT/UPDATE/DELETE and return lastrowid for INSERT."""
    with db_cursor(commit=True) as cur:
        cur.execute(sql, params or ())
        # 对于INSERT，返回lastrowid
        if cur.lastrowid:
            return cur.lastrowid
        return cur.rowcount
