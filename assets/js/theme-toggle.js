// Theme switcher for the main site.
// The saved theme is applied early by an inline script in includes/header.php;
// this file wires up the toggle button and keeps its label in sync.

const themes = [
    { file: 'coastal-dawn-theme.css',      name: 'Coastal Dawn' },
    { file: 'autumn-harbor-theme.css',     name: 'Autumn Harbor' },
    { file: 'rosewood-vintage-theme.css',  name: 'Rosewood Vintage' },
    { file: 'steampunk-metal-theme.css',   name: 'Steampunk Metal' }
];

let themeLink = document.getElementById('themeStylesheet');
if (!themeLink) {
    themeLink = document.createElement('link');
    themeLink.id = 'themeStylesheet';
    themeLink.rel = 'stylesheet';
    document.head.appendChild(themeLink);
}

let currentThemeIndex = 0;
try {
    const saved = localStorage.getItem('siteTheme');
    const idx = themes.findIndex(t => t.file === saved);
    if (idx >= 0) currentThemeIndex = idx;
} catch (e) {}

const themeBtn = document.getElementById('themeToggleBtn');

function applyTheme(index) {
    const ver = themeLink.getAttribute('data-ver');
    themeLink.href = `/assets/css/${themes[index].file}` + (ver ? `?v=${ver}` : '');
    try { localStorage.setItem('siteTheme', themes[index].file); } catch (e) {}
    if (themeBtn) {
        themeBtn.textContent = `Theme: ${themes[index].name}`;
    }
}

function toggleTheme() {
    currentThemeIndex = (currentThemeIndex + 1) % themes.length;
    applyTheme(currentThemeIndex);
}

applyTheme(currentThemeIndex);
themeBtn?.addEventListener('click', toggleTheme);
