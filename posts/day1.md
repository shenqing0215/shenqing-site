> 记录第一天：从「域名加了却打不开」到「站点正常访问」。关键词：DNS / NS / CNAME / Cloudflare Pages / HTTPS。

## 一、起点与目标

本次目标：**在没有服务器、没有公网 IP 的前提下，让一个免费二级域名能够正常访问并展示内容。**

域名来源是 L53 平台提供的免费二级域名 `shenqing.ggff.net`（后缀 `.ggff.net`），免费期约两年，续费约 1.66 美元/年。注册后把域名的 NS 服务器改成 Cloudflare 分配的两条地址，从而把整个域名托管到 Cloudflare 上统一管理。

<div class="callout info"><span class="tag">核心认知</span>「没有服务器」并不妨碍建站。现代静态托管（如 Cloudflare Pages）由平台提供源站，用户只需上传文件，无需自己维护任何机器。</div>

## 二、整体架构

先建立全局视角：访客的请求并不是直接打到某台服务器上，而是先到 Cloudflare 的边缘节点，再由边缘节点决定是返回缓存还是回源取内容。

<figure><svg viewBox="0 0 800 250" role="img" aria-label="整体架构图">
  <defs>
    <marker id="d1-ar1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M2 1L8 5L2 9" fill="none" stroke="#5b6675" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect x="20" y="80" width="150" height="80" rx="10" fill="#eaf1fe" stroke="#2f6fed" stroke-width="1.2"/>
  <text x="95" y="112" text-anchor="middle" font-size="15" font-weight="600" fill="#1c2430">访客浏览器</text>
  <text x="95" y="134" text-anchor="middle" font-size="12" fill="#5b6675">发起 HTTPS 请求</text>
  <rect x="250" y="60" width="220" height="120" rx="10" fill="#ffffff" stroke="#2f6fed" stroke-width="1.4"/>
  <text x="360" y="92" text-anchor="middle" font-size="15" font-weight="600" fill="#1c2430">Cloudflare 边缘节点</text>
  <text x="360" y="114" text-anchor="middle" font-size="12" fill="#5b6675">全球 CDN · TLS 终结</text>
  <text x="360" y="134" text-anchor="middle" font-size="12" fill="#5b6675">WAF 防护 · 缓存</text>
  <text x="360" y="154" text-anchor="middle" font-size="12" fill="#5b6675">自动签发证书</text>
  <rect x="560" y="80" width="200" height="80" rx="10" fill="#e9f7ef" stroke="#1d7a46" stroke-width="1.2"/>
  <text x="660" y="112" text-anchor="middle" font-size="15" font-weight="600" fill="#1c2430">Cloudflare Pages</text>
  <text x="660" y="134" text-anchor="middle" font-size="12" fill="#5b6675">静态源站（平台托管）</text>
  <line x1="170" y1="120" x2="248" y2="120" stroke="#5b6675" stroke-width="1.6" marker-end="url(#d1-ar1)"/>
  <line x1="470" y1="120" x2="558" y2="120" stroke="#5b6675" stroke-width="1.6" marker-end="url(#d1-ar1)"/>
  <text x="209" y="108" text-anchor="middle" font-size="11" fill="#5b6675">HTTPS</text>
  <text x="514" y="108" text-anchor="middle" font-size="11" fill="#5b6675">未命中时回源</text>
  <path d="M360 180 C 360 220, 95 220, 95 162" fill="none" stroke="#1d7a46" stroke-width="1.6" stroke-dasharray="5 4" marker-end="url(#d1-ar1)"/>
  <text x="230" y="232" text-anchor="middle" font-size="11" fill="#1d7a46">缓存命中 → 直接返回，不回源</text>
</svg><figcaption>图 1　请求链路：访客 → Cloudflare 边缘 → Pages 源站；命中缓存时直接返回</figcaption></figure>

这个架构带来三个好处：**无需公网 IP**（源站在平台侧）、**天然抗 DDoS**（流量先过边缘）、**HTTPS 零配置**（证书自动签发续期）。

## 三、接入 Cloudflare 的五步流程

在 Cloudflare 添加域名之后，标准操作顺序如下，其中第一步是所有后续配置生效的前提：

