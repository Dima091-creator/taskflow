// Класс для управления задачами
class TaskManager {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        this.currentFilter = 'all';
        this.currentSort = 'newest';
        this.searchQuery = '';
        this.init();
    }

    init() {
        this.loadTasks();
        this.setupEventListeners();
        this.updateStats();
        this.showNotification('TaskFlow загружен! Начните добавлять задачи.', 'success');
    }

    // Загрузка задач из localStorage
    loadTasks() {
        this.renderTasks();
    }

    // Сохранение задач в localStorage
    saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
        this.updateStats();
    }

    // Добавление новой задачи
    addTask(title, priority, dueDate) {
        if (!title.trim()) {
            this.showNotification('Введите название задачи!', 'error');
            return;
        }

        const task = {
            id: Date.now().toString(),
            title,
            priority,
            dueDate: dueDate || null,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.renderTasks();
        this.showNotification('Задача добавлена!', 'success');
        
        // Очистка формы
        document.getElementById('task-input').value = '';
        document.getElementById('due-date').value = '';
    }

    // Удаление задачи
    deleteTask(id) {
        this.tasks = this.tasks.filter(task => task.id !== id);
        this.saveTasks();
        this.renderTasks();
        this.showNotification('Задача удалена!', 'error');
    }

    // Переключение статуса выполнения
    toggleTask(id) {
        this.tasks = this.tasks.map(task => {
            if (task.id === id) {
                return { ...task, completed: !task.completed };
            }
            return task;
        });
        this.saveTasks();
        this.renderTasks();
    }

    // Редактирование задачи
    editTask(id, newTitle) {
        if (!newTitle.trim()) return;
        
        this.tasks = this.tasks.map(task => {
            if (task.id === id) {
                return { ...task, title: newTitle };
            }
            return task;
        });
        this.saveTasks();
        this.renderTasks();
        this.showNotification('Задача обновлена!', 'success');
    }

    // Фильтрация задач
    filterTasks() {
        let filtered = [...this.tasks];

        // Применение поиска
        if (this.searchQuery) {
            const query = this.searchQuery.toLowerCase();
            filtered = filtered.filter(task => 
                task.title.toLowerCase().includes(query)
            );
        }

        // Применение фильтра
        switch(this.currentFilter) {
            case 'active':
                filtered = filtered.filter(task => !task.completed);
                break;
            case 'completed':
                filtered = filtered.filter(task => task.completed);
                break;
            // 'all' - все задачи
        }

        // Применение сортировки
        switch(this.currentSort) {
            case 'newest':
                filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                break;
            case 'oldest':
                filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
                break;
            case 'priority':
                const priorityOrder = { high: 3, medium: 2, low: 1 };
                filtered.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
                break;
            case 'alphabetical':
                filtered.sort((a, b) => a.title.localeCompare(b.title));
                break;
        }

        return filtered;
    }

    // Отрисовка задач
    renderTasks() {
        const tasksList = document.getElementById('tasks-list');
        const filteredTasks = this.filterTasks();

        if (filteredTasks.length === 0) {
            const noTasksMessage = this.searchQuery ? 
                'Задачи по вашему запросу не найдены.' : 
                'Задач пока нет. Добавьте первую!';
            
            tasksList.innerHTML = `
                <div class="no-tasks">
                    <i class="fas fa-clipboard-list" style="font-size: 3rem; color: #ccc; margin-bottom: 20px;"></i>
                    <p style="color: #666; font-size: 1.2rem;">${noTasksMessage}</p>
                </div>
            `;
            return;
        }

        tasksList.innerHTML = filteredTasks.map(task => {
            const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !task.completed;
            const dueDateFormatted = task.dueDate ? 
                new Date(task.dueDate).toLocaleDateString('ru-RU') : 
                'Нет срока';
            
            return `
                <li class="task-item ${task.completed ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}" data-id="${task.id}">
                    <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                    
                    <div class="task-content">
                        <div class="task-title ${task.completed ? 'completed' : ''}">${this.escapeHtml(task.title)}</div>
                        <div class="task-meta">
                            <span class="priority ${task.priority}">
                                ${this.getPriorityText(task.priority)}
                            </span>
                            <span class="due-date-badge ${isOverdue ? 'overdue' : ''}">
                                <i class="far fa-calendar"></i>
                                ${dueDateFormatted}
                                ${isOverdue ? ' (Просрочено!)' : ''}
                            </span>
                            <span class="created-date">
                                <i class="far fa-clock"></i>
                                ${new Date(task.createdAt).toLocaleDateString('ru-RU')}
                            </span>
                        </div>
                    </div>
                    
                    <div class="task-actions">
                        <button class="task-btn edit-btn" title="Редактировать">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="task-btn delete-btn" title="Удалить">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </li>
            `;
        }).join('');

        // Добавляем обработчики событий для новых задач
        this.attachTaskEvents();
    }

    // Привязка событий к задачам
    attachTaskEvents() {
        // Чекбоксы
        document.querySelectorAll('.task-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const taskId = e.target.closest('.task-item').dataset.id;
                this.toggleTask(taskId);
            });
        });

        // Кнопки удаления
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const taskId = e.target.closest('.task-item').dataset.id;
                if (confirm('Удалить эту задачу?')) {
                    this.deleteTask(taskId);
                }
            });
        });

        // Кнопки редактирования
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const taskItem = e.target.closest('.task-item');
                const taskId = taskItem.dataset.id;
                const taskTitle = taskItem.querySelector('.task-title');
                const currentText = taskTitle.textContent;
                
                const newText = prompt('Редактировать задачу:', currentText);
                if (newText !== null && newText !== currentText) {
                    this.editTask(taskId, newText);
                }
            });
        });

        // Двойной клик для редактирования
        document.querySelectorAll('.task-title').forEach(title => {
            title.addEventListener('dblclick', (e) => {
                const taskItem = e.target.closest('.task-item');
                const taskId = taskItem.dataset.id;
                const currentText = e.target.textContent;
                
                const newText = prompt('Редактировать задачу:', currentText);
                if (newText !== null && newText !== currentText) {
                    this.editTask(taskId, newText);
                }
            });
        });
    }

    // Обновление статистики
    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = total - completed;
        const overdue = this.tasks.filter(t => 
            t.dueDate && new Date(t.dueDate) < new Date() && !t.completed
        ).length;

        document.getElementById('total-tasks').textContent = total;
        document.getElementById('completed-tasks').textContent = completed;
        document.getElementById('pending-tasks').textContent = pending;
        document.getElementById('overdue-tasks').textContent = overdue;
    }

    // Настройка обработчиков событий
    setupEventListeners() {
        // Кнопка добавления задачи
        document.getElementById('add-task-btn').addEventListener('click', () => {
            const input = document.getElementById('task-input');
            const priority = document.getElementById('priority-select').value;
            const dueDate = document.getElementById('due-date').value;
            this.addTask(input.value, priority, dueDate);
        });

        // Добавление по Enter
        document.getElementById('task-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                document.getElementById('add-task-btn').click();
            }
        });

        // Фильтры
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentFilter = e.target.dataset.filter;
                this.renderTasks();
            });
        });

        // Сортировка
        document.getElementById('sort-select').addEventListener('change', (e) => {
            this.currentSort = e.target.value;
            this.renderTasks();
        });

        // Поиск
        document.getElementById('search-input').addEventListener('input', (e) => {
            this.searchQuery = e.target.value;
            this.renderTasks();
        });
    }

    // Вспомогательные методы
    getPriorityText(priority) {
        const texts = {
            high: 'Высокий',
            medium: 'Средний',
            low: 'Низкий'
        };
        return texts[priority] || priority;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        notification.textContent = message;
        notification.className = `notification show ${type}`;
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
}

// Инициализация приложения при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    window.taskManager = new TaskManager();
});