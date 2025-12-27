// Clase que se encarga de manejar los datos de las tareas
//const sTasks = 'tasks'
export class TaskManager {
  // Constructor inicializa las tareas y carga las tareas guardadas
  constructor() {
    this.tasks = []; //Array que fuarda las taeas en memoria
    this.activityLog = []; // Historial de actividades
    this.load(); // Carga las tareas
    this.loadActivityLog();
  }

  // Cargas lar tareas guardadas del localStorage
  load() {
    const saved = localStorage.getItem('tasks');
    this.tasks = saved ? JSON.parse(saved) : [];
    // Migrar tareas antiguas sin nuevas propiedades
    this.tasks = this.tasks.map(task => ({
      ...task,
      priority: task.priority || 'media',
      category: task.category || 'personal',
      favorite: task.favorite || false,
      dueDate: task.dueDate || null,
      recurrence: task.recurrence || null,
      subtasks: task.subtasks || [],
      order: task.order ?? this.tasks.indexOf(task)
    }));
  }

  // Cargar historial de actividad
  loadActivityLog() {
    const saved = localStorage.getItem('activityLog');
    this.activityLog = saved ? JSON.parse(saved) : [];
  }

  // Guardar las tareas actuales en localStorage
  save() {
    const tasks = JSON.stringify(this.tasks);
    localStorage.setItem('tasks', tasks);
  }

  // Guardar historial de actividad
  saveActivityLog() {
    localStorage.setItem('activityLog', JSON.stringify(this.activityLog.slice(-100))); // Solo últimas 100
  }

  // Registrar actividad
  logActivity(action, taskText) {
    this.activityLog.push({
      id: Date.now(),
      action,
      taskText,
      timestamp: new Date().toLocaleString('es-ES')
    });
    this.saveActivityLog();
  }

  // Agregar una nueva tarea
  add(text, priority = 'media', category = 'personal', dueDate = null, recurrence = null) {
    const newTask = {
      id: Date.now(),
      text,
      completed: false,
      createdAt: new Date().toLocaleString('es-ES'),
      priority,
      category,
      favorite: false,
      dueDate,
      recurrence,
      subtasks: [],
      order: this.tasks.length
    };
    this.tasks.push(newTask);
    this.logActivity('Creada', text);
    this.save();
    return newTask;
  }

  // Actualizar una tarea
  update(id, text) {
    const task = this.tasks.find((t) => t.id === id); // Buscar tarea
    if (task) {
      task.text = text;
      this.logActivity('Actualizada', text);
      this.save();
    }
  }

  // Eliminar tarea
  remove(id) {
    const task = this.tasks.find((t) => t.id === id);
    if (task) {
      this.logActivity('Eliminada', task.text);
    }
    this.tasks = this.tasks.filter((t) => t.id !== id);
    this.save();
  }

  getAll() {
    return this.tasks;
  }

  getOne(id) {
    return this.tasks.find((t) => t.id === id); // Buscar tarea
  }

  // Alternar estado de completado
  toggleComplete(id) {
    const task = this.tasks.find((t) => t.id === id);
    if (task) {
      task.completed = !task.completed;
      this.logActivity(task.completed ? 'Completada' : 'Pendiente', task.text);
      this.save();
    }
  }

  // Obtener tareas filtradas
  getFiltered(filter) {
    if (filter === 'completed') {
      return this.tasks.filter(t => t.completed);
    }
    if (filter === 'pending') {
      return this.tasks.filter(t => !t.completed);
    }
    if (filter === 'favorite') {
      return this.tasks.filter(t => t.favorite);
    }
    if (filter === 'overdue') {
      const now = new Date();
      return this.tasks.filter(t => t.dueDate && new Date(t.dueDate) < now && !t.completed);
    }
    // Filtrar por categoría
    if (['trabajo', 'personal', 'estudio', 'urgente'].includes(filter)) {
      return this.tasks.filter(t => t.category === filter);
    }
    return this.tasks.sort((a, b) => a.order - b.order); // 'all' ordenado
  }

  // Obtener tareas ordenadas alfabéticamente
  getSorted() {
    return [...this.tasks].sort((a, b) => a.text.localeCompare(b.text));
  }

