import { useEffect, useState } from "react";
import AdminNavbar from './AdminNavbar'
const UsersList = () => {
    const [users, setUsersList] = useState([]);
    const token = localStorage.getItem('admin_token');

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const res = await fetch('http://127.0.0.1:5001/admin/users/list', {
                    method: "GET",
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (!res.ok) {
                    throw new Error(`Failed to fetch users. Status: ${res.status}`);
                }

                const data = await res.json();
                console.log("Fetched data:", JSON.stringify(data, null, 2));

                if (Array.isArray(data)) {
                    setUsersList(data);
                } else {
                    console.error('Received data is not an array', data);
                }
            } catch (error) {
                console.error('Error fetching users:', error);
            }
        };

        fetchUsers();
    }, [token]);

    const deleteUser = async (userId) => {
        try {
            console.log(userId);
            const res = await fetch(`http://127.0.0.1:5001/admin/users/delete/${userId}`, {
                method: "DELETE",
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!res.ok) {
                throw new Error(`Failed to delete user. Status: ${res.status}`);
            }

            const updatedUsers = users.filter(user => user.id !== userId);
            setUsersList(updatedUsers);
        } catch (error) {
            console.error('Error deleting user:', error);
        }
    };

    return (
        <div>
            <AdminNavbar/>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
                <table style={{ borderCollapse: 'collapse', width: '60%', textAlign: 'center' }}>
                    <thead>
                        <tr>
                            <th>Email</th>
                            <th>Phone</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => (
                            <tr key={user.id || user._id}>
                                <td>{user.email}</td>
                                <td>{user.phn}</td>
                                <td>
                                    <button className="btn delete-btn" onClick={() => deleteUser(user.id || user._id)}>Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default UsersList;
