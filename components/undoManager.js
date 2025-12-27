// Sistema de Undo/Redo
class UndoManager {
  constructor(taskManager, renderCallback) {
    this.taskManager = taskManager;
    this.renderCallback = renderCallback;
    this.undoStack = [];
    this.redoStack = [];
    this.maxStackSize = 50;
    
    this.setupKeyboardShortcuts();
  }

  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ctrl+Z o Cmd+Z para deshacer
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        this.undo();
      }
      // Ctrl+Shift+Z o Cmd+Shift+Z para rehacer
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && e.shiftKey) {
        e.preventDefault();
        this.redo();
      }
      // Ctrl+Y o Cmd+Y para rehacer (alternativo)
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        this.redo();
      }
    });
  }

  // Guardar acción para poder deshacerla
  record(action) {
    this.undoStack.push(action);
    
    // Limpiar redo stack cuando se hace una nueva acción
    this.redoStack = [];
    
    // Limitar tamaño del stack
    if (this.undoStack.length > this.maxStackSize) {
      this.undoStack.shift();
    }
  }

  undo() {
    if (this.undoStack.length === 0) {
      return null;
    }

    const action = this.undoStack.pop();
    this.redoStack.push(action);

    // Ejecutar la reversión
    this.executeReverse(action);
    
    // Actualizar UI
    if (this.renderCallback) {
      this.renderCallback();
    }
    
    return action;
  }

  redo() {
    if (this.redoStack.length === 0) {
      return null;
    }

    const action = this.redoStack.pop();
    this.undoStack.push(action);

    // Ejecutar la acción original
    this.executeAction(action);
    
    // Actualizar UI
    if (this.renderCallback) {
      this.renderCallback();
    }
    
    return action;
  }

  executeReverse(action) {
    switch (action.type) {
      case 'add':
        this.taskManager.remove(action.taskId);
        break;
        
      case 'delete':
        // Restaurar tarea eliminada
        this.taskManager.tasks.push(action.task);
        this.taskManager.save();
        break;
        
      case 'update':
        const task = this.taskManager.getOne(action.taskId);
        if (task) {
          task.text = action.oldText;
          this.taskManager.save();
        }
        break;
        
      case 'complete':
        // Restaurar estado anterior
        const taskComplete = this.taskManager.getOne(action.taskId);
        if (taskComplete && taskComplete.completed !== action.oldCompleted) {
          this.taskManager.toggleComplete(action.taskId);
        }
        break;
        
      case 'setPriority':
        this.taskManager.setPriority(action.taskId, action.oldPriority);
        break;
        
      case 'setCategory':
        this.taskManager.setCategory(action.taskId, action.oldCategory);
        break;
        
      case 'toggleFavorite':
        // Restaurar estado anterior
        const taskFav = this.taskManager.getOne(action.taskId);
        if (taskFav && taskFav.favorite !== action.oldFavorite) {
          this.taskManager.toggleFavorite(action.taskId);
        }
        break;
        
      case 'clearCompleted':
        // Restaurar tareas eliminadas
        if (action.tasks) {
          action.tasks.forEach(task => {
            this.taskManager.tasks.push(task);
          });
          this.taskManager.save();
        }
        break;
    }
  }

  executeAction(action) {
    switch (action.type) {
      case 'add':
        // No hacer nada, la tarea ya está agregada
        break;
        
      case 'delete':
        this.taskManager.remove(action.taskId);
        break;
        
      case 'update':
        const task = this.taskManager.getOne(action.taskId);
        if (task) {
          task.text = action.newText;
          this.taskManager.save();
        }
        break;
        
      case 'complete':
        // Restaurar estado nuevo
        const taskComplete = this.taskManager.getOne(action.taskId);
        if (taskComplete && taskComplete.completed === action.oldCompleted) {
          this.taskManager.toggleComplete(action.taskId);
        }
        break;
        
      case 'setPriority':
        this.taskManager.setPriority(action.taskId, action.newPriority);
        break;
        
      case 'setCategory':
        this.taskManager.setCategory(action.taskId, action.newCategory);
        break;
        
      case 'toggleFavorite':
        // Restaurar estado nuevo
        const taskFav = this.taskManager.getOne(action.taskId);
        if (taskFav && taskFav.favorite === action.oldFavorite) {
          this.taskManager.toggleFavorite(action.taskId);
        }
        break;
        
      case 'clearCompleted':
        // Eliminar tareas de nuevo
        if (action.tasks) {
          action.tasks.forEach(task => {
            this.taskManager.remove(task.id);
          });
        }
        break;
    }
  }

  clear() {
    this.undoStack = [];
    this.redoStack = [];
  }

  canUndo() {
    return this.undoStack.length > 0;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }

  getUndoCount() {
    return this.undoStack.length;
  }

  getRedoCount() {
    return this.redoStack.length;
  }
}

export default UndoManager;
