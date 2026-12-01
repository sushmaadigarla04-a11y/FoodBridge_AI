import { getAuthToken } from '@/utils/auth';

const API_BASE = '/api';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Authorization': `Bearer ${token}`,
    ...(options.headers as Record<string, string> || {}),
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errorMsg = `HTTP error ${res.status}`;
    try {
      const data = await res.json();
      if (data.error) errorMsg = data.error;
      if (data.message) errorMsg = data.message;
    } catch {
      // ignore
    }
    throw new Error(errorMsg);
  }

  return res.json() as Promise<T>;
}

// Admin APIs
export async function getAdminStats() {
  return request<{
    totalUsers: number;
    pendingNGOs: number;
    activeDonations: number;
    overdueProofs: number;
  }>('/admin/stats');
}

export async function getPendingNGOs() {
  return request<any[]>('/admin/ngos/pending');
}

export async function verifyNGO(id: string, action: 'approve' | 'reject', rejectionReason?: string) {
  return request(`/admin/ngos/${id}/verify`, {
    method: 'POST',
    body: JSON.stringify({ action, rejectionReason }),
  });
}

export async function getAdminUsers(search?: string, role?: string) {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  if (role) params.append('role', role);
  return request<any[]>(`/admin/users?${params.toString()}`);
}

export async function toggleUserStatus(id: string, isActive: boolean) {
  return request(`/admin/users/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
}

export async function getAdminDonations(status?: string) {
  const params = new URLSearchParams();
  if (status && status !== 'all') params.append('status', status);
  return request<any[]>(`/admin/donations?${params.toString()}`);
}

export async function getSafetyLogs() {
  return request<any[]>('/admin/safety-logs');
}

export async function getReportsQueue() {
  return request<any[]>('/admin/reports');
}

// Donor APIs
export async function getDonorDonations() {
  return request<any[]>('/donations?role=donor');
}

export async function createDonation(data: any) {
  return request<any>('/donations', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getPickupOtp(donationId: string) {
  return request<{ code: string; expiresAt: string }>(`/donations/${donationId}/pickup-otp/generate`, {
    method: 'POST',
  });
}

// NGO APIs
export async function getNGOFeed() {
  return request<any[]>('/donations/feed');
}

export async function claimDonation(id: string) {
  return request<{ message: string; donation: any }>(`/donations/${id}/claim`, {
    method: 'POST',
  });
}

export async function releaseDonation(id: string, reason?: string) {
  return request(`/donations/${id}/release`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function dispatchDriver(donationId: string, driverId: string, vehicleId: string) {
  return request(`/donations/${donationId}/dispatch`, {
    method: 'POST',
    body: JSON.stringify({ driverId, vehicleId }),
  });
}

export async function getNGOVehicles() {
  return request<any[]>('/vehicles');
}

export async function createVehicle(data: { type: string; registrationNumber: string; capacityKg: number }) {
  return request('/vehicles', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// Verified NGOs (for driver registration)
export async function getVerifiedNGOs() {
  return request<any[]>('/auth/verified-ngos');
}

export async function registerUser(data: any) {
  return request<any>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getNGODrivers() {
  return request<any[]>('/users/drivers');
}

export async function createDriver(data: { name: string; phone: string; email: string; vehicleId?: string }) {
  return request('/users/drivers', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getDriverRequests() {
  return request<any[]>('/users/driver-requests');
}

export async function approveDriverRequest(id: string, vehicleId: string) {
  return request(`/users/driver-requests/${id}/approve`, {
    method: 'POST',
    body: JSON.stringify({ vehicleId }),
  });
}

export async function rejectDriverRequest(id: string, reason: string) {
  return request(`/users/driver-requests/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function suspendDriver(id: string) {
  return request(`/users/drivers/${id}/suspend`, {
    method: 'PATCH',
  });
}

export async function removeDriver(id: string) {
  return request(`/users/drivers/${id}`, {
    method: 'DELETE',
  });
}

export async function getInviteCodes() {
  return request<any[]>('/users/invite-codes');
}

export async function createInviteCode(expiresInDays?: number) {
  return request('/users/invite-codes', {
    method: 'POST',
    body: JSON.stringify({ expiresInDays }),
  });
}

export async function revokeInviteCode(id: string) {
  return request(`/users/invite-codes/${id}/revoke`, {
    method: 'PATCH',
  });
}

export async function getDriverStatusInfo() {
  return request<{
    driverStatus: string;
    requestedNgo?: any;
    assignedNgo?: any;
    vehicle?: any;
    rejectionReason?: string;
    createdAt?: string;
  }>('/users/driver/status-info');
}

export async function cancelDriverRequest() {
  return request('/users/driver/cancel-request', {
    method: 'POST',
  });
}

export async function reRequestDriver(data: { requestedNgoId?: string; inviteCode?: string }) {
  return request('/users/driver/re-request', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getArrivalOtp(donationId: string) {
  return request<{ code: string; expiresAt: string }>(`/donations/${donationId}/arrival-otp/generate`, {
    method: 'POST',
  });
}

// Driver APIs
export async function getDriverJobs() {
  return request<any[]>('/donations?assignedDriver=me');
}

export async function acceptDriverJob(id: string) {
  return request(`/donations/${id}/accept`, {
    method: 'POST',
  });
}

export async function declineDriverJob(id: string, reason: string) {
  return request(`/donations/${id}/decline`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function refusePickup(id: string, reason: string, checklist: any) {
  return request(`/donations/${id}/refuse`, {
    method: 'POST',
    body: JSON.stringify({ reason, checklist }),
  });
}

export async function verifyPickupOtp(donationId: string, otp: string) {
  return request<{ message: string }>(`/donations/${donationId}/pickup-otp/verify`, {
    method: 'POST',
    body: JSON.stringify({ otp }),
  });
}

export async function verifyArrivalOtp(donationId: string, otp: string) {
  return request<{ message: string }>(`/donations/${donationId}/arrival-otp/verify`, {
    method: 'POST',
    body: JSON.stringify({ otp }),
  });
}

export async function submitDistributionProof(donationId: string, data: {
  peopleServed: number;
  place: string;
  photos: string[];
  note?: string;
}) {
  return request(`/donations/${donationId}/proof`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
