# Cryvion Networks — End-to-End Breach Lifecycle Simulation in Containerized Environments

[![Offline validation](https://github.com/Rahul-issar09/cryvion-breach-sim/actions/workflows/offline-validation.yml/badge.svg?branch=improve%2Fevidence-dashboard)](https://github.com/Rahul-issar09/cryvion-breach-sim/actions/workflows/offline-validation.yml)

![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![Wazuh](https://img.shields.io/badge/SIEM-Wazuh-005792)
![MITRE ATT&CK](https://img.shields.io/badge/Mapped%20to-MITRE%20ATT%26CK-c0392b)

A self-contained, Docker-based lab that runs a **full multi-stage breach** against a
realistic containerized enterprise, uses a SIEM mapped to MITRE
ATT&CK, supports forensic investigation, and includes a hardened environment
for comparing controls. Built as a B.Tech major project (Cyber Group 2).

> ⚠️ **Educational / authorized lab use only.** This repository contains
> *intentionally vulnerable* code, offensive tooling, and a deliberately weak
> configuration. All offensive activity is confined to the lab's private Docker
> networks. **Do not deploy any of this on a public or production system, and never
> point the attack scripts at infrastructure you don't own.**

---

## Navigate this project

- [Offline setup and troubleshooting](docs/setup/README.md)
- [Evidence and control matrix](docs/evidence/README.md)
- [Synthetic incident report and reviewed PDF](docs/incident/README.md)
- [Data schema and measurement limits](docs/schema/README.md)
- [Offline dashboard](dashboard/index.html)

## Two-minute evidence walkthrough

1. Review the architecture below and the [evidence and control matrix](docs/evidence/README.md): rule mappings and declared controls are not measured outcomes.
2. Read the [synthetic incident walkthrough](docs/incident/README.md) and follow its sample event IDs to the fixture.
3. Generate a local demo with `python -m cryvion_data.export tests/fixtures/synthetic_alerts.json summary.json`, open [the offline dashboard](dashboard/index.html), and select the generated file. Select a run, filter the timeline, and compare synthetic control outcomes with their evidence IDs.

The demo is synthetic. No real alert coverage or blocked-objective rate is
established by these records. See the [validation commands and limitations](docs/evidence/README.md#offline-validation-and-dashboard).

## What it demonstrates

The repository describes a vulnerable baseline and a hardened configuration for
comparing defensive controls. The existing claims of six detected ATT&CK
techniques and eight blocked objectives remain **unverified**: sanitized alerts
and independent baseline and hardened test results are not tracked here. See the
[evidence inventory and control matrix](docs/evidence/README.md) for the current
status and limitations. Configuration and rule mappings alone do not prove an
observed outcome.

## Offline evidence architecture

```mermaid
flowchart LR
    fixture["Sanitized JSON / synthetic fixture"] --> validate["Allowlisted validation"]
    validate --> export["Deterministic local export"]
    export --> file["Summary JSON"]
    file --> dashboard["Offline dashboard file picker"]
    dashboard --> timeline["Timeline and technique filters"]
    dashboard --> controls["Control comparison and evidence IDs"]
```

The [schema guide](docs/schema/README.md) explains optional outcome records,
missing observations and legacy summaries. The dashboard makes no network requests.

## Architecture

```mermaid
flowchart LR
    atk["attacker<br/>nmap · hydra · sqlmap"]

    subgraph dmz["dmz_net (DMZ)"]
        web["web-app<br/>Flask portal (vulnerable)"]
    end

    subgraph internal["internal_net"]
        db["db<br/>MySQL + customer PII"]
        svc["internal-svc<br/>SSH backup host"]
    end

    subgraph mon["monitoring"]
        siem["Wazuh SIEM<br/>manager · indexer · dashboard"]
    end

    atk -->|"HTTP :8080"| web
    web -->|"SQL"| db
    web -->|"SSH pivot"| svc
    siem -.->|"agents · logs"| web
    siem -.->|"agents · logs"| svc

    classDef vuln fill:#fdecea,stroke:#d64545,color:#1b2733;
    classDef data fill:#fff4e6,stroke:#e67e22,color:#1b2733;
    classDef monc fill:#eaf7ee,stroke:#1e9e54,color:#1b2733;
    class web vuln;
    class db,svc data;
    class siem monc;
```

The **web-app is dual-homed** (`dmz_net` + `internal_net`): the attacker can reach
only the DMZ, but the web tier bridges into the internal zone — so a single web
compromise reaches the database and the internal host. The hardened configuration declares
a different network segmentation design.

## Tech stack

| Layer | Technology |
|---|---|
| Vulnerable app | Custom Python/Flask (SQLi, command injection, unrestricted upload) |
| Data store | MySQL 8 (seeded synthetic PII) |
| Lateral target | OpenSSH internal host |
| Attacker | Debian + nmap / hydra / sqlmap |
| SIEM | Wazuh (manager, indexer, dashboard, agents) |
| WAF | ModSecurity + OWASP Core Rule Set |
| DevSecOps CI | Hadolint, Semgrep, Checkov, Trivy, OWASP ZAP |

## Repository layout

```
docker-compose.yml              vulnerable enterprise ("before")
docker-compose.hardened.yml     Zero-Trust hardened enterprise ("after")
vulnerable-app/                 Flask app, Dockerfiles, DB seed
internal-svc/                   SSH lateral-movement target
attacker/scripts/               9-stage kill-chain + run-attack.sh
detection/wazuh/                custom rules, decoders, shared agent config
forensics/collect.sh            forensic artifact collector
mitre/                          ATT&CK Navigator layer (JSON)
cicd/.github/workflows/         DevSecOps pipeline
report/                         report/diagram generator scripts
```

## Prerequisites

- Docker Desktop (WSL2) with **≥ 5 GB** RAM allocated to WSL2.
- `git`. The Wazuh stack is **not vendored** here (third-party + generated certs);
  you clone it during setup (below).

## Quick start

```bash
# 1. configure environment (weak lab defaults)
cp .env.example .env

# 2. vulnerable enterprise
docker compose up -d --build

# 3. monitoring — clone Wazuh single-node, generate certs, start it
git clone --depth=1 -b v4.9.2 https://github.com/wazuh/wazuh-docker.git \
    detection/wazuh/wazuh-docker
cd detection/wazuh/wazuh-docker/single-node
#   (low-RAM: set OPENSEARCH_JAVA_OPTS to -Xms768m -Xmx768m in docker-compose.yml)
#   (mount ../../rules, ../../decoders, ../../shared-agent.conf into the manager)
docker compose -f generate-indexer-certs.yml run --rm generator
docker compose up -d
cd -

# 4. run the full breach
docker compose exec attacker bash /scripts/run-attack.sh        # add --pause for a demo

# 5. collect forensic evidence
./forensics/collect.sh
```

Wazuh dashboard: **https://localhost:443** (default `admin` / `SecretPassword`).

### Hardened ("after") stack

```bash
# create the Docker secrets the hardened stack expects
mkdir -p secrets
printf 'a-strong-db-password'   > secrets/db_password.txt
printf 'a-strong-root-password' > secrets/mysql_root_password.txt

docker compose down
docker compose -f docker-compose.hardened.yml up -d --build
# re-run only in an authorized lab; verify each outcome independently:
docker compose -f docker-compose.hardened.yml exec attacker bash /scripts/run-attack.sh
```

## Attack chain (MITRE ATT&CK)

| Stage | Technique | MITRE |
|---|---|---|
| Recon | nmap service scan | T1595 |
| Initial Access | brute force + SQL injection | T1110 / T1190 |
| Execution | command injection (RCE) + web shell | T1059 / T1505 |
| Persistence | backdoor user, cron, SSH key | T1136 / T1053 / T1098 |
| Privilege Esc. | Docker socket escape vector | T1611 |
| Credential Access | secrets in files / env | T1552 |
| Lateral Movement | SSH pivot (reused creds) | T1021 / T1078 |
| Collection | PII + internal backup theft | T1005 |
| Exfiltration | HTTP C2 + DNS tunnelling | T1041 / T1048 |

## Hardening controls

WAF (ModSecurity/CRS) · Zero-Trust micro-segmentation · non-root + `cap_drop ALL` +
`no-new-privileges` + read-only filesystem · no Docker socket · Docker secrets ·
key-only SSH · parameterized queries / no-shell exec · DevSecOps CI gates.

## Notes

- `.env`, `secrets/`, certificates, the cloned `wazuh-docker/`, and generated
  artifacts are git-ignored — recreate them with the steps above.
- The intentionally weak credentials and the `vulnerable-app/app/config/db.conf`
  file are part of the simulation, not real secrets.

## License / use

Provided for educational and authorized security-testing use only. Use at your own
risk, exclusively within an isolated lab you control.
