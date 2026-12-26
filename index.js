/**
 * JerryBox 留言箱 - Cloudflare Worker
 * 使用 KV 存储留言，支持全网共享
 * 管理后台密码: 12345jerrysyin （请上线后尽快修改）
 */

const ADMIN_PASSWORD = "12345jerrysyin";

// ===== HTML / CSS / JS 内容（内嵌，方便单文件部署） =====
const HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>留言箱 · JerryBox - 新年祝福墙</title>
  <meta name="description" content="JerryBox 留言箱 - 用手机号快速注册，留下你的新年祝福。jerrybox.com">
  <meta property="og:title" content="留言箱 · JerryBox">
  <meta property="og:description" content="用手机号快速注册，留下你的新年祝福">
  <meta property="og:url" content="https://jerrybox.com">
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>📮</text></svg>">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700;900&display=swap" rel="stylesheet">
  <style>
/* ===== 基础重置与变量 ===== */
:root {
  --red: #e74c3c;
  --red-dark: #c0392b;
  --gold: #f1c40f;
  --gold-dark: #d4ac0d;
  --bg: #fff8f0;
  --card-bg: #ffffff;
  --text: #2c3e50;
  --text-light: #7f8c8d;
  --border: #f5e6d3;
  --shadow: 0 8px 30px rgba(231, 76, 60, 0.12);
  --radius: 16px;
}
* { margin: 0; padding: 0; box-sizing: border-box; }
body {
  font-family: 'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif;
  background: var(--bg);
  color: var(--text);
  min-height: 100vh;
  line-height: 1.6;
  overflow-x: hidden;
}
.container { max-width: 960px; margin: 0 auto; padding: 0 20px; }
.bg-decoration { position: fixed; inset: 0; pointer-events: none; z-index: 0; overflow: hidden; }
.lantern { position: absolute; font-size: 48px; opacity: 0.15; animation: float 6s ease-in-out infinite; }
.lantern-1 { top: 12%; left: 8%; }
.lantern-2 { top: 25%; right: 10%; animation-delay: 2s; }
.firework { position: absolute; font-size: 32px; opacity: 0.2; animation: sparkle 3s ease-in-out infinite; }
.firework-1 { top: 18%; left: 25%; }
.firework-2 { top: 40%; right: 20%; animation-delay: 1.5s; }
.firework-3 { bottom: 30%; left: 15%; animation-delay: 0.8s; }
@keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-15px); } }
@keyframes sparkle { 0%, 100% { opacity: 0.15; transform: scale(1); } 50% { opacity: 0.35; transform: scale(1.15); } }
.header {
  position: sticky; top: 0; z-index: 100;
  background: rgba(255, 248, 240, 0.92); backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border); padding: 14px 0;
}
.header-content { display: flex; align-items: center; justify-content: space-between; }
.logo { display: flex; align-items: center; gap: 8px; font-size: 22px; font-weight: 900; color: var(--red); }
.logo-icon { font-size: 28px; }
.logo-domain {
  font-size: 12px; font-weight: 500; color: var(--text-light);
  background: rgba(231, 76, 60, 0.08); padding: 2px 8px; border-radius: 20px; margin-left: 4px;
}
.header-actions { display: flex; align-items: center; gap: 12px; }
.user-status { font-size: 14px; color: var(--text-light); }
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 10px 20px; border: none; border-radius: 50px;
  font-family: inherit; font-size: 15px; font-weight: 500; cursor: pointer; transition: all 0.25s ease;
}
.btn-primary {
  background: linear-gradient(135deg, var(--red), var(--red-dark)); color: white;
  box-shadow: 0 4px 15px rgba(231, 76, 60, 0.35);
}
.btn-primary:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(231, 76, 60, 0.45); }
.btn-gold {
  background: linear-gradient(135deg, var(--gold), #e67e22); color: #5d3a00;
  box-shadow: 0 4px 15px rgba(241, 196, 15, 0.4);
}
.btn-gold:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(241, 196, 15, 0.55); }
.btn-outline { background: transparent; border: 1.5px solid var(--red); color: var(--red); }
.btn-outline:hover { background: var(--red); color: white; }
.btn-sm { padding: 8px 14px; font-size: 13px; }
.btn-large { flex-direction: column; padding: 24px 36px; min-width: 180px; border-radius: 20px; }
.btn-large .btn-icon { font-size: 36px; margin-bottom: 6px; }
.btn-large .btn-text { font-size: 20px; font-weight: 700; }
.btn-large .btn-desc { font-size: 13px; opacity: 0.85; font-weight: 400; }
.btn-block { width: 100%; padding: 14px; font-size: 16px; }
.btn-danger { background: #e74c3c; color: white; }
.main { position: relative; z-index: 1; padding: 40px 0 80px; }
.hero { text-align: center; margin-bottom: 60px; }
.hero-title { font-size: 36px; font-weight: 900; margin-bottom: 12px; letter-spacing: 1px; }
.highlight {
  color: var(--red);
  background: linear-gradient(135deg, #e74c3c, #f39c12);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
}
.hero-subtitle { font-size: 16px; color: var(--text-light); margin-bottom: 36px; max-width: 480px; margin-left: auto; margin-right: auto; }
.action-buttons { display: flex; gap: 20px; justify-content: center; flex-wrap: wrap; }
.message-wall { margin-top: 20px; }
.section-header { text-align: center; margin-bottom: 28px; }
.section-header h2 { font-size: 24px; margin-bottom: 6px; }
.section-header p { color: var(--text-light); font-size: 14px; }
.message-list { display: grid; gap: 18px; }
.message-card {
  background: var(--card-bg); border-radius: var(--radius); padding: 22px;
  box-shadow: var(--shadow); border: 1px solid var(--border);
  transition: transform 0.2s ease; position: relative; overflow: hidden;
}
.message-card::before {
  content: ''; position: absolute; top: 0; left: 0; right: 0; height: 4px;
  background: linear-gradient(90deg, var(--red), var(--gold));
}
.message-card:hover { transform: translateY(-3px); }
.message-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.message-author { display: flex; align-items: center; gap: 10px; }
.avatar {
  width: 40px; height: 40px; border-radius: 50%;
  background: linear-gradient(135deg, var(--red), var(--gold));
  color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 16px;
}
.author-info .name { font-weight: 600; font-size: 15px; }
.author-info .time { font-size: 12px; color: var(--text-light); }
.message-body { font-size: 15px; line-height: 1.7; margin-bottom: 14px; white-space: pre-wrap; word-break: break-word; }
.message-actions { display: flex; gap: 12px; }
.reply-btn, .delete-btn {
  background: none; border: none; font-size: 13px; cursor: pointer; font-family: inherit;
  display: flex; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 6px; transition: background 0.2s;
}
.reply-btn { color: var(--red); }
.reply-btn:hover { background: rgba(231, 76, 60, 0.08); }
.delete-btn { color: #999; }
.delete-btn:hover { background: rgba(0,0,0,0.05); color: #e74c3c; }
.replies { margin-top: 16px; padding-top: 14px; border-top: 1px dashed var(--border); }
.reply-item { background: #fff9f5; border-radius: 10px; padding: 12px 14px; margin-bottom: 10px; font-size: 14px; }
.reply-item:last-child { margin-bottom: 0; }
.reply-meta { font-size: 12px; color: var(--text-light); margin-bottom: 4px; }
.empty-state { text-align: center; padding: 60px 20px; color: var(--text-light); }
.empty-icon { font-size: 56px; margin-bottom: 12px; }
.modal {
  display: none; position: fixed; inset: 0; background: rgba(0, 0, 0, 0.5);
  z-index: 1000; align-items: center; justify-content: center; padding: 20px; backdrop-filter: blur(4px);
}
.modal.show { display: flex; }
.modal-content {
  background: white; border-radius: 20px; padding: 32px; width: 100%; max-width: 420px;
  position: relative; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2); animation: modalIn 0.3s ease;
  max-height: 90vh; overflow-y: auto;
}
@keyframes modalIn { from { opacity: 0; transform: translateY(20px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
.modal-close { position: absolute; top: 16px; right: 18px; background: none; border: none; font-size: 28px; color: #aaa; cursor: pointer; line-height: 1; }
.modal-close:hover { color: var(--red); }
.modal-content h2 { font-size: 22px; margin-bottom: 8px; text-align: center; }
.modal-desc { text-align: center; color: var(--text-light); font-size: 14px; margin-bottom: 24px; }
.form-group { margin-bottom: 18px; }
.form-group label { display: block; font-size: 14px; font-weight: 500; margin-bottom: 8px; }
.form-group input, .form-group textarea {
  width: 100%; padding: 12px 14px; border: 1.5px solid #eee; border-radius: 12px;
  font-family: inherit; font-size: 15px; transition: border-color 0.2s; outline: none;
}
.form-group input:focus, .form-group textarea:focus { border-color: var(--red); }
.phone-input { display: flex; align-items: center; border: 1.5px solid #eee; border-radius: 12px; overflow: hidden; }
.phone-input .prefix { padding: 12px 14px; background: #f8f8f8; color: var(--text-light); font-size: 15px; border-right: 1px solid #eee; }
.phone-input input { border: none; flex: 1; }
.code-input { display: flex; gap: 10px; }
.code-input input { flex: 1; }
.form-tip { text-align: center; font-size: 12px; color: #aaa; margin-top: 14px; }
.reply-preview { background: #fff9f5; border-radius: 10px; padding: 12px; margin-bottom: 18px; font-size: 14px; color: var(--text-light); border-left: 3px solid var(--gold); }
.toast {
  position: fixed; bottom: 40px; left: 50%; transform: translateX(-50%) translateY(100px);
  background: #2c3e50; color: white; padding: 12px 28px; border-radius: 50px; font-size: 14px;
  z-index: 2000; opacity: 0; transition: all 0.3s ease; pointer-events: none;
}
.toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
.footer { text-align: center; padding: 24px 0; color: var(--text-light); font-size: 13px; border-top: 1px solid var(--border); position: relative; z-index: 1; }
.footer a { text-decoration: none; color: inherit; }
.footer-sub { margin-top: 4px; font-size: 12px; opacity: 0.8; }
.admin-link { font-size: 12px; color: #aaa; margin-left: 12px; cursor: pointer; }
.admin-link:hover { color: var(--red); }
.admin-panel { margin-top: 20px; }
.admin-item { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding: 12px; background: #f9f9f9; border-radius: 10px; margin-bottom: 10px; font-size: 14px; }
.admin-item .content { flex: 1; word-break: break-word; }
@media (max-width: 600px) {
  .hero-title { font-size: 28px; }
  .btn-large { min-width: 100%; padding: 20px; }
  .action-buttons { flex-direction: column; align-items: stretch; }
  .modal-content { padding: 24px 20px; }
  .header-actions .user-status { display: none; }
  .logo-domain { display: none; }
}
  </style>
</head>
<body>
  <div class="bg-decoration">
    <div class="lantern lantern-1">🏮</div>
    <div class="lantern lantern-2">🏮</div>
    <div class="firework firework-1">✨</div>
    <div class="firework firework-2">✨</div>
    <div class="firework firework-3">🎇</div>
  </div>

  <header class="header">
    <div class="container header-content">
      <div class="logo">
        <span class="logo-icon">📮</span>
        <span class="logo-text">留言箱</span>
        <span class="logo-domain">jerrybox.com</span>
      </div>
      <div class="header-actions">
        <span id="userStatus" class="user-status">未登录</span>
        <button id="loginBtn" class="btn btn-outline">手机号登录</button>
        <button id="logoutBtn" class="btn btn-outline" style="display: none;">退出</button>
        <span class="admin-link" id="adminLink">管理</span>
      </div>
    </div>
  </header>

  <main class="main">
    <div class="container">
      <section class="hero">
        <h1 class="hero-title">欢迎来到 <span class="highlight">留言箱</span></h1>
        <p class="hero-subtitle">用手机号快速注册，留下你的新年祝福，或发起一条新的祝福留言</p>
        <div class="action-buttons">
          <button id="writeMsgBtn" class="btn btn-primary btn-large">
            <span class="btn-icon">🎇</span>
            <span class="btn-text">写留言</span>
            <span class="btn-desc">回复或留下祝福</span>
          </button>
          <button id="startMsgBtn" class="btn btn-gold btn-large">
            <span class="btn-icon">🧧</span>
            <span class="btn-text">发起留言</span>
            <span class="btn-desc">创建一条新年祝福</span>
          </button>
        </div>
      </section>

      <section class="message-wall">
        <div class="section-header">
          <h2>🎊 新年留言墙</h2>
          <p>大家的祝福都在这里 · jerrybox.com</p>
        </div>
        <div id="messageList" class="message-list"></div>
        <div id="emptyState" class="empty-state" style="display: none;">
          <div class="empty-icon">📭</div>
          <p>还没有留言，快来发起第一条吧！</p>
        </div>
      </section>
    </div>
  </main>

  <footer class="footer">
    <div class="container">
      <p>留言箱 · JerryBox · <a href="https://jerrybox.com">jerrybox.com</a></p>
      <p class="footer-sub">用手机号快速分享新年祝福 · 2026</p>
    </div>
  </footer>

  <!-- 登录弹窗 -->
  <div id="loginModal" class="modal">
    <div class="modal-content">
      <button class="modal-close" id="closeLoginModal">&times;</button>
      <h2>手机号登录 / 注册</h2>
      <p class="modal-desc">输入手机号，获取验证码即可快速登录</p>
      <div class="form-group">
        <label>手机号</label>
        <div class="phone-input">
          <span class="prefix">+86</span>
          <input type="tel" id="phoneInput" placeholder="请输入手机号" maxlength="11" autocomplete="tel">
        </div>
      </div>
      <div class="form-group">
        <label>验证码</label>
        <div class="code-input">
          <input type="text" id="codeInput" placeholder="请输入验证码" maxlength="6" inputmode="numeric">
          <button id="sendCodeBtn" class="btn btn-outline btn-sm">获取验证码</button>
        </div>
      </div>
      <button id="confirmLoginBtn" class="btn btn-primary btn-block">登录 / 注册</button>
      <p class="form-tip">演示模式：任意验证码均可登录</p>
    </div>
  </div>

  <!-- 留言弹窗 -->
  <div id="messageModal" class="modal">
    <div class="modal-content">
      <button class="modal-close" id="closeMessageModal">&times;</button>
      <h2 id="messageModalTitle">发起新年留言</h2>
      <div class="form-group">
        <label>留言内容</label>
        <textarea id="messageContent" rows="5" placeholder="写下你的新年祝福或想法..." maxlength="500"></textarea>
      </div>
      <div class="form-group">
        <label>显示昵称（可选）</label>
        <input type="text" id="nicknameInput" placeholder="不填则显示为「匿名用户」" maxlength="20">
      </div>
      <button id="submitMessageBtn" class="btn btn-primary btn-block">发送留言</button>
    </div>
  </div>

  <!-- 回复弹窗 -->
  <div id="replyModal" class="modal">
    <div class="modal-content">
      <button class="modal-close" id="closeReplyModal">&times;</button>
      <h2>回复留言</h2>
      <div id="replyToPreview" class="reply-preview"></div>
      <div class="form-group">
        <label>你的回复</label>
        <textarea id="replyContent" rows="4" placeholder="写下你的回复..." maxlength="300"></textarea>
      </div>
      <button id="submitReplyBtn" class="btn btn-primary btn-block">发送回复</button>
    </div>
  </div>

  <!-- 管理后台弹窗 -->
  <div id="adminModal" class="modal">
    <div class="modal-content" style="max-width: 560px;">
      <button class="modal-close" id="closeAdminModal">&times;</button>
      <h2>管理后台</h2>
      <div id="adminLoginArea">
        <div class="form-group">
          <label>管理密码</label>
          <input type="password" id="adminPassword" placeholder="请输入管理密码">
        </div>
        <button id="adminLoginBtn" class="btn btn-primary btn-block">进入后台</button>
      </div>
      <div id="adminPanel" class="admin-panel" style="display: none;">
        <p style="margin-bottom: 12px; color: #666;">共 <span id="adminCount">0</span> 条留言 · 点击删除可移除</p>
        <div id="adminList"></div>
        <button id="adminLogoutBtn" class="btn btn-outline btn-block" style="margin-top: 16px;">退出后台</button>
      </div>
    </div>
  </div>

  <div id="toast" class="toast"></div>

  <script>
const API = '/api';
const USER_KEY = 'jerrybox_user';
let currentUser = null;
let messages = [];
let currentMode = 'start';
let replyToId = null;
let isAdmin = false;

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

async function api(path, options = {}) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || '请求失败');
  }
  return res.json();
}

function loadUser() {
  try {
    const data = localStorage.getItem(USER_KEY);
    if (data) currentUser = JSON.parse(data);
  } catch (e) { currentUser = null; }
}
function saveUser() {
  if (currentUser) localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
  else localStorage.removeItem(USER_KEY);
}

function updateUserUI() {
  const statusEl = $('#userStatus');
  const loginBtn = $('#loginBtn');
  const logoutBtn = $('#logoutBtn');
  if (currentUser) {
    statusEl.textContent = currentUser.nickname || maskPhone(currentUser.phone);
    loginBtn.style.display = 'none';
    logoutBtn.style.display = 'inline-flex';
  } else {
    statusEl.textContent = '未登录';
    loginBtn.style.display = 'inline-flex';
    logoutBtn.style.display = 'none';
  }
}

function maskPhone(phone) {
  if (!phone || phone.length < 7) return phone;
  return phone.slice(0, 3) + '****' + phone.slice(-4);
}

function formatTime(iso) {
  const d = new Date(iso);
  const now = new Date();
  const diff = (now - d) / 1000;
  if (diff < 60) return '刚刚';
  if (diff < 3600) return Math.floor(diff / 60) + ' 分钟前';
  if (diff < 86400) return Math.floor(diff / 3600) + ' 小时前';
  if (diff < 86400 * 2) return '昨天';
  return (d.getMonth() + 1) + '月' + d.getDate() + '日';
}

function getAvatarText(name) {
  return name ? name.charAt(0).toUpperCase() : '?';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

async function loadMessages() {
  try {
    const data = await api('/messages');
    messages = data.messages || [];
  } catch (e) {
    console.error(e);
    messages = [];
    showToast('加载留言失败，请刷新重试');
  }
  renderMessages();
}

function renderMessages() {
  const list = $('#messageList');
  const empty = $('#emptyState');
  if (messages.length === 0) {
    list.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';
  list.innerHTML = messages
    .slice()
    .sort((a, b) => new Date(b.time) - new Date(a.time))
    .map(msg => createMessageCard(msg))
    .join('');
}

function createMessageCard(msg) {
  const repliesHtml = (msg.replies && msg.replies.length > 0)
    ? '<div class="replies">' + msg.replies.map(r =>
        '<div class="reply-item"><div class="reply-meta">' + escapeHtml(r.author) + ' · ' + formatTime(r.time) + '</div><div>' + escapeHtml(r.content) + '</div></div>'
      ).join('') + '</div>'
    : '';
  return '<article class="message-card" data-id="' + msg.id + '">' +
    '<div class="message-header"><div class="message-author">' +
    '<div class="avatar">' + getAvatarText(msg.author) + '</div>' +
    '<div class="author-info"><div class="name">' + escapeHtml(msg.author) + '</div>' +
    '<div class="time">' + formatTime(msg.time) + '</div></div></div></div>' +
    '<div class="message-body">' + escapeHtml(msg.content) + '</div>' +
    '<div class="message-actions">' +
    '<button class="reply-btn" data-id="' + msg.id + '">💬 回复' + (msg.replies && msg.replies.length ? ' (' + msg.replies.length + ')' : '') + '</button>' +
    '</div>' + repliesHtml + '</article>';
}

function bindEvents() {
  $('#loginBtn').addEventListener('click', () => openModal('loginModal'));
  $('#logoutBtn').addEventListener('click', () => {
    currentUser = null; saveUser(); updateUserUI(); showToast('已退出登录');
  });
  $('#closeLoginModal').addEventListener('click', () => closeModal('loginModal'));
  $('#sendCodeBtn').addEventListener('click', sendCode);
  $('#confirmLoginBtn').addEventListener('click', confirmLogin);

  $('#writeMsgBtn').addEventListener('click', () => {
    if (!requireLogin()) return;
    currentMode = 'write';
    openMessageModal('写留言');
  });
  $('#startMsgBtn').addEventListener('click', () => {
    if (!requireLogin()) return;
    currentMode = 'start';
    openMessageModal('发起新年留言');
  });
  $('#closeMessageModal').addEventListener('click', () => closeModal('messageModal'));
  $('#submitMessageBtn').addEventListener('click', submitMessage);

  $('#closeReplyModal').addEventListener('click', () => closeModal('replyModal'));
  $('#submitReplyBtn').addEventListener('click', submitReply);

  $('#messageList').addEventListener('click', e => {
    const btn = e.target.closest('.reply-btn');
    if (btn) {
      if (!requireLogin()) return;
      replyToId = btn.dataset.id;
      const msg = messages.find(m => m.id === replyToId);
      if (msg) {
        $('#replyToPreview').textContent = msg.author + '：' + msg.content.slice(0, 60) + (msg.content.length > 60 ? '...' : '');
        openModal('replyModal');
      }
    }
  });

  // 管理
  $('#adminLink').addEventListener('click', () => {
    isAdmin = false;
    $('#adminLoginArea').style.display = 'block';
    $('#adminPanel').style.display = 'none';
    $('#adminPassword').value = '';
    openModal('adminModal');
  });
  $('#closeAdminModal').addEventListener('click', () => closeModal('adminModal'));
  $('#adminLoginBtn').addEventListener('click', adminLogin);
  $('#adminLogoutBtn').addEventListener('click', () => {
    isAdmin = false;
    closeModal('adminModal');
    showToast('已退出后台');
  });

  $$('.modal').forEach(modal => {
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(modal.id); });
  });
}

function sendCode() {
  const phone = $('#phoneInput').value.trim();
  if (!/^1\\d{10}$/.test(phone)) { showToast('请输入正确的11位手机号'); return; }
  const btn = $('#sendCodeBtn');
  btn.disabled = true;
  let countdown = 60;
  btn.textContent = countdown + 's';
  const timer = setInterval(() => {
    countdown--;
    btn.textContent = countdown + 's';
    if (countdown <= 0) { clearInterval(timer); btn.disabled = false; btn.textContent = '获取验证码'; }
  }, 1000);
  showToast('验证码已发送（演示模式任意验证码均可）');
}

function confirmLogin() {
  const phone = $('#phoneInput').value.trim();
  const code = $('#codeInput').value.trim();
  if (!/^1\\d{10}$/.test(phone)) { showToast('请输入正确的11位手机号'); return; }
  if (!code) { showToast('请输入验证码'); return; }
  currentUser = { phone, nickname: null, loginTime: new Date().toISOString() };
  saveUser(); updateUserUI(); closeModal('loginModal');
  showToast('登录成功！欢迎来到留言箱 🎉');
  $('#phoneInput').value = ''; $('#codeInput').value = '';
}

function requireLogin() {
  if (!currentUser) { showToast('请先登录后再操作'); openModal('loginModal'); return false; }
  return true;
}

function openMessageModal(title) {
  $('#messageModalTitle').textContent = title;
  $('#messageContent').value = '';
  $('#nicknameInput').value = currentUser.nickname || '';
  openModal('messageModal');
}

async function submitMessage() {
  const content = $('#messageContent').value.trim();
  if (!content) { showToast('请输入留言内容'); return; }
  const nickname = $('#nicknameInput').value.trim() || '匿名用户';
  currentUser.nickname = nickname; saveUser(); updateUserUI();

  try {
    await api('/messages', {
      method: 'POST',
      body: JSON.stringify({ content, author: nickname, phone: currentUser.phone })
    });
    closeModal('messageModal');
    showToast(currentMode === 'start' ? '留言发起成功！🎊' : '留言发送成功！');
    await loadMessages();
  } catch (e) {
    showToast(e.message || '发送失败');
  }
}

async function submitReply() {
  const content = $('#replyContent').value.trim();
  if (!content) { showToast('请输入回复内容'); return; }
  try {
    await api('/messages/' + replyToId + '/replies', {
      method: 'POST',
      body: JSON.stringify({ content, author: currentUser.nickname || '匿名用户' })
    });
    closeModal('replyModal');
    $('#replyContent').value = '';
    showToast('回复成功！');
    await loadMessages();
  } catch (e) {
    showToast(e.message || '回复失败');
  }
}

async function adminLogin() {
  const pwd = $('#adminPassword').value;
  try {
    const data = await api('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password: pwd })
    });
    if (data.ok) {
      isAdmin = true;
      $('#adminLoginArea').style.display = 'none';
      $('#adminPanel').style.display = 'block';
      renderAdminList();
    }
  } catch (e) {
    showToast(e.message || '密码错误');
  }
}

function renderAdminList() {
  const list = $('#adminList');
  $('#adminCount').textContent = messages.length;
  if (messages.length === 0) {
    list.innerHTML = '<p style="color:#999;text-align:center;">暂无留言</p>';
    return;
  }
  list.innerHTML = messages
    .slice()
    .sort((a, b) => new Date(b.time) - new Date(a.time))
    .map(msg =>
      '<div class="admin-item" data-id="' + msg.id + '">' +
      '<div class="content"><strong>' + escapeHtml(msg.author) + '</strong> · ' + formatTime(msg.time) +
      '<br>' + escapeHtml(msg.content.slice(0, 80)) + (msg.content.length > 80 ? '...' : '') +
      (msg.replies && msg.replies.length ? ' <span style="color:#e74c3c">(' + msg.replies.length + '回复)</span>' : '') +
      '</div>' +
      '<button class="btn btn-sm btn-danger delete-admin-btn" data-id="' + msg.id + '">删除</button></div>'
    ).join('');

  list.querySelectorAll('.delete-admin-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('确定删除这条留言及其所有回复吗？')) return;
      try {
        await api('/admin/messages/' + btn.dataset.id, {
          method: 'DELETE',
          headers: { 'X-Admin-Password': $('#adminPassword').value || '12345jerrysyin' }
        });
        showToast('已删除');
        await loadMessages();
        renderAdminList();
      } catch (e) {
        showToast(e.message || '删除失败');
      }
    });
  });
}

function openModal(id) { $('#' + id).classList.add('show'); document.body.style.overflow = 'hidden'; }
function closeModal(id) { $('#' + id).classList.remove('show'); document.body.style.overflow = ''; }
function showToast(text) {
  const toast = $('#toast');
  toast.textContent = text;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

document.addEventListener('DOMContentLoaded', async () => {
  loadUser();
  updateUserUI();
  bindEvents();
  await loadMessages();
});
  </script>
</body>
</html>`;

// ===== Worker 主逻辑 =====
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Password',
        },
      });
    }

    // 前端页面
    if (path === '/' || path === '/index.html') {
      return new Response(HTML, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=60',
        },
      });
    }

    // API: 获取留言
    if (path === '/api/messages' && request.method === 'GET') {
      return await handleGetMessages(env);
    }

    // API: 发布留言
    if (path === '/api/messages' && request.method === 'POST') {
      return await handlePostMessage(request, env);
    }

    // API: 回复留言
    if (path.match(/^\\/api\\/messages\\/[^/]+\\/replies$/) && request.method === 'POST') {
      const id = path.split('/')[3];
      return await handlePostReply(request, env, id);
    }

    // 管理登录
    if (path === '/api/admin/login' && request.method === 'POST') {
      return await handleAdminLogin(request);
    }

    // 管理删除
    if (path.match(/^\\/api\\/admin\\/messages\\/[^/]+$/) && request.method === 'DELETE') {
      const id = path.split('/')[4];
      return await handleAdminDelete(request, env, id);
    }

    return new Response('Not Found', { status: 404 });
  },
};

async function handleGetMessages(env) {
  try {
    const data = await env.MESSAGES.get('all', { type: 'json' });
    const messages = data || getDefaultMessages();
    return json({ messages });
  } catch (e) {
    return json({ messages: getDefaultMessages() });
  }
}

async function handlePostMessage(request, env) {
  try {
    const body = await request.json();
    const { content, author, phone } = body;
    if (!content || !content.trim()) {
      return json({ error: '内容不能为空' }, 400);
    }
    if (content.length > 500) {
      return json({ error: '内容过长' }, 400);
    }

    let messages = (await env.MESSAGES.get('all', { type: 'json' })) || getDefaultMessages();
    const newMsg = {
      id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
      content: content.trim(),
      author: (author || '匿名用户').slice(0, 20),
      phone: phone || '',
      time: new Date().toISOString(),
      replies: [],
    };
    messages.unshift(newMsg);
    // 限制最多 500 条
    if (messages.length > 500) messages = messages.slice(0, 500);
    await env.MESSAGES.put('all', JSON.stringify(messages));
    return json({ ok: true, message: newMsg });
  } catch (e) {
    return json({ error: '发布失败' }, 500);
  }
}

async function handlePostReply(request, env, id) {
  try {
    const body = await request.json();
    const { content, author } = body;
    if (!content || !content.trim()) {
      return json({ error: '回复不能为空' }, 400);
    }

    let messages = (await env.MESSAGES.get('all', { type: 'json' })) || [];
    const msg = messages.find(m => m.id === id);
    if (!msg) return json({ error: '留言不存在' }, 404);

    if (!msg.replies) msg.replies = [];
    msg.replies.push({
      id: 'r' + Date.now(),
      content: content.trim().slice(0, 300),
      author: (author || '匿名用户').slice(0, 20),
      time: new Date().toISOString(),
    });
    await env.MESSAGES.put('all', JSON.stringify(messages));
    return json({ ok: true });
  } catch (e) {
    return json({ error: '回复失败' }, 500);
  }
}

async function handleAdminLogin(request) {
  try {
    const { password } = await request.json();
    if (password === ADMIN_PASSWORD) {
      return json({ ok: true });
    }
    return json({ error: '密码错误' }, 401);
  } catch (e) {
    return json({ error: '请求错误' }, 400);
  }
}

async function handleAdminDelete(request, env, id) {
  const pwd = request.headers.get('X-Admin-Password');
  if (pwd !== ADMIN_PASSWORD) {
    return json({ error: '无权限' }, 403);
  }
  try {
    let messages = (await env.MESSAGES.get('all', { type: 'json' })) || [];
    messages = messages.filter(m => m.id !== id);
    await env.MESSAGES.put('all', JSON.stringify(messages));
    return json({ ok: true });
  } catch (e) {
    return json({ error: '删除失败' }, 500);
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

function getDefaultMessages() {
  return [
    {
      id: '1',
      content: '祝大家2027年身体健康，工作顺利，心想事成！🎆',
      author: '小明',
      phone: '',
      time: new Date(Date.now() - 3600000 * 5).toISOString(),
      replies: [
        {
          id: 'r1',
          content: '同喜同贺！也祝你新年快乐～',
          author: '小红',
          time: new Date(Date.now() - 3600000 * 3).toISOString(),
        },
      ],
    },
    {
      id: '2',
      content: '新的一年，愿所有的努力都有回报，所有的等待都有结果。',
      author: '匿名用户',
      phone: '',
      time: new Date(Date.now() - 3600000 * 12).toISOString(),
      replies: [],
    },
    {
      id: '3',
      content: '希望家人平安健康，自己能多点时间陪伴他们。也祝留言箱的朋友们新年快乐！🧧',
      author: '阿杰',
      phone: '',
      time: new Date(Date.now() - 3600000 * 24).toISOString(),
      replies: [],
    },
  ];
}
