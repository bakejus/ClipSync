const API_BASE = window.location.hostname === 'localhost'
    ? 'http://localhost:3000'
    : 'https://clipsync-heam.onrender.com';

const state = {
    accessToken: localStorage.getItem('accessToken') || '',
    refreshToken: localStorage.getItem('refreshToken') || '',
    user: JSON.parse(localStorage.getItem('user') || 'null'),
    deleteAction: null,
};

const els = {
    loader: document.getElementById('loader'),
    toastContainer: document.getElementById('toast-container'),
    sessionBadge: document.getElementById('session-badge'),
    jsonOutput: document.getElementById('json-output'),
    burgerBtn: document.getElementById('burger-btn'),
    mainNav: document.getElementById('main-nav'),
    videosList: document.getElementById('videos-list'),
    commentsList: document.getElementById('comments-list'),
    clipsList: document.getElementById('clips-list'),
    formModal: document.getElementById('form-modal'),
    modalTitle: document.getElementById('modal-title'),
    modalForm: document.getElementById('modal-form'),
    deleteModal: document.getElementById('delete-modal'),
    deleteModalText: document.getElementById('delete-modal-text'),
    confirmDeleteBtn: document.getElementById('confirm-delete-btn'),
    authForms: document.getElementById('auth-forms'),
    loggedInPanel: document.getElementById('logged-in-panel'),
    loggedInTitle: document.getElementById('logged-in-title'),
    loggedInInfo: document.getElementById('logged-in-info'),
    usersList: document.getElementById('users-list'),
};

function notify(message, type = 'info') {
    const div = document.createElement('div');
    div.className = `toast ${type}`;
    div.textContent = message;
    els.toastContainer.appendChild(div);
    setTimeout(() => div.remove(), 3500);
}

function setLoading(isLoading) {
    els.loader.classList.toggle('hidden', !isLoading);
}

function updateSessionBadge() {
    if (state.user) {
        els.sessionBadge.textContent = `Prisijungęs: ${state.user.username} (rolė: ${state.user.role}, ID: ${state.user.id})`;
        els.authForms.classList.add('hidden');
        els.loggedInPanel.classList.remove('hidden');
        els.loggedInTitle.textContent = `Sveiki, ${state.user.username}!`;
        els.loggedInInfo.textContent = `Rolė: ${state.user.role} • Naudotojo ID: ${state.user.id}`;
    } else {
        els.sessionBadge.textContent = 'Būsena: Svečias (neprisijungęs)';
        els.authForms.classList.remove('hidden');
        els.loggedInPanel.classList.add('hidden');
        els.usersList.innerHTML = '<p class="item-meta">Paspauskite „Gauti visus naudotojus“ (veikia tik prisijungus su Admin role).</p>';
    }
}

function showJson(data) {
    els.jsonOutput.textContent = JSON.stringify(data, null, 2);
}

async function apiRequest(path, { method = 'GET', body = null, auth = false } = {}) {
    setLoading(true);
    try {
        const headers = { 'Content-Type': 'application/json' };
        if (auth && state.accessToken) {
            headers.Authorization = `Bearer ${state.accessToken}`;
        }

        const res = await fetch(`${API_BASE}${path}`, {
            method,
            headers,
            body: body ? JSON.stringify(body) : undefined,
        });

        const data = res.status === 204 ? { status: 204, message: 'Ištrinta (204 No Content)' } : await res.json();
        showJson(data);

        if (!res.ok) {
            throw new Error(data.error || `HTTP ${res.status}`);
        }
        return data;
    } finally {
        setLoading(false);
    }
}

// Modaliniai langai
function openFormModal(title, fieldsHtml, onSubmit) {
    els.modalTitle.textContent = title;
    els.modalForm.innerHTML = `${fieldsHtml}<div class="btn-row end"><button type="button" class="btn btn-ghost" data-close-modal="form-modal">Atšaukti</button><button type="submit" class="btn btn-primary">Išsaugoti</button></div>`;
    els.formModal.classList.remove('hidden');

    els.modalForm.onsubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData(els.modalForm);
        const payload = Object.fromEntries(formData.entries());
        try {
            await onSubmit(payload);
            els.formModal.classList.add('hidden');
        } catch (err) {
            notify(err.message, 'error');
        }
    };
}

