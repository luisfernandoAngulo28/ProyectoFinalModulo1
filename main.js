import { TaskManager } from './components/taskManager.js';
import { UIEnhanced } from './components/uiEnhanced.js';

// Al cargar la página
window.onload = () => {
  // Crear una instancia del manager que maneja los datos
  const manager = new TaskManager();
  new UIEnhanced(manager);
  
  // Configurar eventos delegados para subtareas
  document.addEventListener('change', (e) => {
    if (e.target.classList.contains('subtask-checkbox')) {
      const taskId = parseInt(e.target.dataset.taskId);
      const subtaskId = parseInt(e.target.dataset.subtaskId);
      manager.toggleSubtask(taskId, subtaskId);
      // Re-renderizar
      window.location.reload(); // Temporal, mejor sería llamar a render()
    }
  });
  
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('subtask-delete')) {
      const taskId = parseInt(e.target.dataset.taskId);
      const subtaskId = parseInt(e.target.dataset.subtaskId);
      if (confirm('¿Eliminar subtarea?')) {
        manager.removeSubtask(taskId, subtaskId);
        window.location.reload(); // Temporal
      }
    }
  });
};
