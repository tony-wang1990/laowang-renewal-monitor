# LaoWang Renewal Monitor · 海外卡与 VPS 续费聚合监控面板

[English below](#english)

> 把所有“会过期、要续费”的东西收进一个面板：海外银行卡、VPS、订阅、域名——到期前自动提醒，再也不怕半夜服务停掉。

## 项目目标

- **一个面板管全部续费**：订阅、银行卡、VPS、域名，到期日、费用、服务商一目了然。
- **到期倒计时**：按到期日排序，30 天内黄色、7 天内红色、已过期单独标出。
- **多币种换算**：费用按免费公开汇率（open.er-api.com，无需 key）自动换算到基准币种（默认 USD，可改 CNY）。
- **到期提醒**：邮件 / Telegram 提醒，提醒窗口可配（默认提前 30 / 7 / 1 天）。
- **零成本自托管**：单容器、数据一个 JSON 文件、Docker 一键部署，跑在 2C/2G 小鸡上毫无压力。

## 功能清单（v0.1）

| 功能 | 状态 |
|---|---|
| 添加 / 删除到期项（名称、类型、到期日、费用、币种、周期、服务商、备注） | ✅ |
| 列表按到期日排序，倒计时 + 红黄绿状态 | ✅ |
| 多币种汇率换算（免费源 open.er-api.com，12 小时缓存，离线降级） | ✅ |
| 邮件 / Telegram 提醒配置入口 + 占位逻辑 | ✅（配置见下，真实发送待接线） |
| 每日自动提醒检查 + 手动触发 | ✅ |
| 健康检查 `/healthz` | ✅ |
| 导入 / 导出、到期日历、日历订阅 | ⏳ 计划中 |

## 快速开始（Docker 一键部署）

```bash
git clone https://github.com/tony-wang1990/laowang-renewal-monitor.git
cd laowang-renewal-monitor
docker compose up -d --build
```

打开 http://你的服务器IP:38104 即可使用。数据保存在 `./data/items.json`（已挂载为 volume，容器重建不丢）。

### 环境变量（可选）

| 变量 | 说明 | 默认 |
|---|---|---|
| `PORT` | 监听端口 | `3000` |
| `BASE_CURRENCY` | 换算基准币种（如 `CNY`） | `USD` |
| `DATA_FILE` | 数据文件路径 | `./data/items.json` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | 邮件发送配置 | 未配置 = 不发送 |
| `MAIL_FROM` / `MAIL_TO` | 发件人 / 收件人 | — |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | Telegram Bot 提醒 | 未配置 = 不发送 |
| `REMIND_DAYS` | 提醒窗口（逗号分隔） | `30,7,1` |

> ⚠️ 密钥只放环境变量或 `.env` 文件，**绝不要提交进仓库**。当前版本的提醒发送是占位逻辑（配置好后会记录“将发送”的内容，真实发信的接线在 `lib/notify.js` 的 TODO 处）。

## 演示

- 在线演示：https://renew-demo.199060.xyz（待绑定：DNS + NPM 反代尚未配置，见下方说明）
- 本地演示：`docker compose up -d --build` 后打开 http://localhost:38104

## API（供二次开发）

- `GET /healthz` — 健康检查
- `GET /api/items` — 到期项列表（含倒计时、状态、换算后金额）
- `POST /api/items` — 新增（`name`、`expiry` 必填，`YYYY-MM-DD`）
- `DELETE /api/items/:id` — 删除
- `GET /api/rates` — 汇率源状态
- `GET /api/reminders/status` / `POST /api/reminders/check` — 提醒配置与手动触发

## 路线图

- [ ] 真实邮件发送（nodemailer）与 Telegram Bot 发送接线
- [ ] CSV / JSON 导入导出
- [ ] 月度续费总成本统计与趋势
- [ ] 域名 WHOIS 自动读取到期日
- [ ] 暗色主题

## License

MIT

---

<a id="english"></a>
# LaoWang Renewal Monitor

> One dashboard for everything that expires: overseas bank cards, VPS, subscriptions, domains — with reminders before renewal day so nothing silently dies at midnight.

## Goals

- **One panel for all renewals**: subscriptions, cards, VPS, domains — expiry date, cost and provider at a glance.
- **Expiry countdown**: sorted by expiry date; yellow within 30 days, red within 7 days, expired flagged separately.
- **Multi-currency conversion**: costs auto-converted to a base currency (default USD, set `BASE_CURRENCY=CNY` to switch) using the free public rate source open.er-api.com (no key needed).
- **Reminders**: email / Telegram reminders, configurable windows (default 30 / 7 / 1 days ahead).
- **Zero-cost self-hosting**: single container, data in one JSON file, Docker one-click deploy, happy on a 2C/2G box.

## Features (v0.1)

| Feature | Status |
|---|---|
| Add / delete items (name, type, expiry, cost, currency, cycle, provider, notes) | ✅ |
| List sorted by expiry with countdown + red/yellow/green status | ✅ |
| Multi-currency FX (free source open.er-api.com, 12h cache, offline fallback) | ✅ |
| Email / Telegram reminder config entry + placeholder logic | ✅ (see env table; real sending to be wired) |
| Daily auto reminder check + manual trigger | ✅ |
| Health check `/healthz` | ✅ |
| Import / export, calendar view | ⏳ planned |

## Quick Start (Docker one-click)

```bash
git clone https://github.com/tony-wang1990/laowang-renewal-monitor.git
cd laowang-renewal-monitor
docker compose up -d --build
```

Open http://your-server-ip:38104. Data lives in `./data/items.json` (mounted volume, survives rebuilds).

### Environment variables (optional)

| Variable | Description | Default |
|---|---|---|
| `PORT` | Listen port | `3000` |
| `BASE_CURRENCY` | Base currency for conversion (e.g. `CNY`) | `USD` |
| `DATA_FILE` | Data file path | `./data/items.json` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Mail config | unset = no sending |
| `MAIL_FROM` / `MAIL_TO` | Sender / recipient | — |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | Telegram Bot reminders | unset = no sending |
| `REMIND_DAYS` | Reminder windows (comma separated) | `30,7,1` |

> ⚠️ Put secrets only in environment variables or a `.env` file — **never commit them**. v0.1 reminder sending is placeholder logic (it logs what would be sent once configured; wire the real senders at the TODOs in `lib/notify.js`).

## Demo

- Live demo: https://renew-demo.199060.xyz (pending: DNS + NPM reverse proxy not yet configured)
- Local demo: `docker compose up -d --build`, then open http://localhost:38104

## API

- `GET /healthz` — health check
- `GET /api/items` — items with countdown, status, converted amounts
- `POST /api/items` — create (`name`, `expiry` required, `YYYY-MM-DD`)
- `DELETE /api/items/:id` — delete
- `GET /api/rates` — FX source status
- `GET /api/reminders/status` / `POST /api/reminders/check` — reminder config & manual trigger

## Roadmap

- [ ] Real email (nodemailer) and Telegram Bot sending
- [ ] CSV / JSON import & export
- [ ] Monthly renewal cost totals & trends
- [ ] Auto-read domain expiry via WHOIS
- [ ] Dark theme

## License

MIT
