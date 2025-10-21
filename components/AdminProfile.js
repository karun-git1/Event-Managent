import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminNavbar from './AdminNavbar';

const AdminProfile = () => {
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [newTimezone, setNewTimezone] = useState('');
    const token = localStorage.getItem('admin_token');
    const timezones = [
        "Africa/Abidjan", "Africa/Accra", "Africa/Addis_Ababa", "Africa/Algiers", "Africa/Asmara",
        "Africa/Bamako", "Africa/Bangui", "Africa/Banjul", "Africa/Bissau", "Africa/Blantyre",
        "Africa/Bujumbura", "Africa/Cairo", "Africa/Casablanca", "Africa/Ceuta", "Africa/Conakry",
        "Africa/Dakar", "Africa/Dar_es_Salaam", "Africa/Djibouti", "Africa/El_Aaiun", "Africa/Freetown",
        "Africa/Gaborone", "Africa/Harare", "Africa/Johannesburg", "Africa/Juba", "Africa/Kampala",
        "Africa/Khartoum", "Africa/Kigali", "Africa/Kinshasa", "Africa/Lagos", "Africa/Libreville",
        "Africa/Lome", "Africa/Luanda", "Africa/Lubumbashi", "Africa/Lusaka", "Africa/Malabo",
        "Africa/Maputo", "Africa/Maseru", "Africa/Mbabane", "Africa/Mogadishu", "Africa/Monrovia",
        "Africa/Nairobi", "Africa/Ndjamena", "Africa/Niamey", "Africa/Nouakchott", "Africa/Ouagadougou",
        "Africa/Porto-Novo", "Africa/Sao_Tome", "Africa/Tripoli", "Africa/Tunis", "Africa/Windhoek",
        "America/Adak", "America/Anchorage", "America/Anguilla", "America/Antigua", "America/Araguaina",
        "America/Argentina/Buenos_Aires", "America/Argentina/Catamarca", "America/Argentina/ComodRivadavia", 
        "America/Argentina/Cordoba", "America/Argentina/Jujuy", "America/Argentina/La_Rioja", "America/Argentina/Mendoza",
        "Asia/Kolkata", "Asia/Tokyo", "Asia/Seoul", "Asia/Singapore", "Asia/Karachi", "Asia/Dubai", 
        "Asia/Manila", "Asia/Shanghai", "Europe/London", "Europe/Paris", "Europe/Berlin", "Europe/Madrid",
        "Europe/Rome", "Europe/Amsterdam", "Europe/Brussels", "Europe/Lisbon", "Europe/Stockholm",
        "Europe/Moscow", "Australia/Sydney", "Australia/Melbourne", "Australia/Brisbane", "Australia/Adelaide",
        "America/New_York", "America/Los_Angeles", "America/Chicago", "America/Denver", "America/Phoenix",
        "America/Toronto", "America/Vancouver", "America/Mexico_City", "America/Caracas", "America/Lima",
        "America/Santiago", "America/Porto_Acre", "Pacific/Honolulu"
    ];

    useEffect(() => {
        if (!token) {
            navigate('/');
        }
    }, [token, navigate]);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await fetch('http://event.com/admin/profile', {
                    method: "GET",
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (res.ok) {
                    const data = await res.json();
                    setProfile(data);
                    setNewTimezone(data.timezone); // Set the current timezone as the default value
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
            const res = await fetch('http://event.com/admin/logout', {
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
            const res = await fetch('http://event.com/admin/update-timezone', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ timezone: newTimezone })
            });
    
            if (res.ok) {
                // Now fetch the updated profile
                const profileRes = await fetch('http://event.com/admin/profile', {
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
