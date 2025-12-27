// Selector de Temas Personalizados
export class ThemeSelector {
  constructor(toast) {
    this.toast = toast;
    this.currentTheme = this.loadTheme();
    this.themes = {
      default: {
        name: 'Océano Azul',
        emoji: '🌊',
        primary: '#4facfe',
        secondary: '#00f2fe',
        accent: '#667eea',
        text: '#2c3e50',
        card: '#ffffff'
      },
      night: {
        name: 'Modo Nocturno',
        emoji: '🌙',
        primary: '#2d3748',
        secondary: '#4a5568',
        accent: '#667eea',
        text: '#e2e8f0',
        card: '#1a202c',
        isDark: true
      },
      sunset: {
        name: 'Atardecer',
        emoji: '🌅',
        primary: '#fa709a',
        secondary: '#fee140',
        accent: '#ff6b6b',
        text: '#2c3e50',
        card: '#fff5f5'
      },
      forest: {
        name: 'Bosque',
        emoji: '🌲',
        primary: '#11998e',
        secondary: '#38ef7d',
        accent: '#20bf6b',
        text: '#2c3e50',
        card: '#f0fff4'
      },
      purple: {
        name: 'Púrpura Real',
        emoji: '👑',
        primary: '#667eea',
        secondary: '#764ba2',
        accent: '#8e44ad',
        text: '#2c3e50',
        card: '#f8f7ff'
      },
      candy: {
        name: 'Caramelo',
        emoji: '🍭',
        primary: '#f093fb',
        secondary: '#f5576c',
        accent: '#ff6b9d',
        text: '#2c3e50',
        card: '#fff0f6'
      }
    };
  }
  
  init() {
    try {
      // Esperar a que el DOM esté completamente cargado
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.createThemeSelectorUI());
      } else {
        this.createThemeSelectorUI();
      }
      
