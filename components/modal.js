// Sistema de Modal personalizado
class Modal {
  constructor() {
    this.overlay = null;
    this.currentModal = null;
    this.createOverlay();
  }

  createOverlay() {
    if (document.getElementById('modal-overlay')) return;
    
    this.overlay = document.createElement('div');
    this.overlay.id = 'modal-overlay';
    this.overlay.className = 'modal-overlay';
    document.body.appendChild(this.overlay);
    
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) {
        this.close();
      }
    });
  }

  show(options) {
    const {
      title = 'Confirmación',
      message = '',
      confirmText = 'Confirmar',
      cancelText = 'Cancelar',
      type = 'confirm', // confirm, alert, custom
      onConfirm = () => {},
      onCancel = () => {},
      icon = ''
    } = options;

    // Cerrar modal anterior si existe
    if (this.currentModal) {
      this.currentModal.remove();
    }

    // Crear modal
    const modal = document.createElement('div');
    modal.className = 'modal-content modal-animate';
    
    const iconHTML = icon ? `<div class="modal-icon">${icon}</div>` : '';
    
    modal.innerHTML = `
      <div class="modal-header">
        <h3 class="modal-title">${title}</h3>
        <button class="modal-close" aria-label="Cerrar">×</button>
      </div>
      <div class="modal-body">
        ${iconHTML}
        <p class="modal-message">${message}</p>
      </div>
      <div class="modal-footer">
        ${type !== 'alert' ? `<button class="btn btn-secondary modal-cancel">${cancelText}</button>` : ''}
        <button class="btn btn-primary modal-confirm">${confirmText}</button>
      </div>
    `;

    this.currentModal = modal;
    this.overlay.appendChild(modal);
    this.overlay.classList.add('active');
    
    // Enfocar en el modal
    setTimeout(() => modal.querySelector('.modal-confirm').focus(), 100);

    // Eventos
    modal.querySelector('.modal-close').onclick = () => {
      this.close();
      onCancel();
    };

    modal.querySelector('.modal-confirm').onclick = () => {
      this.close();
      onConfirm();
    };

    const cancelBtn = modal.querySelector('.modal-cancel');
    if (cancelBtn) {
      cancelBtn.onclick = () => {
        this.close();
        onCancel();
      };
    }

    // ESC para cerrar
    const escHandler = (e) => {
      if (e.key === 'Escape') {
        this.close();
        onCancel();
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);

    return new Promise((resolve) => {
      modal.querySelector('.modal-confirm').onclick = () => {
        this.close();
        resolve(true);
        onConfirm();
      };

      const cancelAction = () => {
        this.close();
        resolve(false);
        onCancel();
      };

      modal.querySelector('.modal-close').onclick = cancelAction;
      if (cancelBtn) {
        cancelBtn.onclick = cancelAction;
      }
    });
  }

  close() {
    this.overlay.classList.remove('active');
    if (this.currentModal) {
      this.currentModal.classList.add('modal-close-anim');
      setTimeout(() => {
        if (this.currentModal) {
          this.currentModal.remove();
          this.currentModal = null;
        }
      }, 200);
    }
  }

  // Métodos de utilidad
  confirm(message, title = '¿Estás seguro?') {
    return this.show({
      title,
      message,
      confirmText: 'Confirmar',
      cancelText: 'Cancelar',
      icon: '⚠️',
      type: 'confirm'
    });
  }

  alert(message, title = 'Información') {
    return this.show({
      title,
      message,
      confirmText: 'Aceptar',
      type: 'alert',
      icon: 'ℹ️'
    });
  }

  deleteConfirm(itemName) {
    return this.show({
      title: 'Confirmar eliminación',
      message: `¿Estás seguro de eliminar "${itemName}"? Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      icon: '🗑️',
      type: 'confirm'
    });
  }
}

export default Modal;
