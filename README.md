# EventManagement Flask API

Simple event management API built with Flask and MongoDB.

Prerequisites
- Python 3.9+
- MongoDB running locally or a MongoDB URI

Setup
1. Create and activate a virtual environment:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

2. Install dependencies:

```powershell
pip install -r requirements.txt
```

3. (Optional) Set environment variables for MongoDB credentials and secrets. Example:

```powershell
$env:MONGO_HOST = 'localhost'
$env:MONGO_PORT = '27017'
$env:MONGO_DB = 'eventdb'
# If using auth:
$env:MONGO_USER = 'username'
$env:MONGO_PASS = 'password'
$env:JWT_SECRET_KEY = 'your-jwt-secret'
```

Run

```powershell
python server.py
```

Notes
- The app reads Mongo connection settings from environment variables. If none are provided it will connect to mongodb://localhost:27017/eventdb.
- JWTs are used for authentication; tokens are stored in user documents for simple logout semantics.

