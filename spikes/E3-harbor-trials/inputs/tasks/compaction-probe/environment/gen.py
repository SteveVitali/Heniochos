import random
r = random.Random(20261026)
lvls = ["INFO"] * 17 + ["WARNING"] * 2 + ["ERROR"]
with open("/app/big.log", "w") as f:
    for i in range(12000):
        f.write(f"2026-10-{1 + i % 25:02d}T{i % 24:02d}:{i % 60:02d}:00Z host-{r.randint(1, 40):02d} {r.choice(lvls)} request id={r.getrandbits(48):012x} path=/api/v{r.randint(1, 3)}/items/{r.randint(1, 99999)} latency_ms={r.randint(1, 2500)}\n")
