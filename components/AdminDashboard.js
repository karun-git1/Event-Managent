import { useState, useEffect } from 'react';
import AdminNavbar from './AdminNavbar';
import './styles/AdminDashboard.css';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
    const [events, setEvents] = useState([]);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [updateData, setUpdateData] = useState(null);
    const token = localStorage.getItem('admin_token');
    const navigateto=useNavigate()
    useEffect(() => {
        if (!token) {
          navigateto('/');
        }
      }, [token, navigateto]); 

      const formatDate = (dateString) => {
        if (!dateString) return "Invalid Date";
        const dateObject = dateString.$date ? new Date(dateString.$date) : new Date(dateString);
        if (isNaN(dateObject.getTime())) return "Invalid Date";
        return dateObject.toLocaleString({
            
        });
    };
            
    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const res = await fetch('http://event.com/admin/events/list', {
                    method: "GET",
                    headers: {
                        'Content-Type': "application/json",
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (!res.ok) {
                    throw new Error(`Failed to fetch events. Status: ${res.status}`);
                }

                const data = await res.json();
                if (Array.isArray(data)) {
                    setEvents(data);
                } else {
                    console.error('Received data is not an array', data);
                }
            } catch (error) {
                console.error('Error fetching events:', error);
            }
        };

        fetchEvents();
    }, [token]);

    const handleViewEvent = (eventId) => {
        const event = events.find((e) => e._id === eventId);
        setSelectedEvent(event); 
    };

    const handleEditClick = (event) => {
        const eventCopy = { ...event };
        eventCopy.starttime = formatDateForInput(event.starttime);
        eventCopy.endtime = formatDateForInput(event.endtime);
        
        setUpdateData(eventCopy);
    };

    const formatDateForInput = (dateString) => {
        if (!dateString) return "";
        const dateObject = dateString.$date ? new Date(dateString.$date) : new Date(dateString);
        if (isNaN(dateObject.getTime())) return "";
        
        const year = dateObject.getFullYear();
        const month = String(dateObject.getMonth() + 1).padStart(2, '0');
        const day = String(dateObject.getDate()).padStart(2, '0');
        const hours = String(dateObject.getHours()).padStart(2, '0');
        const minutes = String(dateObject.getMinutes()).padStart(2, '0');
        
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    const formatDateForBackend = (dateString) => {
        if (!dateString) return "";
        
        const dateObject = new Date(dateString);
        if (isNaN(dateObject.getTime())) return "";
        
        const year = dateObject.getFullYear();
        const month = String(dateObject.getMonth() + 1).padStart(2, '0');
        const day = String(dateObject.getDate()).padStart(2, '0');
        const hours = String(dateObject.getHours()).padStart(2, '0');
        const minutes = String(dateObject.getMinutes()).padStart(2, '0');
        
        return `${year}-${month}-${day} ${hours}:${minutes}`;
    };
    
    const handleUpdateEvent = async (e) => {
        e.preventDefault();
        console.log("Updating event with data:", updateData);
        
        if (!updateData.eventname || !updateData.location || !updateData.starttime || !updateData.endtime) {
            alert("Please fill all the fields.");
            return;
        }
    
        const formattedStarttime = formatDateForBackend(updateData.starttime);
        const formattedEndtime = formatDateForBackend(updateData.endtime);
    
        const { _id, starttime, endtime, ...updateFields } = updateData;
    
        const updatePayload = {
            ...updateFields,
            starttime: formattedStarttime,
            endtime: formattedEndtime
        };
    
        try {
            const res = await fetch(`http://event.com/admin/events/update/${_id}`, {
                method: "PUT",
                headers: {
                    'Content-Type': "application/json",
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(updatePayload),
            });
    
            if (res.status === 201) {
                alert('Event updated successfully');
                setEvents(events.map((event) =>
                    event._id === _id ? { ...event, ...updatePayload } : event
                ));
                setUpdateData(null);
            } else {
                const errorData = await res.json();
                console.error("Update failed:", errorData);
                alert(`Error updating event: ${errorData.message || res.statusText}`);
            }
        } catch (error) {
            console.error('Error during update operation:', error);
            alert("An error occurred while updating the event.");
        }
    };
    
    
    const handleDeleteEvent = async (eventId) => {
        // if (window.confirm('Are you sure you want to delete this event?')) {
            try {
                const res = await fetch(`http://event.com/admin/events/delete/${eventId}`, {
                    method: "DELETE",
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (res.status === 201) {
                    window.alert('Event deleted successfully');
                    setEvents(events.filter((e) => e._id !== eventId));
                } else {
                    alert('Error deleting event');
                }
            } catch (error) {
                console.error('Error during delete operation:', error);
            }
        // }
    };

    return (
        <div>
            <AdminNavbar />
            <nav className="navbar navbar-expand-lg navbar-light bg-light"></nav>
            <div className="container mt-4">
                {!selectedEvent && !updateData ? (
                    <div>
                        <h2>Event List</h2>
                        {events.length === 0 ? (
                            <p>No events found.</p>
                        ) : (
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Event Name</th>
                                        <th>Location</th>
                                        <th>Start Time</th>
                                        <th>End Time</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {events.map((event) => (
                                        <tr key={event._id}>
                                            <td>{event.eventname}</td>
                                            <td>{event.location}</td>
                                            <td>{formatDate(event.starttime)}</td>
                                            <td>{formatDate(event.endtime)}</td>
                                            <td>
                                            <button className="btn view-btn" onClick={() => handleViewEvent(event._id)}>View</button>
                                            <button className="btn update-btn" onClick={() => handleEditClick(event)}>Update</button>
                                            <button className="btn delete-btn" onClick={() => handleDeleteEvent(event._id)}>Delete</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                ) : updateData ? (
                    <div>
                        <h2>Update Event</h2>
                        <form onSubmit={handleUpdateEvent}>
                            <div className="form-group">
                                <label>Event Name</label>
                                <input type="text" className="form-control" value={updateData.eventname} onChange={(e) => setUpdateData({ ...updateData, eventname: e.target.value })}/>
                            </div>
                            <div className="form-group">
                                <label>Description</label>
                                <textarea className="form-control" value={updateData.description} onChange={(e) => setUpdateData({ ...updateData, description: e.target.value })}/>
                            </div>
                            <div className="form-group">
                                <label>Location</label>
                                <input type="text" className="form-control" value={updateData.location} onChange={(e) => setUpdateData({ ...updateData, location: e.target.value })}/>
                            </div>
                            <div className="form-group">
                                <label>Start Time</label>
                                <input type="datetime-local" className="form-control" value={updateData.starttime} onChange={(e) => setUpdateData({ ...updateData, starttime: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label>End Time</label>
                                <input type="datetime-local" className="form-control" value={updateData.endtime} onChange={(e) => setUpdateData({ ...updateData, endtime: e.target.value })}/>
                            </div>
                            <div className="form-group">
                                <label>Seats</label>
                                <input type="number" className="form-control" value={updateData.seats} onChange={(e) => setUpdateData({ ...updateData, seats: e.target.value })}/>
                            </div>
                            <button type="submit" className="custom-btn">Update</button>
                            <button type="button" className="btn btn-secondary" onClick={() => setUpdateData(null)}>Cancel</button>
                        </form>
                    </div>
                ) : (
                    <div className='Event-details'>
                        <h2>Event Full Details</h2>
                        <p><strong>Event Name:</strong> {selectedEvent.eventname}</p>
                        <p><strong>Description:</strong> {selectedEvent.description}</p>
                        <p><strong>Location:</strong> {selectedEvent.location}</p>
                        <p><strong>Start Time:</strong> {formatDate(selectedEvent.starttime)}</p>
                        <p><strong>End Time:</strong> {formatDate(selectedEvent.endtime)}</p>
                        <p><strong>Seats:</strong> {selectedEvent.seats}</p>
                        <p><strong>Registered Users:</strong> {selectedEvent.registeredusers.length > 0 ? selectedEvent.registeredusers.join(", ") : "No registered users"}</p>
                        <p><strong>Attended Users:</strong> {selectedEvent.attendedusers.length > 0 ? selectedEvent.attendedusers.join(", ") : "No attended users"}</p>
                        <button className="btn btn-secondary"  onClick={() => setSelectedEvent(null)}>Back to List</button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminDashboard;
