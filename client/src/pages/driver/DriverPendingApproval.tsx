import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Modal, Input } from '@/components/ui';
import { Clock, AlertCircle, RefreshCw, CheckCircle2 } from 'lucide-react';
import { io as socketIO, Socket } from 'socket.io-client';
import {
  getDriverStatusInfo,
  cancelDriverRequest,
  reRequestDriver,
  getVerifiedNGOs,
} from '@/services/api';
import { getCurrentUser } from '@/utils/auth';

interface DriverPendingApprovalProps {
  onApproved: () => void;
}

export const DriverPendingApproval: React.FC<DriverPendingApprovalProps> = ({ onApproved }) => {
  const { t } = useTranslation();
  const currentUser = getCurrentUser();

  const [status, setStatus] = useState<string>(currentUser?.driverStatus || 'PENDING_NGO_APPROVAL');
  const [ngoName, setNgoName] = useState<string>('NGO');
  const [rejectionReason, setRejectionReason] = useState<string>(currentUser?.rejectionReason || '');
  const [createdAt, setCreatedAt] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Re-request Modal State
  const [reRequestModalOpen, setReRequestModalOpen] = useState(false);
  const [ngos, setNgos] = useState<any[]>([]);
  const [selectedNgoId, setSelectedNgoId] = useState('');
  const [useInviteCode, setUseInviteCode] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const fetchStatus = async () => {
    try {
      const data = await getDriverStatusInfo();
      if (data) {
        setStatus(data.driverStatus);
        if (data.requestedNgo?.organizationName || data.requestedNgo?.name) {
          setNgoName(data.requestedNgo.organizationName || data.requestedNgo.name);
        } else if (data.assignedNgo?.organizationName || data.assignedNgo?.name) {
          setNgoName(data.assignedNgo.organizationName || data.assignedNgo.name);
        }
        if (data.rejectionReason) setRejectionReason(data.rejectionReason);
        if (data.createdAt) setCreatedAt(data.createdAt);

        // Update local storage
        const current = getCurrentUser();
        if (current) {
          current.driverStatus = data.driverStatus as any;
          current.rejectionReason = data.rejectionReason;
          localStorage.setItem('foodbridge_user', JSON.stringify(current));
        }

        if (data.driverStatus === 'APPROVED') {
          onApproved();
        }
      }
    } catch {
      // Offline fallback: keep localStorage data
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();

    // Socket.IO live updates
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

      socket.on('driver_status_updated', (data: any) => {
        if (data.status === 'APPROVED') {
          const current = getCurrentUser();
          if (current) {
            current.driverStatus = 'APPROVED';
            localStorage.setItem('foodbridge_user', JSON.stringify(current));
          }
          setStatus('APPROVED');
          onApproved();
        } else if (data.status === 'REJECTED') {
          setStatus('REJECTED');
          setRejectionReason(data.reason || 'Not specified');
          const current = getCurrentUser();
          if (current) {
            current.driverStatus = 'REJECTED';
            current.rejectionReason = data.reason;
            localStorage.setItem('foodbridge_user', JSON.stringify(current));
          }
        }
      });
    } catch {
      // offline
    }

    return () => {
      if (socket) socket.disconnect();
    };
  }, [onApproved, currentUser]);

  const handleCancelRequest = async () => {
    setActionLoading(true);
    try {
      await cancelDriverRequest();
      setStatus('REJECTED');
      setRejectionReason('Request cancelled by driver');
      const current = getCurrentUser();
      if (current) {
        current.driverStatus = 'REJECTED';
        current.rejectionReason = 'Request cancelled by driver';
        localStorage.setItem('foodbridge_user', JSON.stringify(current));
      }
    } catch {
      // Fallback local cancel
      setStatus('REJECTED');
      setRejectionReason('Request cancelled by driver');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenReRequest = async () => {
    setModalError(null);
    try {
      const data = await getVerifiedNGOs();
      if (Array.isArray(data) && data.length > 0) {
        setNgos(data);
        setSelectedNgoId(data[0]._id);
      } else {
        setNgos([
          { _id: 'ngo-demo-1', organizationName: 'Madurai Food Aid Foundation' },
        ]);
        setSelectedNgoId('ngo-demo-1');
      }
    } catch {
      setNgos([
        { _id: 'ngo-demo-1', organizationName: 'Madurai Food Aid Foundation' },
      ]);
      setSelectedNgoId('ngo-demo-1');
    }
    setReRequestModalOpen(true);
  };

  const handleConfirmReRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (useInviteCode && (!inviteCode || inviteCode.trim().length < 4)) {
      setModalError(t('auth.inviteCodeInvalid'));
      return;
    }

    if (!useInviteCode && !selectedNgoId) {
      setModalError(t('auth.ngoOrCodeRequired'));
      return;
    }

    setActionLoading(true);
    try {
      await reRequestDriver({
        requestedNgoId: useInviteCode ? undefined : selectedNgoId,
        inviteCode: useInviteCode ? inviteCode.trim().toUpperCase() : undefined,
      });

      setStatus('PENDING_NGO_APPROVAL');
      setRejectionReason('');
      setCreatedAt(new Date().toISOString());

      const chosenNGO = ngos.find((n) => n._id === selectedNgoId);
      if (chosenNGO) {
        setNgoName(chosenNGO.organizationName || chosenNGO.name || 'NGO');
      }

      const current = getCurrentUser();
      if (current) {
        current.driverStatus = 'PENDING_NGO_APPROVAL';
        current.rejectionReason = undefined;
        localStorage.setItem('foodbridge_user', JSON.stringify(current));
      }

      setReRequestModalOpen(false);
    } catch (err: any) {
      setModalError(err.message || t('common.error'));
    } finally {
      setActionLoading(false);
    }
  };

  const formatRelativeTime = (timeStr?: string): string => {
    if (!timeStr) return t('driver.timeRecently');
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(timeStr).getTime()) / 1000));
    if (diffSec < 60) return `${diffSec}s`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d`;
  };

  if (loading) {
    return (
      <Card className="text-center py-12 max-w-lg mx-auto">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-charcoal-500">{t('common.loading')}</p>
      </Card>
    );
  }

  return (
    <div data-testid="driver-pending-card" className="max-w-md mx-auto space-y-6 pt-4">
      {status === 'REJECTED' ? (
        <Card className="space-y-4 border-l-4 border-red-500">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-6 h-6 text-error flex-shrink-0" />
            <div>
              <h2 className="text-lg font-bold text-charcoal">
                {t('driver.requestRejectedTitle')}
              </h2>
              <p className="text-xs text-charcoal-500">
                {t('driver.requestRejectedSubtitle')}
              </p>
            </div>
          </div>

          <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-error space-y-1">
            <span className="font-bold">{t('driver.rejectionReasonHeading')}:</span>
            <p>{rejectionReason || t('driver.noReasonProvided')}</p>
          </div>

          <Button fullWidth onClick={handleOpenReRequest}>
            {t('driver.requestAnotherNGO')}
          </Button>
        </Card>
      ) : (
        <Card className="space-y-5 border-l-4 border-accent text-center py-8 px-6">
          <div className="mx-auto w-12 h-12 bg-accent-50 rounded-full flex items-center justify-center">
            <Clock className="w-6 h-6 text-accent" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold text-charcoal">
              {t('driver.waitingApprovalTitle')}
            </h2>
            <p className="text-sm text-charcoal-600">
              {t('driver.waitingApprovalDesc', { ngoName })}
            </p>
            <p className="text-xs text-charcoal-400 font-mono pt-1">
              {t('driver.requestedTime', { time: formatRelativeTime(createdAt) })}
            </p>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <Button
              variant="outline"
              onClick={handleCancelRequest}
              loading={actionLoading}
              className="text-charcoal border-charcoal-300 hover:bg-charcoal-50"
            >
              {t('driver.cancelRequest')}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={fetchStatus}
            >
              {t('common.refresh')}
            </Button>
          </div>
        </Card>
      )}

      {/* Re-request Modal */}
      <Modal
        isOpen={reRequestModalOpen}
        onClose={() => setReRequestModalOpen(false)}
        title={t('driver.requestAnotherNGO')}
      >
        <form onSubmit={handleConfirmReRequest} className="space-y-4">
          {modalError && (
            <div className="p-2.5 text-xs bg-red-50 border border-red-200 text-error rounded">
              {modalError}
            </div>
          )}

          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-charcoal">
              {t('auth.whichNGO')}
            </label>
            <button
              type="button"
              onClick={() => setUseInviteCode(!useInviteCode)}
              className="text-xs text-primary hover:underline font-medium"
            >
              {useInviteCode ? t('auth.selectVerifiedNGO') : t('auth.haveInviteCode')}
            </button>
          </div>

          {useInviteCode ? (
            <Input
              label={t('auth.inviteCodeLabel')}
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="ABCD1234"
              maxLength={8}
            />
          ) : (
            <div>
              <select
                value={selectedNgoId}
                onChange={(e) => setSelectedNgoId(e.target.value)}
                className="w-full p-2.5 text-sm rounded border border-charcoal-200 bg-surface text-charcoal focus:outline-none focus:border-primary"
              >
                {ngos.map((n) => (
                  <option key={n._id} value={n._id}>
                    {n.organizationName || n.name} {n.address ? `(${n.address})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <p className="text-xs text-charcoal-500">
            {t('auth.ngoApprovalNotice')}
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setReRequestModalOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={actionLoading}>
              {t('common.submit')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default DriverPendingApproval;
