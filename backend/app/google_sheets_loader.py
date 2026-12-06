import json
import logging
import os
from pathlib import Path
import time
from typing import Any

import pandas as pd
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google.oauth2 import service_account
from googleapiclient.discovery import build

from app.config import settings

logger = logging.getLogger(__name__)

SCOPES = [
    "https://www.googleapis.com/auth/spreadsheets.readonly"
]

CACHE_TTL_SECONDS = 30

_cached_inventory: pd.DataFrame | None = None
_cached_at = 0.0


def _get_mock_inventory() -> pd.DataFrame:
    """Return built-in sample inventory for testing and offline development."""
    mock_file = Path(__file__).resolve().parent.parent / "data" / "Inventory.xlsx"
    if mock_file.exists():
        try:
            return pd.read_excel(mock_file)
        except Exception as exc:
            logger.warning(f"Could not read {mock_file}: {exc}")

    data = {
        "Property Type": [
            "Apartment", "Apartment", "Villa", "Villa", "Plot", "Row House", "Penthouse", "Apartment"
        ],
        "BHK": [
            "3 BHK", "2 BHK", "4 BHK", "3 BHK", "Other", "4 BHK", "5 BHK", "3 bhk"
        ],
        "Budget (Cr)": [
            1.10, 0.75, 3.50, 1.95, 0.50, 2.20, 4.80, 1.25
        ],
        "Location": [
            "Hennur", "Thanisandra", "Devanahalli", "Yelahanka", "Hebbal", "Whitefield", "Sarjapur", "Hennur Road"
        ],
        "Status": [
            "Ready to Move", "Under Construction", "New Launch", "Ready to Move", "Completed", "Under Construction", "Ready to Move", "Ready to Move"
        ],
        "Project Name": [
            "Prestige Vista", "Sobha Dream Acres", "Embassy Boulevard", "Adarsh Wisteria", "Godrej Woods", "Assetz Marq", "Total Environment Windmills", "Purva Palm Beach"
        ],
        "Builder": [
            "Prestige Group", "Sobha Limited", "Embassy Group", "Adarsh Group", "Godrej Properties", "Assetz Group", "Total Environment", "Puravankara"
        ],
        "Area (SqFt)": [
            1650, 1200, 4200, 2800, 2400, 3100, 5500, 1800
        ],
        "Facing": [
            "East", "North", "East", "West", "South", "East", "East", "West"
        ],
        "Amenities": [
            "Gym, Pool, Club", "Gym, Play Area", "Private Pool, Gym", "Garden, Club", "None", "Pool, Security", "Club, Gym, Pool", "Pool, Gym, Tennis"
        ],
        "Possession": [
            "Immediate", "Dec 2027", "Immediate", "Immediate", "Immediate", "Jun 2028", "Immediate", "Immediate"
        ],
        "Contact": [
            "9876543210", "9876543211", "9876543212", "9876543213", "9876543214", "9876543215", "9876543216", "9876543217"
        ]
    }
    return pd.DataFrame(data)


def _get_credentials():
    credentials_dir = Path(__file__).resolve().parent.parent / "credentials"

    # 1. Check for Service Account JSON in settings
    sa_json = settings.GOOGLE_SERVICE_ACCOUNT_JSON
    if sa_json:
        try:
            sa_info = json.loads(sa_json)
            if sa_info.get("type") == "service_account":
                return service_account.Credentials.from_service_account_info(
                    sa_info,
                    scopes=SCOPES,
                )
        except Exception as exc:
            logger.warning(f"Could not load GOOGLE_SERVICE_ACCOUNT_JSON: {exc}")

    # 2. Check for Service Account file
    sa_file = settings.GOOGLE_SERVICE_ACCOUNT_FILE
    if not sa_file:
        candidate_file = credentials_dir / "service_account.json"
        if candidate_file.exists():
            sa_file = str(candidate_file)

    if sa_file and os.path.exists(sa_file):
        try:
            return service_account.Credentials.from_service_account_file(
                sa_file,
                scopes=SCOPES,
            )
        except Exception as exc:
            logger.warning(f"Could not load service account file '{sa_file}': {exc}")

    # 3. Check for OAuth User Token in settings or credentials/token.json
    token_json = settings.GOOGLE_TOKEN_JSON
    token_info: dict[str, Any] | None = None

    if token_json:
        try:
            token_info = json.loads(token_json)
        except json.JSONDecodeError as exc:
            raise RuntimeError(
                "GOOGLE_TOKEN_JSON in .env contains invalid JSON."
            ) from exc
    else:
        candidate_token = credentials_dir / "token.json"
        if candidate_token.exists():
            try:
                with open(candidate_token, "r", encoding="utf-8") as f:
                    token_info = json.load(f)
            except Exception as exc:
                logger.warning(f"Could not read {candidate_token}: {exc}")

    if not token_info:
        raise RuntimeError(
            "No Google credentials configured. Please configure either GOOGLE_SERVICE_ACCOUNT_JSON, "
            "GOOGLE_TOKEN_JSON, or run 'python authenticate_google.py'."
        )

    try:
        credentials = Credentials.from_authorized_user_info(
            token_info,
            SCOPES,
        )
    except Exception as exc:
        raise RuntimeError(
            f"Failed to create Google OAuth credentials: {exc}"
        ) from exc

    if credentials.expired or not credentials.valid:
        if not credentials.refresh_token:
            raise RuntimeError(
                "Google OAuth access token expired and no refresh token is available. "
                "Run 'python authenticate_google.py' to re-authorize."
            )

        try:
            credentials.refresh(Request())
        except Exception as exc:
            err_msg = str(exc)
            if "invalid_grant" in err_msg:
                raise RuntimeError(
                    "Google OAuth refresh token has expired or been revoked ('invalid_grant: Bad Request'). "
                    "Google test-mode OAuth tokens expire every 7 days. "
                    "To fix this: Run 'python authenticate_google.py' in the backend folder to get a fresh token, "
                    "or configure a Google Service Account in .env (recommended for long-term use)."
                ) from exc
            raise RuntimeError(
                f"Failed to refresh Google OAuth credentials: {exc}"
            ) from exc

    return credentials


