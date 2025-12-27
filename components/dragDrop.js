// Sistema de Drag & Drop para Reordenar Tareas
export class DragDropManager {
  constructor(taskManager, ui) {
    this.taskManager = taskManager;
    this.ui = ui;
    this.draggedElement = null;
    this.draggedTaskId = null;
    this.customOrder = this.loadCustomOrder();
  }
  
  init() {
    this.attachDragListeners();
  }
  
  attachDragListeners() {
    const taskList = document.getElementById('taskList');
    if (!taskList) return;
    
    taskList.addEventListener('dragstart', (e) => this.handleDragStart(e));
    taskList.addEventListener('dragend', (e) => this.handleDragEnd(e));
    taskList.addEventListener('dragover', (e) => this.handleDragOver(e));
    taskList.addEventListener('drop', (e) => this.handleDrop(e));
    taskList.addEventListener('dragenter', (e) => this.handleDragEnter(e));
    taskList.addEventListener('dragleave', (e) => this.handleDragLeave(e));
    
    this.makeTasksDraggable();
  }
  
  makeTasksDraggable() {
    const taskItems = document.querySelectorAll('.task-item');
    taskItems.forEach(item => {
      item.setAttribute('draggable', 'true');
      item.style.cursor = 'move';
    });
  }
  
  handleDragStart(e) {
    const taskItem = e.target.closest('.task-item');
    if (!taskItem) return;
    
    this.draggedElement = taskItem;
    this.draggedTaskId = parseInt(taskItem.dataset.taskId);
    
    taskItem.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', taskItem.innerHTML);
    
    // Crear imagen fantasma personalizada
    const ghost = taskItem.cloneNode(true);
    ghost.style.opacity = '0.5';
    ghost.style.position = 'absolute';
    ghost.style.top = '-9999px';
    document.body.appendChild(ghost);
    e.dataTransfer.setDragImage(ghost, 0, 0);
    setTimeout(() => ghost.remove(), 0);
  }
  
  handleDragEnd(e) {
    const taskItem = e.target.closest('.task-item');
    if (taskItem) {
      taskItem.classList.remove('dragging');
    }
    
    // Limpiar todos los indicadores
    document.querySelectorAll('.drag-over').forEach(el => {
      el.classList.remove('drag-over');
    });
    
    this.draggedElement = null;
    this.draggedTaskId = null;
  }
  
  handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    const taskItem = e.target.closest('.task-item');
    if (taskItem && taskItem !== this.draggedElement) {
      const rect = taskItem.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      
      if (e.clientY < midY) {
        taskItem.classList.remove('drag-over-bottom');
        taskItem.classList.add('drag-over-top');
      } else {
        taskItem.classList.remove('drag-over-top');
        taskItem.classList.add('drag-over-bottom');
      }
    }
    
    return false;
  }
  
  handleDragEnter(e) {
    const taskItem = e.target.closest('.task-item');
    if (taskItem && taskItem !== this.draggedElement) {
      taskItem.classList.add('drag-over');
    }
  }
  
  handleDragLeave(e) {
    const taskItem = e.target.closest('.task-item');
    if (taskItem) {
      taskItem.classList.remove('drag-over', 'drag-over-top', 'drag-over-bottom');
    }
  }
  
  handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    
    const targetItem = e.target.closest('.task-item');
    if (!targetItem || !this.draggedElement || targetItem === this.draggedElement) {
      return;
    }
    
    const targetTaskId = parseInt(targetItem.dataset.taskId);
    const rect = targetItem.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    const insertBefore = e.clientY < midY;
    
    this.reorderTasks(this.draggedTaskId, targetTaskId, insertBefore);
    
    // Limpiar indicadores
    targetItem.classList.remove('drag-over', 'drag-over-top', 'drag-over-bottom');
    
    return false;
  }
  
  reorderTasks(draggedId, targetId, insertBefore) {
    const tasks = this.taskManager.tasks;
    const draggedIndex = tasks.findIndex(t => t.id === draggedId);
    const targetIndex = tasks.findIndex(t => t.id === targetId);
    
    if (draggedIndex === -1 || targetIndex === -1) return;
    
    // Remover tarea arrastrada
    const [draggedTask] = tasks.splice(draggedIndex, 1);
    
    // Insertar en nueva posición
    const newTargetIndex = tasks.findIndex(t => t.id === targetId);
    const insertIndex = insertBefore ? newTargetIndex : newTargetIndex + 1;
    tasks.splice(insertIndex, 0, draggedTask);
    
    // Guardar orden personalizado
    this.customOrder = tasks.map(t => t.id);
    this.saveCustomOrder();
    
    // Actualizar vista
    this.ui.render();
    this.makeTasksDraggable();
    
    // Feedback visual
    this.showReorderFeedback();
  }
  
  applySavedOrder() {
    if (this.customOrder.length === 0) return;
    
    const tasks = this.taskManager.tasks;
    const orderedTasks = [];
    
    // Primero agregar tareas en el orden guardado
    this.customOrder.forEach(id => {
      const task = tasks.find(t => t.id === id);
      if (task) orderedTasks.push(task);
    });
    
    // Luego agregar tareas nuevas que no están en el orden guardado
    tasks.forEach(task => {
      if (!this.customOrder.includes(task.id)) {
        orderedTasks.push(task);
      }
    });
    
    this.taskManager.tasks = orderedTasks;
  }
  
  saveCustomOrder() {
    localStorage.setItem('taskCustomOrder', JSON.stringify(this.customOrder));
  }
  
  loadCustomOrder() {
    try {
      return JSON.parse(localStorage.getItem('taskCustomOrder')) || [];
    } catch {
      return [];
    }
  }
  
  clearCustomOrder() {
    this.customOrder = [];
    localStorage.removeItem('taskCustomOrder');
  }
  
  showReorderFeedback() {
    const feedback = document.createElement('div');
    feedback.className = 'shortcut-feedback';
    feedback.innerHTML = '🔄 Orden actualizado';
    document.body.appendChild(feedback);
    
    setTimeout(() => feedback.classList.add('show'), 10);
    setTimeout(() => {
      feedback.classList.remove('show');
      setTimeout(() => feedback.remove(), 300);
    }, 1500);
  }
}
