import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Calendar, Clock, Plus, Trash2, Save } from 'lucide-react';
import toast from 'react-hot-toast';

const Availability = () => {
  const { user } = useAuth();
  const [availabilitySlots, setAvailabilitySlots] = useState([]);
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [loading, setLoading] = useState(false);

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const timeSlots = Array.from({ length: 24 }, (_, i) => {
    const hour = i.toString().padStart(2, '0');
    return [`${hour}:00`, `${hour}:30`];
  }).flat();

  useEffect(() => {
    loadAvailability();
  }, [user?.id]);

  const loadAvailability = async () => {
    try {
      setLoading(true);
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/doctors/${user?.id}/availability`);
      
      if (res.ok) {
        const data = await res.json();
        setAvailabilitySlots(data);
      } else {
        // Initialize with default slots if none exist
        setAvailabilitySlots([
          { day: 'Monday', startTime: '09:00', endTime: '17:00' },
          { day: 'Tuesday', startTime: '09:00', endTime: '17:00' },
          { day: 'Wednesday', startTime: '09:00', endTime: '17:00' },
          { day: 'Thursday', startTime: '09:00', endTime: '17:00' },
          { day: 'Friday', startTime: '09:00', endTime: '17:00' },
        ]);
      }
    } catch (error) {
      console.error('Error loading availability:', error);
      toast.error('Failed to load availability');
    } finally {
      setLoading(false);
    }
  };

  const addTimeSlot = () => {
    if (!selectedDay || !startTime || !endTime) {
      toast.error('Please select day and time range');
      return;
    }

    if (startTime >= endTime) {
      toast.error('End time must be after start time');
      return;
    }

    const newSlot = {
      id: Date.now(),
      day: selectedDay,
      startTime,
      endTime
    };

    setAvailabilitySlots([...availabilitySlots, newSlot]);
    toast.success('Time slot added');
  };

  const removeTimeSlot = (id) => {
    setAvailabilitySlots(availabilitySlots.filter(slot => slot.id !== id));
    toast.success('Time slot removed');
  };

  const saveAvailability = async () => {
    try {
      setLoading(true);
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/doctors/${user?.id}/availability`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ slots: availabilitySlots })
      });

      if (res.ok) {
        toast.success('Availability saved successfully');
      } else {
        toast.error('Failed to save availability');
      }
    } catch (error) {
      console.error('Error saving availability:', error);
      toast.error('Failed to save availability');
    } finally {
      setLoading(false);
    }
  };

  const groupedSlots = availabilitySlots.reduce((acc, slot) => {
    if (!acc[slot.day]) {
      acc[slot.day] = [];
    }
    acc[slot.day].push(slot);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Set Your Availability</h1>
          <p className="text-gray-600 mt-2">
            Configure your working hours for patient appointments
          </p>
        </div>

        {/* Add New Time Slot */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Add Time Slot</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Day
              </label>
              <select
                value={selectedDay}
                onChange={(e) => setSelectedDay(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {daysOfWeek.map(day => (
                  <option key={day} value={day}>{day}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Time
              </label>
              <select
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {timeSlots.map(time => (
                  <option key={time} value={time}>{time}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Time
              </label>
              <select
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {timeSlots.map(time => (
                  <option key={time} value={time}>{time}</option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={addTimeSlot}
                className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors flex items-center justify-center"
              >
                <Plus className="h-5 w-5 mr-1" />
                Add Slot
              </button>
            </div>
          </div>
        </div>

        {/* Current Availability */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Current Availability</h2>
            <button
              onClick={saveAvailability}
              disabled={loading}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors flex items-center disabled:opacity-50"
            >
              <Save className="h-5 w-5 mr-1" />
              Save Changes
            </button>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            </div>
          ) : (
            <div className="space-y-4">
              {daysOfWeek.map(day => (
                <div key={day} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-gray-900 flex items-center">
                      <Calendar className="h-5 w-5 mr-2 text-blue-600" />
                      {day}
                    </h3>
                  </div>
                  
                  {groupedSlots[day] && groupedSlots[day].length > 0 ? (
                    <div className="space-y-2">
                      {groupedSlots[day].map((slot) => (
                        <div
                          key={slot.id}
                          className="flex items-center justify-between bg-blue-50 px-4 py-2 rounded-md"
                        >
                          <div className="flex items-center text-sm text-gray-700">
                            <Clock className="h-4 w-4 mr-2 text-blue-600" />
                            <span className="font-medium">{slot.startTime}</span>
                            <span className="mx-2">-</span>
                            <span className="font-medium">{slot.endTime}</span>
                          </div>
                          <button
                            onClick={() => removeTimeSlot(slot.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 italic">No availability set</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Setup Options */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-lg p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Quick Setup</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => {
                setAvailabilitySlots([
                  { id: Date.now() + 1, day: 'Monday', startTime: '09:00', endTime: '17:00' },
                  { id: Date.now() + 2, day: 'Tuesday', startTime: '09:00', endTime: '17:00' },
                  { id: Date.now() + 3, day: 'Wednesday', startTime: '09:00', endTime: '17:00' },
                  { id: Date.now() + 4, day: 'Thursday', startTime: '09:00', endTime: '17:00' },
                  { id: Date.now() + 5, day: 'Friday', startTime: '09:00', endTime: '17:00' },
                ]);
                toast.success('Weekdays 9 AM - 5 PM set');
              }}
              className="bg-white px-4 py-3 rounded-md hover:shadow-md transition-shadow text-sm font-medium text-gray-700"
            >
              Weekdays 9 AM - 5 PM
            </button>
            
            <button
              onClick={() => {
                const allDays = daysOfWeek.map((day, i) => ({
                  id: Date.now() + i,
                  day,
                  startTime: '08:00',
                  endTime: '20:00'
                }));
                setAvailabilitySlots(allDays);
                toast.success('All week 8 AM - 8 PM set');
              }}
              className="bg-white px-4 py-3 rounded-md hover:shadow-md transition-shadow text-sm font-medium text-gray-700"
            >
              All Week 8 AM - 8 PM
            </button>
            
            <button
              onClick={() => {
                setAvailabilitySlots([]);
                toast.success('All slots cleared');
              }}
              className="bg-white px-4 py-3 rounded-md hover:shadow-md transition-shadow text-sm font-medium text-red-600"
            >
              Clear All
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Availability;
