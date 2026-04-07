export type TaskStatus = string;
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  projectName: string;
  description?: string;
  priority: TaskPriority;
  deadline: Date | string;
  status: TaskStatus;
  createdAt: Date | string;
  updatedAt?: Date | string;
  assignedTo?: string;
}

export interface TaskColumn {
  id: string;
  title: string;
  tasks: Task[];
  color: string;
}