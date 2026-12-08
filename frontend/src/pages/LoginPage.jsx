import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const LoginPage = () => {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [loginType, setLoginType] = useState('patient'); // 'patient' | 'doctor'
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      navigate(role === 'doctor' ? '/doctor' : '/my-appointments', { replace: true });
    }
  }, [token, role, navigate]);

  const handleSelectLoginType = (type) => {
    setLoginType(type);
    setError('');
    if (type === 'doctor') {
      setIsRegisterMode(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = isRegisterMode ? '/auth/register' : '/auth/login';
      const payload = isRegisterMode
        ? { name, email, phone, password }
        : { email, password };

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Authentication failed. Please check your details.');
        return;
      }

      // Validate selected login type against the actual role returned by the backend
      if (!isRegisterMode) {
        if (loginType === 'doctor' && data.user.role !== 'doctor') {
          setError('Access denied: this account does not have a doctor role.');
          return;
        }
        if (loginType === 'patient' && data.user.role === 'doctor') {
          setError('This is a doctor account. Please select Doctor Login to continue.');
          return;
        }
      }

      login({ user: data.user, token: data.token });
      navigate(data.user.role === 'doctor' ? '/doctor' : '/my-appointments', {
        replace: true,
      });
    } catch {
      setError('Unable to reach the server. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-container">
      <div className="card auth-card">
        <div className="auth-header">
          <h1>
            {isRegisterMode
              ? 'Create Patient Account'
              : loginType === 'doctor'
              ? 'Doctor Portal Login'
              : 'Welcome to MediSlot'}
          </h1>
          <p className="subtitle">
            {isRegisterMode
              ? 'Register to book and track your clinic appointments'
              : loginType === 'doctor'
              ? 'Sign in with your doctor account to manage consultations'
              : 'Sign in to book and manage your clinic appointments'}
          </p>
        </div>

        {/* Patient vs Doctor Login Selector */}
        <div className="tab-switch" role="tablist" aria-label="Login Portal">
          <button
            type="button"
            className={`tab-btn ${loginType === 'patient' ? 'active' : ''}`}
            onClick={() => handleSelectLoginType('patient')}
          >
            Patient Login
          </button>
          <button
            type="button"
            className={`tab-btn ${loginType === 'doctor' ? 'active' : ''}`}
            onClick={() => handleSelectLoginType('doctor')}
          >
            Doctor Login
          </button>
        </div>

        {/* Login vs Register toggle (patients only) */}
        {loginType === 'patient' && (
          <div className="tab-switch">
            <button
              type="button"
              className={`tab-btn ${!isRegisterMode ? 'active' : ''}`}
              onClick={() => {
                setIsRegisterMode(false);
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`tab-btn ${isRegisterMode ? 'active' : ''}`}
              onClick={() => {
                setIsRegisterMode(true);
                setError('');
              }}
            >
              Register
            </button>
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          {isRegisterMode && (
            <>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone (10 digits)</label>
                <input
                  id="phone"
                  type="tel"
                  pattern="\d{10}"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  required
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={
                loginType === 'doctor' ? 'doctor@medislot.com' : 'patient@example.com'
              }
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading
              ? 'Please wait...'
              : isRegisterMode
              ? 'Register & Continue'
              : loginType === 'doctor'
              ? 'Sign In as Doctor'
              : 'Sign In as Patient'}
          </button>
        </form>
      </div>
    </section>
  );
};

export default LoginPage;
