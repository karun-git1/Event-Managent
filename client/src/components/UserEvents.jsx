const UserEvents = ({ events, formatDateAv, handleRegisterEvent, isRegistered, isCompleted, handleViewEvent }) => {
    return (
        <div className="p-3 rounded" style={{ backgroundColor: "#d8b8ff" }}>
            <h2 className="text-dark">Available Events</h2>
            {events.length === 0 ? (
                <p>No events available.</p>
            ) : (
                <div className="d-flex overflow-auto">
                    {events.map((event) => (
                        <div key={event._id} className="card m-2" style={{ minWidth: "250px", flex: "0 0 auto" }}>
                            <div className="card-body">
                                <h5 className="card-title">{event.eventname}</h5>
                                <p className="card-text">{event.description}</p>
                                <p className="card-text">
                                    <small className="text-muted">Start Time: {formatDateAv(event.starttime)}</small>
                                </p>
                                <button className="btn view-btn" onClick={() => handleViewEvent(event._id)}>View</button>
                                <button
                                    className="btn register-btn"
                                    onClick={() => handleRegisterEvent(event._id)}
                                    disabled={isRegistered(event._id) || isCompleted(event._id)}
                                >
                                    {isCompleted(event._id) ? 'Event Completed' : (isRegistered(event._id) ? 'Registered' : 'Register')}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default UserEvents;
