export interface UserData {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  phone?: string;
  role: 'donor' | 'ngo' | 'driver' | 'admin';
  driverStatus?: 'PENDING_NGO_APPROVAL' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
  rejectionReason?: string;
  requestedNgoId?: string;
  verified?: boolean;
  isVerified?: boolean;
  address?: string;
  organizationName?: string;
  serviceRadiusKm?: number;
  distributionAddress?: string;
  assignedVehicle?: string;
}

export function getCurrentUser(): UserData | null {
  try {
    const raw = localStorage.getItem('foodbridge_user');
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function getAuthToken(): string {
  const user = getCurrentUser();
  if (!user) return 'demo-donor-token';
  return `demo-${user.role}-token`;
}

export function logout(): void {
  localStorage.removeItem('foodbridge_user');
  window.location.href = '/login';
}
