# Prompt：美业 CRM 系统部署收尾 — Nginx 外网访问

## 使用方法
复制下面整段内容，粘贴到 ChatGPT 或 Claude。跟着它的指引操作，每一步只做一件事。

---

我正在阿里云轻量应用服务器上部署一个美业 CRM 系统，大部分已经完成了，但外网访问这最后一步卡住了。请一步一步带我排查，每条指令等我说"完成"再给下一步。

## 服务器环境
- 服务器类型：阿里云轻量应用服务器
- 公网 IP：8.163.126.26
- 操作系统：Alibaba Cloud Linux
- 已安装：宝塔面板（端口 8888）、Nginx（/www/server/nginx/）、Python 3.7（/www/server/panel/pyenv/bin/python3）

## 当前部署状态

### 已完成的部分 ✅
1. 项目文件已上传到 /www/wwwroot/crm/（leads.html、services.html、index.html 等前端文件）
2. Python 后端 /www/wwwroot/crm/backend/main.py 已用 nohup 在后台运行，监听 8000 端口
3. 后端工作正常——curl http://127.0.0.1:8000/api/services 能返回 JSON 数据
4. 手动创建了 Nginx 配置文件 /www/server/panel/vhost/nginx/crm.conf，内容是：
   - 监听 8080 端口
   - 根目录指向 /www/wwwroot/crm
   - /api/ 路径反向代理到 127.0.0.1:8000
5. Nginx 语法检查通过（nginx -t OK）
6. Nginx 在监听 8080 端口（netstat -tlnp | grep 8080 可以看到）
7. 已经用 iptables 放行了 8080 端口
8. 阿里云轻量服务器防火墙已经添加了 8080 端口规则

### 当前问题 ❌
- 浏览器访问 http://8.163.126.26:8080/leads.html → 报错 ERR_EMPTY_RESPONSE（服务器未发送任何数据）
- 说明外网请求到不了 Nginx，或者 Nginx 没有正确响应

## 需要你帮我做的事
请按以下顺序排查，每次只给一步操作：

1. 确认宝塔自带的 Nginx 是否加载了 /www/server/panel/vhost/ 目录下的配置文件
2. 如果没加载，告诉我怎么把 crm.conf 配置加到 Nginx 主配置里，或者怎么在宝塔面板里正确添加一个站点
3. 确保添加后不影响我已有的官网（www.meixijiang.com）
4. 配置正确后，指导我测试 http://8.163.126.26:8080/leads.html 能正常打开
5. 前端页面打开后，确认 /api/ 请求能正确代理到后端 8000 端口

## 重要规则
- 每次只给我一条操作指令
- 不要一次给我一堆命令让我自己选
- 用"点击哪个按钮/输入哪条命令"的方式描述
- 如果某条命令输出结果不明确，让我把输出发给你
- 全程中文交流
- 不要让我用 vi/vim 编辑器（我不会用），如果需要编辑文件，告诉我怎么在宝塔面板里操作

现在请开始第一步。
