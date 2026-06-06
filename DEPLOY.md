# 🚀 美业 CRM 系统 — 阿里云部署指南

> **目标服务器**：8.163.126.26（宝塔 Linux 面板）
> **预计耗时**：30 分钟
> **备案状态**：未备案（使用 IP + 非标准端口访问）

---

## 一、部署架构

```
用户浏览器
    │
    │ http://8.163.126.26:8080
    ↓
┌─────────────────────────────────────────┐
│  Nginx (:8080)                           │
│                                          │
│  /          → /www/wwwroot/crm/ (前端HTML)│
│  /api/*     → http://127.0.0.1:8000 (后端)│
└─────────────────────────────────────────┘
                    │
                    ↓
            Python FastAPI (:8000)
            SQLite 数据库
```

---

## 二、准备工作

### 2.1 打包需要上传的文件

你需要上传到服务器的文件清单：

```
整个项目/                    ← 需要上传
├── leads.html               ✅
├── services.html            ✅
├── index.html               ✅ (回访提醒表)
├── style.css                ✅
├── script.js                ✅
├── backend/
│   └── main.py              ✅
└── requirements.txt         🆕 需要新建
```

---

## 三、逐步操作

### 步骤1：登录宝塔面板

浏览器打开：`http://8.163.126.26:8888`

输入你的宝塔账号密码登录。

---

### 步骤2：检查 Python 环境

宝塔面板 → 左侧菜单「软件商店」→ 搜索"Python"→ 确认已安装"Python项目管理器"。

如果没有，点"安装"，选 Python 3.11+。

然后在终端里确认：

```bash
python3 --version
pip3 --version
```

---

### 步骤3：创建网站目录

宝塔面板 → 左侧「文件」→ 进入 `/www/wwwroot/` → 新建文件夹 `crm`

然后在 `crm` 文件夹里再新建 `backend` 子文件夹。

最终目录：
```
/www/wwwroot/crm/
├── backend/
```

---

### 步骤4：上传文件

把下面这些文件上传到对应位置：

**上传到 `/www/wwwroot/crm/`**：
- `leads.html`
- `services.html`
- `index.html`
- `style.css`
- `script.js`

**上传到 `/www/wwwroot/crm/backend/`**：
- `main.py`

宝塔文件管理器支持拖拽上传，也可以一个一个上传。

---

### 步骤5：安装 Python 依赖

宝塔 → 左侧「终端」→ 输入以下命令：

```bash
cd /www/wwwroot/crm
pip3 install fastapi uvicorn
```

看到 "Successfully installed" 就是成功了。

---

### 步骤6：测试后端能否启动

在终端里：

```bash
cd /www/wwwroot/crm/backend
python3 main.py
```

如果看到类似输出，说明后端启动了：

```
INFO:     Uvicorn running on http://0.0.0.0:8000
```

按 `Ctrl+C` 先关掉（后面会配置自动启动）。

---

### 步骤7：创建 Nginx 站点

宝塔 → 左侧「网站」→「添加站点」

填写：
- **域名**：填入 `8.163.126.26:8080`
- **根目录**：选择 `/www/wwwroot/crm`
- **PHP 版本**：选「纯静态」

点「提交」。

---

### 步骤8：配置 Nginx 反向代理

宝塔 → 网站列表 → 找到刚才建的站点 → 点「设置」→「反向代理」→「添加反向代理」

填写：
- **代理名称**：`crm-api`
- **目标URL**：`http://127.0.0.1:8000`
- **发送域名**：`$host`
- **替换过滤**：`/api` → `/api`

点「提交」。

---

### 步骤9：让后端常驻后台运行

宝塔 → 左侧「终端」：

```bash
# 安装 screen（如果没装的话）
yum install screen -y    # CentOS
# 或
apt install screen -y    # Ubuntu

# 启动后端
screen -S crm_backend
cd /www/wwwroot/crm/backend
python3 main.py

# 按 Ctrl+A 然后按 D（分离会话，后端继续跑）
```

---

### 步骤10：验证

浏览器打开：

```
http://8.163.126.26:8080/leads.html
http://8.163.126.26:8080/services.html
```

如果能看到页面，且能新增客资、查看项目，恭喜——部署成功！🎉

---

## 四、常见问题

| 问题 | 解决办法 |
|------|---------|
| 页面打开了但没数据 | 后端没启动，去终端 `screen -r crm_backend` 看看 |
| 端口 8080 打不开 | 阿里云安全组里放行 8080 端口（控制台→安全组→入方向→添加 8080） |
| `/api` 请求 502 | Nginx 反向代理没配好，检查目标 URL 是否 `http://127.0.0.1:8000` |
| 重启服务器后系统不可用 | 需要配置 systemd 自启动（后续教你） |

---

## 五、下一步（v1.1）

- [ ] 配置 systemd 服务实现开机自启
- [ ] 申请 ICP 备案，绑定域名
- [ ] 开启 HTTPS（SSL 证书）
- [ ] 添加简单的登录密码保护
