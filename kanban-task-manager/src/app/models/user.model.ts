export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  avatar?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface AuthRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  user?: User;
  message: string;
}
