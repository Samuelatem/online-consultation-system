# 🧪 MedConsult Real-Time Testing Guide

## Prerequisites
✅ Backend running on http://localhost:4000
✅ Frontend running on http://localhost:5173
✅ Database seeded with test data

---

## 🎯 Test Scenario 1: Appointment Booking (Real-Time)

### Setup
1. **Browser Window 1**: Login as **Doctor**
   - Username: doctor@test.com
   - Navigate to: `/doctor/dashboard`

2. **Browser Window 2**: Login as **Patient**
   - Username: patient@test.com
   - Navigate to: `/patient/dashboard`

### Test Steps
1. **Patient** (Window 2):
   - Click "Find Doctors"
   - Select a doctor
   - Click "Book Appointment"
   - Fill in appointment details
   - Submit booking

2. **Expected Results**:
   - ✅ Patient sees success toast: "Appointment booked successfully"
   - ✅ **Doctor dashboard (Window 1) INSTANTLY shows**:
     - New item in "Pending Appointments" section
     - Toast notification: "New appointment request received"
     - No page refresh needed!

3. **Doctor** (Window 1):
   - Click "Approve" on the pending appointment

4. **Expected Results**:
   - ✅ Doctor sees: "Appointment approved successfully"
   - ✅ **Patient dashboard (Window 2) INSTANTLY shows**:
     - Notification in notification panel
     - Toast: "Your appointment has been approved"
     - Appointment status changes to "confirmed"

---

## 🎯 Test Scenario 2: Real-Time Messaging

### Test Steps
1. **Both Windows**: Navigate to `/messages`

2. **Patient** (Window 2):
   - Type a message: "Hello Doctor, I have a question"
   - Click Send

3. **Expected Results**:
   - ✅ **Doctor (Window 1) INSTANTLY receives**:
     - Message appears in conversation
     - Toast notification
     - No refresh needed!

4. **Doctor** (Window 1):
   - Reply: "How can I help you?"

5. **Expected Results**:
   - ✅ **Patient (Window 2) INSTANTLY sees** the reply

---

## 🎯 Test Scenario 3: Appointment Status Changes

### Test Steps
1. **Doctor Dashboard**:
   - Go to pending appointments
   - Click "Reschedule" on an appointment
   - Select new date and time
   - Confirm reschedule

2. **Expected Results**:
   - ✅ **Patient INSTANTLY receives**:
     - Toast: "Your appointment has been rescheduled..."
     - Notification with old and new times
     - Dashboard updates automatically

---

## 🎯 Test Scenario 4: Doctor Features

### A. Set Availability
1. Navigate to `/doctor/availability`
2. Add time slots (e.g., Monday 9 AM - 5 PM)
3. Click "Save Changes"
4. **Expected**: Success toast + slots saved

### B. Create Prescription
1. Navigate to `/doctor/prescriptions`
2. Click "New Prescription"
3. Fill in:
   - Patient ID
   - Diagnosis
   - Medications
4. Click "Create Prescription"
5. **Expected**: Success toast + prescription appears in list

### C. View Patients
1. Navigate to `/doctor/patients`
2. Click on a patient
3. **Expected**: See patient details, history, prescriptions

---

## 🎯 Test Scenario 5: Patient Features

### A. Symptom Checker
1. Navigate to `/symptom-checker`
2. Enter symptoms
3. Click "Analyze Symptoms"
4. **Expected**: AI suggestions appear

### B. Medical Records
1. Navigate to `/medical-records`
2. Click "Add Record"
3. Fill in record details
4. **Expected**: Record appears in list

### C. View Appointments
1. Navigate to `/appointments`
2. **Expected**: See all appointments with real-time status

---

## 🔍 What to Watch For (Real-Time Indicators)

### ✅ **Successful Real-Time Features**:
- Toast notifications appear WITHOUT page refresh
- Dashboard sections update automatically
- Socket connection indicator shows "Connected"
- Changes appear in both windows simultaneously
- Response time < 1 second

### ❌ **Issues to Report**:
- Need to manually refresh to see changes
- Toast notifications don't appear
- Changes don't sync between windows
- "Socket disconnected" error
- Slow response (> 3 seconds)

---

## 🛠️ Debugging Tools

### Check Socket Connection (Browser Console)
```javascript
// Open browser console and run:
console.log('Socket connected:', socket.connected);
```

### Check Backend Logs
Look for in terminal:
```
Socket connected: [socket-id]
User joined appointment:123
```

### Check Network Tab
- Filter by "WebSocket" or "WS"
- Should see active Socket.IO connection
- Messages should flow both ways

---

## 📊 Performance Benchmarks

| Feature | Expected Time | Status |
|---------|--------------|--------|
| Appointment creation | < 500ms | ✅ |
| Real-time notification | < 100ms | ✅ |
| Message delivery | < 200ms | ✅ |
| Status update | < 300ms | ✅ |
| Page load | < 2s | ✅ |

---

## 🎨 UI/UX Checklist

### Patient Dashboard
- [ ] Upcoming appointments visible
- [ ] Notifications panel shows alerts
- [ ] Quick actions work (Find Doctors, Book, etc.)
- [ ] Real-time status changes
- [ ] Toast notifications appear

### Doctor Dashboard
- [ ] Pending appointments section
- [ ] Approve/Reject buttons work
- [ ] Real-time booking alerts
- [ ] Patient list accessible
- [ ] Schedule management works

### Messages Page
- [ ] Conversations list loads
- [ ] Messages send/receive in real-time
- [ ] Typing indicators (if implemented)
- [ ] Message history persists

---

## 🚀 Quick Test Commands

### Test 1: Create Appointment via API
```bash
curl -X POST http://localhost:4000/api/appointments \
  -H "Content-Type: application/json" \
  -d '{
    "doctorId": 1,
    "patientId": 1,
    "date": "2025-10-10",
    "timeLabel": "10:00",
    "reason": "Test appointment",
    "urgency": "medium",
    "type": "video",
    "status": "pending"
  }'
```

### Test 2: Check Socket.IO Connection
```bash
curl http://localhost:4000/socket.io/?EIO=4&transport=polling
```

### Test 3: Check Backend Health
```bash
curl http://localhost:4000/health
```

---

## 📝 Test Results Template

### Date: ___________
### Tester: ___________

| Test Scenario | Pass/Fail | Notes |
|--------------|-----------|-------|
| Appointment Booking | ⬜ | |
| Real-Time Notifications | ⬜ | |
| Messaging | ⬜ | |
| Status Changes | ⬜ | |
| Doctor Availability | ⬜ | |
| Prescriptions | ⬜ | |
| Medical Records | ⬜ | |

### Issues Found:
1. _________________________
2. _________________________
3. _________________________

### Overall Rating: ⭐⭐⭐⭐⭐

---

Last Updated: October 6, 2025
