// Helpers
const qs = (sel, ctx=document) => ctx.querySelector(sel);
const qsa = (sel, ctx=document) => Array.from(ctx.querySelectorAll(sel));

// Prevent navigation while editing nav labels
function safeNavClicks() {
	qsa('nav a[data-edit]').forEach(a => {
		a.addEventListener('click', (e) => {
			if (document.body.classList.contains('editing')) {
				e.preventDefault();
			}
		});
	});
}

// Navbar toggle
const burger = qs('#burger');
const nav = qs('#nav');
if (burger) {
	burger.addEventListener('click', () => {
		nav.classList.toggle('open');
		const isOpen = nav.classList.contains('open');
		burger.setAttribute('aria-expanded', String(isOpen));
	});
}

// Current year
const year = qs('#year');
if (year) year.textContent = new Date().getFullYear();

// Parallax hero
const heroBg = qs('.hero-bg');
if (heroBg) {
	window.addEventListener('scroll', () => {
		const y = window.scrollY * 0.25;
		heroBg.style.transform = `translateY(${y}px)`;
	}, { passive: true });
}

// Reveal on scroll
const revealEls = qsa('.reveal');
const io = new IntersectionObserver(entries => {
	entries.forEach(entry => {
		if (entry.isIntersecting) entry.target.classList.add('in-view');
	});
}, { threshold: 0.15 });
revealEls.forEach(el => io.observe(el));

// Counters
function animateCount(el) {
	const target = Number(el.getAttribute('data-target') || '0');
	const duration = 1400; // ms
	const start = performance.now();
	function tick(now) {
		const p = Math.min(1, (now - start) / duration);
		const eased = 1 - Math.pow(1 - p, 3);
		const value = Math.floor(eased * target);
		el.textContent = value.toLocaleString('id-ID');
		if (p < 1) requestAnimationFrame(tick);
	}
	requestAnimationFrame(tick);
}

function initCounters() {
	const counters = qsa('.count');
	counters.forEach(el => {
		const id = el.getAttribute('data-edit-id');
		const saved = id ? localStorage.getItem(`otf_edit_${id}`) : null;
		let num = 0;
		if (saved) {
			const text = saved.replace(/[^0-9]/g, '');
			num = Number(text || '0');
			el.textContent = String(num);
			el.setAttribute('data-target', String(num));
		} else {
			const target = Number(el.getAttribute('data-target') || '0');
			el.textContent = String(target);
		}
	});
	// delay to allow IO to observe then animate
	setTimeout(() => {
		qsa('.count').forEach(el => animateCount(el));
	}, 50);
}

// Lightbox Gallery with Albums and Captions
const galleryThumbs = qsa('.gallery-item');
const lightbox = qs('#lightbox');
const lightboxImg = qs('#lightboxImage');
const lightboxPrev = qs('#lightboxPrev');
const lightboxNext = qs('#lightboxNext');
const lightboxClose = qs('#lightboxClose');
const lightboxAdd = qs('#lightboxAdd');
const lightboxDelete = qs('#lightboxDelete');
const lightboxCaption = qs('#lightboxCaption');
let currentAlbumId = null;
let currentAlbum = [];
let currentIndex = 0;

function getAlbum(id) {
	const raw = localStorage.getItem(`otf_album_${id}`);
	if (raw) {
		try { return JSON.parse(raw); } catch { return []; }
	}
	const seed = galleryThumbs.find(g => g.getAttribute('data-album') === id)?.src;
	return seed ? [seed] : [];
}
function saveAlbum(id, arr) { localStorage.setItem(`otf_album_${id}`, JSON.stringify(arr)); }
function getAlbumCaption(id) { return localStorage.getItem(`otf_album_caption_${id}`) || ''; }
function saveAlbumCaption(id, text) { localStorage.setItem(`otf_album_caption_${id}`, text); }

function openLightboxFromThumb(idx) {
	const thumb = galleryThumbs[idx];
	currentAlbumId = thumb.getAttribute('data-album');
	currentAlbum = getAlbum(currentAlbumId);
	currentIndex = 0;
	showCurrentImage();
	updateAddVisibility();
	updateDeleteVisibility();
	updateLightboxCaption();
	lightbox.classList.add('open');
	lightbox.setAttribute('aria-hidden', 'false');
}