<figure><svg viewBox="0 0 800 430" role="img" aria-label="接入五步流程图">
  <defs>
    <marker id="d1-ar2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M2 1L8 5L2 9" fill="none" stroke="#5b6675" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <circle cx="60" cy="52" r="16" fill="#fdf3e3" stroke="#b06a12" stroke-width="1.4"/>
  <text x="60" y="57" text-anchor="middle" font-size="14" font-weight="700" fill="#b06a12">1</text>
  <rect x="92" y="24" width="660" height="56" rx="10" fill="#fdf3e3" stroke="#f0c98a" stroke-width="1.2"/>
  <text x="112" y="46" font-size="14.5" font-weight="600" fill="#1c2430">更换 NS 服务器（前置条件）</text>
  <text x="112" y="66" font-size="12" fill="#5b6675">在注册商处改成 Cloudflare 给的两条 NS，否则后面全部不生效</text>
  <line x1="420" y1="80" x2="420" y2="102" stroke="#5b6675" stroke-width="1.6" marker-end="url(#d1-ar2)"/>
  <circle cx="60" cy="132" r="16" fill="#eaf1fe" stroke="#2f6fed" stroke-width="1.4"/>
  <text x="60" y="137" text-anchor="middle" font-size="14" font-weight="700" fill="#2f6fed">2</text>
  <rect x="92" y="104" width="660" height="56" rx="10" fill="#ffffff" stroke="#bcd3fb" stroke-width="1.2"/>
  <text x="112" y="126" font-size="14.5" font-weight="600" fill="#1c2430">核对自动导入的 DNS 记录</text>
  <text x="112" y="146" font-size="12" fill="#5b6675">重点检查 MX / TXT / CNAME，漏一条可能导致邮件或子站异常</text>
  <line x1="420" y1="160" x2="420" y2="182" stroke="#5b6675" stroke-width="1.6" marker-end="url(#d1-ar2)"/>
  <circle cx="60" cy="212" r="16" fill="#eaf1fe" stroke="#2f6fed" stroke-width="1.4"/>
  <text x="60" y="217" text-anchor="middle" font-size="14" font-weight="700" fill="#2f6fed">3</text>
  <rect x="92" y="184" width="660" height="56" rx="10" fill="#ffffff" stroke="#bcd3fb" stroke-width="1.2"/>
  <text x="112" y="206" font-size="14.5" font-weight="600" fill="#1c2430">确认代理状态（橙云 / 灰云）</text>
  <text x="112" y="226" font-size="12" fill="#5b6675">橙云走 CDN 与防护；灰云只做解析、直连源站</text>
  <line x1="420" y1="240" x2="420" y2="262" stroke="#5b6675" stroke-width="1.6" marker-end="url(#d1-ar2)"/>
  <circle cx="60" cy="292" r="16" fill="#eaf1fe" stroke="#2f6fed" stroke-width="1.4"/>
  <text x="60" y="297" text-anchor="middle" font-size="14" font-weight="700" fill="#2f6fed">4</text>
  <rect x="92" y="264" width="660" height="56" rx="10" fill="#ffffff" stroke="#bcd3fb" stroke-width="1.2"/>
  <text x="112" y="286" font-size="14.5" font-weight="600" fill="#1c2430">配置 SSL/TLS + 强制 HTTPS</text>
  <text x="112" y="306" font-size="12" fill="#5b6675">源站有证书用 Full (strict)，再打开 Always Use HTTPS</text>
  <line x1="420" y1="320" x2="420" y2="342" stroke="#5b6675" stroke-width="1.6" marker-end="url(#d1-ar2)"/>
  <circle cx="60" cy="372" r="16" fill="#e9f7ef" stroke="#1d7a46" stroke-width="1.4"/>
  <text x="60" y="377" text-anchor="middle" font-size="14" font-weight="700" fill="#1d7a46">5</text>
  <rect x="92" y="344" width="660" height="56" rx="10" fill="#e9f7ef" stroke="#a8dcbf" stroke-width="1.2"/>
  <text x="112" y="366" font-size="14.5" font-weight="600" fill="#1c2430">缓存、安全与回源加固</text>
  <text x="112" y="386" font-size="12" fill="#5b6675">缓存规则 / WAF / DNSSEC，并限制源站只接受 Cloudflare 回源</text>
