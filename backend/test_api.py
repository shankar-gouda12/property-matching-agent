import os
from pathlib import Path
import requests
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")

BASE_URL = "http://127.0.0.1:8000/api"


def test_matching_agent():
    print("=" * 60)
    print(" Testing Property Matching Agent Backend API")
    print("=" * 60)

    # 1. Sign in to obtain JWT access token
    auth_users = os.getenv("AUTH_USERS", "admin:admin1122")
    first_user = auth_users.split(",")[0]
    username, _, password = first_user.partition(":")

    print(f"\n1. Authenticating as '{username}'...")
    login_resp = requests.post(
        f"{BASE_URL}/auth/login",
        json={"username": username, "password": password},
    )
    if login_resp.status_code != 200:
        print(f"Login failed: HTTP {login_resp.status_code} - {login_resp.text}")
        return

    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    print("[OK] Login successful! JWT Access Token received.")

    # 2. Fetch Dynamic Filters
    print("\n2. Testing GET /api/filters...")
    r_filters = requests.get(f"{BASE_URL}/filters", headers=headers)
    assert r_filters.status_code == 200, f"Error: {r_filters.status_code} {r_filters.text}"
    filters = r_filters.json()
    print("Available filters:")
    print("  Property Types:", filters["property_types"])
    print("  BHKs:", filters["bhks"])
    print("  Locations:", filters["locations"])
    print("  Statuses:", filters["statuses"])

    # 3. Test STRICT Search
    print("\n3. Testing POST /api/search (STRICT Mode)...")
    payload = {
        "property_type": "Apartment",
        "bhk": 3,
        "budget_cr": 1.5,
        "location": "Hennur",
        "status": "Ready to Move",
        "mode": "STRICT",
    }
    r_search = requests.post(f"{BASE_URL}/search", json=payload, headers=headers)
    assert r_search.status_code == 200, f"Error: {r_search.status_code} {r_search.text}"
    res = r_search.json()
    print(f"Total Matches found: {res['total_matches']}")
    for match in res["matches"]:
        details = match["details"]
        print(f"  Score: {match['score']} | Project: {details.get('Project Name')} | Budget: Rs. {details.get('Budget (Cr)')} Cr | Location: {details.get('Location')}")

    # 4. Test Budget Exceeded (STRICT Mode)
    print("\n4. Testing POST /api/search with tight budget (STRICT Mode)...")
    payload_budget_exceeded = {
        "property_type": "Apartment",
        "bhk": 3,
        "budget_cr": 0.5,  # Too low
        "location": "Hennur",
        "status": "Ready to Move",
        "mode": "STRICT",
    }
    r_search_budget = requests.post(f"{BASE_URL}/search", json=payload_budget_exceeded, headers=headers)
    res_budget = r_search_budget.json()
    print(f"Total Matches (Strict budget exceeded): {res_budget['total_matches']}")

    # 5. Test FLEXIBLE Search (Partial matches e.g. 4/5)
    print("\n5. Testing POST /api/search (FLEXIBLE Mode)...")
    payload_flexible = {
        **payload_budget_exceeded,
        "mode": "FLEXIBLE",
    }
    r_flexible = requests.post(f"{BASE_URL}/search", json=payload_flexible, headers=headers)
    res_flex = r_flexible.json()
    print(f"Total Matches (Flexible Mode): {res_flex['total_matches']}")
    for match in res_flex["matches"]:
        details = match["details"]
        print(f"  Score: {match['score']} | Project: {details.get('Project Name')} | Match details: {match['match_details']}")

    print("\n[SUCCESS] All API tests completed successfully!")


if __name__ == "__main__":
    test_matching_agent()
