'use strict';

// ── Storage keys ──────────────────────────────────────────────────────────────
const KEYS = { users: 'sg_users', posts: 'sg_posts', current: 'sg_current' };

// ── Helpers ───────────────────────────────────────────────────────────────────
const uid  = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
const load = k  => JSON.parse(localStorage.getItem(k) || 'null');
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const el   = id => document.getElementById(id);

function initStore() {
  if (!load(KEYS.users)) save(KEYS.users, []);
  if (!load(KEYS.posts))  save(KEYS.posts,  []);
}

function getUsers()       { return load(KEYS.users) || []; }
function getPosts()       { return load(KEYS.posts)  || []; }
function getCurrentUser() { const id = load(KEYS.current); return getUsers().find(u => u.id === id) || null; }
function saveUsers(u)     { save(KEYS.users, u); }
function savePosts(p)     { save(KEYS.posts,  p); }

function avatarInitial(username) {
  return username.charAt(0).toUpperCase();
}

// Colour palette based on username hash for consistent colours
function avatarColor(username) {
  const palette = ['#f09433','#dc2743','#cc2366','#bc1888','#0095f6','#00b4d8','#2ec4b6','#8338ec'];
  let h = 0;
  for (let i = 0; i < username.length; i++) h = (h * 31 + username.charCodeAt(i)) & 0xff;
  return palette[h % palette.length];
}

function avatarEl(username, size = 34) {
  const div = document.createElement('div');
  div.className = 'post-avatar';
  div.style.cssText = `width:${size}px;height:${size}px;background:${avatarColor(username)};color:#fff;font-size:${size * 0.38}px`;
  div.textContent = avatarInitial(username);
  return div;
}

function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60)  return `${s}s`;
  if (s < 3600) return `${Math.floor(s/60)}m`;
  if (s < 86400) return `${Math.floor(s/3600)}h`;
  return `${Math.floor(s/86400)}d`;
}

// ── Auth ──────────────────────────────────────────────────────────────────────
el('go-register').addEventListener('click', e => {
  e.preventDefault();
  el('auth-login').classList.add('hidden');
  el('auth-register').classList.remove('hidden');
});
el('go-login').addEventListener('click', e => {
  e.preventDefault();
  el('auth-register').classList.add('hidden');
  el('auth-login').classList.remove('hidden');
});

el('btn-login').addEventListener('click', () => {
  const username = el('login-user').value.trim().toLowerCase();
  if (!username) return alert('Enter a username.');
  const users = getUsers();
  let user = users.find(u => u.username === username);
  if (!user) return alert('Account not found. Sign up first.');
  save(KEYS.current, user.id);
  bootApp();
});

el('btn-register').addEventListener('click', () => {
  const username = el('reg-user').value.trim().toLowerCase();
  const bio      = el('reg-bio').value.trim();
  if (!username) return alert('Enter a username.');
  if (!/^[a-z0-9_.]{1,30}$/.test(username)) return alert('Username: letters, numbers, _ and . only.');
  const users = getUsers();
  if (users.find(u => u.username === username)) return alert('Username taken.');
  const user = { id: uid(), username, bio, following: [], followers: [] };
  users.push(user);
  saveUsers(users);
  save(KEYS.current, user.id);
  seedDemoData(user);
  bootApp();
});

