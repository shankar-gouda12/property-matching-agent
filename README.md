# Property Matching Agent

An intelligent, full-stack real estate property matching system with a Next.js frontend and a FastAPI backend powered by live Google Sheets inventory data.

---

## 🌟 Key Features

- **Live Google Sheets Integration**: Reads inventory in real-time with configurable caching and auto-refresh.
- **Service Account & OAuth Support**: Resilient authentication handling with fallback to local inventory.
- **Smart Matching Engine**: Supports **STRICT (5/5)** matching and **FLEXIBLE (3/5+)** matching based on Property Type, BHK, Budget, Location, and Status.
- **Normalizer**: Automatically parses disparate formats (e.g. `2 BHK`, `2-bhk`, `2.0`, `1.2 Cr`, `₹75 Lakhs`, `Hennur Rd`, etc.).
- **Secure Authentication**: JWT-based session management for backend and frontend.

---

## 📁 Project Architecture

```
property-matching-agent/
├── backend/
│   ├── app/
│   │   ├── auth.py                  # JWT authentication and user validation
│   │   ├── config.py                # Pydantic/dotenv settings
│   │   ├── google_sheets_loader.py  # Google Sheets API connector & mock fallback
│   │   ├── matcher.py               # Property scoring & filter engine
│   │   ├── models.py                # Pydantic schemas (Search, Filters, Responses)
│   │   ├── normalizer.py            # Units & text normalization (budget, BHK, location)
│   │   └── routes/
│   │       ├── auth.py              # Login and session verification routes
│   │       └── search.py            # Search and dynamic filters routes
│   ├── credentials/
│   │   ├── client_secret.json       # OAuth client credentials (Desktop App)
│   │   ├── token.json               # Generated user OAuth access/refresh token
│   │   └── service_account.json     # Optional Service Account key (Recommended)
│   ├── data/
│   │   └── Inventory.xlsx           # Local mock inventory for offline development
│   ├── authenticate_google.py       # One-click interactive Google Sheets authentication tool
│   ├── generate_mock_excel.py       # Script to regenerate sample local inventory
│   ├── main.py                      # FastAPI application entry point
│   ├── requirements.txt             # Python package dependencies
│   ├── test_api.py                  # End-to-end API test script
│   └── .env                         # Backend environment configuration
└── frontend/
    ├── src/
    │   └── app/
    │       ├── layout.tsx           # Root layout & page metadata
    │       ├── page.tsx             # Main application page (Search, Auth, Live feed)
    │       ├── SearchFilters.tsx    # Dynamic search filter controls
    │       ├── PropertyResults.tsx  # Results grid & empty states
    │       ├── PropertyCard.tsx     # Property card with score badge & detail modal
    │       └── interfaces.ts        # TypeScript data types
    ├── package.json
    └── .env.local                   # Frontend API endpoint configuration
```

---

## 🚀 How to Run the Project

### 1. Prerequisites
- **Python 3.10+** (tested on Python 3.13)
- **Node.js 18+** & **npm**

---

### 2. Backend Setup & Run

Open a terminal in the project directory:

```bash
# Navigate to backend directory
cd backend

# Create a virtual environment (if not already created)
python -m venv venv

# Activate the virtual environment
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Windows (CMD):
venv\Scripts\activate.bat
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the FastAPI server
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The backend API will start at **http://127.0.0.1:8000**.
- API Docs (Swagger): **http://127.0.0.1:8000/docs**
- Health check: **http://127.0.0.1:8000/health**

#### Run Backend API Tests:
With the backend server running, open another terminal and run:
```bash
cd backend
python test_api.py
```

---

### 3. Frontend Setup & Run

Open a new terminal:

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start the Next.js development server
npm run dev
```

The frontend will start at **http://localhost:3000**.

---

### 4. Logging In

Default administrator credentials (configured in `backend/.env`):
- **Username:** `admin`
- **Password:** `admin1122`

*(You can customize usernames and passwords by modifying `AUTH_USERS` in `backend/.env`)*

---

## 📊 Fixing the Google Sheet Issue

### Root Cause
If you encounter `invalid_grant: Bad Request` or expired token errors:
- Google OAuth refresh tokens generated under **"Testing"** mode in Google Cloud Console automatically expire after **7 days**.
- If the token in `backend/.env` or `token.json` was generated more than 7 days ago, Google rejects the refresh request.

---

### Solution A: Google Service Account (Recommended — Never Expires)

A Service Account is the standard Google Cloud method for server-to-server applications. It uses a private key file that **never expires**.

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Select your project and ensure the **Google Sheets API** is enabled under **APIs & Services > Library**.
3. Go to **IAM & Admin > Service Accounts** and click **Create Service Account**.
4. Name your service account (e.g. `property-sheets-reader`) and click **Done**.
5. Click on the created service account, go to the **Keys** tab, click **Add Key > Create new key**, and select **JSON**.
6. Save the downloaded JSON file to:
   ```
   backend/credentials/service_account.json
   ```
   *(Or paste its contents into `GOOGLE_SERVICE_ACCOUNT_JSON` in `backend/.env`)*
7. **Important**: Open your Google Sheet, click the **Share** button in the top right corner, and add the Service Account's email address (e.g. `property-sheets-reader@your-project.iam.gserviceaccount.com`) with **Viewer** permission.
8. Restart the backend server. The backend will automatically recognize the Service Account and read your live sheet.

---

### Solution B: Re-Authorize OAuth User Token (Fastest for Local Dev)

If you prefer using your personal Google account with the existing OAuth client:

1. Open your terminal in the `backend` directory with your venv activated:
   ```bash
   cd backend
   python authenticate_google.py
   ```
2. Your browser will automatically open and ask you to sign in with your Google Account.
3. Allow read-only access to Google Sheets.
4. The script will automatically:
   - Save the fresh token to `backend/credentials/token.json`
   - Update `GOOGLE_TOKEN_JSON` in `backend/.env`
   - Test the connection to your spreadsheet and print the number of rows found.
5. Restart the backend server.

> **Tip to make OAuth tokens last indefinitely:** In [Google Cloud Console > OAuth consent screen](https://console.cloud.google.com/apis/credentials/consent), click **Publish App** to switch your Publishing status from "Testing" to "In Production". Production tokens do not expire after 7 days.

---

### Solution C: Built-in Mock / Offline Fallback

The backend now includes built-in offline resiliency:
- If Google Sheets credentials are not configured or temporarily expired, the backend automatically falls back to `backend/data/Inventory.xlsx` because `FALLBACK_TO_MOCK=true`.
- To force local mock data at any time (e.g. for testing without an internet connection), set:
  ```env
  USE_MOCK_DATA=true
  ```
  in `backend/.env`.
- To regenerate sample inventory data:
  ```bash
  cd backend
  python generate_mock_excel.py
  ```

