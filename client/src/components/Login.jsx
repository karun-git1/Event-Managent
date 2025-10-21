import { useState } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import './styles/Login.css';

const Login = () => {
    const [adminEmail, setAdminEmail] = useState('');
    const [adminPwd, setAdminPwd] = useState('');
    const [userEmail, setUserEmail] = useState('');
    const [companyname, setCompanyname] = useState('');
    const [userPwd, setUserPwd] = useState('');
    const navigate = useNavigate();

    const handleAdminLogin = async (e) => {
        e.preventDefault();
        const res = await fetch('http://127.0.0.1:5001/admin/login', {
            method: "POST",
            headers: { 'Content-Type': "application/json" },
            body: JSON.stringify({ email: adminEmail, pwd: adminPwd })
        });

        const data = await res.json();
        if (res.status === 201) {
            localStorage.setItem('admin_token', data.token);
            console.log('Token saved to localStorage Admin:', data.token);
            navigate('/admin/dashboard');
        } else {
            window.alert("Invalid credentials");
        }
    };
    
    const handleUserLogin = async (e) => {
        e.preventDefault();
        const res = await fetch('http://127.0.0.1:5001/user/login', {
            method: "POST",
            headers: { 'Content-Type': "application/json" },
            body: JSON.stringify({ email: userEmail, companyname, pwd: userPwd })
        });

        const data = await res.json();
        console.log(res.status);
        if (res.status === 201) {
            localStorage.setItem('user_token', data.token);
            console.log('Token saved to localStorage User:', data.token);
            navigate('/user/dashboard');
        } else {
            window.alert("Invalid credentials");
        }
    };

    return (
        <div className="container-fluid">
            <div className="row">
                <div className="col-6 admin-section" >
                    <div className="form-container" style={{ backgroundColor: '#f5eef8' }}>
                        <h2 className="text-center mb-3">Admin Login</h2>
                        <form onSubmit={handleAdminLogin}>
                            <div className="mb-3">
                                <input type="email" className="form-control" placeholder="Enter email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} required />
                            </div>
                            <div className="mb-3">
                                <input type="password" className="form-control" placeholder="Enter Password" value={adminPwd} onChange={(e) => setAdminPwd(e.target.value)} required />
                            </div>
                            <button type="submit" className="btn btn-primary w-100">Login</button>
                            <div className="text-center mt-2">
                                <NavLink to="/admin/register">Don't have an account? Register</NavLink>
                            </div>
                        </form>
                    </div>
                </div>

                <div className="col-6 user-section">
                    <div className="form-container" style={{ backgroundColor: '#f5eef8' }}>
                        <h2 className="text-center mb-3">User Login</h2>
                        <form onSubmit={handleUserLogin}>
                            <div className="mb-3">
                                <input type="email" className="form-control" placeholder="Enter email" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} required />
                            </div>
                            <div className="mb-3">
                                <input type="text" className="form-control" placeholder="Enter Company Name" value={companyname} onChange={(e) => setCompanyname(e.target.value)} required />
                            </div>
                            <div className="mb-3">
                                <input type="password" className="form-control" placeholder="Enter Password" value={userPwd} onChange={(e) => setUserPwd(e.target.value)} required />
                            </div>
                            <button type="submit" className="btn btn-primary w-100">Login</button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
