import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import UserNavbar from './UserNavbar';
import UserRegisteredEvents from './UserRegisteredEvents';
import UserEvents from './UserEvents';
import './styles/UserDashboard.css';

const UserDashboard = () => {
    const [events, setEvents] = useState([]);
    const [registeredEvents, setRegisteredEvents] = useState([]);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const token = localStorage.getItem('user_token');
    const navigate = useNavigate();

    useEffect(() => {
        if (!token) {
            navigate('/');
        }
    }, [token, navigate]);

    useEffect(() => {
        const fetchEvents = async () => {
            const res = await fetch('http://127.0.0.1:5001/user/events/list', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await res.json();
            console.log(data)
            setEvents(data);
        };

        const fetchRegisteredEvents = async () => {
            const res = await fetch('http://127.0.0.1:5001/user/events/registered', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await res.json();
            setRegisteredEvents(data);
        };

        fetchEvents();
        fetchRegisteredEvents();
    }, [token]);

    const formatDateAv = (dateString) => {
        console.log("Original date string:", dateString);
        const fixedDateString = dateString.replace(" ", "T") + ":00"; 
        const date = new Date(fixedDateString);
    
        console.log("Parsed date object:", date);
        return date.toLocaleString(); 
    };
    

    const handleViewEvent = (eventId) => {
        const event = events.find((e) => e._id === eventId);
        setSelectedEvent(event); 
    };

    
    const handleRegisterEvent = async (eventId) => {
            try {
                const res = await fetch(`http://127.0.0.1:5001/user/events/register/${eventId}`, {
                    method: "POST",
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
                const data=await res.json()
                if (res.ok) {
                    alert('Successfully registered for the event!');
                    const registeredEvent = events.find(event => event._id === eventId);
                    setRegisteredEvents([...registeredEvents, registeredEvent]);
                } else {
                    window.alert(data.message);
                }
            } catch (error) {
                console.error("Error during registration:", error);
            }
    };

    const handleAttendEvent = async (eventId) => {
        try {
            const res = await fetch(`http://127.0.0.1:5001/user/event/attend/${eventId}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await res.json();
            window.alert(data.message);
        } catch (error) {
            window.alert("Error marking attendance");
        }
    };

    const handleCancelRegistration = async (eventId) => {
            try {
                const res = await fetch(`http://127.0.0.1:5001/user/events/cancel/${eventId}`, {
                    method: "DELETE",
                    headers: {
                        'Content-Type': "application/json",
                        'Authorization': `Bearer ${token}`
                    }
                });
    
                const data = await res.json();
                window.alert(data.message);
    
                if (res.status === 201) {
                    setRegisteredEvents(registeredEvents.filter(e => e._id !== eventId));
                }
            } catch (error) {
                window.alert("Error canceling registration");
            }
    };
    
    const isRegistered = (eventId) => {
        return registeredEvents.some(event => event._id === eventId);
    };
    const isCompleted = (eventId) => {
        const event = events.find(event => event._id === eventId);
        if (!event) return false; 
        console.log(new Date(event.endtime))
        return new Date() > new Date(event.endtime);
    };

    return (
        <div>
            <UserNavbar />
            {selectedEvent ? (
                <div className="Event-details p-3 rounded shadow-lg" style={{ backgroundColor: "#c3a6ff" }}>
                    <h2>Event Details</h2>
                    <p><strong>Event Name:</strong> {selectedEvent.eventname}</p>
                    <p><strong>Description:</strong> {selectedEvent.description}</p>
                    <p><strong>Location:</strong> {selectedEvent.location}</p>
                    <p><strong>Start Time:</strong>{console.log(selectedEvent.starttime)} {formatDateAv(selectedEvent.starttime)}</p>
                    <p><strong>End Time:</strong> {formatDateAv(selectedEvent.endtime)}</p>
                    <button className="btn btn-secondary" onClick={() => setSelectedEvent(null)}>Back to Events</button>
                </div>
            ) : (
                <div className="container mt-4">
                    <UserRegisteredEvents registeredEvents={registeredEvents} formatDateAv={formatDateAv} handleViewEvent={handleViewEvent} handleAttendEvent={handleAttendEvent} handleCancelRegistration={handleCancelRegistration} />
                    <UserEvents events={events} formatDateAv={formatDateAv} handleRegisterEvent={handleRegisterEvent} isRegistered={isRegistered} isCompleted={isCompleted} handleViewEvent={handleViewEvent} />
                </div>
            )}
        </div>
    );
};

export default UserDashboard;
