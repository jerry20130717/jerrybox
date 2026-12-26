# JerryBox 留言箱 · jerrybox.com

使用 **Cloudflare Workers + KV** 实现的全网共享新年留言墙。

- 手机号登录（演示模式）
- 发起留言 / 写留言 / 回复
- 管理后台（密码：`12345jerrysyin`）
- 数据存储在 Cloudflare KV，所有人共享同一份留言

---

## 一、准备工作

1. 注册/登录 [Cloudflare](https://dash.cloudflare.com)
2. 安装 Node.js（建议 18+）
3. 安装 Wrangler：

```bash
npm install -g wrangler
```

4. 登录：

```bash
wrangler login
```

---

## 二、创建 KV 命名空间

在项目目录下执行：

```bash
# 创建生产环境 KV
wrangler kv namespace create MESSAGES

# 创建预览环境 KV（可选）
wrangler kv namespace create MESSAGES --preview
```

命令会输出类似：

```
{ binding = "MESSAGES", id = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" }
```

把返回的 `id` 复制到 `wrangler.toml` 中对应位置。

---

## 三、修改 wrangler.toml

打开 `wrangler.toml`，把 `YOUR_KV_NAMESPACE_ID` 替换成上一步得到的真实 ID：

```toml
[[kv_namespaces]]
binding = "MESSAGES"
id = "你刚创建的真实ID"
preview_id = "预览ID（可选）"
```

---

## 四、部署

在项目根目录执行：

```bash
wrangler deploy
```

部署成功后会得到一个 `*.workers.dev` 的临时域名，例如：

```
https://jerrybox.你的账号.workers.dev
```

此时已经可以访问并使用（留言会真实保存到 KV）。

---

## 五、绑定域名 jerrybox.com

### 1. 把域名添加到 Cloudflare

1. Cloudflare 控制台 → **Websites** → **Add a site**
2. 输入 `jerrybox.com`
3. 选择 Free 计划
4. 按照提示把域名的 Nameserver 改成 Cloudflare 提供的两个 NS
5. 等待状态变成 **Active**（通常几分钟到几小时）

### 2. 给 Worker 绑定自定义域名

**方法 A（推荐，简单）：**

1. 进入 **Workers & Pages** → 找到 `jerrybox` 这个 Worker
2. 点击 **Settings** → **Domains & Routes** → **Add** → **Custom Domain**
3. 输入 `jerrybox.com`（和 `www.jerrybox.com`）
4. 确认即可，Cloudflare 会自动配置 DNS 和 SSL

**方法 B（使用路由）：**

在 `wrangler.toml` 里取消注释 routes 部分，并填写正确的 zone_name，然后重新 `wrangler deploy`。

---

## 六、管理后台

网站右上角有「管理」链接。

- 密码：`12345jerrysyin`
- 可查看所有留言并删除

**强烈建议**：上线后立刻修改 `src/index.js` 顶部的 `ADMIN_PASSWORD`，然后重新部署。

---

## 七、本地开发调试

```bash
wrangler dev
```

会启动本地开发服务器，并使用 preview KV。

---

## 文件说明

```
jerrybox/
├── wrangler.toml      # Cloudflare 配置
├── src/
│   └── index.js       # Worker 主文件（含前端 + API）
└── README.md
```

所有前端代码已内嵌在 Worker 中，部署后只需这一个 Worker 即可运行完整网站。

---

## 安全提示

1. 当前管理密码是明文写在代码里的，请尽快修改。
2. 手机号验证目前是演示模式（任意验证码可登录），正式环境建议接入短信服务。
3. 留言内容没有做复杂审核，管理后台可删除不当内容。

---

部署完成后访问 **https://jerrybox.com** 即可。

如有问题，检查：
- KV 的 id 是否正确填写
- 域名 Nameserver 是否已生效
- Worker 是否成功绑定了自定义域名
