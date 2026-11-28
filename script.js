// ==========================================================================
// Typing Effect for Hero Section
// ==========================================================================
const professions = ['Web Developer', 'Designer', 'Freelancer', 'AI Automation Expert'];
let professionIndex = 0;
let charIndex = 0;
let isDeleting = false;
const typingSpeed = 100;
const deletingSpeed = 50;
const pauseTime = 2000;

function type() {
    const typingElement = document.getElementById('typing-text') || document.querySelector('.typing-container');
    if (!typingElement) return;

    const currentProfession = professions[professionIndex];

    if (isDeleting) {
        typingElement.textContent = currentProfession.substring(0, charIndex - 1);
        charIndex--;
    } else {
        typingElement.textContent = currentProfession.substring(0, charIndex + 1);
        charIndex++;
    }

    let typeSpeedVar = isDeleting ? deletingSpeed : typingSpeed;

    if (!isDeleting && charIndex === currentProfession.length) {
        typeSpeedVar = pauseTime;
        isDeleting = true;
    } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        professionIndex = (professionIndex + 1) % professions.length;
        typeSpeedVar = 500;
    }

    setTimeout(type, typeSpeedVar);
}

document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('typing-text') || document.querySelector('.typing-container')) {
        setTimeout(type, 1000);
    }
});

// ==========================================================================
// 3-Bar Hamburger Menu System (Opens Top to Down)
// ==========================================================================
const menuToggle = document.getElementById('menuToggle');
const topDownMenu = document.getElementById('topDownMenu');
const menuCloseBtn = document.getElementById('menuCloseBtn');

function toggleMenu(show) {
    if (!topDownMenu || !menuToggle) return;
    const shouldOpen = show !== undefined ? show : !topDownMenu.classList.contains('open');
    if (shouldOpen) {
        topDownMenu.classList.add('open');
        menuToggle.classList.add('active');
        menuToggle.setAttribute('aria-expanded', 'true');
    } else {
        topDownMenu.classList.remove('open');
        menuToggle.classList.remove('active');
        menuToggle.setAttribute('aria-expanded', 'false');
    }
}

if (menuToggle) {
    menuToggle.addEventListener('click', function(e) {
        e.stopPropagation();
        toggleMenu();
    });
}

if (menuCloseBtn) {
    menuCloseBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        toggleMenu(false);
    });
}

// Close menu when clicking any link inside it
document.querySelectorAll('.top-down-menu a').forEach(link => {
    link.addEventListener('click', function() {
        toggleMenu(false);
    });
});

// Close menu when clicking outside
document.addEventListener('click', function(e) {
    if (topDownMenu && topDownMenu.classList.contains('open')) {
        if (!topDownMenu.contains(e.target) && !menuToggle.contains(e.target)) {
            toggleMenu(false);
        }
    }
});

// Close on Escape key
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        toggleMenu(false);
        closeAllModals();
    }
});

// ==========================================================================
// Interactive Modals for Extra Routes (Services, Articles, Testimonials)
// ==========================================================================
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
    }
}

function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.classList.remove('open');
    });
    if (!topDownMenu || !topDownMenu.classList.contains('open')) {
        document.body.style.overflow = '';
    }
}

const servicesBtn = document.getElementById('servicesRouteBtn');
if (servicesBtn) {
    servicesBtn.addEventListener('click', (e) => {
        e.preventDefault();
        toggleMenu(false);
        openModal('servicesModal');
    });
}

const articlesBtn = document.getElementById('articlesRouteBtn');
if (articlesBtn) {
    articlesBtn.addEventListener('click', (e) => {
        e.preventDefault();
        toggleMenu(false);
        openModal('articlesModal');
    });
}

const testimonialsBtn = document.getElementById('testimonialsRouteBtn');
if (testimonialsBtn) {
    testimonialsBtn.addEventListener('click', (e) => {
        e.preventDefault();
        toggleMenu(false);
        openModal('testimonialsModal');
    });
}

document.querySelectorAll('.modal-close-btn').forEach(btn => {
    btn.addEventListener('click', closeAllModals);
});

document.querySelectorAll('.modal-overlay').forEach(modal => {
    modal.addEventListener('click', function(e) {
        if (e.target === this) {
            closeAllModals();
        }
    });
});

// ==========================================================================
// 1-Click BibTeX Citation Copier for Thesis & Research Papers
// ==========================================================================
document.querySelectorAll('.copy-bibtex-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        const targetId = this.getAttribute('data-target');
        const codeElement = document.getElementById(targetId);
        if (codeElement) {
            const textToCopy = codeElement.textContent;
            navigator.clipboard.writeText(textToCopy).then(() => {
                const originalHtml = this.innerHTML;
                this.innerHTML = '<i class="fas fa-check"></i> Copied!';
                this.style.color = '#00e676';
                this.style.borderColor = '#00e676';
                setTimeout(() => {
                    this.innerHTML = originalHtml;
                    this.style.color = '';
                    this.style.borderColor = '';
                }, 2000);
            }).catch(err => {
                console.error('Failed to copy: ', err);
            });
        }
    });
});

