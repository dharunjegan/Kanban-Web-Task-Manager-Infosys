import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Task, TaskColumn, TaskStatus } from '../models/task.model';

interface ColumnActionResult {
  success: boolean;
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private readonly STORAGE_KEY = 'kanban_tasks';
  private readonly COLUMNS_STORAGE_KEY = 'kanban_columns';

  private tasksSubject = new BehaviorSubject<Task[]>([]);
  public tasks$ = this.tasksSubject.asObservable();

  private columnsSubject = new BehaviorSubject<TaskColumn[]>(this.getDefaultColumns());
  public columns$ = this.columnsSubject.asObservable();

  constructor() {
    this.loadColumns();
    this.loadTasks();
  }

  loadTasks(): void {
    const storedTasks = localStorage.getItem(this.STORAGE_KEY);
    const tasks: Task[] = storedTasks ? JSON.parse(storedTasks) : this.getInitialTasks();

    this.tasksSubject.next(tasks);
    this.updateColumns();
  }

  loadColumns(): void {
    const storedColumns = localStorage.getItem(this.COLUMNS_STORAGE_KEY);
    const columns: TaskColumn[] = storedColumns ? JSON.parse(storedColumns) : this.getDefaultColumns();

    this.columnsSubject.next(columns);
  }

  getTasks(): Task[] {
    return this.tasksSubject.getValue();
  }

  getColumns(): TaskColumn[] {
    return this.columnsSubject.getValue();
  }

  addTask(task: Partial<Task>): Task {
    const currentColumns = this.getColumns();
    const fallbackStatus = currentColumns.length ? currentColumns[0].id : 'new-task';

    const newTask: Task = {
      id: this.generateId(),
      title: task.title || '',
      projectName: task.projectName || '',
      description: task.description || '',
      priority: task.priority || 'medium',
      deadline: task.deadline ? new Date(task.deadline) : new Date(),
      status: (task.status as TaskStatus) || fallbackStatus,
      createdAt: new Date(),
      updatedAt: new Date(),
      assignedTo: task.assignedTo || ''
    };

    const tasks = [...this.getTasks(), newTask];
    this.saveTasks(tasks);
    this.tasksSubject.next(tasks);
    this.updateColumns();

    return newTask;
  }

  updateTask(taskId: string, updates: Partial<Task>): void {
    const tasks = this.getTasks().map((task) =>
      task.id === taskId
        ? {
            ...task,
            ...updates,
            deadline: updates.deadline ? new Date(updates.deadline) : task.deadline,
            updatedAt: new Date()
          }
        : task
    );

    this.saveTasks(tasks);
    this.tasksSubject.next(tasks);
    this.updateColumns();
  }

  deleteTask(taskId: string): void {
    const tasks = this.getTasks().filter((task) => task.id !== taskId);
    this.saveTasks(tasks);
    this.tasksSubject.next(tasks);
    this.updateColumns();
  }

  moveTask(taskId: string, targetStatus: TaskStatus): void {
    const tasks = this.getTasks().map((task) =>
      task.id === taskId
        ? {
            ...task,
            status: targetStatus,
            updatedAt: new Date()
          }
        : task
    );

    this.saveTasks(tasks);
    this.tasksSubject.next(tasks);
    this.updateColumns();
  }

  reorderTasks(
    sourceStatus: TaskStatus,
    targetStatus: TaskStatus,
    sourceIndex: number,
    targetIndex: number,
    movedTaskId?: string
  ): void {
    const allTasks = [...this.getTasks()];

    if (sourceStatus === targetStatus) {
      const sameColumnTasks = allTasks.filter((task) => task.status === sourceStatus);
      const untouchedTasks = allTasks.filter((task) => task.status !== sourceStatus);

      const [movedTask] = sameColumnTasks.splice(sourceIndex, 1);
      if (!movedTask) {
        return;
      }

      sameColumnTasks.splice(targetIndex, 0, {
        ...movedTask,
        updatedAt: new Date()
      });

      const updatedTasks = [...untouchedTasks, ...sameColumnTasks];
      this.saveTasks(updatedTasks);
      this.tasksSubject.next(updatedTasks);
      this.updateColumns();
      return;
    }

    const sourceTasks = allTasks.filter((task) => task.status === sourceStatus);
    const targetTasks = allTasks.filter((task) => task.status === targetStatus);
    const untouchedTasks = allTasks.filter(
      (task) => task.status !== sourceStatus && task.status !== targetStatus
    );

    let movedTask = sourceTasks[sourceIndex];

    if (!movedTask && movedTaskId) {
      movedTask = allTasks.find((task) => task.id === movedTaskId)!;
    }

    if (!movedTask) {
      return;
    }

    sourceTasks.splice(sourceIndex, 1);

    targetTasks.splice(targetIndex, 0, {
      ...movedTask,
      status: targetStatus,
      updatedAt: new Date()
    });

    const updatedTasks = [...untouchedTasks, ...sourceTasks, ...targetTasks];
    this.saveTasks(updatedTasks);
    this.tasksSubject.next(updatedTasks);
    this.updateColumns();
  }

  reorderColumns(columnOrder: string[]): void {
    const currentColumns = this.getColumns();
    const reordered = columnOrder
      .map((id) => currentColumns.find((column) => column.id === id))
      .filter(Boolean) as TaskColumn[];

    if (!reordered.length) {
      return;
    }

    this.saveColumns(reordered);
    this.columnsSubject.next(reordered);
    this.updateColumns();
  }

