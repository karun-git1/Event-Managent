import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminNavbar from './AdminNavbar';
const AddUser = () => {
    const navigateto = useNavigate();
    const token = localStorage.getItem('admin_token');
    useEffect(() => {
            if (!token) {
              navigateto('/');
            }
    }, [token, navigateto]);
    const [user, setUser] = useState({
        email: "", phn: "", pwd: "", cpwd: ""
    });

    const handleChange = (e) => {
        let key = e.target.name;
        let value = e.target.value;
        setUser({ ...user, [key]: value });
    };

    const postData = async (e) => {
        e.preventDefault();
        const { email, phn, pwd, cpwd } = user;

        console.log("Token: ", token);
        console.log("Data: ", { email, phn, pwd, cpwd });
    
        try {
            const res = await fetch('http://event.com/admin/adduser', {
                method: "POST",
                headers: {
                    'Content-Type': "application/json",
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ email, phn, pwd, cpwd })
            });
    
            // if (!res.ok) {
            //     const errorText = await res.text();
            //     console.log("Error Response:", errorText);
            //     throw new Error(`HTTP error! Status: ${res.status}`);
            // }
    
             const data = await res.json();
             console.log("Response Data:", data); 
    
            if (res.status === 201) {
                 localStorage.setItem('token', data.token);
                window.alert("User Added Successfully");
                console.log("User Added Successfully");
                navigateto('/admin/adduser');
            } else {
                console.log("data",data.message);
                window.alert(data.message);
            }
        } catch (error) {
            console.error("Error:", error.message);
            // window.alert(`An error occurred while adding the user. Error: ${error.message}`);
        }
    };
    
    return (
        <div>
            <AdminNavbar/>
        <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="container p-4 border rounded shadow-sm" style={{ maxWidth: '400px' }}>
            <h2 className="text-center mb-4">Add User Page</h2>
            <form onSubmit={postData}>
                <div className="mb-3">
                    <label htmlFor="email" className="form-label">Email</label><br/>
                    <input type="text" className="form-control" placeholder="Enter email" name="email" value={user.email} onChange={handleChange} required />
                </div>
                <div className="mb-3">
                    <label htmlFor="tel" className="form-label">Phone Number</label><br/>
                    <input type="tel" className="form-control" placeholder="Enter phone number" name="phn" value={user.phn} onChange={handleChange} required maxLength="10" pattern="\d{10}"/>
                </div>
                <div className="mb-3">
                    <label htmlFor="pwd" className="form-label">Password</label><br/>
                    <input type="password" className="form-control" placeholder="Enter password" name="pwd" value={user.pwd} onChange={handleChange} required />
                </div>
                <div className="mb-3">
                    <label htmlFor="cpwd" className="form-label">Confirm Password</label><br/>
                    <input type="password" className="form-control" placeholder="Re-enter password" name="cpwd" value={user.cpwd} onChange={handleChange} required />
                </div>
                <button type="submit" className="btn btn-primary w-100">Add User</button>
            </form>
        </div>
    </div>
    </div>
    
    );
};

export default AddUser;