  // Obtener estadísticas
  getStats() {
    const total = this.tasks.length;
    const completed = this.tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, percentage };
  }

  // Eliminar todas las tareas completadas
  clearCompleted() {
    this.tasks = this.tasks.filter(t => !t.completed);
    this.save();
  }

  // Buscar tareas por texto
  searchTasks(query) {
    if (!query) return this.tasks;
    const lowerQuery = query.toLowerCase();
    return this.tasks.filter(t => t.text.toLowerCase().includes(lowerQuery));
  }

  // Duplicar una tarea
  duplicate(id) {
    const task = this.tasks.find((t) => t.id === id);
    if (task) {
      const newTask = {
        ...task,
        id: Date.now(),
        text: task.text + ' (copia)',
        completed: false,
        createdAt: new Date().toLocaleString('es-ES'),
        subtasks: [...task.subtasks],
        order: this.tasks.length
      };
      this.tasks.push(newTask);
      this.logActivity('Duplicada', newTask.text);
      this.save();
      return newTask;
    }
  }

  // Toggle favorito
  toggleFavorite(id) {
    const task = this.tasks.find((t) => t.id === id);
    if (task) {
      task.favorite = !task.favorite;
      this.save();
    }
  }

  // Establecer prioridad
  setPriority(id, priority) {
    const task = this.tasks.find((t) => t.id === id);
    if (task) {
      task.priority = priority;
      this.save();
    }
  }

  // Establecer categoría
  setCategory(id, category) {
    const task = this.tasks.find((t) => t.id === id);
    if (task) {
      task.category = category;
      this.save();
    }
  }

  // Establecer fecha de vencimiento
  setDueDate(id, dueDate) {
    const task = this.tasks.find((t) => t.id === id);
    if (task) {
      task.dueDate = dueDate;
      this.save();
    }
  }

  // Establecer recurrencia
  setRecurrence(id, recurrence) {
    const task = this.tasks.find((t) => t.id === id);
    if (task) {
      task.recurrence = recurrence;
      this.save();
    }
  }

  // Agregar subtarea
  addSubtask(taskId, subtaskText) {
    const task = this.tasks.find((t) => t.id === taskId);
    if (task) {
      task.subtasks.push({
        id: Date.now(),
        text: subtaskText,
        completed: false
      });
      this.save();
    }
  }

  // Toggle subtarea completada
  toggleSubtask(taskId, subtaskId) {
    const task = this.tasks.find((t) => t.id === taskId);
    if (task) {
      const subtask = task.subtasks.find(st => st.id === subtaskId);
      if (subtask) {
        subtask.completed = !subtask.completed;
        this.save();
      }
    }
  }

  // Eliminar subtarea
  removeSubtask(taskId, subtaskId) {
    const task = this.tasks.find((t) => t.id === taskId);
    if (task) {
      task.subtasks = task.subtasks.filter(st => st.id !== subtaskId);
      this.save();
    }
  }

  // Reordenar tareas (para drag & drop)
  reorder(fromIndex, toIndex) {
    const tasks = this.getFiltered('all');
    const [movedTask] = tasks.splice(fromIndex, 1);
    tasks.splice(toIndex, 0, movedTask);
    tasks.forEach((task, index) => {
      task.order = index;
    });
    this.save();
  }

  // Obtener tareas por fecha
  getTasksByDate(date) {
    const targetDate = new Date(date).toDateString();
    return this.tasks.filter(t => {
      if (t.dueDate) {
        return new Date(t.dueDate).toDateString() === targetDate;
      }
      return false;
    });
  }

  // Funciones exportData, importData y getActivityLog removidas - ya no se usan

  // Estadísticas avanzadas
  getAdvancedStats() {
    const total = this.tasks.length;
    const completed = this.tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    // Por prioridad
    const byPriority = {
      alta: this.tasks.filter(t => t.priority === 'alta').length,
      media: this.tasks.filter(t => t.priority === 'media').length,
      baja: this.tasks.filter(t => t.priority === 'baja').length
    };
    
    // Por categoría
    const byCategory = {
      trabajo: this.tasks.filter(t => t.category === 'trabajo').length,
      personal: this.tasks.filter(t => t.category === 'personal').length,
      estudio: this.tasks.filter(t => t.category === 'estudio').length,
      urgente: this.tasks.filter(t => t.category === 'urgente').length
    };
    
    // Favoritas
    const favorites = this.tasks.filter(t => t.favorite).length;
    
    // Con fecha de vencimiento
    const withDueDate = this.tasks.filter(t => t.dueDate).length;
    
    // Vencidas
    const now = new Date();
    const overdue = this.tasks.filter(t => t.dueDate && new Date(t.dueDate) < now && !t.completed).length;
    
    return {
      total,
      completed,
      pending,
      percentage,
      byPriority,
      byCategory,
      favorites,
      withDueDate,
      overdue
    };
  }
}
