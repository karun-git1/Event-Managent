import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminNavbar from './AdminNavbar';

const AddEvent = () => {
    const navigateTo = useNavigate();
    const token = localStorage.getItem('admin_token');
    const navigateto = useNavigate();

    useEffect(() => {
        if (!token) {
            navigateto('/');
        }
    }, [token, navigateto]);

    const [event, setEvent] = useState({
        eventname: "", description: "", location: "", starttime: "", endtime: "", seats: ""
    });

    const handleChange = (e) => {
        let key = e.target.name;
        let value = e.target.value;
        setEvent(prevEvent => ({ ...prevEvent, [key]: value }));
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        
        return `${year}-${month}-${day} ${hours}:${minutes}`;
    };

    const postData = async (e) => {
        e.preventDefault();

        const { eventname, description, location, starttime, endtime, seats } = event;

        const token = localStorage.getItem('admin_token');

        if (!token) {
            window.alert("You are not authenticated. Please log in.");
            return;
        }

        const formattedStartTime = formatDate(starttime);
        const formattedEndTime = formatDate(endtime);

        const res = await fetch('http://127.0.0.1:5001/admin/events/create', {
            method: "POST",
            headers: {
                'Content-Type': "application/json",
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                eventname,
                description,
                location,
                starttime: formattedStartTime,
                endtime: formattedEndTime,
                seats
            })
        });
        const data = await res.json();
        if (res.status === 201) {
            window.alert("Event created successfully!");
            console.log("Event created successfully!");
            navigateTo('/admin/dashboard');
        } else {
            console.error("Event creation failed: " + data.message);
            window.alert("Event creation failed: " + data.message);
        }
    };

    return (
        <div>
            <AdminNavbar />
            <div className="container my-5">
                <h2 className="text-center mb-4">Create Event</h2>
                <form onSubmit={postData} className="border p-4 rounded shadow-sm">
                    <div className="mb-3">
                        <label htmlFor="eventname" className="form-label">Event Name</label>
                        <input type="text" name="eventname" className="form-control" placeholder="Event Name" value={event.eventname} onChange={handleChange} required />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="description" className="form-label">Description</label>
                        <textarea name="description" className="form-control" placeholder="Description" value={event.description} onChange={handleChange} />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="location" className="form-label">Location</label>
                        <input type="text" name="location" className="form-control" placeholder="Location" value={event.location} onChange={handleChange} required />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="starttime" className="form-label">Start Time</label>
                        <input type="datetime-local" name="starttime" className="form-control" value={event.starttime} onChange={handleChange} required />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="endtime" className="form-label">End Time</label>
                        <input type="datetime-local" name="endtime" className="form-control" value={event.endtime} onChange={handleChange} required />
                    </div>
                    <div className="mb-3">
                        <label htmlFor="seats" className="form-label">Seats</label>
                        <input type="number" name="seats" className="form-control" placeholder="Seats" value={event.seats} onChange={handleChange} required />
                    </div>
                    <button type="submit" className="btn btn-primary w-100">Create Event</button>
                </form>
            </div>
        </div>
    );
};

export default AddEvent;