// ── Demo seed ─────────────────────────────────────────────────────────────────
function seedDemoData(newUser) {
  const users = getUsers();
  if (users.length > 1) return; // already seeded

  const demoUsers = [
    { id: uid(), username: 'alex_photo', bio: 'Photography enthusiast 📷', following: [], followers: [] },
    { id: uid(), username: 'maya.art',   bio: 'Digital artist & designer',  following: [], followers: [] },
    { id: uid(), username: 'raj_travel', bio: 'Exploring the world 🌍',     following: [], followers: [] },
  ];
  demoUsers.forEach(u => users.push(u));
  newUser.following = demoUsers.map(u => u.id);
  demoUsers.forEach(u => u.followers.push(newUser.id));
  saveUsers(users);

  const demoPosts = [
    {
      id: uid(), userId: demoUsers[0].id,
      imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&q=80',
      caption: 'Golden hour in the mountains ✨',
      likes: [], comments: [{ id: uid(), userId: demoUsers[1].id, text: 'Stunning shot! 😍', ts: Date.now() - 3600000 }],
      ts: Date.now() - 7200000,
    },
    {
      id: uid(), userId: demoUsers[1].id,
      imageUrl: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=600&q=80',
      caption: 'Fresh color palette for the new series 🎨',
      likes: [demoUsers[0].id], comments: [],
      ts: Date.now() - 14400000,
    },
    {
      id: uid(), userId: demoUsers[2].id,
      imageUrl: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600&q=80',
      caption: 'Best sunrise I have ever seen 🌅',
      likes: [demoUsers[0].id, demoUsers[1].id], comments: [{ id: uid(), userId: newUser.id, text: 'Where is this?! 🤩', ts: Date.now() - 1800000 }],
      ts: Date.now() - 28800000,
    },
  ];
  const posts = getPosts();
  demoPosts.forEach(p => posts.push(p));
  savePosts(posts);
}

// ── Boot ──────────────────────────────────────────────────────────────────────
function bootApp() {
  el('auth-screen').classList.add('hidden');
  el('app').classList.remove('hidden');
  renderFeed();
  renderStories();
}

el('btn-logout').addEventListener('click', () => {
  save(KEYS.current, null);
  el('app').classList.add('hidden');
  el('auth-screen').classList.remove('hidden');
  el('auth-login').classList.remove('hidden');
  el('auth-register').classList.add('hidden');
  el('login-user').value = '';
  el('profile-view').classList.add('hidden');
  el('feed').classList.remove('hidden');
});

// ── Stories ───────────────────────────────────────────────────────────────────
function renderStories() {
  const me    = getCurrentUser();
  const users = getUsers();
  const bar   = el('stories-bar');
  bar.innerHTML = '';

  const shown = me ? [me, ...users.filter(u => me.following.includes(u.id))] : users.slice(0, 6);
  shown.forEach((u, i) => {
    const item = document.createElement('div');
    item.className = 'story-item';
    const ring = document.createElement('div');
    ring.className = `story-ring${i > 0 ? '' : ''}`;
    const av = document.createElement('div');
    av.className = 'story-avatar';
    av.style.background = avatarColor(u.username);
    av.style.color = '#fff';
    av.textContent = avatarInitial(u.username);
    ring.appendChild(av);
    const name = document.createElement('div');
    name.className = 'story-name';
    name.textContent = i === 0 && me && u.id === me.id ? 'Your story' : u.username;
    item.appendChild(ring);
    item.appendChild(name);
    item.addEventListener('click', () => openProfile(u.id));
    bar.appendChild(item);
  });
}

// ── Feed ──────────────────────────────────────────────────────────────────────
function renderFeed() {
  const me    = getCurrentUser();
  const posts = getPosts();
  const feed  = el('feed');
  feed.innerHTML = '';

  const visible = me
    ? posts.filter(p => me.following.includes(p.userId) || p.userId === me.id)
    : posts;

  const sorted = visible.slice().sort((a, b) => b.ts - a.ts);

  if (sorted.length === 0) {
    feed.innerHTML = '<div class="empty-feed">No posts yet. Follow someone or share your first photo!</div>';
    return;
  }
  sorted.forEach(p => feed.appendChild(buildPostCard(p)));
}