// ==========================================================================
// All Projects Page: Interactive Filter Tabs & Real-Time Search
// ==========================================================================
const filterTabs = document.querySelectorAll('.filter-tab');
const projectCards = document.querySelectorAll('.project-card-full');
const searchInput = document.getElementById('projectSearchInput');

function filterProjects() {
    const activeTab = document.querySelector('.filter-tab.active');
    const selectedFilter = activeTab ? activeTab.getAttribute('data-filter') : 'all';
    const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

    projectCards.forEach(card => {
        const cardCategory = card.getAttribute('data-category');
        const cardKeywords = (card.getAttribute('data-keywords') || '').toLowerCase();
        const cardTitle = card.querySelector('h3') ? card.querySelector('h3').textContent.toLowerCase() : '';
        const cardDesc = card.querySelector('p') ? card.querySelector('p').textContent.toLowerCase() : '';

        const matchesCategory = (selectedFilter === 'all') || (cardCategory === selectedFilter);
        const matchesQuery = !query || 
            cardTitle.includes(query) || 
            cardDesc.includes(query) || 
            cardKeywords.includes(query);

        if (matchesCategory && matchesQuery) {
            card.style.display = 'flex';
        } else {
            card.style.display = 'none';
        }
    });
}

if (filterTabs.length > 0) {
    filterTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            filterTabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            filterProjects();
        });
    });
}

if (searchInput) {
    searchInput.addEventListener('input', filterProjects);
}

// ==========================================================================
// Scroll Spy & Active Nav Highlighting (Main Page)
// ==========================================================================
const sections = document.querySelectorAll('section');
const navLinks = document.querySelectorAll('.nav-links a');

window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        if (pageYOffset >= sectionTop - 250) {
            current = section.getAttribute('id');
        }
    });

    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href && href.startsWith('#')) {
            link.classList.remove('active');
            if (href.substring(1) === current) {
                link.classList.add('active');
            }
        }
    });
});

// Smooth anchor scrolling with navbar offset
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const targetId = this.getAttribute('href');
        if (targetId && targetId !== '#') {
            const target = document.querySelector(targetId);
            if (target) {
                e.preventDefault();
                const navHeight = 70;
                const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - navHeight;
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        }
    });
});

// Intersection Observers for Fade-In Animations
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('animate');
        }
    });
}, observerOptions);

document.querySelectorAll('.section:not(.hero)').forEach(section => {
    observer.observe(section);
});

const portfolioGrid = document.querySelector('.portfolio-grid');
if (portfolioGrid) {
    const portfolioObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.querySelectorAll('.portfolio-item').forEach((item, index) => {
                    item.style.setProperty('--delay', index);
                    item.classList.add('animate');
                });
            }
        });
    }, observerOptions);
    portfolioObserver.observe(portfolioGrid);
}

// Skill tags animation delays
const skillTags = document.querySelectorAll('.skill-tag');
skillTags.forEach((tag, index) => {
    tag.style.setProperty('--delay', index);
});

// Contact form submission
const contactForm = document.querySelector('.contact-form');
if (contactForm) {
    contactForm.addEventListener('submit', function(e) {
        e.preventDefault();
        alert('Thank you for reaching out! Your message has been received.');
        contactForm.reset();
    });
}

// ==========================================================================
// Dark Mode / Light Mode Theme Toggle System
// ==========================================================================
const themeToggleBtn = document.getElementById('themeToggle');

function applyTheme(theme) {
    const isLight = theme === 'light';
    if (isLight) {
        document.body.classList.add('light-mode');
        document.documentElement.classList.add('light-mode');
        if (themeToggleBtn) {
            themeToggleBtn.innerHTML = '<i class="fas fa-sun"></i>';
            themeToggleBtn.title = 'Switch to Dark Mode';
            themeToggleBtn.setAttribute('aria-label', 'Switch to Dark Mode');
        }
    } else {
        document.body.classList.remove('light-mode');
        document.documentElement.classList.remove('light-mode');
        if (themeToggleBtn) {
            themeToggleBtn.innerHTML = '<i class="fas fa-moon"></i>';
            themeToggleBtn.title = 'Switch to Light Mode';
            themeToggleBtn.setAttribute('aria-label', 'Switch to Light Mode');
        }
    }
}

// Initialize theme from localStorage or system preference
const savedTheme = localStorage.getItem('portfolio-theme');
if (savedTheme) {
    applyTheme(savedTheme);
} else {
    // Default to dark mode as designed
    applyTheme('dark');
}

if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function() {
        const isCurrentlyLight = document.body.classList.contains('light-mode');
        const nextTheme = isCurrentlyLight ? 'dark' : 'light';
        applyTheme(nextTheme);
        localStorage.setItem('portfolio-theme', nextTheme);
    });
}