function openDeleteModal(text, actionFn) {
    els.deleteModalText.textContent = text;
    state.deleteAction = actionFn;
    els.deleteModal.classList.remove('hidden');
}

document.addEventListener('click', (e) => {
    const closeBtn = e.target.closest('[data-close-modal]');
    if (closeBtn) {
        document.getElementById(closeBtn.dataset.closeModal).classList.add('hidden');
    }
});

els.confirmDeleteBtn.addEventListener('click', async () => {
    if (!state.deleteAction) return;
    try {
        await state.deleteAction();
        els.deleteModal.classList.add('hidden');
    } catch (err) {
        notify(err.message, 'error');
    }
});

// hamburga
els.burgerBtn.addEventListener('click', () => {
    const isOpen = els.mainNav.classList.toggle('open');
    els.burgerBtn.setAttribute('aria-expanded', String(isOpen));
});

// Auth
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
        const data = await apiRequest('/api/auth/login', { method: 'POST', body: payload });
        state.accessToken = data.accessToken;
        state.refreshToken = data.refreshToken;
        state.user = data.user;
        localStorage.setItem('accessToken', state.accessToken);
        localStorage.setItem('refreshToken', state.refreshToken);
        localStorage.setItem('user', JSON.stringify(state.user));
        updateSessionBadge();
        e.target.reset();
        notify(`Prisijungta kaip ${data.user.username}`, 'success');
    } catch (err) {
        notify(err.message, 'error');
    }
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.target).entries());
    try {
        await apiRequest('/api/auth/register', { method: 'POST', body: payload });
        e.target.reset();
        notify('Registracija sėkminga! Dabar galite prisijungti.', 'success');
    } catch (err) {
        notify(err.message, 'error');
    }
});

document.getElementById('refresh-btn').addEventListener('click', async () => {
    if (!state.refreshToken) {
        notify('Nėra išsaugoto refreshToken', 'error');
        return;
    }
    try {
        const data = await apiRequest('/api/auth/refresh', {
            method: 'POST',
            body: { refreshToken: state.refreshToken },
        });
        state.accessToken = data.accessToken;
        localStorage.setItem('accessToken', state.accessToken);
        notify('Access žetonas atnaujintas', 'success');
    } catch (err) {
        notify(err.message, 'error');
    }
});

document.getElementById('logout-btn').addEventListener('click', async () => {
    try {
        await apiRequest('/api/auth/logout', { method: 'POST', auth: true });
    } catch (_) {
    }
    state.accessToken = '';
    state.refreshToken = '';
    state.user = null;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    updateSessionBadge();
    notify('Atsijungta', 'info');
});

// Video crudas
async function loadVideos() {
    const page = document.getElementById('video-page').value || 1;
    const limit = document.getElementById('video-limit').value || 10;
    try {
        const videos = await apiRequest(`/api/videos?page=${page}&limit=${limit}`);
        els.videosList.innerHTML = videos.map((v) => `
      <article class="item-card">
        <div>
          <div class="item-meta">ID: ${v.id} • user_id: ${v.user_id}</div>
          <h3>${v.title}</h3>
          <p>${v.description || ''}</p>
          <small>${v.url}</small>
        </div>
        <div class="btn-row">
          <button class="btn btn-secondary" onclick="selectVideo(${v.id})">Komentarai</button>
          <button class="btn btn-secondary" onclick='editVideoModal(${JSON.stringify(v)})'>Redaguoti</button>
          <button class="btn btn-danger" onclick="deleteVideoPrompt(${v.id})">Trinti</button>
        </div>
      </article>
    `).join('');
    } catch (err) {
        notify(err.message, 'error');
    }
}

window.selectVideo = (id) => {
    document.getElementById('active-video-id').value = id;
    loadComments();
};

document.getElementById('open-create-video-btn').addEventListener('click', () => {
    openFormModal(
        'Naujas vaizdo įrašas',
        `
      <label>Pavadinimas <input type="text" name="title" required /></label>
      <label>Aprašymas <textarea name="description" rows="3"></textarea></label>
      <label>URL <input type="url" name="url" required /></label>
    `,
        async (payload) => {
            await apiRequest('/api/videos', { method: 'POST', body: payload, auth: true });
            notify('Video sukurtas', 'success');
            await loadVideos();
        }
    );
});

