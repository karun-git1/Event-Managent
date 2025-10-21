import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import UserNavbar from './UserNavbar';

const UserProfile = () => {
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const token = localStorage.getItem('user_token');

    useEffect(() => {
        if (!token) {
            navigate('/');
        }
    }, [token, navigate]);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await fetch('http://127.0.0.1:5001/user/profile', {
                    method: "GET",
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (res.ok) {
                    const data = await res.json();
                    setProfile(data);
                } else {
                    window.alert("Failed to fetch profile. Please try again.");
                }
            } catch (error) {
                console.error("Error fetching profile:", error);
                window.alert("An error occurred while fetching profile.");
            }
        };
        fetchProfile();
    }, [token]);

    const handleLogout = async () => {
        try {
            const res = await fetch('http://127.0.0.1:5001/user/logout', {
                method: "POST",
                headers: {
                    'Content-Type': "application/json",
                    'Authorization': `Bearer ${token}`
                }
            });

            if (res.status === 201 || res.status === 401) {
                localStorage.removeItem('user_token');
                window.alert("Logout Successful");
                navigate('/', { replace: true });
            } else {
                window.alert("Logout failed. Try again.");
            }
        } catch (error) {
            console.error('Error during logout:', error);
            window.alert("An error occurred during logout.");
        }
    };

    return (
        <div>
            <UserNavbar />
            <div className="d-flex justify-content-center align-items-center mt-4">
                <div className="card p-4 shadow-lg" style={{ width: "350px" }}>
                    <h4 className="text-center mb-3">User Profile</h4>
                    {profile ? (
                        <div>
                            <p><strong>Email:</strong> {profile.email}</p>
                            <p><strong>Company Name:</strong> {profile.companyname}</p>
                            <p><strong>Phone:</strong> {profile.phn}</p>
                            <div className="d-flex justify-content-center">
                                <button className="btn btn-danger" onClick={handleLogout}>Logout</button>
                            </div>
                        </div>
                    ) : (
                        <p className="text-center">Loading profile...</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default UserProfile;
