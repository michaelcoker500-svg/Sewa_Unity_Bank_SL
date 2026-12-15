# BankWise deployment preparation

This repository now contains a single-host Docker Compose deployment template. It serves the built React site and FastAPI API on one HTTPS origin through Caddy, uses one FastAPI worker with SQLite, keeps the backend port private to the Docker network, runs the API as an unprivileged user, and persists SQLite, documents, and TLS state in named volumes.

This is deployment preparation, not a live deployment. No domain, hosting account, secrets, database transfer, DNS, TLS issuance, or production login has been configured or tested.

## Mandatory decisions and blockers

Do not expose BankWise publicly until all are satisfied:

1. Choose a supported Linux host with Docker Compose, persistent local block storage, automated host security updates, firewall controls, and an owner-controlled backup destination. Do not use ephemeral serverless storage, NFS/shared SQLite files, or multiple backend replicas.
2. Point an owner-controlled DNS name at the host and allow inbound TCP 80/443 (plus UDP 443 if HTTP/3 is desired). Caddy will request and renew certificates after public DNS resolves correctly.
3. Add administrator MFA and test enrollment, second-factor login, recovery, and lost-device handling. The current app does not implement MFA; the template does not simulate it.
4. Move the active SQLite database and private documents out of the OneDrive-synchronized project tree using a verified, consistent backup and restore. Restrict the host data/backup location to the BankWise service account and system administrators. The included named volume starts empty and does not contain the current project database, account, or documents.
5. Configure `BANKWISE_GROQ_API_KEY` in the host's private secret manager or a private environment file outside the repository only if live Groq is wanted. Configure it once on the host; it is not included in Git or the frontend image. Keep the feature disabled when no key is configured.
6. Arrange an independent security review, including production HTTPS/cookie behavior, admin MFA, authorization, document downloads, backup recovery, and rate limits.

## First-time host setup

Install Docker Engine and the Compose plugin on the selected Linux host. Create a private environment file outside this repository from `deploy/.env.production.example`; replace the example domain with the real DNS name. Do not commit or upload that private file to a public repository. The file contains only the path to a private Groq secret file; create that file outside the repository with owner-only permissions (mode `0600` on Linux). If Groq is intentionally disabled, point to an empty private file and leave `BANKWISE_GROQ_CHAT_ENABLED=false`. When Groq is enabled, put the key only in that secret file. Compose mounts it as a read-only secret and the backend reads it through `BANKWISE_GROQ_API_KEY_FILE`; it is not placed in container environment variables or frontend assets.

From the repository root on the host, after DNS and firewall setup:

```sh
docker compose --env-file /private/path/bankwise-deploy.env -f deploy/compose.yaml config
docker compose --env-file /private/path/bankwise-deploy.env -f deploy/compose.yaml build
docker compose --env-file /private/path/bankwise-deploy.env -f deploy/compose.yaml up -d
docker compose --env-file /private/path/bankwise-deploy.env -f deploy/compose.yaml exec backend python tools/manage.py create-admin
```

The Compose `config` command can print interpolated environment values. Do not paste its output into chat, logs, tickets, or a public terminal transcript. Review the resolved configuration locally without disclosing secrets. For an existing dataset, do **not** run `create-admin`; first import the verified database/documents into the protected `/data` volume and verify the account, six document hashes, publication states, and permissions.

The starter deployment has no automatic database export/import, external backup encryption, MFA, email recovery, monitoring, or rollback orchestration. Establish and test those operations before public release. Do not run two backend replicas against the SQLite volume.

## Local validation limits

`docker` was unavailable in the current development environment, so image builds and Compose validation could not be run here. The production settings validators and existing offline tests can be run locally, but they are not substitutes for Docker, host, DNS, TLS, restored-data, or browser verification on the selected deployment host.
