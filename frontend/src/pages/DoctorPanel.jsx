import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

/**
 * Lazy-loaded Doctor Panel.
 * Redirects non-doctor users to /my-appointments.
 * Provides a clean doctor workspace for advancing appointment status.
 */
const DoctorPanel = () => {
  const { role, token } = useAuth();
  const [appointmentId, setAppointmentId] = useState('');
  const [nextStatus, setNextStatus] = useState('checked-in');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setUpdating(true);

    try {
      const response = await fetch(`${API_URL}/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Failed to update appointment status.');
        return;
      }

      setMessage(
        `Appointment ${data.appointment.appointmentNo} updated to '${data.appointment.status}'.`
      );
      setAppointmentId('');
    } catch {
      setError('Network error while updating appointment status.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Doctor Consultation Panel</h1>
        <p className="subtitle">
          Manage patient visit progression (booked → checked-in → in-consultation → completed)
        </p>
      </div>

      <div className="card form-card">
        <h2>Update Appointment Status</h2>
        <p className="helper-text">
          Enter an appointment ID to advance the patient to the next consultation stage.
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        <form onSubmit={handleStatusUpdate} className="form-stack">
          <div className="form-group">
            <label htmlFor="appointmentId">Appointment ID</label>
            <input
              id="appointmentId"
              type="text"
              value={appointmentId}
              onChange={(e) => setAppointmentId(e.target.value)}
              placeholder="Paste MongoDB Appointment _id"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="nextStatus">Next Status</label>
            <select
              id="nextStatus"
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
            >
              <option value="checked-in">checked-in</option>
              <option value="in-consultation">in-consultation</option>
              <option value="completed">completed</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" disabled={updating}>
            {updating ? 'Updating...' : 'Advance Status'}
          </button>
        </form>
      </div>
    </section>
  );
};

export default DoctorPanel;