  addColumn(name: string): ColumnActionResult {
    const trimmedName = name.trim();

    if (!trimmedName) {
      return { success: false, message: 'Column name is required' };
    }

    const generatedId = trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const columns = this.getColumns();

    const exists = columns.some(
      (column) =>
        column.id === (generatedId as TaskStatus) ||
        column.title.toLowerCase() === trimmedName.toLowerCase()
    );

    if (exists) {
      return { success: false, message: 'A column with this name already exists' };
    }

    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#A78BFA', '#F59E0B'];
    const randomColor = colors[columns.length % colors.length];

    const newColumn: TaskColumn = {
      id: generatedId as TaskStatus,
      title: trimmedName,
      tasks: [],
      color: randomColor
    };

    const updatedColumns = [...columns, newColumn];
    this.saveColumns(updatedColumns);
    this.columnsSubject.next(updatedColumns);
    this.updateColumns();

    return { success: true, message: 'Column added successfully' };
  }

  renameColumn(columnId: string, newName: string): ColumnActionResult {
    const trimmedName = newName.trim();

    if (!trimmedName) {
      return { success: false, message: 'Column name is required' };
    }

    const columns = this.getColumns();
    const target = columns.find((column) => column.id === columnId);

    if (!target) {
      return { success: false, message: 'Column not found' };
    }

    const exists = columns.some(
      (column) =>
        column.id !== columnId &&
        column.title.toLowerCase() === trimmedName.toLowerCase()
    );

    if (exists) {
      return { success: false, message: 'A column with this name already exists' };
    }

    const updatedColumns = columns.map((column) =>
      column.id === columnId
        ? {
            ...column,
            title: trimmedName
          }
        : column
    );

    this.saveColumns(updatedColumns);
    this.columnsSubject.next(updatedColumns);
    this.updateColumns();

    return { success: true, message: 'Column renamed successfully' };
  }

  deleteColumn(columnId: string): ColumnActionResult {
    const defaultColumnIds = ['new-task', 'in-progress', 'completed', 'delivered'];

    if (defaultColumnIds.includes(columnId)) {
      return { success: false, message: 'Default columns cannot be deleted' };
    }

    const columns = this.getColumns();
    const column = columns.find((item) => item.id === columnId);

    if (!column) {
      return { success: false, message: 'Column not found' };
    }

    if (column.tasks.length > 0) {
      return { success: false, message: 'Delete or move the tasks in this column first' };
    }

    const updatedColumns = columns.filter((item) => item.id !== columnId);
    this.saveColumns(updatedColumns);
    this.columnsSubject.next(updatedColumns);
    this.updateColumns();

    return { success: true, message: 'Column deleted successfully' };
  }

  clearAllTasks(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    this.tasksSubject.next([]);
    this.updateColumns();
  }

  private updateColumns(): void {
    const tasks = this.getTasks();

    const updatedColumns = this.getColumns().map((column) => ({
      ...column,
      tasks: tasks.filter((task) => task.status === column.id)
    }));

    this.saveColumns(updatedColumns);
    this.columnsSubject.next(updatedColumns);
  }

  private saveTasks(tasks: Task[]): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(tasks));
  }

  private saveColumns(columns: TaskColumn[]): void {
    localStorage.setItem(this.COLUMNS_STORAGE_KEY, JSON.stringify(columns));
  }

  private generateId(): string {
    return 'task_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
  }

  private getDefaultColumns(): TaskColumn[] {
    return [
      { id: 'new-task', title: 'New Task', tasks: [], color: '#FF6B6B' },
      { id: 'in-progress', title: 'In Progress', tasks: [], color: '#4ECDC4' },
      { id: 'completed', title: 'Completed', tasks: [], color: '#45B7D1' },
      { id: 'delivered', title: 'Delivered', tasks: [], color: '#96CEB4' }
    ];
  }

  private getInitialTasks(): Task[] {
    return [
      {
        id: 'task_1',
        title: 'To Complete the fetch API Function',
        projectName: 'Data',
        description: '',
        priority: 'medium',
        deadline: new Date(Date.now() + 86400000 * 6),
        status: 'new-task',
        createdAt: new Date(),
        updatedAt: new Date(),
        assignedTo: 'J'
      },
      {
        id: 'task_2',
        title: 'Solve the Hard Problems on Leetcode',
        projectName: 'to solve Atleast 10 problems',
        description: '',
        priority: 'medium',
        deadline: new Date(Date.now() + 86400000 * 2),
        status: 'in-progress',
        createdAt: new Date(),
        updatedAt: new Date(),
        assignedTo: 'D'
      },
      {
        id: 'task_3',
        title: 'API Integration',
        projectName: 'Dashboard',
        description: 'Integrate payment API',
        priority: 'medium',
        deadline: new Date(Date.now() + 86400000 * 11),
        status: 'completed',
        createdAt: new Date(),
        updatedAt: new Date(),
        assignedTo: 'A'
      },
      {
        id: 'task_4',
        title: 'Make a Website like Amazon',
        projectName: 'Web Application',
        description: '',
        priority: 'high',
        deadline: new Date(Date.now() - 86400000 * 6),
        status: 'delivered',
        createdAt: new Date(),
        updatedAt: new Date(),
        assignedTo: 'V'
      }
    ];
  }
}