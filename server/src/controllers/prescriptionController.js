const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Create a new prescription
const createPrescription = async (req, res) => {
  try {
    const { medication, dosage, frequency, duration, instructions, patientId, appointmentId } = req.body;
    const doctorId = req.user.id; // Assuming you have authentication middleware that sets req.user

    const prescription = await prisma.prescription.create({
      data: {
        medication,
        dosage,
        frequency,
        duration,
        instructions,
        doctorId,
        patientId: parseInt(patientId),
        appointmentId: appointmentId ? parseInt(appointmentId) : null,
      },
      include: {
        doctor: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        patient: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      data: prescription
    });
  } catch (error) {
    console.error('Error creating prescription:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create prescription',
      error: error.message
    });
  }
};

// Get all prescriptions for a patient
const getPatientPrescriptions = async (req, res) => {
  try {
    const { patientId } = req.params;

    const prescriptions = await prisma.prescription.findMany({
      where: { patientId: parseInt(patientId) },
      orderBy: { prescribedAt: 'desc' },
      include: {
        doctor: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    res.status(200).json({
      success: true,
      count: prescriptions.length,
      data: prescriptions
    });
  } catch (error) {
    console.error('Error fetching prescriptions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch prescriptions',
      error: error.message
    });
  }
};

// Update prescription status
const updatePrescriptionStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const updatedPrescription = await prisma.prescription.update({
      where: { id: parseInt(id) },
      data: { status }
    });

    res.status(200).json({
      success: true,
      data: updatedPrescription
    });
  } catch (error) {
    console.error('Error updating prescription:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update prescription',
      error: error.message
    });
  }
};

// Delete a prescription
const deletePrescription = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.prescription.delete({
      where: { id: parseInt(id) }
    });

    res.status(200).json({
      success: true,
      message: 'Prescription deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting prescription:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete prescription',
      error: error.message
    });
  }
};

module.exports = {
  createPrescription,
  getPatientPrescriptions,
  updatePrescriptionStatus,
  deletePrescription
};
