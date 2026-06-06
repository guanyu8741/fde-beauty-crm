# 🏗️ 美业客资管理系统 — 系统架构文档

> **版本**：v1.0  
> **最后更新**：2026-06-06  
> **状态**：开发环境可运行，待部署至阿里云

---

## 一、系统概览

### 1.1 一句话描述

一个面向美业门店（纹绣/美容仪器）的轻量级 CRM 系统，包含客资管理、项目定价、术后回访三大模块，支持前后端分离架构，数据持久化存储。

### 1.2 系统架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                         用户浏览器                               │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │ leads.html   │  │services.html │  │ index.html           │   │
│  │ 客资管理页面  │  │ 项目定价页面  │  │ 回访提醒表(独立)      │   │
│  │              │  │              │  │ (纯前端 localStorage) │   │
│  └──────┬───────┘  └──────┬───────┘  └──────────────────────┘   │
│         │                 │                                      │
│         │  fetch() API    │                                      │
│         └────────┬────────┘                                      │
│                  │                                               │
└──────────────────┼───────────────────────────────────────────────┘
                   │
                   │  HTTP JSON
                   │  http://localhost:8000
                   ↓
┌──────────────────┴───────────────────────────────────────────────┐
│                      Python FastAPI 后端                          │
│                      (backend/main.py)                            │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │                     REST API 层                             │  │
│  │                                                             │  │
│  │  /api/leads        客资 CRUD + 搜索筛选 + 状态流转          │  │
│  │  /api/leads/stats  客资统计（漏斗数据）                      │  │
│  │  /api/services     服务项目 CRUD + 启用/停用                 │  │
│  │  /docs             Swagger 自动生成的 API 文档              │  │
│  └────────────────────────────────────────────────────────────┘  │
│                             │                                     │
│                             ↓                                     │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │                    SQLite 数据库                             │  │
│  │                    (backend/beauty_crm.db)                   │  │
│  │                                                             │  │
│  │  ┌─────────────────┐    ┌─────────────────────────────┐    │  │
│  │  │ service_items    │    │ leads                       │    │  │
│  │  │ 服务项目表       │    │ 客资线索表                   │    │  │
│  │  └─────────────────┘    └─────────────────────────────┘    │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### 1.3 为什么选这个架构

| 决策 | 选择 | 理由 |
|------|------|------|
| 后端框架 | Python FastAPI | 生态成熟、自动生成 API 文档、适合 AI 辅助开发 |
| 数据库 | SQLite | 零安装、文件型、单表 < 10万条性能足够、后续可无缝升级到 PostgreSQL |
| 前端 | 纯 HTML/CSS/JS | 零依赖、双击即用、适合门店场景（不需要 npm/webpack） |
| 前后端通信 | REST API + JSON | 行业标准、AI 理解最充分、调试方便 |

### 1.4 技术栈一览

```
前端：HTML5 + CSS3（Grid/Flexbox/CSS变量）+ Vanilla JS（ES6+）
后端：Python 3.11+ / FastAPI / uvicorn
数据库：SQLite（通过 Python sqlite3 标准库）
通信：HTTP REST / JSON
认证：暂未接入（v2.0 规划：JWT Token）
部署：目标阿里云 ECS（Nginx 反向代理 + systemd 守护进程）
```

---

## 二、数据库设计

### 2.1 service_items（服务项目表）

```sql
CREATE TABLE service_items (
    id                    TEXT PRIMARY KEY,   -- 唯一标识（如 'eyebrow'）
    name                  TEXT NOT NULL,      -- 项目名称（如 '纹眉'）
    category              TEXT DEFAULT '其他', -- 分类：纹绣/皮肤/其他
    standard_price        REAL DEFAULT 0,     -- 标准价格
    member_price          REAL DEFAULT 0,     -- 会员价格
    default_followup_days INTEGER DEFAULT 7,  -- 默认术后回访天数
    enabled               INTEGER DEFAULT 1,  -- 是否启用（0=停用, 1=启用）
    created_at            TEXT,
    updated_at            TEXT
);
```

**默认数据**：纹眉(2980)、美瞳线(1980)、改眉(3580)、洗眉(1280)、唇部项目(3980)、补色(880)、皮肤清洁(298)、其他(0)

### 2.2 leads（客资线索表）

```sql
CREATE TABLE leads (
    id                  TEXT PRIMARY KEY,     -- 唯一标识（自动生成）
    customer_name       TEXT NOT NULL,        -- 客户姓名
    phone               TEXT DEFAULT '',      -- 手机号
    source              TEXT DEFAULT '其他',   -- 客资来源：抖音/小红书/转介绍/自然到店/其他
    interested_service  TEXT DEFAULT '',      -- 感兴趣的项目
    assigned_to         TEXT DEFAULT '',      -- 分配的顾问/美容师
    status              TEXT DEFAULT '新线索', -- 跟进状态
    followup_date       TEXT DEFAULT '',      -- 下次跟进日期
    notes               TEXT DEFAULT '',      -- 备注
    created_at          TEXT,
    updated_at          TEXT
);
```

