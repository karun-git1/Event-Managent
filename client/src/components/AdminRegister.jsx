import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const AdminRegister = () => {
  const [email, setEmail] = useState('');
  const [pwd, setPwd] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    const res = await fetch('http://127.0.0.1:5001/admin/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, pwd })
    });
    if (res.status === 201) {
      navigate('/admin/dashboard');
    } else {
      alert('Registration failed');
    }
  };

  return (
    <div className="container mt-5">
      <h2>Admin Register</h2>
      <form onSubmit={handleRegister}>
        <div className="mb-3">
          <input className="form-control" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="mb-3">
          <input className="form-control" type="password" placeholder="Password" value={pwd} onChange={(e) => setPwd(e.target.value)} required />
        </div>
        <button className="btn btn-primary" type="submit">Register</button>
      </form>
    </div>
  );
};

export default AdminRegister;
