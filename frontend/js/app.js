/** ═══════════════════════════════════════
 *  Vyntra — App Logic v3.0
 *  Premium Social Platform
 * ═══════════════════════════════════════ */

/* ── Toast Notification ───────────────── */
function showToast(message) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => { if (toast.parentElement) toast.remove(); }, 3200);
}

/* ── Time Formatter ───────────────────── */
function timeAgo(dateString) {
  const diff = Math.floor((Date.now() - new Date(dateString)) / 1000);
  if (diff < 60)   return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  return `${Math.floor(diff/86400)}d ago`;
}

/* ── Auth Guard ───────────────────────── */
function checkAuth() {
  const token = Api.getToken();
  const onAuth = window.location.pathname.endsWith('auth.html');
  if (!token && !onAuth) { window.location.href = 'auth.html'; return false; }
  if (token  &&  onAuth) { window.location.href = 'index.html'; return false; }
  return true;
}

/* ── Tags Pool ────────────────────────── */
const TAGS = ['#WebDev','#MachineLearning','#ReactJS','#Django','#StartupLife','#UI_UX','#CyberSec','#OpenSource','#Innovation','#TechLife'];

/* ── Render Post Card ─────────────────── */
function renderPostCard(post) {
  const avatarBase = 'https://ui-avatars.com/api/?background=1a1a2e&color=8b5cf6&name=';
  let avatarSrc = avatarBase + post.author_username;
  if (post.author_avatar) {
    avatarSrc = post.author_avatar.startsWith('http')
      ? post.author_avatar
      : `http://127.0.0.1:8000${post.author_avatar}`;
  }

  let imageHtml = '';
  if (post.image) {
    const src = post.image.startsWith('http') ? post.image : `http://127.0.0.1:8000${post.image}`;
    imageHtml = `<img src="${src}" class="post-image" alt="Post image" loading="lazy">`;
  }

  // Pick 2 random tags
  const shuffled = [...TAGS].sort(() => Math.random() - 0.5);
  const tag1 = shuffled[0];
  const tag2 = shuffled[1];

  const likedClass = post.is_liked ? ' liked' : '';

  const card = document.createElement('article');
  card.className = 'post-card';
  card.id = `post-${post.id}`;
  card.innerHTML = `
    <div class="post-header" onclick="window.location.href='profile.html?user=${post.author_username}'">
      <div class="post-author">
        <img src="${avatarSrc}" class="avatar avatar-md" alt="${post.author_username}">
        <div>
          <div class="username">${post.author_username}</div>
          <div class="handle">${timeAgo(post.created_at)}</div>
        </div>
      </div>
      <span class="post-badge">✦ Creator</span>
    </div>

    <p class="post-body">${post.content}</p>

    ${imageHtml}

    <div class="tags">
      <span class="tag">${tag1}</span>
      <span class="tag">${tag2}</span>
    </div>

    <div class="reactions">
      <button class="react-btn${likedClass}" id="like-btn-${post.id}" onclick="handleLike(${post.id})">
        <i class="${post.is_liked ? 'fas' : 'far'} fa-heart"></i>
        <span id="like-count-${post.id}">${post.likes_count}</span>
      </button>
      <button class="react-btn" onclick="toggleComments(${post.id})">
        <i class="far fa-comment"></i>
        <span id="comment-count-${post.id}">${post.comments_count}</span>
      </button>
      <button class="react-btn" onclick="handleShare(${post.id})" style="margin-left:auto;">
        <i class="fas fa-arrow-up-from-bracket"></i>
      </button>
    </div>

    <div class="comments-section" id="comments-${post.id}">
      <div id="comments-list-${post.id}"></div>
      <div class="comment-input-row">
        <input class="comment-input" id="comment-input-${post.id}" placeholder="Write a comment…">
        <button class="btn btn-ghost btn-sm" onclick="handleComment(${post.id})">Send</button>
      </div>
    </div>
  `;
  return card;
}

/* ── Like Handler ─────────────────────── */
window.handleLike = async (postId) => {
  try {
    const res = await Api.toggleLike(postId);
    const btn   = document.getElementById(`like-btn-${postId}`);
    const count = document.getElementById(`like-count-${postId}`);
    const icon  = btn.querySelector('i');
    if (res.status === 'liked') {
      btn.classList.add('liked');
      icon.className = 'fas fa-heart';
    } else {
      btn.classList.remove('liked');
      icon.className = 'far fa-heart';
    }
    count.textContent = res.likes_count;
    // Pulse animation
    btn.style.transform = 'scale(1.3)';
    setTimeout(() => btn.style.transform = '', 200);
  } catch(e) { showToast('Could not update reaction'); }
};

