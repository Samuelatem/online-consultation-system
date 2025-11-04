import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { FileText, Download, Calendar, User, Upload, Plus } from 'lucide-react';
import toast from 'react-hot-toast';

const MedicalRecords = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    title: '',
    type: 'lab_result',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  useEffect(() => {
    loadRecords();
  }, [user?.id]);

  const loadRecords = async () => {
    try {
      setLoading(true);
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/patients/${user?.id}/records`);
      
      if (res.ok) {
        const data = await res.json();
        setRecords(data);
      } else {
        // Mock data for demonstration
        setRecords([
          {
            id: 1,
            title: 'Blood Test Results',
            type: 'lab_result',
            date: '2025-09-15',
            doctor: 'Dr. Sarah Johnson',
            notes: 'All values within normal range',
            fileUrl: null
          },
          {
            id: 2,
            title: 'X-Ray Chest',
            type: 'imaging',
            date: '2025-08-20',
            doctor: 'Dr. Michael Chen',
            notes: 'No abnormalities detected',
            fileUrl: null
          },
          {
            id: 3,
            title: 'Annual Checkup',
            type: 'consultation',
            date: '2025-07-10',
            doctor: 'Dr. Emily Williams',
            notes: 'Patient in good health',
            fileUrl: null
          }
        ]);
      }
    } catch (error) {
      console.error('Error loading records:', error);
      toast.error('Failed to load medical records');
    } finally {
      setLoading(false);
    }
  };

  const uploadRecord = async () => {
    if (!uploadForm.title || !uploadForm.type) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/patients/${user?.id}/records`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...uploadForm,
          patientId: user?.id
        })
      });

      if (res.ok) {
        toast.success('Record uploaded successfully');
        setShowUploadModal(false);
        setUploadForm({
          title: '',
          type: 'lab_result',
          date: new Date().toISOString().split('T')[0],
          notes: ''
        });
        loadRecords();
      } else {
        toast.error('Failed to upload record');
      }
    } catch (error) {
      console.error('Error uploading record:', error);
      toast.error('Failed to upload record');
    }
  };

  const getRecordIcon = (type) => {
    switch (type) {
      case 'lab_result':
        return '🔬';
      case 'imaging':
        return '🩻';
      case 'prescription':
        return '💊';
      case 'consultation':
        return '🏥';
      default:
        return '📄';
    }
  };

  const getRecordColor = (type) => {
    switch (type) {
      case 'lab_result':
        return 'bg-blue-50 border-blue-200';
      case 'imaging':
        return 'bg-purple-50 border-purple-200';
      case 'prescription':
        return 'bg-green-50 border-green-200';
      case 'consultation':
        return 'bg-yellow-50 border-yellow-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Medical Records</h1>
            <p className="text-gray-600 mt-2">Your complete health history</p>
          </div>
          <button
            onClick={() => setShowUploadModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors flex items-center"
          >
            <Plus className="h-5 w-5 mr-1" />
            Add Record
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl mb-2">🔬</div>
            <div className="text-2xl font-bold text-gray-900">
              {records.filter(r => r.type === 'lab_result').length}
            </div>
            <div className="text-sm text-gray-600">Lab Results</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl mb-2">🩻</div>
            <div className="text-2xl font-bold text-gray-900">
              {records.filter(r => r.type === 'imaging').length}
            </div>
            <div className="text-sm text-gray-600">Imaging</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl mb-2">💊</div>
            <div className="text-2xl font-bold text-gray-900">
              {records.filter(r => r.type === 'prescription').length}
            </div>
            <div className="text-sm text-gray-600">Prescriptions</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-3xl mb-2">🏥</div>
            <div className="text-2xl font-bold text-gray-900">
              {records.filter(r => r.type === 'consultation').length}
            </div>
            <div className="text-sm text-gray-600">Consultations</div>
          </div>
        </div>

        {/* Records List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          </div>
        ) : records.length > 0 ? (
          <div className="space-y-4">
            {records.map((record) => (
              <div
                key={record.id}
                className={`border-2 rounded-lg p-6 ${getRecordColor(record.type)}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className="text-4xl">{getRecordIcon(record.type)}</div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{record.title}</h3>
                      <div className="flex items-center text-sm text-gray-600 mt-1 space-x-4">
                        <span className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          {new Date(record.date).toLocaleDateString()}
                        </span>
                        {record.doctor && (
                          <span className="flex items-center">
                            <User className="h-4 w-4 mr-1" />
                            {record.doctor}
                          </span>
                        )}
                      </div>
                      {record.notes && (
                        <p className="text-sm text-gray-700 mt-2">{record.notes}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="px-3 py-1 text-xs font-semibold rounded-full bg-white text-gray-700 capitalize">
                      {record.type.replace('_', ' ')}
                    </span>
                    {record.fileUrl && (
                      <button className="text-blue-600 hover:text-blue-700">
                        <Download className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No medical records yet</p>
            <p className="text-sm text-gray-400 mt-2">Records will appear here as you receive care</p>
          </div>
        )}

        {/* Upload Modal */}
        {showUploadModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-md w-full">
              <div className="p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Add Medical Record</h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Title *
                    </label>
                    <input
                      type="text"
                      value={uploadForm.title}
                      onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                      placeholder="e.g., Blood Test Results"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Type *
                    </label>
                    <select
                      value={uploadForm.type}
                      onChange={(e) => setUploadForm({ ...uploadForm, type: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="lab_result">Lab Result</option>
                      <option value="imaging">Imaging</option>
                      <option value="prescription">Prescription</option>
                      <option value="consultation">Consultation Notes</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date *
                    </label>
                    <input
                      type="date"
                      value={uploadForm.date}
                      onChange={(e) => setUploadForm({ ...uploadForm, date: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Notes
                    </label>
                    <textarea
                      value={uploadForm.notes}
                      onChange={(e) => setUploadForm({ ...uploadForm, notes: e.target.value })}
                      placeholder="Additional notes or details"
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Upload File (Optional)
                    </label>
                    <div className="border-2 border-dashed border-gray-300 rounded-md p-6 text-center">
                      <Upload className="h-10 w-10 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-600">Click to upload or drag and drop</p>
                      <p className="text-xs text-gray-500 mt-1">PDF, JPG, PNG up to 10MB</p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => {
                      setShowUploadModal(false);
                      setUploadForm({
                        title: '',
                        type: 'lab_result',
                        date: new Date().toISOString().split('T')[0],
                        notes: ''
                      });
                    }}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={uploadRecord}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                  >
                    Add Record
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MedicalRecords;