function buildPostCard(post) {
  const users  = getUsers();
  const me     = getCurrentUser();
  const author = users.find(u => u.id === post.userId);
  if (!author) return document.createDocumentFragment();

  const card = document.createElement('div');
  card.className = 'post-card';
  card.dataset.id = post.id;

  // Header
  const head = document.createElement('div');
  head.className = 'post-head';
  const av = avatarEl(author.username, 34);
  av.style.background = avatarColor(author.username);
  av.style.color = '#fff';
  av.textContent = avatarInitial(author.username);
  av.addEventListener('click', () => openProfile(author.id));
  const uname = document.createElement('div');
  uname.className = 'post-username';
  uname.textContent = author.username;
  uname.addEventListener('click', () => openProfile(author.id));
  const ts = document.createElement('div');
  ts.className = 'post-time';
  ts.textContent = timeAgo(post.ts);
  head.append(av, uname, ts);

  // Image
  const imgWrap = document.createElement('div');
  imgWrap.className = 'post-img-wrap';
  const img = document.createElement('img');
  img.src = post.imageUrl;
  img.alt = post.caption;
  img.loading = 'lazy';
  img.addEventListener('click', () => openLightbox(post.imageUrl));
  imgWrap.appendChild(img);

  // Actions
  const actions = document.createElement('div');
  actions.className = 'post-actions';

  const liked = me && post.likes.includes(me.id);
  const likeBtn = document.createElement('button');
  likeBtn.className = `action-btn${liked ? ' liked' : ''}`;
  likeBtn.innerHTML = `<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
  likeBtn.title = liked ? 'Unlike' : 'Like';
  likeBtn.addEventListener('click', () => toggleLike(post.id, likeBtn, likesEl));

  const commentBtn = document.createElement('button');
  commentBtn.className = 'action-btn';
  commentBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;
  commentBtn.title = 'Comment';
  commentBtn.addEventListener('click', () => focusCommentInput(card));
  actions.append(likeBtn, commentBtn);

  // Likes count
  const likesEl = document.createElement('div');
  likesEl.className = 'post-likes';
  likesEl.textContent = likeText(post.likes.length);

  // Caption
  const capEl = document.createElement('div');
  capEl.className = 'post-caption-text';
  capEl.innerHTML = `<strong>${author.username}</strong>${escHtml(post.caption)}`;
  capEl.querySelector('strong').addEventListener('click', () => openProfile(author.id));

  // Comments
  const commentsEl = document.createElement('div');
  commentsEl.className = 'post-comments';
  renderComments(commentsEl, post, users);

  // Comment input
  const inputRow = document.createElement('div');
  inputRow.className = 'comment-input-row';
  const cinput = document.createElement('input');
  cinput.className = 'comment-input';
  cinput.placeholder = me ? 'Add a comment…' : 'Log in to comment';
  cinput.disabled = !me;
  const cpost = document.createElement('button');
  cpost.className = 'comment-post-btn';
  cpost.textContent = 'Post';
  cpost.disabled = true;
  cinput.addEventListener('input', () => { cpost.disabled = !cinput.value.trim(); });
  cpost.addEventListener('click', () => addComment(post.id, cinput, commentsEl));
  inputRow.append(cinput, cpost);

  card.append(head, imgWrap, actions, likesEl, capEl, commentsEl, inputRow);
  return card;
}

function likeText(n) {
  if (n === 0) return 'Be the first to like this';
  return n === 1 ? '1 like' : `${n} likes`;
}

function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function renderComments(container, post, users) {
  container.innerHTML = '';
  const shown = post.comments.slice(-2);
  post.comments.slice(0, -2).forEach(() => {});

  if (post.comments.length > 2) {
    const more = document.createElement('span');
    more.className = 'view-comments';
    more.textContent = `View all ${post.comments.length} comments`;
    more.addEventListener('click', () => {
      more.remove();
      post.comments.forEach(c => container.appendChild(commentEl(c, users)));
    });
    container.appendChild(more);
  }
  shown.forEach(c => container.appendChild(commentEl(c, users)));
}

function commentEl(c, users) {
  const author = users.find(u => u.id === c.userId);
  const div = document.createElement('div');
  div.className = 'comment-item';
  div.innerHTML = `<strong>${author ? author.username : 'user'}</strong>${escHtml(c.text)}`;
  if (author) div.querySelector('strong').addEventListener('click', () => openProfile(author.id));
  return div;
}

function toggleLike(postId, btn, likesEl) {
  const me = getCurrentUser();
  if (!me) return alert('Log in to like posts.');
  const posts = getPosts();
  const post  = posts.find(p => p.id === postId);
  if (!post) return;
  const idx = post.likes.indexOf(me.id);
  if (idx === -1) {
    post.likes.push(me.id);
    btn.classList.add('liked');
  } else {
    post.likes.splice(idx, 1);
    btn.classList.remove('liked');
  }
  btn.classList.remove('heart-pop');
  void btn.offsetWidth;
  btn.classList.add('heart-pop');
  savePosts(posts);
  likesEl.textContent = likeText(post.likes.length);
}

function addComment(postId, input, commentsEl) {
  const me   = getCurrentUser();
  const text = input.value.trim();
  if (!me || !text) return;
  const posts = getPosts();
  const post  = posts.find(p => p.id === postId);
  if (!post) return;
  const c = { id: uid(), userId: me.id, text, ts: Date.now() };
  post.comments.push(c);
  savePosts(posts);
  input.value = '';
  input.nextElementSibling.disabled = true;
  commentsEl.appendChild(commentEl(c, getUsers()));
}

function focusCommentInput(card) {
  card.querySelector('.comment-input').focus();
}

// ── Profile ───────────────────────────────────────────────────────────────────
function openProfile(userId) {
  const me    = getCurrentUser();
  const users = getUsers();
  const user  = users.find(u => u.id === userId);
  if (!user) return;

  const posts = getPosts().filter(p => p.userId === userId).sort((a,b) => b.ts - a.ts);

  // Header
  const hdr = el('profile-header');
  hdr.innerHTML = '';
  const avLg = document.createElement('div');
  avLg.className = 'profile-avatar-lg';
  avLg.style.background = avatarColor(user.username);
  avLg.style.color = '#fff';
  avLg.textContent = avatarInitial(user.username);

  const info = document.createElement('div');
  info.className = 'profile-info';
  const name = document.createElement('div');
  name.className = 'profile-name';
  name.textContent = user.username;
  const bio = document.createElement('div');
  bio.className = 'profile-bio';
  bio.textContent = user.bio || '';
  const stats = document.createElement('div');
  stats.className = 'profile-stats';
  stats.innerHTML = `
    <div class="profile-stat"><strong>${posts.length}</strong>posts</div>
    <div class="profile-stat"><strong>${user.followers.length}</strong>followers</div>
    <div class="profile-stat"><strong>${user.following.length}</strong>following</div>
  `;
  info.append(name, bio, stats);

  if (me && me.id !== userId) {
    const isFollowing = me.following.includes(userId);
    const fb = document.createElement('button');
    fb.className = `follow-btn${isFollowing ? ' following' : ''}`;
    fb.textContent = isFollowing ? 'Following' : 'Follow';
    fb.addEventListener('click', () => toggleFollow(userId, fb, stats));
    info.appendChild(fb);
  }

  hdr.append(avLg, info);

  // Grid
  const grid = el('profile-grid');
  grid.innerHTML = '';
  posts.forEach(p => {
    const thumb = document.createElement('div');
    thumb.className = 'profile-thumb';
    const img = document.createElement('img');
    img.src = p.imageUrl;
    img.alt = p.caption;
    img.loading = 'lazy';
    img.addEventListener('click', () => openLightbox(p.imageUrl));
    thumb.appendChild(img);
    grid.appendChild(thumb);
  });
  if (posts.length === 0) {
    grid.innerHTML = '<div style="grid-column:1/-1;padding:40px;text-align:center;color:#8e8e8e;font-size:.9rem">No posts yet.</div>';
  }

  el('feed').classList.add('hidden');
  el('profile-view').classList.remove('hidden');
  el('nav-home').classList.remove('active');
  el('nav-profile').classList.add('active');
}

function toggleFollow(targetId, btn, statsEl) {
  const users = getUsers();
  const me    = users.find(u => u.id === load(KEYS.current));
  const them  = users.find(u => u.id === targetId);
  if (!me || !them) return;

  const idx = me.following.indexOf(targetId);
  if (idx === -1) {
    me.following.push(targetId);
    them.followers.push(me.id);
    btn.textContent = 'Following';
    btn.classList.add('following');
  } else {
    me.following.splice(idx, 1);
    const fi = them.followers.indexOf(me.id);
    if (fi !== -1) them.followers.splice(fi, 1);
    btn.textContent = 'Follow';
    btn.classList.remove('following');
  }
  saveUsers(users);

  // update stats display
  const posts = getPosts().filter(p => p.userId === targetId);
  statsEl.innerHTML = `
    <div class="profile-stat"><strong>${posts.length}</strong>posts</div>
    <div class="profile-stat"><strong>${them.followers.length}</strong>followers</div>
    <div class="profile-stat"><strong>${them.following.length}</strong>following</div>
  `;

  renderFeed();
}

el('btn-back').addEventListener('click', () => {
  el('profile-view').classList.add('hidden');
  el('feed').classList.remove('hidden');
  el('nav-home').classList.add('active');
  el('nav-profile').classList.remove('active');
});

// ── Nav ───────────────────────────────────────────────────────────────────────
el('nav-home').addEventListener('click', () => {
  el('profile-view').classList.add('hidden');
  el('feed').classList.remove('hidden');
  el('nav-home').classList.add('active');
  el('nav-profile').classList.remove('active');
  renderFeed();
});

el('nav-profile').addEventListener('click', () => {
  const me = getCurrentUser();
  if (me) openProfile(me.id);
});

// ── New Post ──────────────────────────────────────────────────────────────────
let pendingImageUrl = null;

el('btn-new-post').addEventListener('click', () => {
  pendingImageUrl = null;
  el('post-preview').innerHTML = `
    <label class="upload-zone" id="upload-label">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="40" height="40"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
      <span>Choose photo</span>
      <input type="file" id="photo-input" accept="image/*" class="hidden" />
    </label>`;
  el('post-caption').value = '';
  el('post-modal').classList.remove('hidden');

  el('photo-input').addEventListener('change', handlePhotoSelect);
});

function handlePhotoSelect(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    pendingImageUrl = ev.target.result;
    el('post-preview').innerHTML = `<img src="${pendingImageUrl}" alt="preview" />`;
  };
  reader.readAsDataURL(file);
}

el('close-modal').addEventListener('click', () => el('post-modal').classList.add('hidden'));
el('post-modal').addEventListener('click', e => { if (e.target === el('post-modal')) el('post-modal').classList.add('hidden'); });

el('btn-submit-post').addEventListener('click', () => {
  const me = getCurrentUser();
  if (!me) return;
  if (!pendingImageUrl) return alert('Choose a photo first.');
  const caption = el('post-caption').value.trim();
  const post = { id: uid(), userId: me.id, imageUrl: pendingImageUrl, caption, likes: [], comments: [], ts: Date.now() };
  const posts = getPosts();
  posts.unshift(post);
  savePosts(posts);
  el('post-modal').classList.add('hidden');
  el('profile-view').classList.add('hidden');
  el('feed').classList.remove('hidden');
  el('nav-home').classList.add('active');
  el('nav-profile').classList.remove('active');
  renderFeed();
  renderStories();
  pendingImageUrl = null;
});

// ── Lightbox ──────────────────────────────────────────────────────────────────
function openLightbox(src) {
  el('lightbox-img').src = src;
  el('lightbox').classList.remove('hidden');
}
el('lightbox-close').addEventListener('click', () => el('lightbox').classList.add('hidden'));
el('lightbox').addEventListener('click', e => { if (e.target === el('lightbox')) el('lightbox').classList.add('hidden'); });

// ── Init ──────────────────────────────────────────────────────────────────────
initStore();
const currentUser = getCurrentUser();
if (currentUser) {
  bootApp();
} else {
  el('auth-screen').classList.remove('hidden');
}