function showCurrentImage() { if (currentAlbum.length) lightboxImg.src = currentAlbum[currentIndex]; }
function closeLightbox() { lightbox.classList.remove('open'); lightbox.setAttribute('aria-hidden', 'true'); }
function showPrev() { if (currentAlbum.length) { currentIndex = (currentIndex - 1 + currentAlbum.length) % currentAlbum.length; showCurrentImage(); } }
function showNext() { if (currentAlbum.length) { currentIndex = (currentIndex + 1) % currentAlbum.length; showCurrentImage(); } }

function updateAddVisibility() { lightboxAdd.style.display = getAuthState() ? 'inline-block' : 'none'; }
function updateDeleteVisibility() { lightboxDelete.style.display = getAuthState() ? 'inline-block' : 'none'; }
function updateLightboxCaption() {
	const cap = getAlbumCaption(currentAlbumId);
	lightboxCaption.textContent = cap || '';
}

galleryThumbs.forEach((img, idx) => img.addEventListener('click', () => openLightboxFromThumb(idx)));
lightboxClose?.addEventListener('click', closeLightbox);
lightboxPrev?.addEventListener('click', showPrev);
lightboxNext?.addEventListener('click', showNext);
lightbox?.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
window.addEventListener('keydown', (e) => {
	if (!lightbox.classList.contains('open')) return;
	if (e.key === 'Escape') closeLightbox();
	if (e.key === 'ArrowLeft') showPrev();
	if (e.key === 'ArrowRight') showNext();
});

// Scroll to top button
const scrollTopBtn = qs('#scrollTop');
function toggleScrollTop() {
	if (window.scrollY > 300) scrollTopBtn.classList.add('show');
	else scrollTopBtn.classList.remove('show');
}
window.addEventListener('scroll', toggleScrollTop, { passive: true });
scrollTopBtn?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

toggleScrollTop();

// =====================
// Auth + Edit Mode (localStorage only, no backend)
// =====================
const loginBtn = qs('#loginBtn');
const editToggle = qs('#editToggle');
const logoutBtn = qs('#logoutBtn');
const loginModal = qs('#loginModal');
const loginClose = qs('#loginClose');
const loginSubmit = qs('#loginSubmit');
const loginEmail = qs('#loginEmail');
const loginPassword = qs('#loginPassword');
const loginError = qs('#loginError');

function openLogin() { loginModal.classList.add('open'); loginModal.setAttribute('aria-hidden', 'false'); loginError.style.display = 'none'; }
function closeLogin() { loginModal.classList.remove('open'); loginModal.setAttribute('aria-hidden', 'true'); }

loginBtn?.addEventListener('click', openLogin);
loginClose?.addEventListener('click', closeLogin);
loginModal?.addEventListener('click', (e) => { if (e.target === loginModal) closeLogin(); });

function setAuthState(isLoggedIn) {
	localStorage.setItem('otf_isLoggedIn', isLoggedIn ? '1' : '0');
	loginBtn.style.display = isLoggedIn ? 'none' : 'inline-block';
	editToggle.style.display = isLoggedIn ? 'inline-block' : 'none';
	logoutBtn.style.display = isLoggedIn ? 'inline-block' : 'none';
	updateAddVisibility();
	updateDeleteVisibility();
	if (!isLoggedIn) setEditing(false);
}
function getAuthState() { return localStorage.getItem('otf_isLoggedIn') === '1'; }

loginSubmit?.addEventListener('click', () => {
	const email = (loginEmail.value || '').trim();
	const pass = (loginPassword.value || '').trim();
	if (email && pass) { setAuthState(true); closeLogin(); }
	else { loginError.style.display = 'block'; }
});

logoutBtn?.addEventListener('click', () => { setAuthState(false); localStorage.removeItem('otf_editing'); });

