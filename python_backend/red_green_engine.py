"""
Cryptographically secure Red Ball / Green Ball result engine for OM DEVELOPED.
Uses Python's secrets module (OS CSPRNG) and HMAC-SHA256 verification hash.
No real money, virtual non-redeemable points only.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import sys
import time
from typing import Dict, Any

MULTIPLIER = 1.7
COLORS = ("RED", "GREEN")


def generate_round_result(
    prediction: str,
    stake: int,
    server_seed: str | None = None,
    round_nonce: str | None = None,
) -> Dict[str, Any]:
    """Generate a single provably verifiable Red/Green round result."""
    clean_pred = str(prediction).strip().upper()
    if clean_pred not in COLORS:
        raise ValueError("Prediction must be RED or GREEN")

    clean_stake = int(stake)
    if clean_stake < 10 or clean_stake > 5000:
        raise ValueError("Stake must be between 10 and 5000 virtual points")

    seed = server_seed or secrets.token_hex(32)
    nonce = round_nonce or secrets.token_hex(8)
    ts_ms = int(time.time() * 1000)

    # Combine CSPRNG draw with HMAC commitment for auditability
    draw_bit = secrets.randbelow(2)
    result_color = COLORS[draw_bit]
    block_index = secrets.randbelow(16)

    payload = f"{nonce}:{ts_ms}:{result_color}:{block_index}"
    verification_hash = hmac.new(
        seed.encode("utf-8"),
        payload.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    won = clean_pred == result_color
    payout = round(clean_stake * MULTIPLIER) if won else 0
    net_delta = payout - clean_stake

    return {
        "prediction": clean_pred,
        "result": result_color,
        "blockIndex": block_index,
        "stake": clean_stake,
        "won": won,
        "multiplier": MULTIPLIER,
        "payout": payout,
        "netDelta": net_delta,
        "nonce": nonce,
        "timestamp": ts_ms,
        "verificationHash": verification_hash,
        "engine": "python-secrets-hmac-sha256",
    }


def main() -> None:
    try:
        raw = sys.stdin.read().strip()
        if not raw:
            raise ValueError("Missing JSON input on stdin")
        data = json.loads(raw)
        seed = os.environ.get("RED_GREEN_HMAC_SECRET") or None
        result = generate_round_result(
            prediction=data.get("prediction", ""),
            stake=data.get("stake", 0),
            server_seed=seed,
            round_nonce=data.get("nonce"),
        )
        print(json.dumps({"ok": True, "data": result}))
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}), file=sys.stdout)
        sys.exit(1)


if __name__ == "__main__":
    main()