</svg><figcaption>图 2　接入五步流程，第 1 步为必须完成的前置条件</figcaption></figure>

## 四、故障排查：Error 1016

部署完成后访问 `www` 地址，浏览器返回 **530** 状态码，页面显示 **Error 1016 Origin DNS error**，意思是 Cloudflare 无法解析源站域名。

### 排查思路

<figure><svg viewBox="0 0 800 300" role="img" aria-label="故障排查决策流程图">
  <defs>
    <marker id="d1-ar3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M2 1L8 5L2 9" fill="none" stroke="#5b6675" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect x="250" y="16" width="300" height="48" rx="10" fill="#fdf3e3" stroke="#f0c98a" stroke-width="1.2"/>
  <text x="400" y="45" text-anchor="middle" font-size="14" font-weight="600" fill="#1c2430">访问返回 530 / Error 1016</text>
  <line x1="400" y1="64" x2="400" y2="92" stroke="#5b6675" stroke-width="1.6" marker-end="url(#d1-ar3)"/>
  <polygon points="400,94 560,140 400,186 240,140" fill="#ffffff" stroke="#2f6fed" stroke-width="1.4"/>
  <text x="400" y="134" text-anchor="middle" font-size="13" font-weight="600" fill="#1c2430">公共 DNS 能解析出 IP？</text>
  <text x="400" y="152" text-anchor="middle" font-size="11" fill="#5b6675">（判断代理是否生效）</text>
  <line x1="560" y1="140" x2="640" y2="140" stroke="#5b6675" stroke-width="1.6" marker-end="url(#d1-ar3)"/>
  <text x="600" y="130" text-anchor="middle" font-size="11" fill="#1d7a46">是</text>
  <rect x="642" y="112" width="140" height="56" rx="10" fill="#e9f7ef" stroke="#a8dcbf" stroke-width="1.2"/>
  <text x="712" y="134" text-anchor="middle" font-size="12" font-weight="600" fill="#1c2430">代理已生效</text>
  <text x="712" y="152" text-anchor="middle" font-size="11" fill="#5b6675">继续查源站</text>
  <line x1="400" y1="186" x2="400" y2="214" stroke="#5b6675" stroke-width="1.6" marker-end="url(#d1-ar3)"/>
  <rect x="230" y="216" width="340" height="60" rx="10" fill="#fdf3e3" stroke="#f0c98a" stroke-width="1.2"/>
  <text x="400" y="240" text-anchor="middle" font-size="13" font-weight="600" fill="#1c2430">向权威 NS 查根域记录</text>
  <text x="400" y="260" text-anchor="middle" font-size="11.5" fill="#b06a12">发现根域为空 → www 的 CNAME 指向空根域（循环）</text>
</svg><figcaption>图 3　排查决策：先确认代理生效，再定位到 CNAME 循环指向</figcaption></figure>

### 根因

导出的 DNS 记录里，关键的一行是：

```text
www.shenqing.ggff.net.  IN  CNAME  shenqing.ggff.net.
```

而根域 `shenqing.ggff.net` 本身**没有任何 A 或 CNAME 记录**。于是解析过程变成：

```text
www → Cloudflare 节点 → 查 CNAME 目标 shenqing.ggff.net → 空的 → 1016
```

<div class="callout warn"><span class="tag">易混淆</span>1016 ≠ 源站没开。源站没开是 521/522，隧道没跑起来是 1033。<strong>1016 只说明 CNAME 指向的目标域名解析不出来。</strong></div>

## 五、解决方案：Cloudflare Pages 静态托管

因为没有服务器和公网 IP，最合适的方式是使用 Cloudflare Pages 做静态托管。修复与部署流程如下：

