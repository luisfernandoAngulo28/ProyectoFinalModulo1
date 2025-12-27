import Toast from './toast.js';
import Modal from './modal.js';
import UndoManager from './undoManager.js';
import FullscreenManager from './fullscreenManager.js';
import { DragDropManager } from './dragDrop.js';
import { AdvancedSearch } from './advancedSearch.js';
import { ThemeSelector } from './themeSelector.js';

export class UIEnhanced {
  constructor(taskManager) {
    this.taskManager = taskManager;
    this.editId = null;
    this.currentFilter = 'all';
    this.searchQuery = '';
    this.isCompactView = localStorage.getItem('compactView') === 'true';
    this.currentView = 'list';
    this.draggedElement = null;
    this.draggedIndex = null;

    // Elementos de la UI
    this.input = document.getElementById('taskInput');
    this.button = document.getElementById('addBtn');
    this.list = document.getElementById('taskList');
    this.filterSelect = document.getElementById('filterSelect');
    this.sortBtn = document.getElementById('sortBtn');
    this.statsDiv = document.getElementById('stats');
    this.searchInput = document.getElementById('searchInput');
    this.clearCompletedBtn = document.getElementById('clearCompletedBtn');
    this.progressBar = document.getElementById('progressBar');
    
    // Nuevos elementos
    this.prioritySelect = document.getElementById('prioritySelect');
    this.categorySelect = document.getElementById('categorySelect');
    this.dueDateInput = document.getElementById('dueDateInput');
    
    // Vista
    this.listView = document.getElementById('listView');
    
    // Componentes
    this.toast = new Toast();
    this.modal = new Modal();
    this.undoManager = new UndoManager(taskManager, this);
    this.fullscreenManager = new FullscreenManager();
    
    // Nuevos componentes
    this.dragDropManager = new DragDropManager(taskManager, this);
    this.advancedSearch = new AdvancedSearch(taskManager, this);
    this.themeSelector = new ThemeSelector(this.toast);
    
    // Exponer instancias globalmente para acceso desde HTML
    window.advancedSearch = this.advancedSearch;
    window.themeSelector = this.themeSelector;

    // Aplicar vista compacta si estaba guardada
    if (this.isCompactView) {
      document.body.classList.add('compact-view');
      const compactToggle = document.getElementById('compactToggle');
      if (compactToggle) {
        compactToggle.classList.add('active');
      }
    }

    // Sonidos
    this.sounds = {
      complete: this.createSound(800, 0.1),
      delete: this.createSound(400, 0.15),
      add: this.createSound(600, 0.1),
      celebration: this.createSound(1000, 0.2)
    };
    
    // Inicializar nuevos componentes
    this.dragDropManager.init();
    this.advancedSearch.init();
    this.themeSelector.init();

    this.setupEvents();
    this.render();
    
    // Event listener para editar tareas
    document.addEventListener('editTask', (e) => {
      const { taskId } = e.detail;
      this.editTask(taskId);
    });
  }
  setupEvents() {
    // Eventos básicos
    this.button.addEventListener('click', () => this.addOrSave());
    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.addOrSave();
      if (e.key === 'Escape') this.cancelEdit();
    });
    
    this.filterSelect.addEventListener('change', (e) => {
      this.currentFilter = e.target.value;
      this.render();
    });
    
    this.sortBtn.addEventListener('click', () => this.renderSorted());
    
    this.searchInput.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      this.render();
    });
    
    this.clearCompletedBtn.addEventListener('click', () => this.clearCompleted());
    // themeToggle.addEventListener ELIMINADO - botón no existe
    
    // Eventos UX
    const compactToggle = document.getElementById('compactToggle');
    const fullscreenToggle = document.getElementById('fullscreenToggle');
    
    if (compactToggle) {
      compactToggle.addEventListener('click', () => this.toggleCompactView());
    }
    
    if (fullscreenToggle) {
      fullscreenToggle.addEventListener('click', () => this.fullscreenManager.toggle());
    }
    
    // Modo de enfoque
    const focusModeBtn = document.getElementById('focusModeBtn');
    if (focusModeBtn) {
      focusModeBtn.addEventListener('click', () => this.toggleFocusMode());
    }
    
    // Botón scroll to top
    const scrollTopBtn = document.getElementById('scrollTopBtn');
    if (scrollTopBtn) {
      window.addEventListener('scroll', () => {
        if (window.pageYOffset > 300) {
          scrollTopBtn.classList.add('visible');
        } else {
          scrollTopBtn.classList.remove('visible');
        }
      });
      
      scrollTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
    
    // Botón "Acerca de"
    const aboutBtn = document.getElementById('aboutBtn');
    const aboutModal = document.getElementById('aboutModal');
    const closeAboutBtn = document.getElementById('closeAboutBtn');
    
    if (aboutBtn && aboutModal) {
      // Abrir modal
      aboutBtn.addEventListener('click', () => {
        aboutModal.style.display = 'flex';
      });
      
      // Cerrar con botón X
      closeAboutBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        aboutModal.style.display = 'none';
      });
      
      // Cerrar al hacer click en el backdrop (fondo)
      aboutModal.addEventListener('click', (e) => {
        if (e.target === aboutModal) {
          aboutModal.style.display = 'none';
        }
      });
      
      // Evitar que clicks dentro del contenido cierren el modal
      const modalContent = aboutModal.querySelector('.about-modal-content');
      modalContent?.addEventListener('click', (e) => {
        e.stopPropagation();
      });
    }
  }

  render(tasks = null) {
    this.list.innerHTML = '';
    let tasksToRender = tasks || this.taskManager.getFiltered(this.currentFilter);
    
    if (this.searchQuery) {
      const lowerQuery = this.searchQuery.toLowerCase();
      tasksToRender = tasksToRender.filter(t => 
        t.text.toLowerCase().includes(lowerQuery)
      );
    }

    if (tasksToRender.length === 0) {
      this.list.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📝</div>
          <div class="empty-state-text">
            ${this.searchQuery ? 'No se encontraron tareas' : 'No hay tareas. ¡Agrega una para comenzar!'}
          </div>
        </div>
      `;
      this.updateStats();
      this.updateActivityLog();
      return;
    }

    tasksToRender.forEach((task, index) => {
      const li = this.createTaskElement(task, index);
      this.list.appendChild(li);
    });

    this.updateStats();
    this.updateActivityLog();
    
    // Reinicializar drag & drop después de renderizar
    setTimeout(() => {
      if (this.currentView === 'list') {
        this.dragDropManager.makeTasksDraggable();
      }
    }, 50);
  }

  createTaskElement(task, index) {
    const li = document.createElement('li');
    li.className = 'list-group-item d-flex justify-content-between align-items-center';
    li.draggable = true;
    li.dataset.taskId = task.id;
    li.dataset.index = index;
    
    // Clases de prioridad y completado
    if (task.completed) {
      li.classList.add('list-group-item-success');
    }
    li.classList.add(`priority-${task.priority}`);

    const relativeTime = this.getRelativeTime(task.createdAt);
    const dueDateHTML = this.getDueDateHTML(task);
    const subtasksHTML = this.getSubtasksHTML(task);
    
    li.innerHTML = `
      <div class="flex-grow-1">
        <div class="d-flex align-items-center mb-1">
          <span class="drag-handle">☰</span>
          <span class="favorite-star ${task.favorite ? '' : 'inactive'}" data-task-id="${task.id}">
            ${task.favorite ? '⭐' : '☆'}
          </span>
          <span class="priority-badge">${this.getPriorityEmoji(task.priority)}</span>
          <span class="category-badge category-${task.category}">${task.category}</span>
          ${dueDateHTML}
        </div>
        <span class="task-text ${task.completed ? 'completed' : ''}" data-task-id="${task.id}">
          ${this.highlightSearch(task.text)}
        </span>
        <br>
        <small class="task-date">Creada: ${relativeTime}</small>
        ${subtasksHTML}
      </div>
      <div class="task-actions">
        <button class="btn ${task.completed ? 'btn-secondary' : 'btn-success'} btn-sm btn-check-complete" data-tooltip="${task.completed ? 'Desmarcar' : 'Completar'}">✓</button>
        <button class="btn btn-info btn-sm btn-duplicate" data-tooltip="Duplicar">🔁</button>
        <button class="btn btn-warning btn-sm" data-tooltip="Editar">✏️</button>
        <button class="btn btn-danger btn-sm" data-tooltip="Eliminar">🗑️</button>
      </div>
    `;

    // Eventos
    li.querySelector('.btn-check-complete').onclick = () => this.toggleComplete(task.id);
    li.querySelector('.btn-duplicate').onclick = () => this.duplicateTask(task.id);
    li.querySelector('.btn-warning').onclick = () => this.startEdit(task.id);
    li.querySelector('.btn-danger').onclick = () => this.deleteTask(task.id);
    li.querySelector('.favorite-star').onclick = () => this.toggleFavorite(task.id);
    
    const taskTextSpan = li.querySelector('.task-text');
    taskTextSpan.addEventListener('dblclick', () => this.startInlineEdit(task.id, taskTextSpan));
    
    // Drag & Drop
    li.addEventListener('dragstart', (e) => this.handleDragStart(e, index));
    li.addEventListener('dragover', (e) => this.handleDragOver(e));
    li.addEventListener('drop', (e) => this.handleDrop(e, index));
    li.addEventListener('dragend', () => this.handleDragEnd());

    // Eventos de subtareas
    const addSubtaskBtn = li.querySelector('.add-subtask-btn');
    if (addSubtaskBtn) {
      addSubtaskBtn.onclick = () => this.showSubtaskInput(task.id);
    }

    return li;
  }

  getPriorityEmoji(priority) {
    const emojis = { alta: '🔴', media: '🟡', baja: '🟢' };
    return emojis[priority] || '⚪';
  }

  getDueDateHTML(task) {
    if (!task.dueDate) return '';
    
    const dueDate = new Date(task.dueDate);
    const today = new Date();
    const diffDays = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
    
    let className = '';
    let icon = '📅';
    
    if (diffDays < 0 && !task.completed) {
      className = 'due-overdue';
      icon = '⚠️';
    } else if (diffDays <= 3 && !task.completed) {
      className = 'due-soon';
      icon = '⏰';
    }
    
    const dateStr = dueDate.toLocaleDateString('es-ES', { month: 'short', day: 'numeric' });
    return `<span class="due-date ${className}">${icon} ${dateStr}</span>`;
  }

  getSubtasksHTML(task) {
    if (!task.subtasks || task.subtasks.length === 0) {
      return `
        <div class="subtasks-container mt-2">
          <button class="btn btn-sm btn-outline-secondary add-subtask-btn">+ Agregar subtarea</button>
        </div>
      `;
    }
    
    const completed = task.subtasks.filter(st => st.completed).length;
    const total = task.subtasks.length;
    
    let html = `
      <div class="subtasks-container mt-2">
        <small><strong>Subtareas (${completed}/${total}):</strong></small>
    `;
    
    task.subtasks.forEach(subtask => {
      html += `
        <div class="subtask-item">
          <input type="checkbox" class="subtask-checkbox" data-task-id="${task.id}" data-subtask-id="${subtask.id}" ${subtask.completed ? 'checked' : ''}>
          <span class="subtask-text ${subtask.completed ? 'completed' : ''}">${subtask.text}</span>
          <button class="subtask-delete" data-task-id="${task.id}" data-subtask-id="${subtask.id}">×</button>
        </div>
      `;
    });
    
    html += `
        <button class="btn btn-sm btn-outline-secondary add-subtask-btn" data-task-id="${task.id}">+ Agregar subtarea</button>
      </div>
    `;
    
    return html;
  }

  // Drag & Drop handlers
  handleDragStart(e, index) {
    this.draggedIndex = index;
    e.currentTarget.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
  }

  handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const target = e.currentTarget;
    if (!target.classList.contains('dragging')) {
      target.classList.add('drag-over');
    }
  }

  handleDrop(e, dropIndex) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    
    if (this.draggedIndex !== null && this.draggedIndex !== dropIndex) {
      this.taskManager.reorder(this.draggedIndex, dropIndex);
      this.render();
    }
  }

  handleDragEnd() {
    document.querySelectorAll('.list-group-item').forEach(item => {
      item.classList.remove('dragging', 'drag-over');
    });
    this.draggedIndex = null;
  }

  showSubtaskInput(taskId) {
    const subtaskText = prompt('Nueva subtarea:');
    if (subtaskText && subtaskText.trim()) {
      this.taskManager.addSubtask(taskId, subtaskText.trim());
      this.render();
    }
  }

  addOrSave() {
    const text = this.input.value.trim();
    if (!text) {
      this.toast.warning('Escribe algo primero');
      return;
    }

    const priority = this.prioritySelect?.value || 'media';
    const category = this.categorySelect?.value || 'personal';
    const dueDate = this.dueDateInput?.value || null;
    const recurrence = this.recurrenceSelect?.value || null;

    if (this.editId) {
      const oldTask = this.taskManager.getOne(this.editId);
      this.taskManager.update(this.editId, text);
      this.undoManager.record({
        type: 'update',
        taskId: this.editId,
        oldText: oldTask.text,
        newText: text
      });
      this.cancelEdit();
      this.toast.success('Actualizado');
    } else {
      const newTask = this.taskManager.add(text, priority, category, dueDate, recurrence);
      this.undoManager.record({
        type: 'add',
        taskId: newTask.id
      });
      this.input.value = '';
      this.playSound('add');
      this.toast.success('👍 Listo!');
      
      // Reset campos adicionales
      if (this.dueDateInput) this.dueDateInput.value = '';
    }

    this.render();
  }

  startEdit(id) {
    const task = this.taskManager.getOne(id);
    this.input.value = task.text;
    this.input.focus();
    this.editId = task.id;
    this.button.textContent = 'Guardar cambios';
    this.button.classList.remove('btn-primary');
    this.button.classList.add('btn-warning');
    
    // Cargar valores adicionales
    if (this.prioritySelect) this.prioritySelect.value = task.priority;
    if (this.categorySelect) this.categorySelect.value = task.category;
    if (this.dueDateInput && task.dueDate) this.dueDateInput.value = task.dueDate;
  }

  cancelEdit() {
    this.editId = null;
    this.input.value = '';
    this.button.textContent = 'Agregar Tarea';
    this.button.classList.remove('btn-warning');
    this.button.classList.add('btn-primary');
    
    // Reset campos
    if (this.prioritySelect) this.prioritySelect.value = 'media';
    if (this.categorySelect) this.categorySelect.value = 'personal';
    if (this.dueDateInput) this.dueDateInput.value = '';
  }

  async deleteTask(id) {
    const task = this.taskManager.getOne(id);
    
    const confirmed = await this.modal.deleteConfirm(
      task.text,
      '¿Estás seguro de eliminar esta tarea?'
    );
    
    if (confirmed) {
      const taskElement = event.target.closest('.list-group-item');
      if (taskElement) {
        taskElement.classList.add('removing');
        setTimeout(() => {
          this.undoManager.record({
            type: 'delete',
            task: {...task}
          });
          this.taskManager.remove(id);
          this.playSound('delete');
          this.toast.info('Tarea eliminada');
          this.render();
          if (this.currentView === 'charts') this.charts.render();
        }, 300);
      } else {
        this.undoManager.record({
          type: 'delete',
          task: {...task}
        });
        this.taskManager.remove(id);
        this.playSound('delete');
        this.toast.info('Tarea eliminada');
        this.render();
      }
    }
  }

  toggleComplete(id) {
    const oldCompleted = this.taskManager.getOne(id).completed;
    this.taskManager.toggleComplete(id);
    this.undoManager.record({
      type: 'complete',
      taskId: id,
      oldCompleted
    });
    this.playSound('complete');
    this.toast.success(oldCompleted ? 'Desmarcada' : '✓ Completada');
    
    // Agregar animación visual a la tarea
    const taskElement = document.querySelector(`[data-task-id="${id}"]`);
    if (taskElement && !oldCompleted) {
      taskElement.classList.add('task-completing');
      setTimeout(() => taskElement.classList.remove('task-completing'), 500);
    }
    
    this.render();
    
    const stats = this.taskManager.getStats();
    if (stats.total > 0 && stats.completed === stats.total) {
      this.launchConfetti();
      this.playSound('celebration');
      this.toast.success('🎉 Todo listo!', 3000);
    }
  }

  toggleFavorite(id) {
    const oldFavorite = this.taskManager.getOne(id).favorite;
    this.taskManager.toggleFavorite(id);
    this.undoManager.record({
      type: 'toggleFavorite',
      taskId: id,
      oldFavorite
    });
    this.render();
  }

  duplicateTask(id) {
    const newTask = this.taskManager.duplicate(id);
    if (newTask) {
      this.undoManager.record({
        type: 'add',
        taskId: newTask.id
      });
      this.playSound('add');
      this.toast.success('Duplicada');
      this.render();
      setTimeout(() => {
        const newTaskElement = document.querySelector(`[data-task-id="${newTask.id}"]`);
        if (newTaskElement) {
          newTaskElement.closest('.list-group-item').scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
    }
  }

  startInlineEdit(id, element) {
    const task = this.taskManager.getOne(id);
    const originalText = task.text;
    
    element.contentEditable = true;
    element.textContent = originalText;
    element.classList.add('editing');
    element.focus();
    
    const range = document.createRange();
    range.selectNodeContents(element);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    
    const saveEdit = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const newText = element.textContent.trim();
        if (newText && newText !== originalText) {
          this.taskManager.update(id, newText);
        }
        element.contentEditable = false;
        element.classList.remove('editing');
        this.render();
      } else if (e.key === 'Escape') {
        element.contentEditable = false;
        element.classList.remove('editing');
        this.render();
      }
    };
    
    element.addEventListener('keydown', saveEdit);
    element.addEventListener('blur', () => {
      const newText = element.textContent.trim();
      if (newText && newText !== originalText) {
        this.taskManager.update(id, newText);
      }
      element.contentEditable = false;
      element.classList.remove('editing');
      this.render();
    }, { once: true });
  }

  renderSorted() {
    const sorted = this.taskManager.getSorted();
    this.render(sorted);
  }

  async clearCompleted() {
    const completedCount = this.taskManager.getStats().completed;
    if (completedCount === 0) {
      this.toast.warning('No hay nada que eliminar');
      return;
    }
    
    const confirmed = await this.modal.confirm(
      'Eliminar tareas completadas',
      `¿Estás seguro de eliminar ${completedCount} tarea(s) completada(s)?`
    );
    
    if (confirmed) {
      const completedTasks = this.taskManager.getAll().filter(t => t.completed);
      this.undoManager.record({
        type: 'clearCompleted',
        tasks: completedTasks.map(t => ({...t}))
      });
      this.taskManager.clearCompleted();
      this.toast.success(`${completedCount} tarea(s) eliminada(s)`);
      this.render();
    }
  }

  updateStats() {
    const stats = this.taskManager.getAdvancedStats();
    this.statsDiv.innerHTML = `
      <div class="stat-item">
        <strong>Total:</strong> <span class="stat-number">${stats.total}</span>
      </div>
      <div class="stat-item">
        <strong>Completadas:</strong> <span class="stat-number text-success">${stats.completed}</span>
      </div>
      <div class="stat-item">
        <strong>Pendientes:</strong> <span class="stat-number text-warning">${stats.pending}</span>
      </div>
      <div class="stat-item">
        <strong>Favoritas:</strong> <span class="stat-number">⭐ ${stats.favorites}</span>
      </div>
      ${stats.overdue > 0 ? `
      <div class="stat-item">
        <strong>Vencidas:</strong> <span class="stat-number text-danger">${stats.overdue}</span>
      </div>
      ` : ''}
    `;
    
    // Actualizar barra de progreso lineal
    this.progressBar.style.width = `${stats.percentage}%`;
    this.progressBar.textContent = `${stats.percentage}% Completado`;
    this.progressBar.setAttribute('aria-valuenow', stats.percentage);
    
    // Actualizar barra de progreso circular
    const progressRing = document.getElementById('progressRing');
    const progressPercent = document.getElementById('progressPercent');
    
    if (progressRing && progressPercent) {
      const circumference = 2 * Math.PI * 52; // radio = 52
      const offset = circumference - (stats.percentage / 100) * circumference;
      progressRing.style.strokeDashoffset = offset;
      progressPercent.textContent = `${stats.percentage}%`;
    }
  }

  updateActivityLog() {
    if (!this.activityLogDiv) return;
    
    const log = this.taskManager.getActivityLog(10);
    if (log.length === 0) {
      this.activityLogDiv.innerHTML = '<p class="text-muted text-center">No hay actividad reciente</p>';
      return;
    }
    
    let html = '';
    log.forEach(activity => {
      html += `
        <div class="activity-item">
          <span class="action">${activity.action}</span>: ${activity.taskText}
          <br>
          <span class="timestamp">${activity.timestamp}</span>
        </div>
      `;
    });
    
    this.activityLogDiv.innerHTML = html;
  }

  // Funciones de exportar/importar removidas - ya no se usan

  toggleTheme() {
    // DESACTIVADO - no permitir cambio de tema
    return;
  }

  applyTheme() {
    // NO HACER NADA - mantener el HTML/CSS por defecto
    return;
  }

  launchConfetti() {
    if (typeof confetti !== 'undefined') {
      const duration = 3000;
      const end = Date.now() + duration;
      const colors = ['#0d6efd', '#198754', '#ffc107', '#dc3545', '#0dcaf0'];

      (function frame() {
        confetti({
          particleCount: 3,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: colors
        });
        confetti({
          particleCount: 3,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: colors
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      }());
    }
  }

  createSound(frequency, duration) {
    return () => {
      try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
      } catch (e) {
        // Silenciar errores de audio
      }
    };
  }

  playSound(soundName) {
    if (this.sounds[soundName]) {
      this.sounds[soundName]();
    }
  }

  getRelativeTime(dateString) {
    if (!dateString) return 'Sin fecha';
    
    try {
      const [datePart, timePart] = dateString.split(', ');
      const [day, month, year] = datePart.split('/');
      const [hours, minutes, seconds] = timePart.split(':');
      const date = new Date(year, month - 1, day, hours, minutes, seconds);
      
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      
      if (diffMins < 1) return 'justo ahora';
      if (diffMins < 60) return `hace ${diffMins} min${diffMins !== 1 ? 's' : ''}`;
      
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `hace ${diffHours} hora${diffHours !== 1 ? 's' : ''}`;
      
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays < 7) return `hace ${diffDays} día${diffDays !== 1 ? 's' : ''}`;
      
      return dateString;
    } catch (e) {
      return dateString;
    }
  }

  highlightSearch(text) {
    if (!this.searchQuery) return text;
    
    const regex = new RegExp(`(${this.searchQuery})`, 'gi');
    return text.replace(regex, '<span class="highlight">$1</span>');
  }

  toggleCompactView() {
    document.body.classList.toggle('compact-view');
    const isCompact = document.body.classList.contains('compact-view');
    const compactToggle = document.getElementById('compactToggle');
    
    if (compactToggle) {
      compactToggle.classList.toggle('active', isCompact);
      compactToggle.title = isCompact ? 'Vista normal' : 'Vista compacta';
    }
    
    localStorage.setItem('compactView', isCompact);
    this.toast.info(isCompact ? '📐 Vista compacta activada' : '📐 Vista normal activada');
  }

  toggleFocusMode() {
    document.body.classList.toggle('focus-mode');
    const isFocused = document.body.classList.contains('focus-mode');
    const focusBtn = document.getElementById('focusModeBtn');
    
    if (focusBtn) {
      focusBtn.textContent = isFocused ? '👁️' : '🎯';
      focusBtn.title = isFocused ? 'Salir de modo enfoque' : 'Modo enfoque';
    }
    
    this.playSound('add');
    this.toast.info(isFocused ? '🎯 Modo enfoque activado - Solo tareas' : '👁️ Modo normal activado');
  }
}

