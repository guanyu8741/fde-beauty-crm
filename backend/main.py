"""
美业客资管理系统 — 后端服务
FastAPI + SQLite
启动方式：python backend/main.py
"""

import sqlite3
import os
from datetime import date, datetime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

# ===== 初始化 =====
app = FastAPI(title="美业客资管理系统")

# 允许前端跨域访问（开发模式，生产环境需收紧）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# 数据库文件路径（存放在 backend 目录下）
DB_PATH = os.path.join(os.path.dirname(__file__), "beauty_crm.db")


def get_db():
    """获取数据库连接"""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # 让查询结果可以用列名访问
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    """初始化数据库表 + 默认服务项目"""
    conn = get_db()
    conn.executescript("""
        -- 服务项目表
        CREATE TABLE IF NOT EXISTS service_items (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            category TEXT DEFAULT '其他',
            standard_price REAL DEFAULT 0,
            member_price REAL DEFAULT 0,
            default_followup_days INTEGER DEFAULT 7,
            enabled INTEGER DEFAULT 1,
            created_at TEXT DEFAULT (datetime('now','localtime')),
            updated_at TEXT DEFAULT (datetime('now','localtime'))
        );

        -- 客资线索表
        CREATE TABLE IF NOT EXISTS leads (
            id TEXT PRIMARY KEY,
            customer_name TEXT NOT NULL,
            phone TEXT DEFAULT '',
            source TEXT DEFAULT '其他',
            interested_service TEXT DEFAULT '',
            assigned_to TEXT DEFAULT '',
            status TEXT DEFAULT '新线索',
            followup_date TEXT DEFAULT '',
            notes TEXT DEFAULT '',
            created_at TEXT DEFAULT (datetime('now','localtime')),
            updated_at TEXT DEFAULT (datetime('now','localtime'))
        );
    """)

    # 插入默认服务项目（如果表为空）
    existing = conn.execute("SELECT COUNT(*) FROM service_items").fetchone()[0]
    if existing == 0:
        defaults = [
            ("eyebrow",    "纹眉",   "纹绣", 2980, 2380, 7),
            ("eyeline",    "美瞳线", "纹绣", 1980, 1580, 7),
            ("correction", "改眉",   "纹绣", 3580, 2880, 7),
            ("wash",       "洗眉",   "纹绣", 1280, 980,  3),
            ("lip",        "唇部项目","纹绣", 3980, 3180, 3),
            ("touchup",    "补色",   "纹绣", 880,  680,  30),
            ("facial",     "皮肤清洁","皮肤", 298,  198,  0),
            ("other",      "其他",   "其他", 0,    0,    7),
        ]
        for item in defaults:
            conn.execute(
                "INSERT INTO service_items (id, name, category, standard_price, member_price, default_followup_days) VALUES (?,?,?,?,?,?)",
                item
            )
    conn.commit()
    conn.close()


# 启动时初始化数据库
init_db()


# ==========================================
# 一、服务项目管理 API
# ==========================================

@app.get("/api/services")
def list_services():
    """获取所有服务项目"""
    conn = get_db()
    rows = conn.execute("SELECT * FROM service_items ORDER BY category, name").fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.get("/api/services/{sid}")
def get_service(sid: str):
    """获取单个项目"""
    conn = get_db()
    row = conn.execute("SELECT * FROM service_items WHERE id=?", [sid]).fetchone()
    conn.close()
    if not row:
        raise HTTPException(404, "项目不存在")
    return dict(row)


@app.post("/api/services")
def create_service(data: dict):
    """新增服务项目"""
    sid = data.get("id", "").strip()
    name = data.get("name", "").strip()
    if not sid or not name:
        raise HTTPException(400, "项目ID和名称不能为空")

    conn = get_db()
    # 检查重复
    exist = conn.execute("SELECT id FROM service_items WHERE id=? OR name=?", [sid, name]).fetchone()
    if exist:
        conn.close()
        raise HTTPException(400, "项目ID或名称已存在")

    conn.execute(
        """INSERT INTO service_items (id, name, category, standard_price, member_price, default_followup_days, enabled)
           VALUES (?,?,?,?,?,?,1)""",
        [sid, name, data.get("category", "其他"), data.get("standard_price", 0),
         data.get("member_price", 0), data.get("default_followup_days", 7)]
    )
    conn.commit()
    conn.close()
    return {"ok": True, "id": sid}


@app.put("/api/services/{sid}")
def update_service(sid: str, data: dict):
    """更新服务项目"""
    conn = get_db()
    row = conn.execute("SELECT * FROM service_items WHERE id=?", [sid]).fetchone()
    if not row:
        conn.close()
        raise HTTPException(404, "项目不存在")

    name = data.get("name", row["name"])
    conn.execute(
        """UPDATE service_items SET name=?, category=?, standard_price=?, member_price=?,
           default_followup_days=?, enabled=?, updated_at=datetime('now','localtime')
           WHERE id=?""",
        [name, data.get("category", row["category"]),
         data.get("standard_price", row["standard_price"]),
         data.get("member_price", row["member_price"]),
         data.get("default_followup_days", row["default_followup_days"]),
         data.get("enabled", row["enabled"]),
         sid]
    )
    conn.commit()
    conn.close()
    return {"ok": True}


@app.delete("/api/services/{sid}")
def delete_service(sid: str):
    """软删除（停用）服务项目"""
    conn = get_db()
    conn.execute("UPDATE service_items SET enabled=0, updated_at=datetime('now','localtime') WHERE id=?", [sid])
    conn.commit()
    conn.close()
    return {"ok": True}


# ==========================================
# 二、客资线索管理 API
# ==========================================

