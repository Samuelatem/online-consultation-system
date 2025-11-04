import axios from 'axios';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:4000') + '/api/prescriptions';

// Get all prescriptions for a patient
export const getPatientPrescriptions = async (patientId) => {
  try {
    const response = await axios.get(`${API_URL}/patient/${patientId}`);
    return response.data.data;
  } catch (error) {
    console.error('Error fetching prescriptions:', error);
    throw error;
  }
};

// Create a new prescription
export const createPrescription = async (prescriptionData) => {
  try {
    const response = await axios.post(API_URL, prescriptionData);
    return response.data.data;
  } catch (error) {
    console.error('Error creating prescription:', error);
    throw error;
  }
};

// Update prescription status
export const updatePrescriptionStatus = async (id, status) => {
  try {
    const response = await axios.put(`${API_URL}/${id}/status`, { status });
    return response.data.data;
  } catch (error) {
    console.error('Error updating prescription status:', error);
    throw error;
  }
};

// Delete a prescription
export const deletePrescription = async (id) => {
  try {
    await axios.delete(`${API_URL}/${id}`);
    return true;
  } catch (error) {
    console.error('Error deleting prescription:', error);
    throw error;
  }
};
