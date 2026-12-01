/* shenqing 的学习笔记 — 纯前端渲染，无构建步骤，无外部依赖 */

// 站点 CSP 是 script-src 'self'，因此不使用任何内联脚本，统一在这里自动初始化。
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('post-list')) renderHome();
  if (document.getElementById('post-body')) renderPost();
});

// 读取文章索引
async function loadPosts() {
  const res = await fetch('/posts/posts.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('无法加载文章索引');
  return res.json();
}

// 首页：渲染文章列表
async function renderHome() {
  const list = document.getElementById('post-list');
  try {
    const posts = await loadPosts();
    if (!posts.length) {
      list.innerHTML = '<li class="loading">还没有文章。</li>';
      return;
    }
    list.innerHTML = posts.map(p => `
      <li class="post-card">
        <a class="title" href="/post.html?slug=${encodeURIComponent(p.slug)}">${escapeHtml(p.title)}</a>
        <div class="post-meta">
          <span>${escapeHtml(p.date)}</span>
          ${(p.tags || []).map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
        </div>
        <div class="post-excerpt">${escapeHtml(p.excerpt || '')}</div>
      </li>
    `).join('');
  } catch (e) {
    list.innerHTML = `<li class="error">加载失败：${escapeHtml(e.message)}</li>`;
  }
}

// 文章页：拉取 Markdown 并渲染，自动生成目录
async function renderPost() {
  const container = document.getElementById('post-body');
  const metaEl = document.getElementById('post-meta');
  const titleEl = document.getElementById('post-title');
  const params = new URLSearchParams(location.search);
  const slug = params.get('slug');
  if (!slug) {
    container.innerHTML = '<p class="error">缺少文章参数。</p>';
    return;
  }
  try {
    const posts = await loadPosts();
    const meta = posts.find(p => p.slug === slug);
    const res = await fetch(`/posts/${encodeURIComponent(slug)}.md`, { cache: 'no-cache' });
    if (!res.ok) throw new Error('文章不存在');
    const md = await res.text();

    if (meta) {
      titleEl.textContent = meta.title;
      document.title = meta.title + ' · shenqing 的学习笔记';
      metaEl.innerHTML = `<span>${escapeHtml(meta.date)}</span>` +
        (meta.tags || []).map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('');
    }
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.href = `https://shenqing.ggff.net/post.html?slug=${encodeURIComponent(slug)}`;
    // marked 把 Markdown 转 HTML；内嵌 SVG 与提示框等原生 HTML 原样保留
    container.innerHTML = marked.parse(md, { gfm: true, breaks: false });
    buildToc(container);
  } catch (e) {
    container.innerHTML = `<p class="error">加载失败：${escapeHtml(e.message)}</p>`;
  }
}

// 从正文的 h2 自动生成目录，以后写文章不用手工维护目录
function buildToc(container) {
  const toc = document.getElementById('post-toc');
  const headings = [...container.querySelectorAll('h2')];
  if (!toc || headings.length < 2) {
    if (toc) toc.hidden = true;
    return;
  }
  const items = headings.map((h, i) => {
    h.id = h.id || `sec-${i + 1}`;
    return `<li><a href="#${h.id}">${escapeHtml(h.textContent)}</a></li>`;
  }).join('');
  toc.innerHTML = `<h2>目录</h2><ol>${items}</ol>`;
  toc.hidden = false;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
