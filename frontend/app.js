class TaskManager {
    constructor() {
        this.tasks = [];
        this.currentFilter = 'all';
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadTasks();
    }

    bindEvents() {
        // Form submission
        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTask();
        });

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.filter);
            });
        });
    }

    async loadTasks() {
        try {
            this.showLoading(true);
            const response = await fetch('/api/tasks');
            const result = await response.json();
            
            if (result.success) {
                this.tasks = result.data;
                this.renderTasks();
                this.updateStats();
            } else {
                this.showError('Failed to load tasks');
            }
        } catch (error) {
            this.showError('Error connecting to server');
            console.error('Error loading tasks:', error);
        } finally {
            this.showLoading(false);
        }
    }

    async addTask() {
        const input = document.getElementById('taskInput');
        const title = input.value.trim();
        
        if (!title) return;

        try {
            const response = await fetch('/api/tasks', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ title })
            });

            const result = await response.json();
            
            if (result.success) {
                this.tasks.unshift(result.data);
                input.value = '';
                this.renderTasks();
                this.updateStats();
            } else {
                this.showError(result.error || 'Failed to add task');
            }
        } catch (error) {
            this.showError('Error adding task');
            console.error('Error adding task:', error);
        }
    }

    async updateTask(id, updates) {
        try {
            const response = await fetch(`/api/tasks/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(updates)
            });

            const result = await response.json();
            
            if (result.success) {
                const index = this.tasks.findIndex(task => task.id === id);
                if (index !== -1) {
                    this.tasks[index] = result.data;
                    this.renderTasks();
                    this.updateStats();
                }
            } else {
                this.showError(result.error || 'Failed to update task');
            }
        } catch (error) {
            this.showError('Error updating task');
            console.error('Error updating task:', error);
        }
    }

    async deleteTask(id) {
        if (!confirm('Are you sure you want to delete this task?')) {
            return;
        }

        try {
            const response = await fetch(`/api/tasks/${id}`, {
                method: 'DELETE'
            });

            const result = await response.json();
            
            if (result.success) {
                this.tasks = this.tasks.filter(task => task.id !== id);
                this.renderTasks();
                this.updateStats();
            } else {
                this.showError(result.error || 'Failed to delete task');
            }
        } catch (error) {
            this.showError('Error deleting task');
            console.error('Error deleting task:', error);
        }
    }

    setFilter(filter) {
        this.currentFilter = filter;
        
        // Update active filter button
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
        
        this.renderTasks();
    }

    getFilteredTasks() {
        switch (this.currentFilter) {
            case 'completed':
                return this.tasks.filter(task => task.completed);
            case 'pending':
                return this.tasks.filter(task => !task.completed);
            default:
                return this.tasks;
        }
    }

    renderTasks() {
        const container = document.getElementById('tasksList');
        const emptyState = document.getElementById('emptyState');
        const filteredTasks = this.getFilteredTasks();

        if (filteredTasks.length === 0) {
            container.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        container.innerHTML = filteredTasks.map(task => this.createTaskHTML(task)).join('');
    }

    createTaskHTML(task) {
        const createdDate = new Date(task.created_at).toLocaleDateString();
        
        return `
            <div class="task-item ${task.completed ? 'completed' : 'pending'}">
                <input 
                    type="checkbox" 
                    class="task-checkbox" 
                    ${task.completed ? 'checked' : ''}
                    onchange="taskManager.updateTask(${task.id}, { completed: this.checked })"
                >
                <div class="task-content">
                    <div class="task-title ${task.completed ? 'completed' : ''}" 
                         ondblclick="this.querySelector('input') ? null : this.innerHTML = '<input type=\\'text\\' value=\\'${task.title}\\' onblur=\\'taskManager.saveTaskTitle(${task.id}, this.value)\\' onkeypress=\\'event.key===\\'Enter\\'&&this.blur()\\' autofocus>'">
                        ${task.title}
                    </div>
                    <div class="task-meta">
                        Created: ${createdDate}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn btn-danger btn-small" onclick="taskManager.deleteTask(${task.id})">
                        Delete
                    </button>
                </div>
            </div>
        `;
    }

    saveTaskTitle(id, newTitle) {
        if (newTitle.trim()) {
            this.updateTask(id, { title: newTitle.trim() });
        } else {
            this.renderTasks(); // Revert if empty
        }
    }

    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(task => task.completed).length;
        const pending = total - completed;

        document.getElementById('totalTasks').textContent = total;
        document.getElementById('completedTasks').textContent = completed;
        document.getElementById('pendingTasks').textContent = pending;
    }

    showLoading(show) {
        const loadingState = document.getElementById('loadingState');
        loadingState.style.display = show ? 'block' : 'none';
    }

    showError(message) {
        // Simple error display - in a real app you'd want a proper notification system
        alert(message);
    }
}

// Initialize the app
const taskManager = new TaskManager();