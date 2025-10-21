from datetime import datetime, timedelta
import pytz
from flask import Flask, jsonify, request
from dateutil import parser  # type: ignore
from bson import ObjectId  # type: ignore
from flask_pymongo import PyMongo  # type: ignore
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity  # type: ignore
import bcrypt
from flask_cors import CORS  # type: ignore
import urllib.parse
import os

app = Flask(__name__)
CORS(app)

# Load Mongo credentials from environment variables if set
MONGO_USER = os.environ.get('MONGO_USER', '')
MONGO_PASS = os.environ.get('MONGO_PASS', '')
MONGO_HOST = os.environ.get('MONGO_HOST', 'localhost')
MONGO_PORT = os.environ.get('MONGO_PORT', '27017')
MONGO_DB = os.environ.get('MONGO_DB', 'eventdb')

# If a full MONGO_URI is provided, prefer it (useful for Atlas or prebuilt URIs)
full_uri = os.environ.get('MONGO_URI')
if full_uri:
    app.config['MONGO_URI'] = full_uri
else:
    if MONGO_USER and MONGO_PASS:
        encoded_username = urllib.parse.quote_plus(MONGO_USER)
        encoded_password = urllib.parse.quote_plus(MONGO_PASS)
        app.config['MONGO_URI'] = f"mongodb://{encoded_username}:{encoded_password}@{MONGO_HOST}:{MONGO_PORT}/{MONGO_DB}?authSource=admin"
    else:
        app.config['MONGO_URI'] = f"mongodb://{MONGO_HOST}:{MONGO_PORT}/{MONGO_DB}"

# JWT configuration
app.secret_key = os.environ.get('FLASK_SECRET', 'dev-secret')
app.config['JWT_SECRET_KEY'] = os.environ.get('JWT_SECRET_KEY', 'this-is-secret-key')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=24)

# Initialize extensions after config
mongo = PyMongo(app)
jwt = JWTManager(app)

@app.route('/')
def hello():
    return "EVENT MANAGEMENT"


@app.route('/health', methods=['GET'])
def health_check():
    """Lightweight health-check: verifies app is up and MongoDB is reachable."""
    status = {'app': 'up'}
    try:
        # Use a short timeout to avoid long waits
        mongo_client = mongo.cx if hasattr(mongo, 'cx') else None
        if mongo_client is None:
            # Try to access PyMongo internal client
            try:
                mongo_client = mongo._get_db().client
            except Exception:
                mongo_client = None

        if mongo_client is not None:
            mongo_client.admin.command('ping')
            # optionally list databases (may require privileges)
            try:
                dbs = mongo_client.list_database_names()
            except Exception:
                dbs = []
            status['mongo'] = {'connected': True, 'databases_count': len(dbs)}
        else:
            status['mongo'] = {'connected': False, 'error': 'no client object available'}
    except Exception as e:
        status['mongo'] = {'connected': False, 'error': str(e)}

    return jsonify(status), 200

# Helper function to convert times between timezones
def convert_timezone(dt, from_tz, to_tz):
    if isinstance(dt, str):
        dt = datetime.strptime(dt, '%Y-%m-%d %H:%M')

    # If the datetime is naive (no timezone info), assume it's in from_tz
    if dt.tzinfo is None:
        from_timezone = pytz.timezone(from_tz)
        dt = from_timezone.localize(dt)

    # Convert to the target timezone
    to_timezone = pytz.timezone(to_tz)
    return dt.astimezone(to_timezone)

