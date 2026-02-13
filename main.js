
// State
let allPhotos = [];
let filteredPhotos = [];
let currentPage = 1;
const itemsPerPage = 8;
let currentFilter = 'all';
let searchQuery = '';
let lightboxIndex = -1;

const gallery = document.getElementById('gallery');
const loadingIndicator = document.getElementById('loading');
const themeToggle = document.getElementById('themeToggle');

// DOM Elements for Lightbox
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImage');
const lightboxTitle = document.getElementById('lightboxTitle');
const lightboxMeta = document.getElementById('lightboxMeta');

// Fetch and Init
async function init() {
    try {
        const response = await fetch('/src/data/photos.json');
        if (!response.ok) throw new Error('Failed to load photos');
        allPhotos = await response.json();
        filteredPhotos = [...allPhotos];

        // Sort by name or date if available? For now, use order in JSON.
        // If you want random order: filteredPhotos.sort(() => .5 - Math.random());

        renderGallery();
        setupInfiniteScroll();
        setupFilters();
        setupLightbox();
        setupTheme();
    } catch (error) {
        console.warn('Could not load local data, falling back to placeholder images if needed or showing error', error);
        gallery.innerHTML = `<p style="text-align:center; width:100%;">Gagal memuat foto. Pastikan script process-images.js sudah dijalankan.</p>`;
    }
}

// Rendering
function renderGallery(append = false) {
    if (!append) {
        gallery.innerHTML = '';
        currentPage = 1;
        window.scrollTo(0, 0);
    }

    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const pagePhotos = filteredPhotos.slice(start, end);

    if (pagePhotos.length === 0 && !append) {
        gallery.innerHTML = '<p style="text-align:center; width:100%;">Tidak ada foto ditemukan.</p>';
        return;
    }

    const fragment = document.createDocumentFragment();

    pagePhotos.forEach((photo, index) => {
        // Determine global index for lightbox
        const globalIndex = start + index;

        const div = document.createElement('div');
        div.className = 'gallery-item';
        div.dataset.index = globalIndex;

        // Low Quality Placeholder
        const placeholder = photo.placeholder;
        // Prefer AVIF > WebP > JPG
        const srcSet = photo.sources.gallery.avif || photo.sources.gallery.webp || photo.sources.gallery.jpg;

        // Use the placeholder as background image for instant load (blur effect)
        div.style.backgroundImage = `url('${placeholder}')`;

        // Create Image element with Lazy Loading logic
        const img = document.createElement('img');
        img.dataset.src = srcSet;
        img.alt = photo.id;
        img.loading = 'lazy';
        img.onload = () => {
            img.classList.add('loaded');
            div.style.backgroundImage = 'none'; // remove placeholder once loaded to avoid artifacts if transparent
        };

        // Overlay content
        const overlay = document.createElement('div');
        overlay.className = 'overlay';
        // Just extracting filename as title for now
        const title = photo.id;
        overlay.innerHTML = `<h3>${title}</h3>`;

        div.appendChild(img);
        div.appendChild(overlay);

        // Accessibility for lightbox open
        div.tabIndex = 0;
        div.addEventListener('click', () => openLightbox(globalIndex));
        div.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') openLightbox(globalIndex);
        });

        // Observer to switch src
        imageObserver.observe(img);

        fragment.appendChild(div);
    });

    gallery.appendChild(fragment);

    if (end >= filteredPhotos.length) {
        loadingIndicator.style.display = 'none';
    } else {
        loadingIndicator.style.display = 'block';
    }
}

// Lazy Loading Observer
const imageObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const img = entry.target;
            img.src = img.dataset.src;
            observer.unobserve(img);
        }
    });
}, { rootMargin: '50px' });

// Infinite Scroll Observer
function setupInfiniteScroll() {
    const scrollObserver = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
            if ((currentPage * itemsPerPage) < filteredPhotos.length) {
                currentPage++;
                renderGallery(true);
            }
        }
    }, { threshold: 0.1 });

    scrollObserver.observe(loadingIndicator);
}

// Filters & Search
function setupFilters() {
    const searchInput = document.getElementById('searchInput');
    const filterBtns = document.querySelectorAll('.filter-btn');

    function applyFilters() {
        filteredPhotos = allPhotos.filter(photo => {
            const title = photo.id.toLowerCase();
            const matchesSearch = title.includes(searchQuery.toLowerCase());
            const matchesCategory = currentFilter === 'all' ||
                (currentFilter === 'landscape' && title.includes('landscape')) || // Mock logic
                (currentFilter === 'portrait' && !title.includes('landscape')); // Mock logic

            // Since we don't have real tags in filenames, we just simulate category for demo
            // In real app, check photo.exif.orientation or tags
            return matchesSearch;
        });

        // Mock category filter since we only have filenames
        if (currentFilter !== 'all') {
            // Just randomization for demo purposes if filenames don't match
            // Or check width > height for landscape
            filteredPhotos = filteredPhotos.filter(p => {
                const isLandscape = p.width > p.height;
                return currentFilter === 'landscape' ? isLandscape : !isLandscape;
            });
        }

        renderGallery();
    }

    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value; // Debounce could be added here
        applyFilters();
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelector('.filter-btn.active').classList.remove('active');
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            applyFilters();
        });
    });
}

// Lightbox Logic
function setupLightbox() {
    document.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
    document.querySelector('.lightbox-prev').addEventListener('click', showPrev);
    document.querySelector('.lightbox-next').addEventListener('click', showNext);
    document.querySelector('.lightbox-overlay').addEventListener('click', closeLightbox);

    document.addEventListener('keydown', (e) => {
        if (lightbox.getAttribute('aria-hidden') === 'false') {
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowLeft') showPrev();
            if (e.key === 'ArrowRight') showNext();
        }
    });
}

function openLightbox(index) {
    lightboxIndex = index;
    updateLightboxContent();
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden'; // Prevent scrolling
}

function closeLightbox() {
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
}

function updateLightboxContent() {
    const photo = filteredPhotos[lightboxIndex];
    if (!photo) return;

    // Prefer High Res
    const src = photo.sources.lightbox.avif || photo.sources.lightbox.webp || photo.sources.lightbox.jpg;

    lightboxImg.style.opacity = '0.5';
    lightboxImg.src = src;

    lightboxImg.onload = () => { lightboxImg.style.opacity = '1'; };

    lightboxTitle.textContent = photo.id;

    // Format Metadata
    const date = photo.exif.date ? new Date(photo.exif.date).toLocaleDateString() : 'Unknown Date';
    const cam = photo.exif.camera || '';
    lightboxMeta.textContent = `${date} • ${cam} • ${photo.width}x${photo.height}`;

    // Preload next image
    preloadImage(lightboxIndex + 1);
}

function showNext() {
    if (lightboxIndex < filteredPhotos.length - 1) {
        lightboxIndex++;
        updateLightboxContent();
    }
}

function showPrev() {
    if (lightboxIndex > 0) {
        lightboxIndex--;
        updateLightboxContent();
    }
}

function preloadImage(index) {
    if (index >= 0 && index < filteredPhotos.length) {
        const photo = filteredPhotos[index];
        const src = photo.sources.lightbox.avif || photo.sources.lightbox.webp;
        const img = new Image();
        img.src = src;
    }
}

// Theme
function setupTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    themeToggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const target = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', target);
        localStorage.setItem('theme', target);
    });
}

// Start
init();