def _fetch_sheet() -> pd.DataFrame:
    spreadsheet_id = settings.GOOGLE_SHEETS_SPREADSHEET_ID
    worksheet_name = settings.GOOGLE_SHEETS_WORKSHEET

    if not spreadsheet_id:
        raise RuntimeError(
            "GOOGLE_SHEETS_SPREADSHEET_ID must be configured in .env."
        )

    if not worksheet_name:
        raise RuntimeError(
            "GOOGLE_SHEETS_WORKSHEET must be configured in .env."
        )

    try:
        credentials = _get_credentials()

        service = build(
            "sheets",
            "v4",
            credentials=credentials,
            cache_discovery=False,
        )

        result = (
            service.spreadsheets()
            .values()
            .get(
                spreadsheetId=spreadsheet_id,
                range=f"{worksheet_name}!A:Z",
            )
            .execute()
        )

    except Exception as exc:
        raise RuntimeError(
            f"Failed to read Google Sheet: {exc}"
        ) from exc

    values = result.get("values", [])

    if not values:
        raise ValueError(
            "Google Sheet returned no data."
        )

    header_index = settings.INVENTORY_HEADER_ROW - 1

    if len(values) <= header_index:
        raise ValueError(
            "Google Sheet does not contain the configured header row."
        )

    headers = [
        str(header).strip()
        for header in values[header_index]
    ]

    rows = values[header_index + 1:]

    width = max(
        [
            len(headers),
            *(len(row) for row in rows),
        ],
        default=0,
    )

    headers.extend(
        f"Extra_{index}"
        for index in range(len(headers), width)
    )

    normalized_rows = [
        row + [None] * (width - len(row))
        for row in rows
    ]

    dataframe = pd.DataFrame(
        normalized_rows,
        columns=headers,
    )

    dataframe.rename(
        columns={
            "BHK/ Area": "BHK",
            "Rate": "Budget (Cr)",
            "Project name": "Project Name",
        },
        inplace=True,
    )

    dataframe.dropna(
        axis=0,
        how="all",
        inplace=True,
    )

    dataframe.dropna(
        axis=1,
        how="all",
        inplace=True,
    )

    if dataframe.empty:
        raise ValueError(
            "Google Sheet does not contain any property rows."
        )

    return dataframe.reset_index(drop=True)


def load_google_sheet(
    force_refresh: bool = False,
) -> pd.DataFrame:
    global _cached_inventory
    global _cached_at

    now = time.monotonic()

    if (
        not force_refresh
        and _cached_inventory is not None
        and now - _cached_at < CACHE_TTL_SECONDS
    ):
        return _cached_inventory

    if settings.USE_MOCK_DATA:
        logger.info("USE_MOCK_DATA is enabled. Using built-in mock inventory.")
        df = _get_mock_inventory()
        _cached_inventory = df
        _cached_at = now
        return _cached_inventory

    try:
        dataframe = _fetch_sheet()
        _cached_inventory = dataframe
        _cached_at = now
        return _cached_inventory
    except Exception as exc:
        if settings.FALLBACK_TO_MOCK:
            logger.warning(
                f"Google Sheets loading failed: {exc}. "
                "FALLBACK_TO_MOCK is enabled; serving built-in mock inventory."
            )
            df = _get_mock_inventory()
            _cached_inventory = df
            _cached_at = now
            return _cached_inventory
        raise