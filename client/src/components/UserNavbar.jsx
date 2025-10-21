import { useEffect, useState } from "react";
import { NavLink, useNavigate} from "react-router-dom";

const UserNavbar = () => {
    const [companyName, setCompanyName] = useState('');
    const token = localStorage.getItem('user_token');
    const navigateTo = useNavigate();

    useEffect(() => {
        if (!token) {
            navigateTo('/');
        } else {
            const fetchCompanyName = async () => {
                try {
                    const res = await fetch('http://127.0.0.1:5001/user/profile', {
                        method: "GET",
                        headers: {
                            'Authorization': `Bearer ${token}`
                        }
                    });

                    if (!res.ok) {
                        throw new Error(`Failed to fetch admin profile. Status: ${res.status}`);
                    }

                    const data = await res.json();
                    setCompanyName(data.companyname);
                } catch (error) {
                    console.error('Error fetching company name:', error);
                }
            };

            fetchCompanyName();
        }
    }, [token, navigateTo]);
    return (
        <nav className="navbar navbar-expand-lg navbar-light bg-light">
            <div className="container-fluid">
                <NavLink className="navbar-brand" to="/">EVENT MANAGEMENT - {companyName}</NavLink>
                <ul className="navbar-nav ms-auto mb-2 mb-lg-0">
                    <li className="nav-item">
                        <NavLink className="nav-link" to="/user/dashboard">Home</NavLink>
                    </li>
                    <li className="nav-item">
                        <NavLink className="nav-link" to="/user/profile">Profile</NavLink>
                    </li>
                </ul>
            </div>
        </nav>
    );
};

export default UserNavbar;
