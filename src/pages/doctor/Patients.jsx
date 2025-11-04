import React, { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users } from 'lucide-react';

const Patients = () => {
  const [query, setQuery] = useState('');

  const [patients, setPatients] = useState([]);
  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const res = await fetch('http://localhost:4000/api/patients');
        if (!res.ok) return;
        const data = await res.json();
        setPatients(Array.isArray(data) ? data : []);
      } catch {}
    };
    fetchPatients();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(p =>
      p.user?.name?.toLowerCase().includes(q) || String(p.id).includes(q)
    );
  }, [query, patients]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <Users className="h-6 w-6 text-blue-600 mr-2" /> Patients
        </h1>
      </div>

      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="relative">
          <Search className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patients by name or ID..."
            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((p) => (
          <div key={p.id} className="bg-white rounded-lg shadow p-5 border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-gray-900">{p.user?.name || 'Patient'}</h3>
              <span className="text-xs text-gray-500">ID: {p.id}</span>
            </div>
            <p className="text-sm text-gray-600">{p.gender || 'N/A'}, {p.age || 'N/A'} yrs</p>
            <div className="mt-4 flex justify-end">
              <Link to={`/doctor/patients/${p.id}`} className="btn-primary">View details</Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Patients;
