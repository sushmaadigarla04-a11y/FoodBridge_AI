import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Input, Select, Badge, EmptyState } from '@/components/ui';
import { Search, UserCheck, UserX, RefreshCw, CheckCircle2 } from 'lucide-react';
import { getAdminUsers, toggleUserStatus, approveDriverRequest } from '@/services/api';

export const UsersPage: React.FC = () => {
  const { t } = useTranslation();
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await getAdminUsers(search, roleFilter);
      setUsers(data);
    } catch {
      // Fallback demo users list
      setUsers([
        {
          _id: 'u1',
          name: 'Madurai Heritage Kitchen',
          email: 'donor@foodbridge.org',
          role: 'donor',
          phone: '9876543211',
          isActive: true,
          createdAt: '2026-01-10T10:00:00Z',
        },
        {
          _id: 'u2',
          name: 'Madurai Food Aid Foundation',
          email: 'ngo@foodbridge.org',
          role: 'ngo',
          phone: '9876543212',
          isActive: true,
          isVerified: true,
          createdAt: '2026-01-11T12:00:00Z',
        },
        {
          _id: 'u3',
          name: 'Raju Selvam',
          email: 'driver@foodbridge.org',
          role: 'driver',
          phone: '9876543213',
          isActive: true,
          driverStatus: 'APPROVED',
          createdAt: '2026-01-12T09:00:00Z',
        },
        {
          _id: 'pending-drv-demo-1',
          name: 'Karthik Raja',
          email: 'pendingdriver@foodbridge.org',
          role: 'driver',
          phone: '9876543219',
          isActive: false,
          driverStatus: 'PENDING_NGO_APPROVAL',
          createdAt: '2026-01-12T10:00:00Z',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter]);

  const handleApproveDriver = async (driverId: string) => {
    try {
      await approveDriverRequest(driverId, '');
    } catch {
      // local update
    }
    setUsers((prev) =>
      prev.map((u) => (u._id === driverId ? { ...u, driverStatus: 'APPROVED', isActive: true } : u))
    );
  };

  const handleToggle = async (userId: string, currentStatus: boolean) => {
    try {
      await toggleUserStatus(userId, !currentStatus);
    } catch {
      // local update
    }
    setUsers((prev) =>
      prev.map((u) => (u._id === userId ? { ...u, isActive: !currentStatus } : u))
    );
  };

  const filtered = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (
      search &&
      !u.name.toLowerCase().includes(search.toLowerCase()) &&
      !u.email.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-charcoal">{t('admin.users')}</h1>
          <p className="text-sm text-charcoal-500 mt-1">{t('admin.manageUsers')}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
          onClick={loadUsers}
        >
          {t('common.retry')}
        </Button>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2">
          <Input
            placeholder={t('common.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-charcoal-400" />}
          />
        </div>
        <Select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          options={[
            { value: 'all', label: 'All roles' },
            { value: 'donor', label: 'Donors' },
            { value: 'ngo', label: 'NGOs' },
            { value: 'driver', label: 'Drivers' },
            { value: 'admin', label: 'Admins' },
          ]}
        />
      </div>

      {/* Users Table */}
      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-charcoal">
            <thead className="bg-surface-sunken border-b border-charcoal-200 uppercase font-semibold text-charcoal-500">
              <tr>
                <th className="p-3">{t('admin.user')}</th>
                <th className="p-3">{t('admin.role')}</th>
                <th className="p-3">{t('admin.phone')}</th>
                <th className="p-3">{t('admin.safetyStatus')}</th>
                <th className="p-3 text-right">{t('admin.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-charcoal-400">
                    <EmptyState title={t('common.noResults')} />
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u._id} className="hover:bg-surface-sunken">
                    <td className="p-3">
                      <p className="font-bold text-charcoal">{u.name}</p>
                      <p className="text-charcoal-400 text-[11px]">{u.email}</p>
                    </td>
                    <td className="p-3">
                      <Badge variant="default" className="uppercase text-[10px]">
                        {u.role}
                      </Badge>
                    </td>
                    <td className="p-3 text-charcoal-600">{u.phone || 'N/A'}</td>
                    <td className="p-3">
                      {u.role === 'driver' && u.driverStatus === 'PENDING_NGO_APPROVAL' ? (
                        <Badge variant="warning">
                          {t('admin.pendingVerification')}
                        </Badge>
                      ) : (
                        <Badge variant={u.isActive ? 'success' : 'default'}>
                          {u.isActive ? 'Active' : 'Suspended'}
                        </Badge>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {u.role === 'driver' && u.driverStatus === 'PENDING_NGO_APPROVAL' && (
                          <Button
                            size="sm"
                            variant="primary"
                            leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                            onClick={() => handleApproveDriver(u._id)}
                            style={{ borderRadius: '5px' }}
                          >
                            {t('admin.approveDriver')}
                          </Button>
                        )}
                        {u.role !== 'admin' && (
                          <Button
                            size="sm"
                            variant={u.isActive ? 'outline' : 'secondary'}
                            leftIcon={u.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                            onClick={() => handleToggle(u._id, u.isActive)}
                            style={{ borderRadius: '5px' }}
                          >
                            {u.isActive ? 'Suspend' : 'Reactivate'}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default UsersPage;
