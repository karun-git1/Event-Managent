import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './components/Login';
import AddEvent from './components/AddEvent';
import AddUser from './components/AddUser';
import AdminDashboard from './components/AdminDashboard';
import UserDashboard from './components/UserDashboard';
import AdminProfile from './components/AdminProfile';
import UserProfile from './components/UserProfile';
import UsersList from './components/UsersList';
import AdminRegister from './components/AdminRegister';

function App() {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<Login />} />  
                <Route path="/admin/register" element={<AdminRegister />} />
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/profile" element={<AdminProfile />} />
                <Route path="/admin/events/create" element={<AddEvent />} />
                <Route path="/admin/adduser" element={<AddUser />} />
                <Route path="/admin/users/list" element={<UsersList />} />

                <Route path="/user/dashboard" element={<UserDashboard />} />
                <Route path="/user/profile" element={<UserProfile />} />
            </Routes>
        </Router>
    );
}

export default App;
