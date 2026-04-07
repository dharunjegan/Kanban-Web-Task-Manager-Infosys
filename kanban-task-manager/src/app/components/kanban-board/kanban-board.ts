import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  OnInit,
  ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  CdkDragDrop,
  CdkDragMove,
  DragDropModule,
  moveItemInArray
} from '@angular/cdk/drag-drop';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { FormsModule } from '@angular/forms';
import { TaskService } from '../../services/task';
import { NotificationService } from '../../services/notification';
import { TaskCard } from '../task-card/task-card';
import { TaskForm } from '../task-form/task-form';
import { Task, TaskColumn, TaskStatus } from '../../models/task.model';

@Component({
  selector: 'app-kanban-board',
  standalone: true,
  imports: [
    CommonModule,
    DragDropModule,
    MatDialogModule,
    MatButtonModule,
    MatMenuModule,
    FormsModule,
    TaskCard
  ],
  templateUrl: './kanban-board.html',
  styleUrl: './kanban-board.css'
})
export class KanbanBoard implements OnInit {
  @ViewChild('boardScroller') boardScroller!: ElementRef<HTMLDivElement>;

  columns: TaskColumn[] = [];
  filteredColumns: TaskColumn[] = [];
  searchText = '';

  isAddingColumn = false;
  newColumnName = '';
  editingColumnId: string | null = null;
  editingColumnName = '';

  private autoScrollFrame: number | null = null;
  private scrollDirection = 0;

  constructor(
    private taskService: TaskService,
    private notificationService: NotificationService,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.taskService.loadTasks();

    this.taskService.columns$.subscribe((columns) => {
      this.columns = columns.map((column) => ({
        ...column,
        tasks: [...column.tasks]
      }));
      this.applyFilters();
      this.cdr.detectChanges();
    });
  }

  get connectedDropLists(): string[] {
    return this.filteredColumns.map((column) => column.id);
  }

  loadColumns(): void {
    this.columns = this.taskService.getColumns().map((column) => ({
      ...column,
      tasks: [...column.tasks]
    }));
    this.applyFilters();
    this.cdr.detectChanges();
  }

  applyFilters(): void {
    const searchLower = this.searchText.trim().toLowerCase();

    if (!searchLower) {
      this.filteredColumns = this.columns.map((column) => ({
        ...column,
        tasks: [...column.tasks]
      }));
      return;
    }

    this.filteredColumns = this.columns
      .map((column) => ({
        ...column,
        tasks: column.tasks.filter((task) => {
          return (
            task.title.toLowerCase().includes(searchLower) ||
            task.projectName.toLowerCase().includes(searchLower) ||
            (task.description || '').toLowerCase().includes(searchLower)
          );
        })
      }))
      .filter((column) => column.tasks.length > 0);
  }

  onSearchChange(value: string): void {
    this.searchText = value;
    this.applyFilters();
  }

  clearSearch(): void {
    this.searchText = '';
    this.applyFilters();
  }

  getTaskCount(): number {
    return this.columns.reduce((total, column) => total + column.tasks.length, 0);
  }

  getProgressPercentage(): number {
    const tasks = this.columns.flatMap((column) => column.tasks);

    if (!tasks.length) {
      return 0;
    }

    const completedCount = tasks.filter(
      (task) => task.status === 'completed' || task.status === 'delivered'
    ).length;

    return Math.round((completedCount / tasks.length) * 100);
  }

  isDefaultColumn(columnId: string): boolean {
    return ['new-task', 'in-progress', 'completed', 'delivered'].includes(columnId);
  }

  drop(event: CdkDragDrop<Task[]>, targetStatus: TaskStatus): void {
    const task = event.item.data as Task | undefined;

    if (!task) {
      return;
    }

    this.taskService.reorderTasks(
      event.previousContainer === event.container ? targetStatus : task.status,
      targetStatus,
      event.previousIndex,
      event.currentIndex,
      task.id
    );

    if (event.previousContainer === event.container) {
      this.notificationService.taskReordered();
    } else {
      this.notificationService.taskMoved(targetStatus);
    }

    this.applyFilters();
    this.cdr.detectChanges();
  }

  dropColumn(event: CdkDragDrop<TaskColumn[]>): void {
    if (event.previousIndex === event.currentIndex) {
      return;
    }

    moveItemInArray(this.filteredColumns, event.previousIndex, event.currentIndex);

    const reorderedIds = this.filteredColumns.map((column) => column.id);
    this.taskService.reorderColumns(reorderedIds);

    this.stopAutoScroll();
    this.applyFilters();
    this.cdr.detectChanges();
  }

