import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Stethoscope, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const ManageDoctors = () => {
  const queryClient = useQueryClient();

  const { data: doctors = [], isLoading } = useQuery({
    queryKey: ['admin-doctors'],
    queryFn: async () => {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/doctors`);
      if (!res.ok) throw new Error('Failed to fetch doctors');
      return res.json();
    }
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId) => {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/admin/users/${userId}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to delete user');
      return res.json();
    },
    onSuccess: () => {
      toast.success('User deleted');
      queryClient.invalidateQueries({ queryKey: ['admin-doctors'] });
    },
    onError: (e) => toast.error(e.message || 'Delete failed')
  });

  const verifyMutation = useMutation({
    mutationFn: async (doctorId) => {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/admin/doctors/${doctorId}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!res.ok) throw new Error('Failed to verify doctor');
      return res.json();
    },
    onSuccess: () => {
      toast.success('Doctor verified');
      queryClient.invalidateQueries({ queryKey: ['admin-doctors'] });
    },
    onError: (e) => toast.error(e.message || 'Verification failed')
  });

  const blockMutation = useMutation({
    mutationFn: async ({ userId, blocked }) => {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/admin/users/${userId}/block`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blocked })
      });
      if (!res.ok) throw new Error('Failed to update block status');
      return res.json();
    },
    onSuccess: () => {
      toast.success('User status updated');
      queryClient.invalidateQueries({ queryKey: ['admin-doctors'] });
    },
    onError: (e) => toast.error(e.message || 'Update failed')
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Manage Doctors</h1>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200 flex items-center justify-between">
            <p className="text-gray-600">Total: {doctors.length}</p>
          </div>
          <div className="divide-y">
            {isLoading ? (
              <p className="p-6 text-sm text-gray-500">Loading...</p>
            ) : doctors.length === 0 ? (
              <p className="p-6 text-sm text-gray-500">No doctors found.</p>
            ) : (
              doctors.map((d) => (
                <div key={d.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <Stethoscope className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{d.user?.name || 'Doctor'}</p>
                      <p className="text-sm text-gray-600">{d.specialty}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    {d.verified ? (
                      <span className="inline-flex items-center text-xs text-green-700 bg-green-100 px-2 py-1 rounded-full">
                        <CheckCircle className="h-3 w-3 mr-1" /> Verified
                      </span>
                    ) : (
                      <button
                        onClick={() => verifyMutation.mutate(d.id)}
                        disabled={verifyMutation.isLoading}
                        className="text-xs px-3 py-1 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        Verify
                      </button>
                    )}
                    <button
                      onClick={() => {
                        const uid = d.user?.id || d.userId;
                        if (!uid) return toast.error('Missing user id');
                        blockMutation.mutate({ userId: uid, blocked: !d.user?.blocked });
                      }}
                      disabled={blockMutation.isLoading}
                      className={`text-xs px-3 py-1 rounded-md ${d.user?.blocked ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'} text-white disabled:opacity-50`}
                    >
                      {d.user?.blocked ? 'Unblock' : 'Block'}
                    </button>
                    <button
                      onClick={() => {
                        const uid = d.user?.id || d.userId;
                        if (!uid) return toast.error('Missing user id');
                        if (!confirm('Delete this user? This action cannot be undone.')) return;
                        deleteUserMutation.mutate(uid);
                      }}
                      disabled={deleteUserMutation.isLoading}
                      className="text-xs px-3 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-800 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManageDoctors;