// Edit mode
function setEditing(flag) {
	document.body.classList.toggle('editing', !!flag);
	editToggle.textContent = flag ? 'Edit Mode: On' : 'Edit Mode: Off';
	localStorage.setItem('otf_editing', flag ? '1' : '0');
	qsa('[data-edit]').forEach(node => { node.setAttribute('contenteditable', flag ? 'true' : 'false'); });
}
function getEditing() { return localStorage.getItem('otf_editing') === '1'; }

editToggle?.addEventListener('click', () => setEditing(!getEditing()));

// Persist text edits (brand, nav, headers, captions, counters, etc.)
qsa('[data-edit]').forEach(node => {
	const id = node.getAttribute('data-edit-id');
	if (!id) return;
	const saved = localStorage.getItem(`otf_edit_${id}`);
	if (saved) node.innerHTML = saved;
	node.addEventListener('input', () => {
		localStorage.setItem(`otf_edit_${id}`, node.innerHTML);
		// If this is a counter, also update data-target
		if (node.classList.contains('count')) {
			const text = node.textContent.replace(/[^0-9]/g, '');
			node.setAttribute('data-target', String(Number(text || '0')));
		}
	});
});

safeNavClicks();

// File picker helper (multiple)
const filePicker = qs('#filePicker');
function pickFiles() {
	return new Promise((resolve, reject) => {
		filePicker.onchange = () => {
			const files = Array.from(filePicker.files || []);
			if (!files.length) { reject(new Error('No file selected')); return; }
			Promise.all(files.map(f => new Promise((res, rej) => {
				const reader = new FileReader();
				reader.onload = () => res(reader.result);
				reader.onerror = rej;
				reader.readAsDataURL(f);
			}))).then(resolve).catch(reject);
		};
		filePicker.value = '';
		filePicker.click();
	});
}

// Replace album thumbnail image on click when editing
qsa('[data-edit-img]').forEach(img => {
	const id = img.getAttribute('data-edit-img');
	const savedSrc = localStorage.getItem(`otf_img_${id}`);
	if (savedSrc) img.src = savedSrc;
	img.addEventListener('click', async (e) => {
		if (!getEditing()) return;
		e.stopPropagation();
		try {
			const datas = await pickFiles();
			const dataUrl = datas[0];
			img.src = dataUrl;
			localStorage.setItem(`otf_img_${id}`, dataUrl);
		} catch {}
	});
});

// Lightbox Add and Delete
lightboxAdd?.addEventListener('click', async () => {
	if (!getAuthState() || !currentAlbumId) return;
	try {
		const datas = await pickFiles();
		currentAlbum.push(...datas);
		saveAlbum(currentAlbumId, currentAlbum);
		currentIndex = currentAlbum.length - datas.length;
		showCurrentImage();
	} catch {}
});

lightboxDelete?.addEventListener('click', () => {
	if (!getAuthState() || !currentAlbumId || !currentAlbum.length) return;
	currentAlbum.splice(currentIndex, 1);
	if (currentAlbum.length === 0) {
		const seedThumb = galleryThumbs.find(g => g.getAttribute('data-album') === currentAlbumId);
		if (seedThumb) currentAlbum = [seedThumb.src];
	}
	saveAlbum(currentAlbumId, currentAlbum);
	currentIndex = Math.min(currentIndex, currentAlbum.length - 1);
	showCurrentImage();
});

// Allow editing album captions under thumbnails
qsa('.gallery-card').forEach(card => {
	const img = card.querySelector('.gallery-item');
	const capEl = card.querySelector('.gallery-caption');
	if (!img || !capEl) return;
	const id = img.getAttribute('data-album');
	const savedCap = getAlbumCaption(id);
	if (savedCap) capEl.innerHTML = savedCap;
	capEl.addEventListener('input', () => { saveAlbumCaption(id, capEl.innerHTML); });
});

// Initialize counters after loading edits
initCounters();

// Load auth/edit state on start
(function initAuth() {
	const logged = getAuthState();
	loginBtn.style.display = logged ? 'none' : 'inline-block';
	editToggle.style.display = logged ? 'inline-block' : 'none';
	logoutBtn.style.display = logged ? 'inline-block' : 'none';
	setEditing(logged && getEditing());
	updateAddVisibility();
	updateDeleteVisibility();
})();
