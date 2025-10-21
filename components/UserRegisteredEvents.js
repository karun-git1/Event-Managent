const UserRegisteredEvents = ({ registeredEvents, formatDateAv, handleViewEvent, handleAttendEvent, handleCancelRegistration }) => {
    return (
        <div className="p-3 mb-4 rounded" style={{ backgroundColor: "#e0b3ff" }}>
            <h2 className="text-dark">Registered Events</h2>
            {registeredEvents.length === 0 ? (
                <p>You haven't registered for any events yet.</p>
            ) : (
                <div className="d-flex overflow-auto">
                    {registeredEvents.map((event) => (
                        <div key={event._id} className="card m-2" style={{ minWidth: "250px", flex: "0 0 auto" }}>
                            <div className="card-body">
                                <h5 className="card-title">{event.eventname}</h5>
                                <p className="card-text">{event.description}</p>
                                <p className="card-text">
                                    <small className="text-muted">Start Time: {formatDateAv(event.starttime)}</small>
                                </p>
                                <button className="btn view-btn" onClick={() => handleViewEvent(event._id)}>View</button>
                                <button
                                    className="btn attend-btn"
                                    onClick={() => handleAttendEvent(event._id)} 
                                    // disabled={new Date() < new Date(event.starttime) || new Date() > new Date(event.endtime)}
                                > Attend</button>
                                <button
                                    className="btn cancel-btn"
                                    onClick={() => handleCancelRegistration(event._id)}
                                    // disabled={new Date() > new Date(event.endtime)}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default UserRegisteredEvents;
