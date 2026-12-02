#!/usr/bin/env python3
"""Serio P0 spike: hold invoice -> pay -> hold -> settle | refund.

Usage:
  python3 infra/fiber/scripts/spike.py happy
  python3 infra/fiber/scripts/spike.py bench --count 20
  python3 infra/fiber/scripts/spike.py refund --count 5
"""

import argparse
import hashlib
import json
import os
import statistics
import time
import urllib.request

CLIENT = os.environ.get("SERIO_CLIENT_RPC", "http://127.0.0.1:8227/")
WORKER = os.environ.get("SERIO_WORKER_RPC", "http://127.0.0.1:8247/")
CKB = "0x5f5e100"  # 1 CKB in shannons


def rpc(url: str, method: str, params=None):
    body = json.dumps(
        {"jsonrpc": "2.0", "id": 1, "method": method, "params": params or []}
    ).encode()
    req = urllib.request.Request(
        url, data=body, headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=30) as res:
        data = json.load(res)
    if "error" in data:
        raise RuntimeError(f"{method}: {data['error']}")
    return data["result"]


def balance_ckb(url: str) -> float:
    ch = rpc(url, "list_channels", [{}])["channels"][0]
    return int(ch["local_balance"], 16) / 1e8


def new_hold_invoice(amount: str, tag: str = "serio spike"):
    preimage = os.urandom(32).hex()
    payment_hash = hashlib.sha256(bytes.fromhex(preimage)).hexdigest()
    invoice = rpc(
        WORKER,
        "new_invoice",
        [
            {
                "amount": amount,
                "currency": "Fibt",
                "payment_hash": "0x" + payment_hash,
                # required: the default is not SHA-256
                "hash_algorithm": "sha256",
                "description": tag,
                "expiry": "0x15180",  # 1 day
                "final_expiry_delta": "0x36ee800",  # 16h minimum
            }
        ],
    )
    return preimage, payment_hash, invoice["invoice_address"]


def wait_invoice(payment_hash: str, want: str, timeout_s: float = 20.0):
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        status = rpc(WORKER, "get_invoice", [{"payment_hash": "0x" + payment_hash}])[
            "status"
        ]
        if status == want:
            return status
        if status in ("Cancelled", "Expired", "Paid") and status != want:
            raise RuntimeError(f"invoice reached {status}, wanted {want}")
        time.sleep(0.05)
    raise RuntimeError(f"timeout waiting for {want}")


def happy() -> None:
    print("client before", balance_ckb(CLIENT), "CKB")
    print("worker before", balance_ckb(WORKER), "CKB")
    preimage, payment_hash, invoice = new_hold_invoice("0x3b9aca00", "serio happy")
    t0 = time.perf_counter()
    rpc(CLIENT, "send_payment", [{"invoice": invoice, "max_fee_amount": CKB}])
    wait_invoice(payment_hash, "Received")
    held = (time.perf_counter() - t0) * 1000
    print(f"held in {held:.0f}ms, invoice Received, payer Inflight")
    t1 = time.perf_counter()
    rpc(
        WORKER,
        "settle_invoice",
        [{"payment_hash": "0x" + payment_hash, "payment_preimage": "0x" + preimage}],
    )
    wait_invoice(payment_hash, "Paid")
    settled = (time.perf_counter() - t1) * 1000
    print(f"settled in {settled:.0f}ms")
    print("client after", balance_ckb(CLIENT), "CKB")
    print("worker after", balance_ckb(WORKER), "CKB")


def bench(count: int) -> None:
    lock, settle, failures = [], [], 0
    start = time.perf_counter()
    for i in range(count):
        try:
            preimage, payment_hash, invoice = new_hold_invoice(CKB, f"bench {i}")
            t0 = time.perf_counter()
            rpc(CLIENT, "send_payment", [{"invoice": invoice, "max_fee_amount": CKB}])
            wait_invoice(payment_hash, "Received")
            lock.append((time.perf_counter() - t0) * 1000)
            t1 = time.perf_counter()
            rpc(
                WORKER,
                "settle_invoice",
                [
                    {
                        "payment_hash": "0x" + payment_hash,
                        "payment_preimage": "0x" + preimage,
                    }
                ],
            )
            wait_invoice(payment_hash, "Paid")
            settle.append((time.perf_counter() - t1) * 1000)
            print(f"{i + 1:3d}/{count}  lock {lock[-1]:6.0f}ms  settle {settle[-1]:5.0f}ms")
        except Exception as exc:  # noqa: BLE001
            failures += 1
            print(f"{i + 1:3d}/{count}  FAIL {exc}")

    def stats(values):
        if not values:
            return None
        ordered = sorted(values)
        return {
            "n": len(values),
            "median": round(statistics.median(values), 1),
            "p95": round(ordered[max(0, int(len(values) * 0.95) - 1)], 1),
            "max": round(max(values), 1),
        }

    print(
        json.dumps(
            {
                "count": count,
                "failures": failures,
                "lock_ms": stats(lock),
                "settle_ms": stats(settle),
                "total_s": round(time.perf_counter() - start, 1),
            },
            indent=2,
        )
    )


def refund(count: int) -> None:
    times, failures = [], 0
    for i in range(count):
        preimage, payment_hash, invoice = new_hold_invoice(CKB, f"refund {i}")
        before = balance_ckb(CLIENT)
        payment = rpc(
            CLIENT, "send_payment", [{"invoice": invoice, "max_fee_amount": CKB}]
        )
        wait_invoice(payment_hash, "Received")
        t0 = time.perf_counter()
        rpc(WORKER, "cancel_invoice", [{"payment_hash": "0x" + payment_hash}])
        deadline = time.time() + 20
        while time.time() < deadline:
            inv = rpc(WORKER, "get_invoice", [{"payment_hash": "0x" + payment_hash}])[
                "status"
            ]
            pay = rpc(
                CLIENT, "get_payment", [{"payment_hash": payment["payment_hash"]}]
            )["status"]
            if inv == "Cancelled" and pay == "Failed":
                times.append((time.perf_counter() - t0) * 1000)
                break
            time.sleep(0.05)
        else:
            failures += 1
        after = balance_ckb(CLIENT)
        print(f"{i + 1:3d}/{count}  refund {times[-1]:.0f}ms  {before:.2f} -> {after:.2f} CKB")
    print(json.dumps({"count": count, "failures": failures, "refund_ms": times}, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["happy", "bench", "refund"])
    parser.add_argument("--count", type=int, default=10)
    args = parser.parse_args()
    if args.mode == "happy":
        happy()
    elif args.mode == "bench":
        bench(args.count)
    else:
        refund(args.count)