  onColumnDragMoved(event: CdkDragMove<TaskColumn>): void {
    if (!this.boardScroller) {
      return;
    }

    const scroller = this.boardScroller.nativeElement;
    const rect = scroller.getBoundingClientRect();
    const x = event.pointerPosition.x;
    const edge = 100;

    if (x < rect.left + edge) {
      this.startAutoScroll(-1);
    } else if (x > rect.right - edge) {
      this.startAutoScroll(1);
    } else {
      this.stopAutoScroll();
    }
  }

  onColumnDragEnded(): void {
    this.stopAutoScroll();
  }

  private startAutoScroll(direction: number): void {
    if (this.scrollDirection === direction && this.autoScrollFrame) {
      return;
    }

    this.scrollDirection = direction;

    if (this.autoScrollFrame) {
      cancelAnimationFrame(this.autoScrollFrame);
    }

    const step = () => {
      if (!this.boardScroller || this.scrollDirection === 0) {
        return;
      }

      this.boardScroller.nativeElement.scrollLeft += this.scrollDirection * 12;
      this.autoScrollFrame = requestAnimationFrame(step);
    };

    this.autoScrollFrame = requestAnimationFrame(step);
  }

  private stopAutoScroll(): void {
    this.scrollDirection = 0;

    if (this.autoScrollFrame) {
      cancelAnimationFrame(this.autoScrollFrame);
      this.autoScrollFrame = null;
    }
  }

  onAddTask(status?: TaskStatus): void {
    const dialogRef = this.dialog.open(TaskForm, {
      width: '600px',
      data: status ? { status } : null,
      panelClass: 'task-dialog'
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.taskService.addTask(result);
        this.notificationService.taskAdded();
        this.applyFilters();
        this.cdr.detectChanges();
      }
    });
  }

  showAddColumnInput(): void {
    this.isAddingColumn = true;
    this.newColumnName = '';
  }

  cancelAddColumn(): void {
    this.isAddingColumn = false;
    this.newColumnName = '';
  }

  saveNewColumn(): void {
    const name = this.newColumnName.trim();

    if (!name) {
      return;
    }

    const result = this.taskService.addColumn(name);

    if (!result.success) {
      this.notificationService.error(result.message);
      return;
    }

    this.isAddingColumn = false;
    this.newColumnName = '';
    this.applyFilters();
    this.cdr.detectChanges();
  }

  startRenameColumn(column: TaskColumn): void {
    this.editingColumnId = column.id;
    this.editingColumnName = column.title;
  }

  cancelRenameColumn(): void {
    this.editingColumnId = null;
    this.editingColumnName = '';
  }

  saveRenameColumn(column: TaskColumn): void {
    const name = this.editingColumnName.trim();

    if (!name) {
      return;
    }

    const result = this.taskService.renameColumn(column.id, name);

    if (!result.success) {
      this.notificationService.error(result.message);
      return;
    }

    this.editingColumnId = null;
    this.editingColumnName = '';
    this.applyFilters();
    this.cdr.detectChanges();
  }

  async onDeleteColumn(column: TaskColumn): Promise<void> {
    if (this.isDefaultColumn(column.id)) {
      return;
    }

    if (column.tasks.length > 0) {
      this.notificationService.error('Delete or move the tasks in this column first');
      return;
    }

    const confirmed = await this.notificationService.confirmDelete(
      'Delete Column?',
      `The column "${column.title}" will be removed.`
    );

    if (!confirmed) {
      return;
    }

    const result = this.taskService.deleteColumn(column.id);

    if (!result.success) {
      this.notificationService.error(result.message);
      return;
    }

    this.applyFilters();
    this.cdr.detectChanges();
  }

  onEditTask(task: Task): void {
    const dialogRef = this.dialog.open(TaskForm, {
      width: '600px',
      data: task,
      panelClass: 'task-dialog'
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.taskService.updateTask(task.id, result);
        this.notificationService.taskUpdated();
        this.applyFilters();
        this.cdr.detectChanges();
      }
    });
  }

  async onDeleteTask(taskId: string): Promise<void> {
    const confirmed = await this.notificationService.confirmDelete(
      'Delete Task?',
      'This action cannot be undone!'
    );

    if (confirmed) {
      this.taskService.deleteTask(taskId);
      this.notificationService.taskDeleted();
      this.applyFilters();
      this.cdr.detectChanges();
    }
  }

  trackByColumn(index: number, column: TaskColumn): string {
    return column.id;
  }

  trackByTask(index: number, task: Task): string {
    return task.id;
  }

  @HostListener('window:mouseup')
  onMouseUp(): void {
    this.stopAutoScroll();
  }
}