# 番茄喵下载 API

基址：`https://txt.qingyi01.org`

除登录页外，所有路径都需要 API Key。未配置 `API_KEY` 时，服务拒绝全部内容。

## 鉴权

把密钥放在下面任意一处：

- 查询参数 `api_key` 或 `api-key`
- 请求头 `X-API-Key: <key>`
- 请求头 `Authorization: Bearer <key>`
- 浏览器先 `POST /login`，成功后使用 HttpOnly Cookie

未通过鉴权时：

- `GET /` 以及浏览器打开的 HTML 页面只显示 API Key 输入页
- 其他请求返回 HTTP 401，正文 `{"code":401,"message":"api key required"}`

`GET /logout` 或打开 `/logout` 会清除 Cookie。

设置密钥：

```bash
wrangler secret put API_KEY
```

本地 `wrangler dev` 把同一变量写在 `.dev.vars`：

```
API_KEY=换成足够长的密钥
```

## 下载接口

`GET /api/download`

| 参数 | 必填 | 默认值 | 说明 |
|---|---|---|---|
| `url` | 是 | 无 | 小说链接，也可用别名 `book_url`。不传或为空时返回 400 `url required` |
| `start` | 否 | 1 | 起始章，从 1 开始计数，包含该章。不传或留空时从第 1 章开始；传了就从指定章节开始。必须是大于等于 1 的整数 |
| `end` | 否 | 最后一章 | 结束章，从 1 开始计数，包含该章。不传或留空时一直下载到最后一章；传了就下载到指定章节为止。必须是大于等于 1 的整数 |
| `api_key` | 是 | 无 | API Key。也可以改用请求头或登录 Cookie 传递 |

支持的链接：

- 番茄：`https://fanqienovel.com/page/<id>`，以及 `changdunovel.com` / `fqnovel.com` 分享链接；也可以直接传番茄数字书籍 ID
- 七猫：`https://www.qimao.com/shuku/<id>`

`start` 和 `end` 的组合：

| `start` | `end` | 下载范围 |
|---|---|---|
| 不传 | 不传 | 全书，从第 1 章到最后一章 |
| 不传 | 传，例如 `end=10` | 第 1 章到第 10 章 |
| 传，例如 `start=5` | 不传 | 第 5 章到最后一章 |
| 传，例如 `start=5` | 传，例如 `end=10` | 第 5 章到第 10 章，两章都包含 |
| 传，例如 `start=3` | 传相同值 `end=3` | 只下载第 3 章 |

成功：HTTP 200，`Content-Type: text/plain; charset=utf-8`，`Content-Disposition` 使用 `filename*`，文件名形如 `书名 作者 [ID].txt`。正文开头是标题和作者，随后是各章标题与正文。

锁定章节会取全文。某一章拿不到全文时，整个请求失败，不会把试读片段当成成功结果。

### 示例

```bash
curl -L -o book.txt \
  -H "X-API-Key: $API_KEY" \
  "https://txt.qingyi01.org/api/download?url=https://fanqienovel.com/page/7620320781121096728&start=62&end=62"
```

```bash
curl -L -o range.txt \
  -H "Authorization: Bearer $API_KEY" \
  "https://txt.qingyi01.org/api/download?book_url=https://www.qimao.com/shuku/1784901&start=700&end=712"
```

### 错误

| HTTP | 正文 | 含义 |
|---|---|---|
| 400 | `invalid start` / `invalid end` | 不是大于等于 1 的整数 |
| 400 | `end must be greater than or equal to start` | 结束章小于起始章 |
| 400 | `url required` | 缺少链接 |
| 401 | `api key required` | 未提供或密钥不对 |
| 404 | 书籍不存在 | 找不到这本书 |
| 416 | `range beyond last chapter`，并带 `total` | 起始或结束超过最后一章 |
| 502 | 上游失败说明 | 目录、正文或解密失败 |

## 章节总数接口

`GET /api/chapters`（别名 `GET /api/chapter-count`）

| 参数 | 必填 | 默认值 | 说明 |
|---|---|---|---|
| `url` | 是 | 无 | 小说链接，也可用别名 `book_url`。支持的链接与下载接口相同。不传或为空时返回 400 `url required` |
| `api_key` | 是 | 无 | API Key。也可以改用请求头或登录 Cookie 传递 |

计数标准和下载接口一致：两个接口读取同一份目录，按同样的顺序编号，章节序号从 1 开始。返回的 `total` 就是下载接口里 `start` 和 `end` 能取到的最大章节号，也和下载接口 416 响应里的 `total` 相同。

成功：HTTP 200，`application/json`。

```json
{
  "code": 0,
  "platform": "fanqie",
  "book_id": "7620320781121096728",
  "title": "转生红龙的我能力没有上限！",
  "author": "白发的精灵",
  "total": 66
}
```

`platform` 为 `fanqie`（番茄）或 `qimao`（七猫）。

```bash
curl -H "X-API-Key: $API_KEY" \
  "https://txt.qingyi01.org/api/chapters?url=https://fanqienovel.com/page/7620320781121096728"
```

错误：401 未提供或密钥不对；400 缺少链接或链接不支持；404 找不到这本书；502 获取目录失败。

## 页面

登录后可打开：

- `/download`：填写链接和可选章节范围，下载 TXT
- `/download` 页面下方的「接口测试」：用页面上填写的链接和章节范围，直接测试章节总数接口和下载接口，显示 HTTP 状态码、耗时和返回内容；下载成功时可以保存返回的 TXT
- `/docs`：接口说明页，内容与本文一致

## 部署

本仓库提交了单文件 `dist-worker/worker.js`，可直接上传。重新构建：

```bash
npm install
npm run build
```

`wrangler.toml` 中 Worker 名为 `fanqiemiao`。不需要 KV 或 Durable Object。长篇在同一次请求里拉取并在返回前检查每一章；请让客户端保持连接直到下载结束。本地用 `wrangler dev` 验证过番茄 66 章全书，以及七猫《斗罗大陆》全书。Workers 免费方案的 CPU 与子请求额度可能不够整本长篇，整本下载请使用 Workers Paid。七猫签名要求两个空请求头，Worker 的 `fetch` 会丢掉空请求头，因此七猫请求改走 TLS 套接字，签名算法本身不变。把自定义域 `txt.qingyi01.org` 指到该 Worker。

## 许可与声明

沿用原项目声明：仅供个人学习与本地备份，支持正版，禁止二次分发和盈利。番茄正文来自匿名官方 App 接口，七猫签名与解密算法与原项目一致。