# ADMIN MODULE
# REGISTRATION FORM
@app.route('/admin/register', methods=['POST'])
def admin_register():
    try:
        allusers = mongo.db.admin_details
        data = request.json or {}
        email = data.get('email')
        phn = data.get('phn')
        companyname = data.get('companyname')
        pwd = data.get('pwd')
        cpwd = data.get('cpwd')
        timezone = data.get('timezone', 'UTC')

        if not all([email, phn, companyname, pwd, cpwd]):
            return jsonify(message='All fields are required: email, phone number, company name, password, and confirm password'), 400

        if allusers.find_one({'email': email}):
            return jsonify(message='This email is already registered. Please use a different email address.'), 409
        if allusers.find_one({'phn': phn}):
            return jsonify(message='This phone number is already in use. Please use a different phone number.'), 409
        if allusers.find_one({'companyname': companyname}):
            return jsonify(message='This company name is already taken. Please choose a different company name.'), 409
        if pwd != cpwd:
            return jsonify(message='Password and confirm password do not match. Please enter matching passwords.'), 400

        hashed_pwd = bcrypt.hashpw(pwd.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        access_token = create_access_token(identity=email)
        allusers.insert_one({
            'email': email,
            'phn': phn,
            'companyname': companyname,
            'pwd': hashed_pwd,
            'timezone': timezone,
            'tokens': [{'token': str(access_token)}]
        })
        return jsonify(token=str(access_token)), 201
    except Exception as e:
        return jsonify(message=f"An unexpected error occurred during registration. Please try again. Error: {str(e)}"), 500

# Update admin timezone
@app.route('/admin/update-timezone', methods=['PUT'])
@jwt_required()
def update_timezone():
    try:
        allusers = mongo.db.admin_details
        data = request.json or {}
        adminemail = get_jwt_identity()

        new_timezone = data.get('timezone')
        if not new_timezone:
            return jsonify(message='Timezone is required to update your profile settings'), 400

        try:
            pytz.timezone(new_timezone)
        except pytz.exceptions.UnknownTimeZoneError:
            return jsonify(message='The timezone you entered is invalid. Please provide a valid timezone (e.g., "America/New_York")'), 400

        result = allusers.update_one(
            {'email': adminemail},
            {'$set': {'timezone': new_timezone}}
        )

        if result.modified_count > 0:
            return jsonify(message="Your timezone has been updated successfully"), 201
        else:
            return jsonify(message="No changes were made. Either the admin was not found or the timezone was the same as before."), 404

    except Exception as e:
        return jsonify(message=f"Failed to update timezone due to an unexpected error. Please try again. Error: {str(e)}"), 500

# LOGIN PAGE
@app.route('/admin/login', methods=['POST'])
def admin_login():
    try:
        allusers = mongo.db.admin_details
        data = request.json or {}
        email = data.get('email')
        pwd = data.get('pwd')

        if not email or not pwd:
            return jsonify(message='Both email and password are required to log in'), 400

        user = allusers.find_one({'email': email})
        if not user:
            return jsonify(message='The email you entered is not registered. Please check your email or register first.'), 401

        if not bcrypt.checkpw(pwd.encode('utf-8'), user['pwd'].encode('utf-8')):
            return jsonify(message='The password you entered is incorrect. Please try again.'), 401

        access_token = create_access_token(identity=email)
        tokens = user.get('tokens', [])
        tokens.append({'token': str(access_token)})
        allusers.update_one({'_id': user['_id']}, {'$set': {'tokens': tokens}})
        return jsonify(token=str(access_token)), 201

    except Exception as e:
        return jsonify(message=f"Login failed due to an unexpected error. Please try again. Error: {str(e)}"), 500

# Admin profile
@app.route('/admin/profile', methods=['GET'])
@jwt_required()
def admin_profile():
    try:
        allusers = mongo.db.admin_details
        adminemail = get_jwt_identity()
        admin = allusers.find_one({'email': adminemail})

        if not admin:
            return jsonify(message="Admin profile not found. You may need to log in again."), 404

        details = {
            'email': admin.get('email'),
            'companyname': admin.get('companyname'),
            'phn': admin.get('phn'),
            'timezone': admin.get('timezone')
        }
        return jsonify(details), 201
    except Exception as e:
        return jsonify(message=f"Failed to retrieve admin profile. Error: {str(e)}"), 500

# CREATE EVENT
@app.route('/admin/events/create', methods=['POST'])
@jwt_required()
def create_events():
    try:
        allevents = mongo.db.events
        allusers = mongo.db.admin_details
        data = request.json or {}
        adminemail = get_jwt_identity()
        admin = allusers.find_one({'email': adminemail})

        if not admin:
            return jsonify(message="Admin authentication failed. Please log in again."), 401

        companyname = admin.get('companyname')
        timezone_str = admin.get('timezone', 'UTC')
        try:
            admin_tz = pytz.timezone(timezone_str)
        except pytz.UnknownTimeZoneError:
            return jsonify(message="Your account has an invalid timezone setting. Please update your profile timezone."), 400

        eventname = data.get('eventname')
        description = data.get('description')
        location = data.get('location')
        starttime = data.get('starttime')
        endtime = data.get('endtime')
        seats = data.get('seats')

        if not eventname:
            return jsonify(message="Event name is required to create an event"), 400
        if not starttime:
            return jsonify(message="Start time is required to schedule an event"), 400
        if not endtime:
            return jsonify(message="End time is required to schedule an event"), 400
        if seats is None:
            return jsonify(message="Please specify the number of available seats for this event"), 400

        try:
            # Convert starttime to UTC
            if isinstance(starttime, str):
                starttime_dt = datetime.strptime(starttime, '%Y-%m-%d %H:%M')
                starttime_local = admin_tz.localize(starttime_dt)
            else:
                starttime_local = starttime.astimezone(admin_tz)

            starttime_utc = starttime_local.astimezone(pytz.UTC)
            starttime_utc_str = starttime_utc.strftime('%Y-%m-%dT%H:%M:%S.000+00:00')

            # Convert endtime to UTC
            if isinstance(endtime, str):
                endtime_dt = datetime.strptime(endtime, '%Y-%m-%d %H:%M')
                endtime_local = admin_tz.localize(endtime_dt)
            else:
                endtime_local = endtime.astimezone(admin_tz)

            endtime_utc = endtime_local.astimezone(pytz.UTC)
            endtime_utc_str = endtime_utc.strftime('%Y-%m-%dT%H:%M:%S.000+00:00')

            # Validate event timing
            current_time_utc = datetime.now(pytz.UTC)
            if starttime_utc <= current_time_utc:
                return jsonify(message="Event start time must be in the future. You cannot schedule events in the past."), 400
            if starttime_utc >= endtime_utc:
                return jsonify(message="Event end time must be after the start time. Please adjust your event timings."), 400
        except ValueError as e:
            return jsonify(message=f"Invalid date format. Please provide dates in YYYY-MM-DD HH:MM format. Error: {str(e)}"), 400
        except Exception as e:
            return jsonify(message=f"Error processing event timings. Please check your inputs. Error: {str(e)}"), 400

        # Insert event into the database
        eventid = allevents.insert_one({
            'eventname': eventname,
            'description': description,
            'location': location,
            'starttime': starttime_utc_str,
            'endtime': endtime_utc_str,
            'companyname': companyname,
            'seats': int(seats),
            'registeredusers': [],
            'attendedusers': [],
            'create_time': datetime.now(pytz.UTC).strftime('%Y-%m-%dT%H:%M:%S.000+00:00'),
        })

        return jsonify(
            message="Event created successfully!",
            eventid=str(eventid.inserted_id),
            eventname=eventname,
            starttime=starttime_utc_str
        ), 201

    except Exception as e:
        return jsonify(message=f"Failed to create event due to an unexpected error. Please try again. Error: {str(e)}"), 500

# UPDATE EVENT
@app.route('/admin/events/update/<eventid>', methods=['PUT'])
@jwt_required()
def update_event(eventid):
    try:
        allevents = mongo.db.events
        allusers = mongo.db.admin_details
        adminemail = get_jwt_identity()
        admin = allusers.find_one({'email': adminemail})

        if not admin:
            return jsonify(message="Admin authentication failed. Please log in again."), 401

        timezone_str = admin.get('timezone', 'UTC')
        try:
            admin_tz = pytz.timezone(timezone_str)
        except pytz.UnknownTimeZoneError:
            return jsonify(message="Your account has an invalid timezone setting. Please update your profile timezone."), 400

        data = request.json or {}
        updated_data = {}

        try:
            event = allevents.find_one({'_id': ObjectId(eventid)})
        except Exception:
            return jsonify(message="Invalid event ID format"), 400

        if not event:
            return jsonify(message="The event you're trying to update was not found. It may have been deleted."), 404

        if "starttime" in data:
            try:
                if isinstance(data["starttime"], str):
                    starttime_dt = datetime.strptime(data["starttime"], '%Y-%m-%d %H:%M')
                    starttime_local = admin_tz.localize(starttime_dt)
                else:
                    starttime_local = data["starttime"].astimezone(admin_tz)

                starttime_utc = starttime_local.astimezone(pytz.UTC)
                updated_data["starttime"] = starttime_utc.strftime('%Y-%m-%dT%H:%M:%S.000+00:00')

                # Validate new start time
                current_time_utc = datetime.now(pytz.UTC)
                if starttime_utc <= current_time_utc:
                    return jsonify(message="New start time must be in the future. You cannot reschedule events to the past."), 400
            except ValueError as e:
                return jsonify(message=f"Invalid start time format. Please use YYYY-MM-DD HH:MM format. Error: {str(e)}"), 400
            except Exception as e:
                return jsonify(message=f"Error processing start time. Error: {str(e)}"), 400

        if "endtime" in data:
            try:
                if isinstance(data["endtime"], str):
                    endtime_dt = datetime.strptime(data["endtime"], '%Y-%m-%d %H:%M')
                    endtime_local = admin_tz.localize(endtime_dt)
                else:
                    endtime_local = data["endtime"].astimezone(admin_tz)

                endtime_utc = endtime_local.astimezone(pytz.UTC)
                updated_data["endtime"] = endtime_utc.strftime('%Y-%m-%dT%H:%M:%S.000+00:00')

                # Validate new end time
                if "starttime" in updated_data:
                    starttime_utc = parser.parse(updated_data["starttime"])
                else:
                    starttime_utc = parser.parse(event["starttime"])

                if endtime_utc <= starttime_utc:
                    return jsonify(message="Event end time must be after the start time. Please adjust your timings."), 400
            except ValueError as e:
                return jsonify(message=f"Invalid end time format. Please use YYYY-MM-DD HH:MM format. Error: {str(e)}"), 400
            except Exception as e:
                return jsonify(message=f"Error processing end time. Error: {str(e)}"), 400

        # Validate seats if being updated
        if "seats" in data:
            new_seats = data["seats"]
            try:
                new_seats = int(new_seats)
                if new_seats < len(event.get('registeredusers', [])):
                    return jsonify(message=f"Cannot reduce seats below the current number of registered users ({len(event.get('registeredusers', []))})."), 400
                updated_data["seats"] = new_seats
            except ValueError:
                return jsonify(message="Seats must be a valid integer number"), 400

        for key, value in data.items():
            if key not in ["starttime", "endtime", "seats"] and value is not None:
                updated_data[key] = value

        if not updated_data:
            return jsonify(message="No valid updates provided. Please check your update fields."), 400

        allevents.update_one({'_id': ObjectId(eventid)}, {'$set': updated_data})
        return jsonify(message="Event updated successfully!"), 201

    except Exception as e:
        return jsonify(message=f"Failed to update event due to an unexpected error. Please try again. Error: {str(e)}"), 500

# List events function
@app.route('/admin/events/list', methods=['GET'])
@jwt_required()
def events_list():
    try:
        allusers = mongo.db.admin_details
        adminemail = get_jwt_identity()
        admin = allusers.find_one({'email': adminemail})

        if not admin:
            return jsonify(message="Admin authentication failed. Please log in again."), 401

        companyname = admin['companyname']
        timezone = admin.get('timezone', 'UTC')

        allevents = mongo.db.events.find({'companyname': companyname}).sort('create_time', -1)
        events = []

        for event in allevents:
            events.append({
                '_id': str(event['_id']),
                'eventname': event['eventname'],
                'description': event.get('description'),
                'location': event.get('location'),
                'starttime': event['starttime'],
                'endtime': event['endtime'],
                'seats': event.get('seats'),
                'registeredusers': event.get('registeredusers', []),
                'attendedusers': event.get('attendedusers', [])
            })

        if not events:
            return jsonify(message="No events found for your company. Create your first event!"), 404

        return jsonify(events), 201
    except Exception as e:
        return jsonify(message=f"Failed to retrieve events. Error: {str(e)}"), 500

# DELETE EVENT
@app.route('/admin/events/delete/<eventid>', methods=['DELETE'])
@jwt_required()
def delete_event(eventid):
    try:
        result = mongo.db.events.delete_one({'_id': ObjectId(eventid)})
        if result.deleted_count == 0:
            return jsonify(message="Event not found or already deleted"), 404
        return jsonify(message="Event deleted successfully"), 201
    except Exception as e:
        return jsonify(message=f"Failed to delete event. Error: {str(e)}"), 500

# ADD USER
@app.route('/admin/adduser', methods=['POST'])
@jwt_required()
def adduser():
    try:
        allusers = mongo.db.user_details
        alladmins = mongo.db.admin_details
        data = request.json or {}
        adminemail = get_jwt_identity()
        admin = alladmins.find_one({'email': adminemail})

        if not admin:
            return jsonify(message="Admin authentication failed. Please log in again."), 401

        admincompany = admin.get('companyname')
        email = data.get('email')
        phn = data.get('phn')
        pwd = data.get('pwd')
        cpwd = data.get('cpwd')

        if not all([email, phn, pwd, cpwd]):
            return jsonify(message='All fields are required: email, phone number, password, and confirm password'), 400

        if alladmins.find_one({'email': email}):
            return jsonify(message='This email is already registered in our system. Please use a different email address.'), 409
        if allusers.find_one({'email': email}):
            return jsonify(message='This email is already registered in our system. Please use a different email address.'), 409
        if allusers.find_one({'phn': phn}):
            return jsonify(message='This phone number is already associated with another account. Please use a different phone number.'), 409
        if pwd != cpwd:
            return jsonify(message='Password and confirm password do not match. Please enter matching passwords.'), 400

        hashed_pwd = bcrypt.hashpw(pwd.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        access_token = create_access_token(identity=email)

        allusers.insert_one({
            'email': email,
            'phn': phn,
            'companyname': admincompany,
            'pwd': hashed_pwd,
            'tokens': [{'token': str(access_token)}]
        })

        return jsonify(
            message="User added successfully!",
            user_email=email,
            company=admincompany
        ), 201
    except Exception as e:
        return jsonify(message=f"Failed to add user due to an unexpected error. Please try again. Error: {str(e)}"), 500

# USERS LIST
@app.route('/admin/users/list', methods=['GET'])
@jwt_required()
def userslist():
    try:
        alladmins = mongo.db.admin_details
        adminemail = get_jwt_identity()
        admin = alladmins.find_one({'email': adminemail})

        if not admin:
            return jsonify(message="Admin authentication failed. Please log in again."), 401

        admincompany = admin.get('companyname')
        allusers = mongo.db.user_details.find({'companyname': admincompany})
        users = []

        for user in allusers:
            users.append({
                'id': str(user.get('_id')),
                'email': user.get('email'),
                'phn': user.get('phn'),
                'companyname': user.get('companyname')
            })

        if not users:
            return jsonify(message="No users found for your company. Add your first user!"), 404

        return jsonify(users), 201
    except Exception as e:
        return jsonify(message=f"Failed to retrieve users. Error: {str(e)}"), 500

# DELETE USERS
@app.route('/admin/users/delete/<userid>', methods=['DELETE'])
@jwt_required()
def delete_user(userid):
    try:
        result = mongo.db.user_details.delete_one({'_id': ObjectId(userid)})
        if result.deleted_count == 0:
            return jsonify(message="User not found or already deleted"), 404
        return jsonify(message="User account deleted successfully"), 201
    except Exception as e:
        return jsonify(message=f"Failed to delete user. Error: {str(e)}"), 500

# REGISTERED USERS
@app.route('/admin/registered_users/<eventid>', methods=['GET'])
@jwt_required()
def registered_users(eventid):
    try:
        allevents = mongo.db.events
        event = allevents.find_one({'_id': ObjectId(eventid)})

        if not event:
            return jsonify(message="Event not found. It may have been deleted."), 404

        registerusers = [{'email': email} for email in event.get('registeredusers', [])]

        if not registerusers:
            return jsonify(message="No users have registered for this event yet"), 404

        return jsonify(registerusers), 201
    except Exception as e:
        return jsonify(message=f"Failed to retrieve registered users. Error: {str(e)}"), 500

# ATTENDED USERS LIST
@app.route('/admin/attended_users/<eventid>', methods=['GET'])
@jwt_required()
def attended_users(eventid):
    try:
        allevents = mongo.db.events
        event = allevents.find_one({'_id': ObjectId(eventid)})

        if not event:
            return jsonify(message="Event not found. It may have been deleted."), 404

        attendusers = [{'email': email} for email in event.get('attendedusers', [])]

        if not attendusers:
            return jsonify(message="No users have attended this event yet"), 404

        return jsonify(attendusers), 201
    except Exception as e:
        return jsonify(message=f"Failed to retrieve attended users. Error: {str(e)}"), 500

# LOGOUT PAGE
@app.route('/admin/logout', methods=['POST'])
def admin_logout():
    try:
        allusers = mongo.db.admin_details
        auth_header = request.headers.get('Authorization')

        if not auth_header:
            return jsonify(message="Authorization header is missing"), 401

        try:
            auth_token = auth_header.split(" ")[1]
        except IndexError:
            return jsonify(message="Invalid authorization header format. Expected 'Bearer <token>'"), 401

        user = allusers.find_one({'tokens.token': auth_token})

        if user:
            allusers.update_one(
                {'_id': user['_id']},
                {'$set': {'tokens': []}}
            )
            return jsonify(message="You have been logged out successfully"), 201
        return jsonify(message="Invalid or expired token. You may already be logged out."), 401
    except Exception as e:
        return jsonify(message=f"Logout failed due to an unexpected error. Error: {str(e)}"), 500

# USER MODULE
# LOGIN
@app.route('/user/login', methods=['POST'])
def user_login():
    try:
        allusers = mongo.db.user_details
        data = request.json or {}
        email = data.get('email')
        companyname = data.get('companyname')
        pwd = data.get('pwd')

        if not all([email, companyname, pwd]):
            return jsonify(message='Email, company name, and password are all required to log in'), 400

        user = allusers.find_one({'email': email, 'companyname': companyname})
        if not user:
            return jsonify(message='The email or company name you entered is not registered. Please check your credentials or contact your administrator.'), 401

        if not bcrypt.checkpw(pwd.encode('utf-8'), user['pwd'].encode('utf-8')):
            return jsonify(message='The password you entered is incorrect. Please try again.'), 401

        access_token = create_access_token(identity=email)
        tokens = user.get('tokens', [])
        tokens.append({'token': str(access_token)})
        allusers.update_one({'_id': user['_id']}, {'$set': {'tokens': tokens}})
        return jsonify(
            token=str(access_token),
            message="Login successful!"
        ), 201
    except Exception as e:
        return jsonify(message=f"Login failed due to an unexpected error. Please try again. Error: {str(e)}"), 500

# User profile
@app.route('/user/profile', methods=['GET'])
@jwt_required()
def user_profile():
    try:
        allusers = mongo.db.user_details
        useremail = get_jwt_identity()
        user = allusers.find_one({'email': useremail})

        if not user:
            return jsonify(message="User profile not found. You may need to log in again."), 404

        details = {
            'email': user.get('email'),
            'companyname': user.get('companyname'),
            'phn': user.get('phn')
        }
        return jsonify(details), 201
    except Exception as e:
        return jsonify(message=f"Failed to retrieve user profile. Error: {str(e)}"), 500

# LIST OF EVENTS
@app.route('/user/events/list', methods=['GET'])
@jwt_required()
def user_event_list():
    try:
        allusers = mongo.db.user_details
        useremail = get_jwt_identity()
        user = allusers.find_one({'email': useremail})

        if not user:
            return jsonify(message="User authentication failed. Please log in again."), 401

        companyname = user.get('companyname')

        # Get admin's timezone for this company
        admin = mongo.db.admin_details.find_one({'companyname': companyname})
        timezone = admin.get('timezone', 'UTC') if admin else 'UTC'

        allevents = mongo.db.events.find({'companyname': companyname}).sort('create_time', -1)
        events = []

        for event in allevents:
            # Convert UTC times to user's local timezone
            starttime_utc = parser.parse(event['starttime'])
            endtime_utc = parser.parse(event['endtime'])

            starttime_local = starttime_utc.astimezone(pytz.timezone(timezone))
            endtime_local = endtime_utc.astimezone(pytz.timezone(timezone))

            events.append({
                '_id': str(event['_id']),
                'eventname': event['eventname'],
                'description': event.get('description'),
                'location': event.get('location'),
                'starttime': starttime_local.strftime('%Y-%m-%d %H:%M'),
                'endtime': endtime_local.strftime('%Y-%m-%d %H:%M'),
                'seats': event.get('seats', 0),
                'registered_count': len(event.get('registeredusers', []))
            })

        if not events:
            return jsonify(message="No events available for your company yet. Check back later!"), 404

        return jsonify(events), 201
    except Exception as e:
        return jsonify(message=f"Failed to retrieve events. Error: {str(e)}"), 500

# EVENT BASED ON ID
@app.route('/user/events/<event_id>', methods=['GET'])
@jwt_required()
def user_event_details(event_id):
    try:
        allusers = mongo.db.user_details
        useremail = get_jwt_identity()
        user = allusers.find_one({'email': useremail})

        if not user:
            return jsonify(message="User authentication failed. Please log in again."), 401

        companyname = user.get('companyname')

        # Get admin's timezone for this company
        admin = mongo.db.admin_details.find_one({'companyname': companyname})
        timezone = admin.get('timezone', 'UTC') if admin else 'UTC'

        try:
            event = mongo.db.events.find_one({'_id': ObjectId(event_id), 'companyname': companyname})
        except Exception:
            return jsonify(message="Invalid event ID format"), 400

        if not event:
            return jsonify(message="Event not found or you don't have access to this event"), 404

        # Convert UTC times to user's local timezone
        starttime_utc = parser.parse(event['starttime'])
        endtime_utc = parser.parse(event['endtime'])

        starttime_local = starttime_utc.astimezone(pytz.timezone(timezone))
        endtime_local = endtime_utc.astimezone(pytz.timezone(timezone))

        # Check if user is registered
        is_registered = useremail in event.get('registeredusers', [])

        event_details = {
            '_id': str(event['_id']),
            'eventname': event['eventname'],
            'description': event.get('description'),
            'location': event.get('location'),
            'starttime': starttime_local.strftime('%Y-%m-%d %H:%M'),
            'endtime': endtime_local.strftime('%Y-%m-%d %H:%M'),
            'seats': event.get('seats', 0),
            'available_seats': event.get('seats', 0) - len(event.get('registeredusers', [])),
            'is_registered': is_registered,
            'can_register': (not is_registered) and (len(event.get('registeredusers', [])) < event.get('seats', 0))
        }

        return jsonify(event=event_details), 201
    except Exception as e:
        return jsonify(message=f"Failed to retrieve event details. Error: {str(e)}"), 500

# EVENT REGISTRATION
@app.route('/user/events/register/<eventid>', methods=['POST'])
@jwt_required()
def register(eventid):
    try:
        allevents = mongo.db.events
        allusers = mongo.db.user_details
        useremail = get_jwt_identity()
        user = allusers.find_one({'email': useremail})

        if not user:
            return jsonify(message="User authentication failed. Please log in again."), 401

        companyname = user.get('companyname')
        try:
            event = allevents.find_one({'_id': ObjectId(eventid), 'companyname': companyname})
        except Exception:
            return jsonify(message="Invalid event ID format"), 400

        if not event:
            return jsonify(message="Event not found or you don't have access to register for this event"), 404

        availableseats = event.get('seats', None)
        if availableseats is not None and len(event.get('registeredusers', [])) >= int(availableseats):
            return jsonify(message="This event is fully booked. No more seats available."), 400

        if useremail in event.get('registeredusers', []):
            return jsonify(message="You are already registered for this event"), 400

        allevents.update_one(
            {'_id': ObjectId(eventid), 'companyname': companyname},
            {'$push': {'registeredusers': useremail}}
        )

        return jsonify(
            message="You have successfully registered for this event!",
            event_name=event['eventname'],
            start_time=event['starttime']
        ), 201
    except Exception as e:
        return jsonify(message=f"Registration failed due to an unexpected error. Please try again. Error: {str(e)}"), 500

# CANCEL REGISTRATION
@app.route('/user/events/cancel/<eventid>', methods=['DELETE'])
@jwt_required()
def cancel_event(eventid):
    try:
        allevents = mongo.db.events
        allusers = mongo.db.user_details
        useremail = get_jwt_identity()
        user = allusers.find_one({'email': useremail})

        if not user:
            return jsonify(message="User authentication failed. Please log in again."), 401

        companyname = user.get('companyname')
        try:
            event = allevents.find_one({'_id': ObjectId(eventid), 'companyname': companyname})
        except Exception:
            return jsonify(message="Invalid event ID format"), 400

        if not event:
            return jsonify(message="Event not found or you don't have access to cancel registration for this event"), 404

        if useremail not in event.get('registeredusers', []):
            return jsonify(message="You are not registered for this event, so you cannot cancel registration"), 400

        # Check if event has already started
        current_time = datetime.now(pytz.UTC)
        event_start = parser.parse(event['starttime'])
        if current_time >= event_start:
            return jsonify(message="Cannot cancel registration because the event has already started"), 400

        allevents.update_one(
            {'_id': ObjectId(eventid), 'companyname': companyname},
            {
                '$pull': {'registeredusers': useremail},
                '$inc': {'seats': 1}  # Increase available seats by 1
            }
        )

        return jsonify(
            message="Your registration for this event has been cancelled successfully",
            event_name=event['eventname']
        ), 201
    except Exception as e:
        return jsonify(message=f"Failed to cancel registration due to an unexpected error. Please try again. Error: {str(e)}"), 500

# Attend event
@app.route('/user/event/attend/<eventid>', methods=['POST'])
@jwt_required()
def attend(eventid):
    try:
        allevents = mongo.db.events
        allusers = mongo.db.user_details
        useremail = get_jwt_identity()
        user = allusers.find_one({'email': useremail})

        if not user:
            return jsonify(message="User authentication failed. Please log in again."), 401

        companyname = user.get('companyname')

        # Get admin's timezone for this company
        admin = mongo.db.admin_details.find_one({'companyname': companyname})
        timezone = admin.get('timezone', 'UTC') if admin else 'UTC'

        try:
            event = allevents.find_one({'_id': ObjectId(eventid), 'companyname': companyname})
        except Exception:
            return jsonify(message="Invalid event ID format"), 400

        if not event:
            return jsonify(message="Event not found or you don't have access to attend this event"), 404

        # Check if user is registered
        if useremail not in event.get('registeredusers', []):
            return jsonify(message="You must be registered for this event to attend"), 400

        # Check if user already attended
        if useremail in event.get('attendedusers', []):
            return jsonify(message="Your attendance for this event has already been recorded"), 400

        current_time = datetime.now(pytz.timezone(timezone))
        starttime_utc = parser.parse(event['starttime'])
        endtime_utc = parser.parse(event['endtime'])

        starttime_local = starttime_utc.astimezone(pytz.timezone(timezone))
        endtime_local = endtime_utc.astimezone(pytz.timezone(timezone))

        # Check if the event is currently happening
        if current_time < starttime_local:
            return jsonify(
                message="Event has not started yet",
                event_start=starttime_local.strftime('%Y-%m-%d %H:%M')
            ), 400
        elif current_time > endtime_local:
            return jsonify(
                message="Event has already ended",
                event_end=endtime_local.strftime('%Y-%m-%d %H:%M')
            ), 400

        # Mark attendance
        allevents.update_one(
            {'_id': ObjectId(eventid), 'companyname': companyname},
            {'$addToSet': {'attendedusers': useremail}}
        )
        return jsonify(
            message="Your attendance has been successfully recorded!",
            event_name=event['eventname']
        ), 201

    except Exception as e:
        return jsonify(message=f"Failed to record attendance due to an unexpected error. Please try again. Error: {str(e)}"), 500

# LIST OF REGISTERED EVENTS
@app.route('/user/events/registered', methods=['GET'])
@jwt_required()
def registered_events():
    try:
        allusers = mongo.db.user_details
        useremail = get_jwt_identity()
        user = allusers.find_one({'email': useremail})

        if not user:
            return jsonify(message="User authentication failed. Please log in again."), 401

        companyname = user.get('companyname')

        # Get admin's timezone for this company
        admin = mongo.db.admin_details.find_one({'companyname': companyname})
        timezone = admin.get('timezone', 'UTC') if admin else 'UTC'

        allevents = mongo.db.events.find({
            'companyname': companyname,
            'registeredusers': useremail
        }).sort('create_time', -1)

        events = []

        for event in allevents:
            # Convert UTC times to user's local timezone
            starttime_utc = parser.parse(event['starttime'])
            endtime_utc = parser.parse(event['endtime'])

            starttime_local = starttime_utc.astimezone(pytz.timezone(timezone))
            endtime_local = endtime_utc.astimezone(pytz.timezone(timezone))

            # Check if user attended
            has_attended = useremail in event.get('attendedusers', [])

            events.append({
                '_id': str(event['_id']),
                'eventname': event['eventname'],
                'description': event.get('description'),
                'location': event.get('location'),
                'starttime': starttime_local.strftime('%Y-%m-%d %H:%M'),
                'endtime': endtime_local.strftime('%Y-%m-%d %H:%M'),
                'has_attended': has_attended,
                'can_attend': (
                    not has_attended and
                    datetime.now(pytz.timezone(timezone)) >= starttime_local and
                    datetime.now(pytz.timezone(timezone)) <= endtime_local
                )
            })

        if not events:
            return jsonify(message="You haven't registered for any events yet"), 404

        return jsonify(events), 201
    except Exception as e:
        return jsonify(message=f"Failed to retrieve your registered events. Error: {str(e)}"), 500

# LOGOUT
@app.route('/user/logout', methods=['POST'])
def user_logout():
    try:
        allusers = mongo.db.user_details
        auth_header = request.headers.get('Authorization')

        if not auth_header:
            return jsonify(message="Authorization header is missing"), 401

        try:
            auth_token = auth_header.split(" ")[1]
        except IndexError:
            return jsonify(message="Invalid authorization header format. Expected 'Bearer <token>'"), 401

        user = allusers.find_one({'tokens.token': auth_token})

        if user:
            allusers.update_one(
                {'_id': user['_id']},
                {'$set': {'tokens': []}}
            )
            return jsonify(message="You have been logged out successfully"), 201
        return jsonify(message="Invalid or expired token. You may already be logged out."), 401
    except Exception as e:
        return jsonify(message=f"Logout failed due to an unexpected error. Error: {str(e)}"), 500

if __name__ == '__main__':
    # Default to port 5001, but allow override with PORT env var
    default_port = int(os.environ.get('PORT', 5005))
    app.run(host="0.0.0.0", port=default_port, debug=True)