/* ── Comments Handler ─────────────────── */
window.toggleComments = async (postId) => {
  const section = document.getElementById(`comments-${postId}`);
  const isOpen  = section.style.display === 'block';
  section.style.display = isOpen ? 'none' : 'block';
  if (isOpen) return;

  const list = document.getElementById(`comments-list-${postId}`);
  list.innerHTML = '<p style="color:var(--text-muted);font-size:0.85rem;">Loading…</p>';
  try {
    const comments = await Api.getComments(postId);
    list.innerHTML = '';
    if (!comments.length) {
      list.innerHTML = '<p style="color:var(--text-muted);font-size:0.85rem;">No comments yet. Be first!</p>';
      return;
    }
    comments.forEach(c => {
      const avSrc = c.author_avatar
        ? (c.author_avatar.startsWith('http') ? c.author_avatar : `http://127.0.0.1:8000${c.author_avatar}`)
        : `https://ui-avatars.com/api/?name=${c.author_username}&background=1a1a2e&color=8b5cf6`;
      const item = document.createElement('div');
      item.className = 'comment-item';
      item.innerHTML = `
        <img src="${avSrc}" class="avatar" style="width:28px;height:28px;border-radius:50%;">
        <div>
          <span style="font-weight:600;font-size:0.85rem;">${c.author_username}</span>
          <span style="color:var(--text-secondary);font-size:0.85rem;margin-left:6px;">${c.text}</span>
        </div>
      `;
      list.appendChild(item);
    });
  } catch(e) {
    list.innerHTML = '<p style="color:#ef4444;font-size:0.85rem;">Failed to load comments.</p>';
  }
};

window.handleComment = async (postId) => {
  const input = document.getElementById(`comment-input-${postId}`);
  const text  = input.value.trim();
  if (!text) return;

  try {
    await Api.addComment(postId, text);
    input.value = '';
    const count = document.getElementById(`comment-count-${postId}`);
    count.textContent = parseInt(count.textContent) + 1;
    // Reload comments
    const section = document.getElementById(`comments-${postId}`);
    section.style.display = 'none';
    window.toggleComments(postId);
  } catch(e) { showToast('Failed to send comment'); }
};

window.handleShare = (postId) => {
  const url = window.location.origin + `/profile.html?post=${postId}`;
  navigator.clipboard?.writeText(url).then(() => showToast('Link copied! 🔗'));
};

/* ── Dummy Insights ───────────────────── */
window.renderDummyInsights = () => {
  const trends = [
    { cat: 'Technology',  name: '#ArtificialIntelligence', count: '1.2M posts' },
    { cat: 'Development', name: '#WebDev',                  count: '420K posts' },
    { cat: 'Design',      name: '#UIDesign',                count: '210K posts' },
    { cat: 'Career',      name: '#TechJobs',                count: '88K posts'  },
  ];

  const tc = document.getElementById('trending-container');
  if (tc) {
    tc.innerHTML = trends.map(t => `
      <div class="trend-item">
        <div class="trend-cat">${t.cat}</div>
        <div class="trend-name">${t.name}</div>
        <div class="trend-count">${t.count}</div>
      </div>
    `).join('');
  }

  const suggestions = [
    { name: 'Alex Chen',    handle: '@alex_ml',  bg: '1e293b' },
    { name: 'Priya Sharma', handle: '@priya_dev', bg: '1e1b4b' },
    { name: 'Marcus Lee',   handle: '@marcux',    bg: '0f172a' },
  ];

  const sc = document.getElementById('suggested-container');
  if (sc) {
    sc.innerHTML = suggestions.map(s => `
      <div class="suggest-item">
        <div class="suggest-info">
          <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(s.name)}&background=${s.bg}&color=8b5cf6"
               class="avatar" style="width:36px;height:36px;border-radius:50%;">
          <div>
            <div class="suggest-name">${s.name}</div>
            <div class="suggest-handle">${s.handle}</div>
          </div>
        </div>
        <button class="btn btn-ghost btn-sm" style="font-size:0.75rem;padding:5px 12px;">Follow</button>
      </div>
    `).join('');
  }
};

/* ── Nav Active State ─────────────────── */
window.updateBottomNav = () => {
  const current = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.getAttribute('href') === current);
  });
};
