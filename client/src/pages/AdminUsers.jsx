import React, { useEffect, useState, useCallback } from 'react';
import { UserCheck, UserX } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import SearchBar from '../components/SearchBar';
import Select from '../components/Select';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, getRoleLabel } from '../utils/formatters';

const AdminUsers = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users', {
        params: {
          search: search.trim(),
          role: roleFilter,
          status: statusFilter,
          page,
          limit: 12
        }
      });
      setUsers(res.data.data.users);
      setPagination(res.data.data.pagination);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to load users' });
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleToggleStatus = async (targetUser) => {
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.put(`/admin/users/${targetUser._id}/status`, {
        isActive: !targetUser.isActive
      });
      setFeedback({ type: 'success', text: res.data.message });
      loadUsers();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update account status'
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">User & Host Management</h1>
          <p className="text-sm text-slate-400 mt-1">
            Inspect students, quiz creators, and activate or deactivate platform accounts.
          </p>
        </div>

        {feedback.text && (
          <div
            className={`text-sm px-4 py-3 rounded-xl border ${
              feedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-red-500/10 border-red-500/30 text-red-400'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="glass rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <SearchBar
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, email, or institution..."
            />
          </div>
          <div className="md:col-span-3">
            <Select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              placeholder="All Roles"
              options={[
                { value: 'student', label: 'Students' },
                { value: 'host', label: 'Quiz Creators / Hosts' },
                { value: 'admin', label: 'Administrators' }
              ]}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              placeholder="All Statuses"
              options={[
                { value: 'active', label: 'Active Accounts' },
                { value: 'inactive', label: 'Deactivated Accounts' }
              ]}
            />
          </div>
        </div>

        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader size="lg" />
          </div>
        ) : (
          <Card>
            <Table
              headers={['User', 'Role', 'Institution', 'Status', 'Joined', 'Actions']}
              data={users}
              emptyMessage="No users match your search criteria."
              renderRow={(u) => {
                const isSelf = String(u._id) === String(currentUser?._id);
                return (
                  <tr key={u._id} className="hover:bg-slate-800/30">
                    <td className="px-5 py-4">
                      <p className="text-sm font-bold text-slate-100">{u.name}</p>
                      <p className="text-xs text-slate-400">{u.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={u.role === 'admin' ? 'danger' : u.role === 'host' ? 'info' : 'primary'}>
                        {getRoleLabel(u.role)}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-300">{u.institution || '-'}</td>
                    <td className="px-5 py-4">
                      <Badge variant={u.isActive ? 'success' : 'secondary'}>
                        {u.isActive ? 'Active' : 'Deactivated'}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-400">{formatDate(u.createdAt)}</td>
                    <td className="px-5 py-4">
                      {isSelf ? (
                        <span className="text-xs text-slate-500">Current Admin</span>
                      ) : (
                        <Button
                          size="sm"
                          variant={u.isActive ? 'danger' : 'success'}
                          onClick={() => handleToggleStatus(u)}
                          className="space-x-1.5"
                        >
                          {u.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
                          <span>{u.isActive ? 'Deactivate' : 'Activate'}</span>
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              }}
            />
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(p) => setPage(p)}
              className="mt-4"
            />
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminUsers;