      const themeToApply = this.currentTheme || 'default';
      this.applyTheme(themeToApply);
      console.log(' ThemeSelector inicializado');
    } catch (error) {
      console.error(' Error inicializando ThemeSelector:', error);
    }
  }
  
  createThemeSelectorUI() {
    // Verificar que el body existe
    if (!document.body) {
      console.error('Body no está listo');
      return;
    }
    
    const existing = document.querySelector('.theme-selector-container');
    if (existing) {
      existing.remove();
    }
    
    const container = document.createElement('div');
    container.className = 'theme-selector-container';
    container.style.cssText = 'position: fixed; top: 475px; right: 20px; z-index: 10000;';
    container.innerHTML = `
      <button class="theme-selector-btn" id="themeSelectorBtn" title="Seleccionar tema" 
              style="width: 50px; height: 50px; border-radius: 50%; border: none; 
                     background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); 
                     font-size: 1.5rem; cursor: pointer; box-shadow: 0 4px 15px rgba(0,0,0,0.3);">
        🎨
      </button>
      <div class="theme-selector-panel hidden" id="themeSelectorPanel">
        <div class="theme-selector-header">
          <h4>🎨 Seleccionar Tema</h4>
          <button class="theme-close-btn" id="themeCloseBtn">×</button>
        </div>
        <div class="theme-grid" id="themeGrid">
          ${Object.entries(this.themes).map(([key, theme]) => this.renderThemeCard(key, theme)).join('')}
        </div>
      </div>
    `;
    
    document.body.appendChild(container);
    
    // Event listeners
    const btn = document.getElementById('themeSelectorBtn');
    const panel = document.getElementById('themeSelectorPanel');
    const closeBtn = document.getElementById('themeCloseBtn');
    
    if (btn && panel) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        panel.classList.toggle('hidden');
      });
    }
    
    if (closeBtn && panel) {
      closeBtn.addEventListener('click', () => {
        panel.classList.add('hidden');
      });
    }
    
    // Cerrar al hacer click fuera
    document.addEventListener('click', (e) => {
      if (panel && !panel.contains(e.target) && !btn?.contains(e.target)) {
        panel.classList.add('hidden');
      }
    });
    
    // Event listeners para las tarjetas de tema
    setTimeout(() => {
      document.querySelectorAll('.theme-card').forEach(card => {
        card.addEventListener('click', () => {
          const themeKey = card.dataset.theme;
          this.selectTheme(themeKey);
        });
      });
    }, 100);
  }
  
  renderThemeCard(key, theme) {
    const isActive = this.currentTheme === key;
    
    return `
      <div class="theme-card ${isActive ? 'active' : ''}" 
           data-theme="${key}">
        <div class="theme-preview" style="
          background: linear-gradient(135deg, ${theme.primary} 0%, ${theme.secondary} 100%);
        "></div>
        <div class="theme-info">
          <span class="theme-emoji">${theme.emoji}</span>
          <span class="theme-name">${theme.name}</span>
        </div>
        ${isActive ? '<div class="theme-check">✓</div>' : ''}
      </div>
    `;
  }
  
  selectTheme(themeKey) {
    if (!this.themes[themeKey]) {
      return;
    }
    
    this.currentTheme = themeKey;
    this.applyTheme(themeKey);
    this.saveTheme();
    
    // Actualizar UI
    document.querySelectorAll('.theme-card').forEach(card => {
      card.classList.remove('active');
      const check = card.querySelector('.theme-check');
      if (check) check.remove();
    });
    
    const selectedCard = document.querySelector(`[data-theme="${themeKey}"]`);
    if (selectedCard) {
      selectedCard.classList.add('active');
      const checkMark = document.createElement('div');
      checkMark.className = 'theme-check';
      checkMark.textContent = '✓';
      selectedCard.appendChild(checkMark);
    }
    
    this.toast.show(`${this.themes[themeKey].emoji} Tema "${this.themes[themeKey].name}" aplicado`, 'success');
    
    // Cerrar panel
    const panel = document.getElementById('themeSelectorPanel');
    if (panel) panel.classList.add('hidden');
  }
  
  applyTheme(themeKey) {
    const theme = this.themes[themeKey];
    if (!theme) return;
    
    const root = document.documentElement;
    
    // Aplicar variables CSS
    root.style.setProperty('--theme-primary', theme.primary);
    root.style.setProperty('--theme-secondary', theme.secondary);
    root.style.setProperty('--theme-accent', theme.accent);
    root.style.setProperty('--theme-text', theme.text);
    root.style.setProperty('--theme-card', theme.card);
    
    // Agregar/quitar clase dark mode
    if (theme.isDark) {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
    
    // Actualizar gradiente del body
    const styleTag = document.getElementById('theme-override');
    if (styleTag) {
      styleTag.innerHTML = `
        body {
          background: linear-gradient(135deg, ${theme.primary} 0%, ${theme.secondary} 100%) !important;
          background-attachment: fixed !important;
          color: ${theme.text} !important;
          min-height: 100vh !important;
        }
        .card {
          background-color: ${theme.card} !important;
          ${theme.isDark ? 'border: 1px solid rgba(255,255,255,0.1) !important;' : ''}
        }
        ${theme.isDark ? `
        h1, h2, h3, h4, h5, h6, p, label, .form-label {
          color: ${theme.text} !important;
        }
        .list-group-item {
          background-color: #2d3748 !important;
          border-color: rgba(255,255,255,0.1) !important;
          color: ${theme.text} !important;
        }
        .list-group-item.completed {
          background-color: #1a202c !important;
          opacity: 0.7;
        }
        .form-control, .form-select {
          background-color: #2d3748 !important;
          border-color: rgba(255,255,255,0.2) !important;
          color: ${theme.text} !important;
        }
        .form-control::placeholder {
          color: #a0aec0 !important;
        }
        .stats-card {
          background-color: #2d3748 !important;
          color: ${theme.text} !important;
        }
        .footer-profesional {
          background: rgba(26, 32, 44, 0.95) !important;
          border-top-color: rgba(102, 126, 234, 0.3) !important;
        }
        .about-modal-content {
          background-color: #1a202c !important;
          color: ${theme.text} !important;
        }
        .empty-state {
          color: ${theme.text} !important;
        }
        ` : ''}
      `;
    }
  }

  previewTheme(themeKey) {
    // Vista previa temporal sin guardar
    this.applyTheme(themeKey);
  }
  
  cancelPreview() {
    // Volver al tema guardado
    this.applyTheme(this.currentTheme);
  }
  
  saveTheme() {
    localStorage.setItem('selectedTheme', this.currentTheme);
  }
  
  loadTheme() {
    return localStorage.getItem('selectedTheme') || 'default';
  }
  
  getThemeColors() {
    return this.themes[this.currentTheme];
  }
}