**状态流转**：`新线索 → 已联系 → 已预约 → 已到店 → 已成交`（或任意阶段 → 已流失）

---

## 三、API 接口文档

> 完整可交互文档：启动后端后访问 `http://localhost:8000/docs`（Swagger UI）

### 3.1 服务项目接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/services` | 获取所有服务项目 |
| GET | `/api/services/{id}` | 获取单个项目 |
| POST | `/api/services` | 新增项目 |
| PUT | `/api/services/{id}` | 更新项目 |
| DELETE | `/api/services/{id}` | 停用项目（软删除，enabled=0） |

### 3.2 客资管理接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/leads` | 获取客资列表（支持 ?status=&source=&search=） |
| GET | `/api/leads/stats` | 获取统计数据（总数、按状态、按来源） |
| POST | `/api/leads` | 新增客资（含手机号重复检测） |
| PUT | `/api/leads/{id}` | 更新客资全部字段 |
| PUT | `/api/leads/{id}/status` | 快捷更新跟进状态 |
| DELETE | `/api/leads/{id}` | 删除客资（物理删除） |

### 3.3 请求/响应示例

**新增客资**：
```json
POST /api/leads
{
  "customer_name": "张雅琳",
  "phone": "138****6789",
  "source": "抖音",
  "interested_service": "纹眉",
  "assigned_to": "王老师",
  "status": "新线索"
}

响应：
{
  "ok": true,
  "id": "abc123def456",
  "duplicate_warning": false
}
```

**状态流转**：
```json
PUT /api/leads/abc123def456/status
{
  "status": "已到店"
}

响应：
{
  "ok": true,
  "status": "已到店"
}
```

---

## 四、前端页面说明

### 4.1 leads.html — 客资管理

**核心功能**：
- 顶部统计卡片（总客资数、新线索、到店率、转化率）
- 新增客资表单（姓名/手机/来源/项目/顾问）
- 客资列表（表格视图，支持按状态筛选、按关键词搜索）
- 状态流转（直接在下拉菜单中切换，无需进入编辑页）
- 编辑/删除客资

**数据流**：`页面加载 → fetch(/api/leads) → 渲染表格 → 用户操作 → fetch(POST/PUT/DELETE) → 重新渲染`

### 4.2 services.html — 项目定价

**核心功能**：
- 服务项目列表（名称/分类/标准价/会员价/回访天数/状态）
- 新增项目（自定义分类和价格）
- 编辑项目（修改价格、回访规则）
- 启用/停用项目（不删除历史数据）

**数据流**：`页面加载 → fetch(/api/services) → 渲染表格 → 用户操作 → fetch(POST/PUT) → 重新渲染`

### 4.3 index.html — 回访提醒表（独立模块）

**说明**：这是一个独立的纯前端工具，数据存 `localStorage`，不依赖后端。用于快速查看术后回访情况。与 CRM 系统的关系：v2.0 计划将回访数据与 leads 表打通。

---

## 五、部署架构（v1.1 规划）

```
目标服务器：阿里云 ECS

┌─────────────────────────────────────────────────────┐
│  阿里云 ECS (Linux)                                  │
│                                                      │
│  用户浏览器 ──→ Nginx (80端口) ──→ 静态文件 (.html)   │
│                      │                               │
│                      └──→ /api/* ──→ uvicorn (8000)  │
│                                        │             │
│                                        └── SQLite    │
│                                                      │
│  守护进程：systemd (保证 crash 后自动重启)             │
│  日志：journalctl / nginx access.log                  │
└─────────────────────────────────────────────────────┘
```

---

## 六、v2.0 规划

| 功能 | 说明 | 优先级 |
|------|------|--------|
| 用户登录 | JWT Token 认证，区分管理员/顾问角色 | P0 |
| 回访打通 | leads 表与回访提醒表数据互通 | P0 |
| 抖音 API 对接 | 抖音小程序留资自动同步到 CRM | P1 |
| 朋友圈自动化 | LLM API 生成内容 → 飞书审批 → 定时发布 | P1 |
| 业绩提成 | 基于 leads 成交数据自动计算美容师提成 | P1 |
| 数据导出 | Excel 导出（客资报表、业绩报表） | P2 |

---

## 七、开发环境启动

```bash
# 1. 启动后端
cd backend
python main.py

# 2. 打开前端页面（任选）
# 浏览器直接打开 leads.html 或 services.html

# 3. 验证 API
# 浏览器访问 http://localhost:8000/docs
```

---

*文档维护：每次系统变更后同步更新本文档。*