window.editVideoModal = (v) => {
    openFormModal(
        `Redaguoti video #${v.id}`,
        `
      <label>Pavadinimas <input type="text" name="title" value="${v.title}" required /></label>
      <label>Aprašymas <textarea name="description" rows="3">${v.description || ''}</textarea></label>
      <label>URL <input type="url" name="url" value="${v.url}" required /></label>
    `,
        async (payload) => {
            await apiRequest(`/api/videos/${v.id}`, { method: 'PUT', body: payload, auth: true });
            notify('Video atnaujintas', 'success');
            await loadVideos();
        }
    );
};

window.deleteVideoPrompt = (id) => {
    openDeleteModal(`Ar tikrai ištrinti vaizdo įrašą #${id}?`, async () => {
        await apiRequest(`/api/videos/${id}`, { method: 'DELETE', auth: true });
        notify('Video ištrintas', 'success');
        await loadVideos();
    });
};

// Comments crudas ir dashboardas
async function loadComments() {
    const videoId = document.getElementById('active-video-id').value;
    try {
        const comments = await apiRequest(`/api/videos/${videoId}/comments`);
        els.commentsList.innerHTML = comments.length
            ? comments.map((c) => `
          <div class="item-card">
            <div>
              <div class="item-meta">Komentaras #${c.id} • Autorius: ${c.author} (user_id: ${c.user_id})</div>
              <p>${c.content}</p>
            </div>
            <div class="btn-row">
              <button class="btn btn-secondary" onclick="selectComment(${c.id})">Klipai</button>
              <button class="btn btn-secondary" onclick='editCommentModal(${JSON.stringify(c)})'>Redaguoti</button>
              <button class="btn btn-danger" onclick="deleteCommentPrompt(${c.id})">Trinti</button>
            </div>
          </div>
        `).join('')
            : '<p class="item-meta">Komentarų nėra.</p>';
    } catch (err) {
        notify(err.message, 'error');
    }
}

window.selectComment = (id) => {
    document.getElementById('active-comment-id').value = id;
    loadClips();
};

document.getElementById('load-dashboard-btn').addEventListener('click', async () => {
    const videoId = document.getElementById('active-video-id').value;
    try {
        await apiRequest(`/api/videos/${videoId}/dashboard`);
        notify(`Įkelta video #${videoId} dashboard suvestinė (žr. JSON apačioje)`, 'success');
    } catch (err) {
        notify(err.message, 'error');
    }
});

document.getElementById('open-create-comment-btn').addEventListener('click', () => {
    const videoId = document.getElementById('active-video-id').value;
    openFormModal(
        `Naujas komentaras (Video #${videoId})`,
        `
      <label>Autorius <input type="text" name="author" placeholder="Nebūtina (naudos prisijungusį)" /></label>
      <label>Tekstas <textarea name="content" rows="3" required></textarea></label>
    `,
        async (payload) => {
            await apiRequest(`/api/videos/${videoId}/comments`, { method: 'POST', body: payload, auth: true });
            notify('Komentaras sukurtas', 'success');
            await loadComments();
        }
    );
});

window.editCommentModal = (c) => {
    openFormModal(
        `Redaguoti komentarą #${c.id}`,
        `
      <label>Autorius <input type="text" name="author" value="${c.author}" required /></label>
      <label>Tekstas <textarea name="content" rows="3" required>${c.content}</textarea></label>
    `,
        async (payload) => {
            await apiRequest(`/api/comments/${c.id}`, { method: 'PUT', body: payload, auth: true });
            notify('Komentaras atnaujintas', 'success');
            await loadComments();
        }
    );
};

window.deleteCommentPrompt = (id) => {
    openDeleteModal(`Ar tikrai ištrinti komentarą #${id}?`, async () => {
        await apiRequest(`/api/comments/${id}`, { method: 'DELETE', auth: true });
        notify('Komentaras ištrintas', 'success');
        await loadComments();
    });
};