<figure><svg viewBox="0 0 800 360" role="img" aria-label="Pages 部署流程图">
  <defs>
    <marker id="d1-ar4" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M2 1L8 5L2 9" fill="none" stroke="#5b6675" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect x="230" y="14" width="340" height="50" rx="10" fill="#fdf3e3" stroke="#f0c98a" stroke-width="1.2"/>
  <text x="400" y="44" text-anchor="middle" font-size="14" font-weight="600" fill="#1c2430">① 删除错误的 CNAME 记录</text>
  <line x1="400" y1="64" x2="400" y2="88" stroke="#5b6675" stroke-width="1.6" marker-end="url(#d1-ar4)"/>
  <rect x="230" y="90" width="340" height="50" rx="10" fill="#ffffff" stroke="#bcd3fb" stroke-width="1.2"/>
  <text x="400" y="120" text-anchor="middle" font-size="14" font-weight="600" fill="#1c2430">② Pages 绑定自定义域名</text>
  <line x1="400" y1="140" x2="400" y2="164" stroke="#5b6675" stroke-width="1.6" marker-end="url(#d1-ar4)"/>
  <rect x="230" y="166" width="340" height="50" rx="10" fill="#ffffff" stroke="#bcd3fb" stroke-width="1.2"/>
  <text x="400" y="196" text-anchor="middle" font-size="14" font-weight="600" fill="#1c2430">③ 自动生成正确解析 + 证书</text>
  <line x1="400" y1="216" x2="400" y2="240" stroke="#5b6675" stroke-width="1.6" marker-end="url(#d1-ar4)"/>
  <rect x="230" y="242" width="340" height="50" rx="10" fill="#ffffff" stroke="#bcd3fb" stroke-width="1.2"/>
  <text x="400" y="272" text-anchor="middle" font-size="14" font-weight="600" fill="#1c2430">④ 上传静态文件并部署</text>
  <line x1="400" y1="292" x2="400" y2="316" stroke="#5b6675" stroke-width="1.6" marker-end="url(#d1-ar4)"/>
  <rect x="230" y="318" width="340" height="36" rx="10" fill="#e9f7ef" stroke="#a8dcbf" stroke-width="1.2"/>
  <text x="400" y="341" text-anchor="middle" font-size="13.5" font-weight="600" fill="#1d7a46">⑤ www 与根域均返回 200 ✓</text>
</svg><figcaption>图 4　修复与部署流程：删错误记录 → 绑域名 → 自动解析 → 上传 → 验证</figcaption></figure>

<div class="callout ok"><span class="tag">关键知识点</span>Cloudflare 支持在根域（@）直接加 CNAME，后端会做 <strong>CNAME flattening</strong>，把它解析成真实 IP 返回给访客。所以「没有公网 IP 就做不了 A 记录」是对的，但「根域没法配」是错的——只要目标能解析，根域一样能配。</div>

## 六、关键配置清单

| 配置项 | 取值 / 状态 |
|---|---|
| SSL/TLS 加密模式 | Full (strict) |
| 强制 HTTPS | 已开启，80 端口 301 跳转到 443 |
| TLS 版本 | 只保留 1.2 / 1.3，拒绝 1.0 / 1.1 |
| 压缩 | Brotli 已生效 |
| 安全响应头 | CSP、X-Frame-Options、X-Content-Type-Options、Referrer-Policy、Permissions-Policy |
| 站点图标 | favicon.svg |
| 收录控制 | 暂设 noindex，正式上线时删除 |
| HSTS | 暂未开启（站点尚新，避免锁死） |

## 七、踩坑记录

1. `_headers` 文件访问返回 404 是**正常的**，它是构建配置，不对外提供。
2. 上传文件时必须**整个文件夹一起传**，因为 Pages 是全量替换；用 zip 会多出一层目录导致 404。
3. 免费二级域名**无法用于中国大陆服务器备案**，只能走海外节点或 Cloudflare Tunnel。
4. Cloudflare 免费版节点在境外，**国内访问速度不一定比直连快**。
5. 本地 curl 看到的 502 可能是**本地代理**返回的，不是 Cloudflare 的错误页，别被误导。

## 八、明日待办

1. 收敛根域与 www 的双 200 状态，选一个做主域名做 301 跳转。
2. 正式上线时删除 `noindex`。
3. 后续可接 GitHub 仓库做自动部署，或上 Oracle Cloud 永久免费服务器 + Cloudflare Tunnel 练习运维。
