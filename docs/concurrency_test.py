"""PostgreSQL integration test. Use only the disposable localhost test instance."""
from pathlib import Path
import argparse
import json
import subprocess
import time
from uuid import uuid4

parser = argparse.ArgumentParser()
parser.add_argument("--psql", default="psql")
parser.add_argument("--port", type=int, default=55432)
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent
database = "ol_bdd_" + uuid4().hex[:12]


def command(db, *options):
    return [args.psql, "-X", "-h", "127.0.0.1", "-p", str(args.port), "-U", "postgres",
            "-d", db, "-v", "ON_ERROR_STOP=1", "-At", *options]


def run(db, *options):
    return subprocess.run(command(db, *options), check=True, capture_output=True, text=True, encoding="utf-8")


run("postgres", "-c", f"create database {database}")
try:
    for filename in ("local_fixture", "overlord_market", "laptop_seed"):
        run(database, "-f", str(root / "supabase" / (filename + ".sql")))

    def statement(user):
        payload = json.dumps({
            "name": "Test buyer", "phone": "0900000000", "address": "Fixture",
            "key": str(uuid4()), "method": "cod",
            "items": [{"offer": "O105", "price": 23900000, "qty": 1}]
        })
        return f"select ol_market('{user}','checkout','{payload}'::jsonb)->>'id';"

    # Session A places the single remaining unit and holds its row lock.
    a = subprocess.Popen(command(database, "-c", "begin;" + statement(uuid4()) + "select pg_sleep(2);commit;"),
                         stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8")
    time.sleep(0.35)
    b = subprocess.Popen(command(database, "-c", statement(uuid4())),
                         stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, encoding="utf-8")
    a_out, a_error = a.communicate(timeout=15)
    b_out, b_error = b.communicate(timeout=15)
    assert a.returncode == 0, a_error
    assert b.returncode != 0 and "OUT_OF_STOCK" in b_error, b_error
    result = run(database, "-c", "select (select stock from ol_offers where id='O105'),(select count(*) from orders),(select count(*) from order_items)").stdout.strip()
    assert result == "0|1|1", result
    print("BDD-05 PASS: independent connections; 1 checkout success, 1 OUT_OF_STOCK; stock=0, orders=1, order_items=1")
finally:
    run("postgres", "-c", f"drop database {database}")
