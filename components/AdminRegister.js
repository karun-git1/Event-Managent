import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

const AdminRegister = () => {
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
    const navigateTo = useNavigate();
    const [admin, setAdmin] = useState({
        email: "", companyname: "", phn: "", pwd: "", cpwd: "", timezone: ""
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setAdmin({ ...admin, [name]: value });
    };

    const postData = async (e) => {
        e.preventDefault();
        const { email, companyname, phn, pwd, cpwd, timezone } = admin;
        const res = await fetch('http://event.com/admin/register', {
            method: "POST",
            headers: {
                'Content-Type': "application/json"
            },
            body: JSON.stringify({ email, companyname, phn, pwd, cpwd, timezone })
        });

        const data = await res.json();
        if (res.status === 201) {
            localStorage.setItem('token', data.token);
            window.alert("Registration Successful");
            navigateTo('/');
        } else {
            window.alert(data.message);
        }
    };

    return (
        <div className="d-flex justify-content-center align-items-center vh-100" style={{ backgroundColor: '#e4c3fa' }}>
            <div className="container p-4 border rounded shadow-sm" style={{ maxWidth: '400px', backgroundColor: '#f5eef8' }}>
                <h2 className="text-center mb-4">Admin Register Page</h2>
                <form onSubmit={postData}>
                    <div className="mb-3">
                        <label htmlFor="email" className="form-label">Email</label>
                        <input type="text" className="form-control" placeholder="Enter email" name="email" value={admin.email} onChange={handleChange} required />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="companyname" className="form-label">Company Name</label>
                        <input type="text" className="form-control" placeholder="Enter Company name" name="companyname" value={admin.companyname} onChange={handleChange} required />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="phn" className="form-label">Phone Number</label>
                        <input type="tel" className="form-control" placeholder="Enter phone number" name="phn" value={admin.phn} onChange={handleChange} maxLength="10" pattern="\d{10}" required />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="pwd" className="form-label">Password</label>
                        <input type="password" className="form-control" placeholder="Enter password" name="pwd" value={admin.pwd} onChange={handleChange} required />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="cpwd" className="form-label">Confirm Password</label>
                        <input type="password" className="form-control" placeholder="Re-enter password" name="cpwd" value={admin.cpwd} onChange={handleChange} required />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="timezone" className="form-label">Timezone</label>
                        <select className="form-select" name="timezone" value={admin.timezone} onChange={handleChange} required>
                            <option value="" disabled>Select your timezone</option>
                            {timezones.map((tz, index) => (
                                <option key={index} value={tz}>{tz}</option>
                            ))}
                        </select>
                    </div>
                    <button type="submit" className="btn btn-primary w-100">Register</button>
                    <div className="text-center mt-2">
                        <NavLink to="/">Already have an account? Login</NavLink>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AdminRegister;
