"""
Interactive Google Sheets OAuth authentication helper.

Usage:
    cd backend
    python authenticate_google.py

This script:
1. Loads client_secret.json from backend/credentials/client_secret.json
2. Opens your browser to authenticate and authorize Google Sheets read access
3. Saves the refreshed token to credentials/token.json
4. Updates backend/.env with the new GOOGLE_TOKEN_JSON automatically
5. Tests reading your spreadsheet to verify the connection
"""

import json
import os
from pathlib import Path
import sys

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build

BASE_DIR = Path(__file__).resolve().parent
CREDENTIALS_DIR = BASE_DIR / "credentials"
CLIENT_SECRET_FILE = CREDENTIALS_DIR / "client_secret.json"
TOKEN_FILE = CREDENTIALS_DIR / "token.json"
ENV_FILE = BASE_DIR / ".env"

SCOPES = [
    "https://www.googleapis.com/auth/spreadsheets.readonly"
]


def update_env_file(token_json_str: str):
    if not ENV_FILE.exists():
        print(f"Warning: {ENV_FILE} not found. Skipped updating .env.")
        return

    with open(ENV_FILE, "r", encoding="utf-8") as f:
        lines = f.readlines()

    updated = False
    new_lines = []
    for line in lines:
        if line.strip().startswith("GOOGLE_TOKEN_JSON="):
            new_lines.append(f"GOOGLE_TOKEN_JSON={token_json_str}\n")
            updated = True
        else:
            new_lines.append(line)

    if not updated:
        new_lines.append(f"GOOGLE_TOKEN_JSON={token_json_str}\n")

    with open(ENV_FILE, "w", encoding="utf-8") as f:
        f.writelines(new_lines)

    print(f"[OK] Successfully updated GOOGLE_TOKEN_JSON in {ENV_FILE.name}!")


def authenticate():
    print("=" * 60)
    print(" Google Sheets OAuth Authentication Helper")
    print("=" * 60)

    if not CLIENT_SECRET_FILE.exists():
        print(f"[ERROR] client_secret.json not found at: {CLIENT_SECRET_FILE}")
        print("\nTo set up Google OAuth credentials:")
        print("1. Go to Google Cloud Console: https://console.cloud.google.com/")
        print("2. Enable the Google Sheets API under 'APIs & Services' > 'Enabled APIs'")
        print("3. Go to 'Credentials' > 'Create Credentials' > 'OAuth client ID'")
        print("4. Select 'Desktop App' as the Application Type")
        print("5. Download the JSON and save it as backend/credentials/client_secret.json")
        sys.exit(1)

    credentials = None

    # Check existing token
    if TOKEN_FILE.exists():
        try:
            print("[INFO] Found existing token.json, checking validity...")
            credentials = Credentials.from_authorized_user_file(str(TOKEN_FILE), SCOPES)
            if credentials and credentials.expired and credentials.refresh_token:
                print("[INFO] Attempting to refresh existing token...")
                credentials.refresh(Request())
                print("[OK] Existing token refreshed successfully!")
        except Exception as exc:
            print(f"[WARN] Existing token could not be refreshed ({exc}). Starting fresh login...")
            credentials = None

    # Run browser login flow
    if not credentials or not credentials.valid:
        print("[INFO] Launching browser for Google sign-in...")
        print("[INFO] Please sign in and allow access to Google Sheets.")
        flow = InstalledAppFlow.from_client_secrets_file(str(CLIENT_SECRET_FILE), SCOPES)
        credentials = flow.run_local_server(port=0)

    # Save to credentials/token.json
    CREDENTIALS_DIR.mkdir(parents=True, exist_ok=True)
    token_json_str = credentials.to_json()
    with open(TOKEN_FILE, "w", encoding="utf-8") as f:
        f.write(token_json_str)
    print(f"[OK] Saved credentials to {TOKEN_FILE}")

    # Update .env
    update_env_file(token_json_str)

    # Test reading the sheet if SPREADSHEET_ID is configured
    try:
        from app.config import settings
        sheet_id = settings.GOOGLE_SHEETS_SPREADSHEET_ID
        worksheet = settings.GOOGLE_SHEETS_WORKSHEET or "Sheet1"
        if sheet_id:
            print(f"[INFO] Testing connection to spreadsheet: {sheet_id}...")
            service = build("sheets", "v4", credentials=credentials)
            res = service.spreadsheets().values().get(
                spreadsheetId=sheet_id,
                range=f"{worksheet}!A:Z"
            ).execute()
            rows = res.get("values", [])
            print(f"[SUCCESS] Google Sheets connection verified! Found {len(rows)} rows.")
    except Exception as exc:
        print(f"[WARN] Verification query failed: {exc}")
        print("Make sure GOOGLE_SHEETS_SPREADSHEET_ID is correct and your account has access to the sheet.")

    print("\nAuthentication setup complete!")


if __name__ == "__main__":
    authenticate()

