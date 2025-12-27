// Búsqueda Avanzada con Highlights
export class AdvancedSearch {
  constructor(taskManager, ui) {
    this.taskManager = taskManager;
    this.ui = ui;
    this.searchTerm = '';
    this.searchResults = [];
  }
  
  init() {
    this.attachSearchListener();
  }
  
  attachSearchListener() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      // Búsqueda en tiempo real
      searchInput.addEventListener('input', (e) => {
        this.searchTerm = e.target.value.trim();
        this.performSearch();
      });
      
      // Limpiar al presionar Escape
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          this.clearSearch();
        }
      });
    }
  }
  
  performSearch() {
    if (!this.searchTerm) {
      this.clearSearch();
      return;
    }
    
    const term = this.searchTerm.toLowerCase();
    this.searchResults = [];
    
    this.taskManager.tasks.forEach(task => {
      const matches = {
        taskId: task.id,
        task: task,
        locations: []
      };
      
      // Buscar en texto principal
      if (task.text.toLowerCase().includes(term)) {
        matches.locations.push({ field: 'text', text: task.text });
      }
      
      // Buscar en descripción
      if (task.description && task.description.toLowerCase().includes(term)) {
        matches.locations.push({ field: 'description', text: task.description });
      }
      
      // Buscar en subtareas
      if (task.subtasks && task.subtasks.length > 0) {
        task.subtasks.forEach((subtask, index) => {
          if (subtask.text.toLowerCase().includes(term)) {
            matches.locations.push({ 
              field: 'subtask', 
              text: subtask.text,
              index: index 
            });
          }
        });
      }
      
      // Buscar en categoría
      if (task.category && task.category.toLowerCase().includes(term)) {
        matches.locations.push({ field: 'category', text: task.category });
      }
      
      if (matches.locations.length > 0) {
        this.searchResults.push(matches);
      }
    });
    
    this.highlightResults();
    this.showSearchStats();
  }
  
  highlightResults() {
    // Remover highlights previos
    document.querySelectorAll('.search-highlight').forEach(el => {
      const text = el.textContent;
      el.replaceWith(text);
    });
    
    if (!this.searchTerm) return;
    
    // Aplicar nuevos highlights
    this.searchResults.forEach(result => {
      const taskElement = document.querySelector(`[data-task-id="${result.taskId}"]`);
      if (!taskElement) return;
      
      taskElement.classList.add('has-search-match');
      
      // Highlight en diferentes campos
      result.locations.forEach(location => {
        this.highlightText(taskElement, location.text, this.searchTerm);
      });
    });
    
    // Ocultar tareas sin coincidencias
    document.querySelectorAll('.task-item').forEach(item => {
      const taskId = parseInt(item.dataset.taskId);
      const hasMatch = this.searchResults.some(r => r.taskId === taskId);
      
      if (this.searchTerm && !hasMatch) {
        item.style.display = 'none';
      } else {
        item.style.display = '';
      }
    });
  }
  
  highlightText(container, text, term) {
    const regex = new RegExp(`(${this.escapeRegex(term)})`, 'gi');
    
    // Buscar en todos los text nodes
    const walker = document.createTreeWalker(
      container,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );
    
    const nodesToReplace = [];
    let node;
    
    while (node = walker.nextNode()) {
      if (node.nodeValue.toLowerCase().includes(term.toLowerCase())) {
        nodesToReplace.push(node);
      }
    }
    
    nodesToReplace.forEach(node => {
      const parent = node.parentNode;
      if (parent.classList.contains('search-highlight')) return; // Ya está resaltado
      
      const fragment = document.createDocumentFragment();
      const parts = node.nodeValue.split(regex);
      
      parts.forEach(part => {
        if (part.toLowerCase() === term.toLowerCase()) {
          const mark = document.createElement('mark');
          mark.className = 'search-highlight';
          mark.textContent = part;
          fragment.appendChild(mark);
        } else {
          fragment.appendChild(document.createTextNode(part));
        }
      });
      
      parent.replaceChild(fragment, node);
    });
  }
  
  escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  
  clearSearch() {
    this.searchTerm = '';
    this.searchResults = [];
    
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.value = '';
    }
    
    // Remover highlights
    document.querySelectorAll('.search-highlight').forEach(el => {
      const text = el.textContent;
      el.outerHTML = text;
    });
    
    // Mostrar todas las tareas
    document.querySelectorAll('.task-item').forEach(item => {
      item.style.display = '';
      item.classList.remove('has-search-match');
    });
    
    // Ocultar stats
    const statsEl = document.getElementById('searchStats');
    if (statsEl) {
      statsEl.remove();
    }
  }
  
  showSearchStats() {
    let statsEl = document.getElementById('searchStats');
    
    if (!statsEl) {
      statsEl = document.createElement('div');
      statsEl.id = 'searchStats';
      statsEl.className = 'search-stats';
      
      const searchInput = document.getElementById('searchInput');
      if (searchInput) {
        searchInput.parentNode.insertBefore(statsEl, searchInput.nextSibling);
      }
    }
    
    if (this.searchTerm) {
      const totalMatches = this.searchResults.length;
      const totalLocations = this.searchResults.reduce((sum, r) => sum + r.locations.length, 0);
      
      statsEl.innerHTML = `
        <span class="search-stats-badge">
          🔍 ${totalMatches} tarea${totalMatches !== 1 ? 's' : ''} encontrada${totalMatches !== 1 ? 's' : ''}
          ${totalLocations > totalMatches ? `(${totalLocations} coincidencias)` : ''}
        </span>
        <button class="search-clear-btn" onclick="window.advancedSearch.clearSearch()">✕</button>
      `;
      statsEl.style.display = 'flex';
    } else {
      statsEl.style.display = 'none';
    }
  }
  
  navigateResults(direction) {
    if (this.searchResults.length === 0) return;
    
    const currentIndex = this.currentResultIndex || 0;
    const newIndex = direction === 'next' 
      ? (currentIndex + 1) % this.searchResults.length
      : (currentIndex - 1 + this.searchResults.length) % this.searchResults.length;
    
    this.currentResultIndex = newIndex;
    
    // Scroll a la tarea
    const result = this.searchResults[newIndex];
    const taskElement = document.querySelector(`[data-task-id="${result.taskId}"]`);
    
    if (taskElement) {
      taskElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      
      // Pulso visual
      taskElement.classList.add('search-pulse');
      setTimeout(() => taskElement.classList.remove('search-pulse'), 1000);
    }
  }
}
