import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminNavbar from './AdminNavbar';

const AdminProfile = () => {
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [newTimezone, setNewTimezone] = useState('');
    const token = localStorage.getItem('admin_token');
    const timezones = [
        "Asia/Kolkata", "Asia/Tokyo", "Asia/Seoul", "Asia/Singapore", "Europe/London", "Europe/Paris", "America/New_York", "America/Los_Angeles"
    ];

    useEffect(() => {
        if (!token) {
            navigate('/');
        }
    }, [token, navigate]);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await fetch('http://127.0.0.1:5001/admin/profile', {
                    method: "GET",
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (res.ok) {
                    const data = await res.json();
                    setProfile(data);
                    setNewTimezone(data.timezone);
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
            const res = await fetch('http://127.0.0.1:5001/admin/logout', {
                method: "POST",
                headers: {
                    'Content-Type': "application/json",
                    'Authorization': `Bearer ${token}`
                }
            });

            if (res.status === 201 || res.status === 401) {
                localStorage.removeItem('admin_token');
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

    const handleTimezoneChange = async () => {
        try {
            const res = await fetch('http://127.0.0.1:5001/admin/update-timezone', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ timezone: newTimezone })
            });
    
            if (res.ok) {
                const profileRes = await fetch('http://127.0.0.1:5001/admin/profile', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
    
                if (profileRes.ok) {
                    const updatedProfile = await profileRes.json();
                    setProfile(updatedProfile);  
                    window.alert("Timezone Updated.");
                } else {
                    window.alert("Timezone updated, but failed to fetch updated profile.");
                }
            } else {
                window.alert("Failed to update timezone.");
            }
        } catch (error) {
            console.error('Error updating timezone:', error);
            window.alert("An error occurred while updating timezone.");
        }
    };
    

    return (
        <div>
            <AdminNavbar />
            <div className="d-flex justify-content-center align-items-center vh-100">
                <div className="card p-4 shadow-lg" style={{ width: "350px" }}>
                    <h4 className="text-center mb-3">Admin Profile</h4>
                    {profile ? (
                        <div>
                            <p><strong>Email:</strong> {profile.email}</p>
                            <p><strong>Company Name:</strong> {profile.companyname}</p>
                            <p><strong>Phone:</strong> {profile.phn}</p>
                            <div className="mb-3">
                                <label htmlFor="timezone" className="form-label">Timezone</label>
                                <select
                                    className="form-select"
                                    name="timezone"
                                    value={newTimezone}
                                    onChange={(e) => setNewTimezone(e.target.value)}
                                    required
                                >
                                    <option value="" disabled>Select your timezone</option>
                                    {timezones.map((tz, index) => (
                                        <option key={index} value={tz}>{tz}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="d-flex justify-content-between mt-2">
                                <button className="btn btn-primary" onClick={handleTimezoneChange}>Update Timezone</button>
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

export default AdminProfile;
