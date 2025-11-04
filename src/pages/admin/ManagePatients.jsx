import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { User } from 'lucide-react';
import toast from 'react-hot-toast';

const ManagePatients = () => {
  const queryClient = useQueryClient();

  const { data: patients = [], isLoading } = useQuery({
    queryKey: ['admin-patients'],
    queryFn: async () => {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/patients`);
      if (!res.ok) throw new Error('Failed to fetch patients');
      return res.json();
    }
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
      queryClient.invalidateQueries({ queryKey: ['admin-patients'] });
    },
    onError: (e) => toast.error(e.message || 'Update failed')
  });

  const deleteMutation = useMutation({
    mutationFn: async (patientId) => {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/admin/patients/${patientId}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to delete patient');
      return res.json();
    },
    onSuccess: () => {
      toast.success('Patient deleted');
      queryClient.invalidateQueries({ queryKey: ['admin-patients'] });
    },
    onError: (e) => toast.error(e.message || 'Delete failed')
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Manage Patients</h1>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200 flex items-center justify-between">
            <p className="text-gray-600">Total: {patients.length}</p>
          </div>
          <div className="divide-y">
            {isLoading ? (
              <p className="p-6 text-sm text-gray-500">Loading...</p>
            ) : patients.length === 0 ? (
              <p className="p-6 text-sm text-gray-500">No patients found.</p>
            ) : (
              patients.map((p) => (
                <div key={p.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <User className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{p.user?.name || p.name || 'Patient'}</p>
                      {p.email && <p className="text-sm text-gray-600">{p.email}</p>}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => {
                        const uid = p.user?.id || p.userId;
                        if (!uid) return toast.error('Missing user id');
                        blockMutation.mutate({ userId: uid, blocked: !p.user?.blocked });
                      }}
                      disabled={blockMutation.isLoading}
                      className={`text-xs px-3 py-1 rounded-md ${p.user?.blocked ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'} text-white disabled:opacity-50`}
                    >
                      {p.user?.blocked ? 'Unblock' : 'Block'}
                    </button>
                    <button
                      onClick={() => {
                        if (!confirm('Delete this patient? This action cannot be undone.')) return;
                        deleteMutation.mutate(p.id);
                      }}
                      disabled={deleteMutation.isLoading}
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

export default ManagePatients;