STATUS_ORDER = ["新线索", "已联系", "已预约", "已到店", "已成交", "已流失"]


@app.get("/api/leads")
def list_leads(
    status: str = "",
    source: str = "",
    assigned_to: str = "",
    search: str = "",
):
    """获取客资列表（支持筛选和搜索）"""
    conn = get_db()
    sql = "SELECT * FROM leads WHERE 1=1"
    params = []

    if status:
        sql += " AND status=?"
        params.append(status)
    if source:
        sql += " AND source=?"
        params.append(source)
    if assigned_to:
        sql += " AND assigned_to=?"
        params.append(assigned_to)
    if search:
        sql += " AND (customer_name LIKE ? OR phone LIKE ? OR notes LIKE ?)"
        like = f"%{search}%"
        params.extend([like, like, like])

    sql += " ORDER BY created_at DESC"
    rows = conn.execute(sql, params).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.get("/api/leads/stats")
def leads_stats():
    """客资统计数据（漏斗）"""
    conn = get_db()
    total = conn.execute("SELECT COUNT(*) FROM leads").fetchone()[0]
    status_counts = {}
    for row in conn.execute("SELECT status, COUNT(*) as cnt FROM leads GROUP BY status").fetchall():
        status_counts[row["status"]] = row["cnt"]

    source_counts = {}
    for row in conn.execute("SELECT source, COUNT(*) as cnt FROM leads GROUP BY source").fetchall():
        source_counts[row["source"]] = row["cnt"]

    conn.close()
    return {
        "total": total,
        "by_status": status_counts,
        "by_source": source_counts,
    }


@app.post("/api/leads")
def create_lead(data: dict):
    """新增客资线索"""
    import uuid
    name = data.get("customer_name", "").strip()
    if not name:
        raise HTTPException(400, "客户姓名不能为空")

    lead_id = data.get("id") or uuid.uuid4().hex[:12]
    phone = data.get("phone", "").strip()

    # 手机号重复检测
    conn = get_db()
    if phone:
        dup = conn.execute(
            "SELECT customer_name, source FROM leads WHERE phone=? AND id!=?", [phone, lead_id]
        ).fetchone()
        if dup:
            # 返回警告但不阻止
            pass

    conn.execute(
        """INSERT INTO leads (id, customer_name, phone, source, interested_service, assigned_to, status, followup_date, notes)
           VALUES (?,?,?,?,?,?,?,?,?)""",
        [lead_id, name, phone,
         data.get("source", "其他"),
         data.get("interested_service", ""),
         data.get("assigned_to", ""),
         data.get("status", "新线索"),
         data.get("followup_date", ""),
         data.get("notes", "")]
    )
    conn.commit()
    conn.close()

    duplicate_warning = False
    if phone:
        conn2 = get_db()
        dup_count = conn2.execute(
            "SELECT COUNT(*) FROM leads WHERE phone=? AND id!=?", [phone, lead_id]
        ).fetchone()[0]
        conn2.close()
        duplicate_warning = dup_count > 0

    return {"ok": True, "id": lead_id, "duplicate_warning": duplicate_warning}


@app.put("/api/leads/{lid}")
def update_lead(lid: str, data: dict):
    """更新客资信息"""
    conn = get_db()
    row = conn.execute("SELECT * FROM leads WHERE id=?", [lid]).fetchone()
    if not row:
        conn.close()
        raise HTTPException(404, "客资不存在")

    # 获取新值或保留旧值
    conn.execute(
        """UPDATE leads SET
           customer_name=?, phone=?, source=?, interested_service=?,
           assigned_to=?, status=?, followup_date=?, notes=?,
           updated_at=datetime('now','localtime')
           WHERE id=?""",
        [data.get("customer_name", row["customer_name"]),
         data.get("phone", row["phone"]),
         data.get("source", row["source"]),
         data.get("interested_service", row["interested_service"]),
         data.get("assigned_to", row["assigned_to"]),
         data.get("status", row["status"]),
         data.get("followup_date", row["followup_date"]),
         data.get("notes", row["notes"]),
         lid]
    )
    conn.commit()
    conn.close()
    return {"ok": True}


@app.put("/api/leads/{lid}/status")
def update_lead_status(lid: str, data: dict):
    """快捷更新跟进状态（看板拖拽用）"""
    new_status = data.get("status", "")
    if new_status not in STATUS_ORDER:
        raise HTTPException(400, f"无效状态: {new_status}，有效值: {STATUS_ORDER}")

    conn = get_db()
    row = conn.execute("SELECT * FROM leads WHERE id=?", [lid]).fetchone()
    if not row:
        conn.close()
        raise HTTPException(404, "客资不存在")

    conn.execute(
        "UPDATE leads SET status=?, updated_at=datetime('now','localtime') WHERE id=?",
        [new_status, lid]
    )
    conn.commit()
    conn.close()
    return {"ok": True, "status": new_status}


@app.delete("/api/leads/{lid}")
def delete_lead(lid: str):
    """删除客资"""
    conn = get_db()
    conn.execute("DELETE FROM leads WHERE id=?", [lid])
    conn.commit()
    conn.close()
    return {"ok": True}


# ==========================================
# 启动入口
# ==========================================
if __name__ == "__main__":
    import uvicorn
    init_db()
    print("Beauty CRM backend starting...")
    print(f"   Database: {DB_PATH}")
    print("   API Docs: http://localhost:8000/docs")
    print("   Leads:    http://localhost:8000/api/leads")
    print("   Services: http://localhost:8000/api/services")
    uvicorn.run(app, host="0.0.0.0", port=8000)
