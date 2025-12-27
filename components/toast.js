// Sistema de notificaciones Toast
class Toast {
  constructor() {
    this.container = null;
    this.createContainer();
  }

  createContainer() {
    // Verificar si ya existe
    const existing = document.getElementById('toast-container');
    if (existing) {
      this.container = existing;
      return;
    }
    
    // Verificar que document.body exista
    if (!document.body) {
      console.warn('Toast: document.body no está listo');
      return;
    }
    
    this.container = document.createElement('div');
    this.container.id = 'toast-container';
    this.container.className = 'toast-container';
    document.body.appendChild(this.container);
  }

  show(message, type = 'info', duration = 3000, retries = 0) {
    // Asegurar que el contenedor existe
    if (!this.container && document.body) {
      this.createContainer();
    }
    
    // Si aún no existe (DOM no listo), reintenta hasta 3 veces
    if (!this.container || !document.body) {
      if (retries < 3) {
        setTimeout(() => this.show(message, type, duration, retries + 1), 200);
      } else {
        console.error('Toast: No se pudo crear contenedor después de 3 intentos');
      }
      return;
    }
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ'
    };
    
    const icon = icons[type] || icons.info;
    
    toast.innerHTML = `
      <span class="toast-icon">${icon}</span>
      <span class="toast-message">${message}</span>
      <button class="toast-close">×</button>
    `;
    
    this.container.appendChild(toast);
    
    // Animación de entrada
    setTimeout(() => toast.classList.add('toast-show'), 10);
    
    // Cerrar al hacer click
    toast.querySelector('.toast-close').onclick = () => this.remove(toast);
    
    // Auto-cerrar
    if (duration > 0) {
      setTimeout(() => this.remove(toast), duration);
    }
    
    return toast;
  }

  remove(toast) {
    toast.classList.remove('toast-show');
    toast.classList.add('toast-hide');
    setTimeout(() => toast.remove(), 300);
  }

  success(message, duration = 3000) {
    return this.show(message, 'success', duration);
  }

  error(message, duration = 4000) {
    return this.show(message, 'error', duration);
  }

  warning(message, duration = 3500) {
    return this.show(message, 'warning', duration);
  }

  info(message, duration = 3000) {
    return this.show(message, 'info', duration);
  }
}

export default Toast;
