import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, User, Stethoscope, Video } from 'lucide-react';
import toast from 'react-hot-toast';

const Consultations = () => {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ['admin-consultations'],
    queryFn: async () => {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/appointments`);
      if (!res.ok) throw new Error('Failed to fetch consultations');
      return res.json();
    }
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }) => {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/admin/appointments/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (!res.ok) throw new Error('Failed to update status');
      return res.json();
    },
    onSuccess: () => {
      toast.success('Consultation status updated');
      queryClient.invalidateQueries({ queryKey: ['admin-consultations'] });
    },
    onError: (e) => toast.error(e.message || 'Update failed')
  });

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return appointments;
    return (appointments || []).filter(a => a.status === statusFilter);
  }, [appointments, statusFilter]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Consultations</h1>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200 flex items-center justify-between">
            <p className="text-gray-600">Total: {filtered.length}{statusFilter !== 'all' ? ` (filtered)` : ''}</p>
            <div className="flex items-center space-x-2">
              <label className="text-sm text-gray-700">Status:</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="all">All</option>
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
          <div className="divide-y">
            {isLoading ? (
              <p className="p-6 text-sm text-gray-500">Loading...</p>
            ) : filtered.length === 0 ? (
              <p className="p-6 text-sm text-gray-500">No consultations found.</p>
            ) : (
              filtered.map((a) => (
                <div key={a.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center text-sm text-gray-700">
                      <User className="h-4 w-4 mr-2 text-blue-600" />
                      <span>{a.patient?.user?.name || 'Patient'}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-700">
                      <Stethoscope className="h-4 w-4 mr-2 text-green-600" />
                      <span>{a.doctor?.user?.name || 'Doctor'}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-700">
                      <Calendar className="h-4 w-4 mr-2" />
                      <span>{new Date(a.date).toLocaleDateString()} • {a.timeLabel}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${a.status === 'confirmed' ? 'bg-green-100 text-green-800' : a.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'}`}>
                      {a.status}
                    </span>
                    {a.type === 'video' && (
                      <span className="inline-flex items-center ml-2 text-xs text-purple-700 bg-purple-100 px-2 py-1 rounded-full">
                        <Video className="h-3 w-3 mr-1" /> Video
                      </span>
                    )}
                    <div className="mt-2 space-x-2">
                      {a.status !== 'confirmed' && (
                        <button
                          onClick={() => updateStatus.mutate({ id: a.id, status: 'confirmed' })}
                          disabled={updateStatus.isLoading}
                          className="text-xs px-3 py-1 rounded-md bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          Confirm
                        </button>
                      )}
                      {a.status !== 'cancelled' && (
                        <button
                          onClick={() => updateStatus.mutate({ id: a.id, status: 'cancelled' })}
                          disabled={updateStatus.isLoading}
                          className="text-xs px-3 py-1 rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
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

export default Consultations;
