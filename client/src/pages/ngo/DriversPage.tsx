import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Modal, Input, Badge } from '@/components/ui';
import { Users, Plus, RefreshCw, Key, UserCheck, ShieldAlert, Trash2 } from 'lucide-react';
import { io as socketIO, Socket } from 'socket.io-client';
import {
  getNGODrivers,
  createDriver,
  getDriverRequests,
  approveDriverRequest,
  rejectDriverRequest,
  suspendDriver,
  removeDriver,
  getNGOVehicles,
  getInviteCodes,
  createInviteCode,
  revokeInviteCode,
} from '@/services/api';
import { getCurrentUser } from '@/utils/auth';

export const DriversPage: React.FC = () => {
  const { t } = useTranslation();
  const currentUser = getCurrentUser();

  const [activeTab, setActiveTab] = useState<'active' | 'requests' | 'invites'>('active');
  const [drivers, setDrivers] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [inviteCodes, setInviteCodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Add Driver Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Approve Request Modal
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);
  const [assignedVehicleId, setAssignedVehicleId] = useState('');

  // Reject Request Modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  // Create Invite Code Modal
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [expiresInDays, setExpiresInDays] = useState<string>('30');

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);

    try {
      const [driversData, requestsData, vehiclesData, invitesData] = await Promise.allSettled([
        getNGODrivers(),
        getDriverRequests(),
        getNGOVehicles(),
        getInviteCodes(),
      ]);

      if (driversData.status === 'fulfilled' && Array.isArray(driversData.value)) {
        setDrivers(driversData.value);
      } else {
        // Fallback demo drivers if offline
        setDrivers([
          {
            _id: 'd1',
            name: 'Raju Selvam',
            phone: '9876543213',
            email: 'driver@foodbridge.org',
            driverStatus: 'APPROVED',
            isOnline: true,
            vehicleId: { registrationNumber: 'TN-59-CD-5678', capacityKg: 100, type: 'auto' },
          },
        ]);
      }

      if (requestsData.status === 'fulfilled' && Array.isArray(requestsData.value)) {
        setRequests(requestsData.value);
      } else {
        setRequests([]);
      }

      if (vehiclesData.status === 'fulfilled' && Array.isArray(vehiclesData.value)) {
        setVehicles(vehiclesData.value);
        if (vehiclesData.value.length > 0) {
          setSelectedVehicleId(vehiclesData.value[0]._id);
          setAssignedVehicleId(vehiclesData.value[0]._id);
        }
      } else {
        setVehicles([
          { _id: 'v1', registrationNumber: 'TN-59-CD-5678', capacityKg: 100, type: 'auto' },
          { _id: 'v2', registrationNumber: 'TN-59-EF-9012', capacityKg: 450, type: 'van' },
        ]);
        setSelectedVehicleId('v1');
        setAssignedVehicleId('v1');
      }

      if (invitesData.status === 'fulfilled' && Array.isArray(invitesData.value)) {
        setInviteCodes(invitesData.value);
      } else {
        setInviteCodes([]);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();

    // Socket.IO real-time notification
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    let socket: Socket | null = null;
    try {
      socket = socketIO(socketUrl, {
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 2,
      });

      if (currentUser?._id || currentUser?.id) {
        socket.emit('join_user', currentUser._id || currentUser.id);
      }

      socket.on('driver_request_created', () => {
        loadData();
      });
      socket.on('driver_status_updated', () => {
        loadData();
      });
    } catch {
      // offline
    }

    return () => {
      if (socket) socket.disconnect();
    };
  }, [loadData, currentUser]);

  const handleAddDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMessage(null);
    try {
      const newDriver = await createDriver({
        name,
        phone,
        email,
        vehicleId: selectedVehicleId || undefined,
      });
      setDrivers((prev) => [newDriver, ...prev]);
      setAddModalOpen(false);
      setName('');
      setPhone('');
      setEmail('');
    } catch (err: any) {
      setErrorMessage(err.message || t('common.error'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenApprove = (req: any) => {
    setSelectedRequest(req);
    if (vehicles.length > 0) {
      setAssignedVehicleId(vehicles[0]._id);
    }
    setApproveModalOpen(true);
  };

  const handleConfirmApprove = async () => {
    if (!selectedRequest || !assignedVehicleId) return;
    setActionLoading(true);
    setErrorMessage(null);
    try {
      await approveDriverRequest(selectedRequest._id, assignedVehicleId);
      setApproveModalOpen(false);
      setSelectedRequest(null);
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || t('common.error'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenReject = (req: any) => {
    setSelectedRequest(req);
    setRejectionReason('');
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!selectedRequest || !rejectionReason.trim()) return;
    setActionLoading(true);
    setErrorMessage(null);
    try {
      await rejectDriverRequest(selectedRequest._id, rejectionReason.trim());
      setRejectModalOpen(false);
      setSelectedRequest(null);
      setRejectionReason('');
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || t('common.error'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleSuspend = async (driverId: string) => {
    setActionLoading(true);
    setErrorMessage(null);
    try {
      await suspendDriver(driverId);
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || t('common.error'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemove = async (driverId: string) => {
    setActionLoading(true);
    setErrorMessage(null);
    try {
      await removeDriver(driverId);
      await loadData();
    } catch (err: any) {
      setErrorMessage(
        err.message?.includes('active delivery')
          ? t('ngo.cannotRemoveActiveDriver')
          : err.message || t('common.error')
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateInviteCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMessage(null);
    try {
      const days = expiresInDays === 'never' ? undefined : Number(expiresInDays);
      await createInviteCode(days);
      setInviteModalOpen(false);
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || t('common.error'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRevokeInvite = async (codeId: string) => {
    setActionLoading(true);
    setErrorMessage(null);
    try {
      await revokeInviteCode(codeId);
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || t('common.error'));
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">{t('ngo.drivers')}</h1>
          <p className="text-sm text-charcoal-500 mt-1">{t('ngo.manageDriversSubtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            leftIcon={<Key className="w-4 h-4" />}
            onClick={() => setInviteModalOpen(true)}
          >
            {t('ngo.createInviteCode')}
          </Button>
          <Button
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setAddModalOpen(true)}
          >
            {t('ngo.addDriver')}
          </Button>
        </div>
      </div>

      {errorMessage && (
        <div className="p-3 text-xs bg-red-50 border border-red-200 text-error rounded">
          {errorMessage}
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-charcoal-200 gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('active')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'active'
              ? 'border-primary text-primary font-bold'
              : 'border-transparent text-charcoal-500 hover:text-charcoal'
          }`}
        >
          {t('ngo.activeDrivers')} ({drivers.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('requests')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
            activeTab === 'requests'
              ? 'border-primary text-primary font-bold'
              : 'border-transparent text-charcoal-500 hover:text-charcoal'
          }`}
        >
          {t('ngo.joinRequests')}
          {requests.length > 0 && (
            <span className="bg-primary text-white text-xs px-2 py-0.5 rounded font-mono font-bold">
              {requests.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('invites')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'invites'
              ? 'border-primary text-primary font-bold'
              : 'border-transparent text-charcoal-500 hover:text-charcoal'
          }`}
        >
          {t('ngo.inviteCodes')} ({inviteCodes.length})
        </button>
      </div>

      {/* Active Drivers Tab */}
      {activeTab === 'active' && (
        <div className="space-y-4">
          {drivers.length === 0 ? (
            <Card className="text-center py-8 text-charcoal-500 text-sm">
              {t('ngo.noActiveDrivers')}
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {drivers.map((d) => (
                <Card key={d._id} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-charcoal">{d.name}</span>
                    <Badge
                      variant={
                        d.driverStatus === 'SUSPENDED'
                          ? 'warning'
                          : d.isOnline
                          ? 'success'
                          : 'default'
                      }
                    >
                      {d.driverStatus === 'SUSPENDED'
                        ? t('ngo.statusSuspended')
                        : d.isOnline
                        ? t('driver.online')
                        : t('driver.offline')}
                    </Badge>
                  </div>
                  <p className="text-xs text-charcoal-500 font-mono">
                    {d.phone} &bull; {d.email}
                  </p>
                  {(d.vehicleId || d.assignedVehicle) && (
                    <p className="text-xs text-primary font-medium">
                      {t('driver.assignedVehicle')}:{' '}
                      {typeof d.vehicleId === 'object' && d.vehicleId
                        ? `${d.vehicleId.type?.toUpperCase()} ${d.vehicleId.registrationNumber} (${d.vehicleId.capacityKg} kg)`
                        : d.assignedVehicle || '-'}
                    </p>
                  )}
                  <div className="flex justify-end gap-2 pt-2 border-t border-charcoal-100">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleSuspend(d._id)}
                    >
                      {d.driverStatus === 'SUSPENDED'
                        ? t('ngo.reactivateDriver')
                        : t('ngo.suspendDriver')}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="text-error border-red-200 hover:bg-red-50"
                      onClick={() => handleRemove(d._id)}
                    >
                      {t('ngo.removeDriver')}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Join Requests Tab */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          {requests.length === 0 ? (
            <Card className="text-center py-8 text-charcoal-500 text-sm">
              {t('ngo.noPendingRequests')}
            </Card>
          ) : (
            <div className="space-y-3">
              {requests.map((r) => (
                <Card
                  key={r._id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-charcoal">{r.name}</span>
                      {r.inviteCodeUsed && (
                        <span className="bg-primary-50 text-primary border border-primary-200 text-xs px-2 py-0.5 rounded font-medium">
                          {t('ngo.inviteCodeUsed')} ({r.inviteCodeUsed})
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-charcoal-500 font-mono flex flex-wrap gap-x-3 gap-y-1">
                      <span>{t('auth.phone')}: {r.phone}</span>
                      {r.drivingLicence && <span>{t('ngo.licence')}: {r.drivingLicence}</span>}
                      {r.vehicleType && (
                        <span>
                          {t('ngo.vehicleType')}: {r.vehicleType?.toUpperCase()}
                        </span>
                      )}
                      <span>
                        {t('ngo.requestedAt')}: {new Date(r.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button
                      size="sm"
                      onClick={() => handleOpenApprove(r)}
                    >
                      {t('common.approve')}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleOpenReject(r)}
                    >
                      {t('common.reject')}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Invite Codes Tab */}
      {activeTab === 'invites' && (
        <div className="space-y-4">
          {inviteCodes.length === 0 ? (
            <Card className="text-center py-8 text-charcoal-500 text-sm">
              {t('ngo.noInviteCodes')}
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {inviteCodes.map((inv) => (
                <Card key={inv._id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-mono font-bold text-primary tracking-wider">
                      {inv.code}
                    </span>
                    <Badge variant={inv.isRevoked ? 'default' : 'success'}>
                      {inv.isRevoked ? t('ngo.codeRevoked') : t('ngo.codeActive')}
                    </Badge>
                  </div>
                  <div className="text-xs text-charcoal-500 flex justify-between">
                    <span>{t('ngo.codeUses')}: {inv.usedCount || 0}</span>
                    <span>
                      {t('ngo.codeExpires')}:{' '}
                      {inv.expiresAt
                        ? new Date(inv.expiresAt).toLocaleDateString()
                        : t('ngo.codeNeverExpires')}
                    </span>
                  </div>
                  {!inv.isRevoked && (
                    <div className="flex justify-end pt-2 border-t border-charcoal-100">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleRevokeInvite(inv._id)}
                      >
                        {t('ngo.revokeCode')}
                      </Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Approve Request Modal */}
      <Modal
        isOpen={approveModalOpen}
        onClose={() => setApproveModalOpen(false)}
        title={t('ngo.approveDriverModalTitle')}
      >
        <div className="space-y-4">
          <p className="text-sm text-charcoal-600">
            {t('ngo.assignVehicleNotice')} <strong>{selectedRequest?.name}</strong>.
          </p>

          <div>
            <label className="block text-sm font-medium text-charcoal mb-1">
              {t('ngo.selectVehicleTitle')}
            </label>
            <select
              value={assignedVehicleId}
              onChange={(e) => setAssignedVehicleId(e.target.value)}
              className="w-full p-2.5 text-sm rounded border border-charcoal-200 bg-surface text-charcoal focus:outline-none focus:border-primary"
            >
              {vehicles.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.type?.toUpperCase()} {v.registrationNumber} ({v.capacityKg} kg)
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setApproveModalOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleConfirmApprove}
              loading={actionLoading}
            >
              {t('common.approve')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reject Request Modal */}
      <Modal
        isOpen={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title={t('ngo.rejectDriverModalTitle')}
      >
        <div className="space-y-4">
          <p className="text-sm text-charcoal-600">
            {t('ngo.rejectDriverPrompt')} <strong>{selectedRequest?.name}</strong>.
          </p>

          <div>
            <label className="block text-sm font-medium text-charcoal mb-1">
              {t('ngo.rejectionReason')} *
            </label>
            <textarea
              required
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder={t('ngo.rejectionReasonPlaceholder')}
              className="w-full p-2.5 text-sm rounded border border-charcoal-200 bg-surface text-charcoal focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRejectModalOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="outline"
              className="text-error border-red-200 hover:bg-red-50"
              onClick={handleConfirmReject}
              loading={actionLoading}
              disabled={!rejectionReason.trim()}
            >
              {t('common.reject')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Add Direct Driver Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={t('ngo.addDriver')}
      >
        <form onSubmit={handleAddDriver} className="space-y-4">
          <Input
            label={t('ngo.driverName')}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ramesh Kumar"
          />

          <Input
            label={t('ngo.driverPhone')}
            type="tel"
            required
            value={phone}
            onChange={(e) => {
              const latinDigits = e.target.value.replace(/\D/g, '').slice(0, 10);
              setPhone(latinDigits);
            }}
            placeholder="9876543215"
          />

          <Input
            label={t('ngo.driverEmail')}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ramesh@foodbridge.org"
          />

          <div>
            <label className="block text-sm font-medium text-charcoal mb-1">
              {t('ngo.selectVehicleTitle')}
            </label>
            <select
              value={selectedVehicleId}
              onChange={(e) => setSelectedVehicleId(e.target.value)}
              className="w-full p-2.5 text-sm rounded border border-charcoal-200 bg-surface text-charcoal focus:outline-none focus:border-primary"
            >
              <option value="">{t('ngo.selectVehiclePlaceholder')}</option>
              {vehicles.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.type?.toUpperCase()} {v.registrationNumber} ({v.capacityKg} kg)
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAddModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={actionLoading}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Invite Code Modal */}
      <Modal
        isOpen={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        title={t('ngo.createInviteCode')}
      >
        <form onSubmit={handleCreateInviteCode} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-charcoal mb-1">
              {t('ngo.inviteExpiryLabel')}
            </label>
            <select
              value={expiresInDays}
              onChange={(e) => setExpiresInDays(e.target.value)}
              className="w-full p-2.5 text-sm rounded border border-charcoal-200 bg-surface text-charcoal focus:outline-none focus:border-primary"
            >
              <option value="7">{t('ngo.expires7Days')}</option>
              <option value="30">{t('ngo.expires30Days')}</option>
              <option value="never">{t('ngo.expiresNever')}</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setInviteModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={actionLoading}>
              {t('ngo.createCodeButton')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DriversPage;
