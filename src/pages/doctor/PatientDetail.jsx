import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { ArrowLeft, FileText, Calendar, Plus, X } from 'lucide-react';
import { getPatientPrescriptions, createPrescription } from '../../services/prescriptionService';
import toast from 'react-hot-toast';

const PatientDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [isPrescriptionModalOpen, setIsPrescriptionModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [prescription, setPrescription] = useState({
    medication: '',
    dosage: '',
    frequency: '',
    duration: '',
    instructions: '',
    patientId: id
  });
  const [prescriptions, setPrescriptions] = useState([]);

  // Fetch patient details
  useEffect(() => {
    const fetchPatient = async () => {
      try {
        const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        const res = await fetch(`${base}/api/patients/${id}`);
        if (!res.ok) throw new Error('Patient not found');
        const data = await res.json();
        setPatient({
          id: data.id,
          name: data.user?.name || 'Patient',
          email: data.user?.email || '',
          age: data.age,
          gender: data.gender,
          conditions: [],
          medications: [],
          notes: data.medicalNotes || 'No notes available',
          appointments: data.appointments || []
        });
      } catch (error) {
        console.error('Failed to fetch patient:', error);
        toast.error('Failed to load patient details');
      } finally {
        setIsLoading(false);
      }
    };
    fetchPatient();
  }, [id]);

  // Fetch prescriptions
  useEffect(() => {
    const fetchPrescriptions = async () => {
      try {
        const data = await getPatientPrescriptions(id);
        setPrescriptions(data || []);
      } catch (error) {
        console.error('Failed to fetch prescriptions:', error);
      }
    };
    fetchPrescriptions();
  }, [id]);

  const handlePrescriptionChange = (e) => {
    const { name, value } = e.target;
    setPrescription(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePrescriptionSubmit = async (e) => {
    e.preventDefault();
    try {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      
      // Create prescription via API
      const res = await fetch(`${base}/api/prescriptions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medication: prescription.medication,
          dosage: prescription.dosage,
          frequency: prescription.frequency,
          duration: prescription.duration,
          instructions: prescription.instructions,
          doctorId: user?.id,
          patientId: patient?.user?.id || patient?.userId,
          status: 'active'
        })
      });

      if (!res.ok) throw new Error('Failed to create prescription');
      const newPrescription = await res.json();
      
      setPrescriptions(prev => [newPrescription, ...prev]);
      setPrescription({
        medication: '',
        dosage: '',
        frequency: '',
        duration: '',
        instructions: '',
        patientId: id
      });
      setIsPrescriptionModalOpen(false);
      toast.success('Prescription created successfully');
    } catch (error) {
      console.error('Failed to create prescription:', error);
      toast.error('Failed to create prescription');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <p className="text-gray-700 mb-4">Patient not found.</p>
        <Link to="/doctor/patients" className="btn-secondary inline-flex items-center"><ArrowLeft className="h-4 w-4 mr-1" />Back to patients</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link to="/doctor/patients" className="text-blue-600 hover:text-blue-700 inline-flex items-center mb-6"><ArrowLeft className="h-4 w-4 mr-1" />Back</Link>
      <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{patient.name}</h1>
            <p className="text-gray-600">{patient.gender}, {patient.age} yrs</p>
          </div>
          <div>
            <button 
              onClick={() => setIsPrescriptionModalOpen(true)}
              className="btn-primary inline-flex items-center"
            >
              <Plus className="h-4 w-4 mr-1"/> New Prescription
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h2 className="font-semibold mb-2">Medical Information</h2>
            <p className="text-gray-700">Age: {patient.age || 'N/A'} years</p>
            <p className="text-gray-700">Gender: {patient.gender || 'N/A'}</p>
            <p className="text-gray-700 mt-2">Email: {patient.email}</p>
          </div>
          <div>
            <h2 className="font-semibold mb-2">Appointments</h2>
            <p className="text-gray-700">{patient.appointments?.length || 0} total appointments</p>
          </div>
        </div>
        <div className="mt-6">
          <h2 className="font-semibold mb-2 inline-flex items-center"><FileText className="h-4 w-4 mr-1"/>Notes</h2>
          <p className="text-gray-700 mb-6">{patient.notes}</p>
          
          <div className="mt-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-semibold text-lg">Prescription History</h2>
              <button 
                onClick={() => setIsPrescriptionModalOpen(true)}
                className="btn-primary inline-flex items-center text-sm py-1.5 px-3"
              >
                <Plus className="h-4 w-4 mr-1"/> New Prescription
              </button>
            </div>
            {isLoading ? (
              <div className="flex justify-center items-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
              </div>
            ) : prescriptions.length > 0 ? (
              <div className="space-y-4">
                {prescriptions.map((rx) => (
                  <div key={rx.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-medium">{rx.medication}</h3>
                        <p className="text-sm text-gray-600">{rx.dosage} - {rx.frequency} for {rx.duration}</p>
                        {rx.instructions && (
                          <p className="text-sm text-gray-600 mt-1">Instructions: {rx.instructions}</p>
                        )}
                      </div>
                      <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                        {rx.status}
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-gray-500">
                      Prescribed on: {new Date(rx.prescribedAt).toLocaleDateString()} by {rx.doctor?.name || 'Dr. Unknown'}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">No prescriptions found for this patient.</p>
            )}
          </div>
        </div>

        {/* Prescription Modal */}
        {isPrescriptionModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
              <div className="flex justify-between items-center border-b p-4">
                <h3 className="text-lg font-medium">New Prescription</h3>
                <button 
                  onClick={() => setIsPrescriptionModalOpen(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handlePrescriptionSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Medication Name *</label>
                    <input
                      type="text"
                      name="medication"
                      value={prescription.medication}
                      onChange={handlePrescriptionChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g., Amoxicillin 500mg"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Dosage *</label>
                    <input
                      type="text"
                      name="dosage"
                      value={prescription.dosage}
                      onChange={handlePrescriptionChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g., 1 tablet"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Frequency *</label>
                    <input
                      type="text"
                      name="frequency"
                      value={prescription.frequency}
                      onChange={handlePrescriptionChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g., 3 times daily"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Duration *</label>
                    <input
                      type="text"
                      name="duration"
                      value={prescription.duration}
                      onChange={handlePrescriptionChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g., 7 days"
                      required
                    />
                  </div>
                  
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Special Instructions</label>
                    <textarea
                      name="instructions"
                      value={prescription.instructions}
                      onChange={handlePrescriptionChange}
                      rows="3"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g., Take after meals with a glass of water"
                    />
                    <p className="mt-1 text-xs text-gray-500">Additional instructions for the patient (optional)</p>
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 mt-6">
                  <button
                    type="button"
                    onClick={() => setIsPrescriptionModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    disabled={isLoading}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 inline-flex items-center"
                  >
                    {isLoading ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Saving...
                      </>
                    ) : (
                      'Save Prescription'
                    )}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Dosage</label>
                    <input
                      type="text"
                      name="dosage"
                      value={prescription.dosage}
                      onChange={handlePrescriptionChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      placeholder="e.g., 500mg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Frequency</label>
                    <input
                      type="text"
                      name="frequency"
                      value={prescription.frequency}
                      onChange={handlePrescriptionChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      placeholder="e.g., Twice daily"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Duration</label>
                  <input
                    type="text"
                    name="duration"
                    value={prescription.duration}
                    onChange={handlePrescriptionChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    placeholder="e.g., 7 days"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Instructions (Optional)</label>
                  <textarea
                    name="instructions"
                    value={prescription.instructions}
                    onChange={handlePrescriptionChange}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    placeholder="Additional instructions for the patient..."
                  />
                </div>
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsPrescriptionModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                  >
                    Save Prescription
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientDetail;
