"""Smoke test on a fresh local OL_MEMORY demo (never run against Supabase)."""
import argparse
import json
from urllib.request import Request, build_opener, HTTPCookieProcessor
from urllib.error import HTTPError
from http.cookiejar import CookieJar
from uuid import uuid4

parser = argparse.ArgumentParser()
parser.add_argument("--port", type=int, default=3001)
args = parser.parse_args()
base = f"http://127.0.0.1:{args.port}"


def session():
    return build_opener(HTTPCookieProcessor(CookieJar()))


def post(client, endpoint, payload, expected=200):
    req = Request(base + endpoint, data=json.dumps(payload).encode(), headers={
        "Origin": base, "Content-Type": "application/json",
    })
    try:
        response = client.open(req, timeout=60)
    except HTTPError as exc:
        response = exc
    data = json.load(response)
    assert response.status == expected, (endpoint, response.status, data)
    return data


def role(client, value):
    post(client, "/api/overlord", {"action": "demo", "role": value})


buyer, seller, admin = session(), session(), session()
for endpoint in ("/", "/shop", "/product/m01-atlas-study-14", "/market"):
    with buyer.open(base + endpoint, timeout=90) as response:
        assert response.status == 200 and len(response.read()) > 1000, endpoint
    print("PASS GET", endpoint)
role(buyer, "1")
role(seller, "11")
role(admin, "99")
payload = {
    "items": [{"product": {"id": "O102", "price": 12500000, "name": "Atlas Study 14"}, "quantity": 1},
              {"product": {"id": "O103", "price": 18900000, "name": "Atlas Pro 15"}, "quantity": 1}],
    "customerInfo": {"name": "Fixture Buyer", "phone": "0900000000", "address": "Fixture"},
    "key": str(uuid4()), "paymentMethod": "cod",
}
order = post(buyer, "/api/checkout", payload)["orderId"]
assert post(buyer, "/api/checkout", payload)["orderId"] == order
parts = [x for x in post(buyer, "/api/overlord", {"action": "dashboard"})["orders"] if x["order_id"] == order]
assert len(parts) == 2 and parts[0]["total"] == 31400000
print("PASS two sellers / COD / 31,400,000 VND / retry")
post(seller, "/api/overlord", {"action": "detail", "order": order, "vendor": "V02"}, 404)
post(seller, "/api/overlord", {"action": "advance", "order": order, "vendor": "V02", "state": "ready"}, 404)
for state in ("ready", "confirmed", "shipped"):
    post(seller, "/api/overlord", {"action": "advance", "order": order, "vendor": "V01", "state": state})
post(buyer, "/api/overlord", {"action": "cancel", "order": order, "vendor": "V02"})
parts = {x["vendor"]: x for x in post(buyer, "/api/overlord", {"action": "dashboard"})["orders"] if x["order_id"] == order}
assert parts["V01"]["state"] == "delivered" and parts["V02"]["state"] == "cancelled"
assert parts["V01"]["due"] == 18900000
print("PASS seller ownership / independent delivery / cancellation / net due")
post(buyer, "/api/overlord", {"action": "vendor", "vendor": "V02", "active": False}, 403)
post(admin, "/api/overlord", {"action": "vendor", "vendor": "V02", "active": False})
assert post(admin, "/api/overlord", {"action": "audit"})
post(admin, "/api/overlord", {"action": "vendor", "vendor": "V02", "active": True})
post(buyer, "/api/webhook/vnpay", {"vnp_ResponseCode": "00", "vnp_TxnRef": order}, 403)
print("PASS admin scope / suspension / audit / disabled unauthenticated VNPay")
