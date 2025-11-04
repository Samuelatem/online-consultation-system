import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, Stethoscope, CalendarDays, LayoutGrid } from 'lucide-react';
import { mockDoctors } from '../../data/mockDoctors';
import { mockPatients } from '../../data/mockPatients';

const AdminDashboard = () => {
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);

  useEffect(() => {
    // In a real app, fetch from API
    setDoctors(mockDoctors);
    setPatients(mockPatients);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">Manage doctors, patients and consultations</p>
        </div>

        {/* Recent Registrations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Doctors List */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Recent Doctor Registrations</h2>
              <Link to="/admin/doctors" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                View all
              </Link>
            </div>
            <div className="divide-y">
              {doctors.slice(0, 5).map(doctor => (
                <Link key={doctor.id} to={`/admin/doctors/${doctor.id}`} className="block p-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">{doctor.name}</h3>
                      <p className="text-sm text-gray-600">{doctor.specialty}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">{doctor.experience}</p>
                      {doctor.verified && (
                        <span className="inline-flex items-center text-xs text-green-600">
                          <span className="w-2 h-2 bg-green-600 rounded-full mr-1"></span>
                          Verified
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
              {doctors.length === 0 && (
                <div className="p-6 text-center text-gray-500">No doctors registered</div>
              )}
            </div>
          </div>

          {/* Patients List */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Recent Patient Registrations</h2>
              <Link to="/admin/patients" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                View all
              </Link>
            </div>
            <div className="divide-y">
              {patients.slice(0, 5).map(patient => (
                <Link key={patient.id} to={`/admin/patients/${patient.id}`} className="block p-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">{patient.name}</h3>
                      <p className="text-sm text-gray-600">{patient.age} years, {patient.gender}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">Last visit: {patient.lastVisit}</p>
                      <p className="text-xs text-gray-500">{patient.conditions?.[0] || 'No conditions'}</p>
                    </div>
                  </div>
                </Link>
              ))}
              {patients.length === 0 && (
                <div className="p-6 text-center text-gray-500">No patients registered</div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link to="/admin/doctors" className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow">
            <div className="flex items-center">
              <Stethoscope className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <h3 className="font-semibold text-gray-900">Doctors</h3>
                <p className="text-sm text-gray-600">Browse and manage doctors</p>
              </div>
            </div>
          </Link>

          <Link to="/admin/patients" className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-green-600 mr-3" />
              <div>
                <h3 className="font-semibold text-gray-900">Patients</h3>
                <p className="text-sm text-gray-600">Browse and manage patients</p>
              </div>
            </div>
          </Link>

          <Link to="/admin/consultations" className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow">
            <div className="flex items-center">
              <CalendarDays className="h-8 w-8 text-purple-600 mr-3" />
              <div>
                <h3 className="font-semibold text-gray-900">Consultations</h3>
                <p className="text-sm text-gray-600">View upcoming and past consultations</p>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