// Clips crudas
async function loadClips() {
    const commentId = document.getElementById('active-comment-id').value;
    const mediaType = document.getElementById('clip-filter-type').value;
    const query = mediaType ? `?media_type=${encodeURIComponent(mediaType)}` : '';
    try {
        const clips = await apiRequest(`/api/comments/${commentId}/clips${query}`);
        els.clipsList.innerHTML = clips.length
            ? clips.map((cl) => `
          <div class="item-card">
            <div>
              <div class="item-meta">Klipas #${cl.id} • Tipas: ${cl.media_type} • Laikas: ${cl.timestamp_sec}s • user_id: ${cl.user_id}</div>
              <p>${cl.media_url}</p>
            </div>
            <div class="btn-row">
              <button class="btn btn-secondary" onclick='editClipModal(${JSON.stringify(cl)})'>Redaguoti</button>
              <button class="btn btn-danger" onclick="deleteClipPrompt(${cl.id})">Trinti</button>
            </div>
          </div>
        `).join('')
            : '<p class="item-meta">Klipų nerasta.</p>';
    } catch (err) {
        notify(err.message, 'error');
    }
}

document.getElementById('open-create-clip-btn').addEventListener('click', () => {
    const commentId = document.getElementById('active-comment-id').value;
    openFormModal(
        `Naujas klipas (Komentaras #${commentId})`,
        `
      <label>Medijos tipas (select)
        <select name="media_type">
          <option value="image">image</option>
          <option value="video_clip">video_clip</option>
        </select>
      </label>
      <label>Medijos URL <input type="url" name="media_url" required /></label>
      <label>Laiko žyma sekundėmis (number) <input type="number" name="timestamp_sec" min="0" value="15" /></label>
    `,
        async (payload) => {
            payload.timestamp_sec = Number(payload.timestamp_sec || 0);
            await apiRequest(`/api/comments/${commentId}/clips`, { method: 'POST', body: payload, auth: true });
            notify('Klipas sukurtas', 'success');
            await loadClips();
        }
    );
});

window.editClipModal = (cl) => {
    openFormModal(
        `Redaguoti klipą #${cl.id}`,
        `
      <label>Medijos tipas
        <select name="media_type">
          <option value="image" ${cl.media_type === 'image' ? 'selected' : ''}>image</option>
          <option value="video_clip" ${cl.media_type === 'video_clip' ? 'selected' : ''}>video_clip</option>
        </select>
      </label>
      <label>Medijos URL <input type="url" name="media_url" value="${cl.media_url}" required /></label>
      <label>Laiko žyma sekundėmis <input type="number" name="timestamp_sec" min="0" value="${cl.timestamp_sec || 0}" /></label>
    `,
        async (payload) => {
            payload.timestamp_sec = Number(payload.timestamp_sec || 0);
            await apiRequest(`/api/clips/${cl.id}`, { method: 'PUT', body: payload, auth: true });
            notify('Klipas atnaujintas', 'success');
            await loadClips();
        }
    );
};

window.deleteClipPrompt = (id) => {
    openDeleteModal(`Ar tikrai ištrinti klipą #${id}?`, async () => {
        await apiRequest(`/api/clips/${id}`, { method: 'DELETE', auth: true });
        notify('Klipas ištrintas', 'success');
        await loadClips();
    });
};

document.getElementById('load-videos-btn').addEventListener('click', loadVideos);
document.getElementById('load-comments-btn').addEventListener('click', loadComments);
document.getElementById('load-clips-btn').addEventListener('click', loadClips);
document.getElementById('load-users-btn').addEventListener('click', async () => {
    try {
        const users = await apiRequest('/api/users', { method: 'GET', auth: true });
        els.usersList.innerHTML = users.map((u) => `
      <div class="item-card">
        <div>
          <div class="item-meta">ID: ${u.id} • Rolė: <strong>${u.role}</strong></div>
          <p>${u.username} (${u.email})</p>
        </div>
      </div>
    `).join('');
        notify(`Įkelta naudotojų: ${users.length}`, 'success');
    } catch (err) {
        els.usersList.innerHTML = `<p class="item-meta">Klaida: ${err.message}</p>`;
        notify(err.message, 'error');
    }
});

updateSessionBadge();
loadVideos();
loadComments();
loadClips();
