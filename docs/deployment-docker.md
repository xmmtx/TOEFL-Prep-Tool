# Docker deployment

The Compose template runs one application container. Its API remains on container loopback and Vite
Preview serves the client on the container interface, proxying `/api` to that API. Compose publishes
only `127.0.0.1:5180` on the host by default, for a host reverse proxy such as Baota.

## Configure

1. Copy `.env.example` to `.env`.
2. Set `APP_PUBLIC_ORIGIN` to the exact HTTPS origin configured in Baota, for example
   `https://practice.example.com` (no path or trailing route).
3. Set `DEEPSEEK_API_KEY` and `QWEN_API_KEY` in `.env`. Keep the file private; Compose passes it only
   to the application container, and it is ignored by git and excluded from the Docker build context.
   `QWEN_BASE_URL` must match the Qwen key's service region. To use a Workspace-specific
   OpenAI-compatible endpoint, set `QWEN_COMPATIBLE_BASE_URL` to that HTTPS origin; otherwise it
   inherits `QWEN_BASE_URL`.
4. Configure Baota to proxy to `http://127.0.0.1:5180`. Enable HTTPS and its access-password feature
   for the entire site, including every `/api/*` route. Preserve the request Host and Origin headers.

The model keys stay in the server container; they are not exposed through the client bundle. The app
accepts the configured origin only when `APP_PUBLIC_ORIGIN` is set. This is an origin
allow-list, not authentication. The reverse proxy must protect the whole app, and the published
Docker port must remain bound to host loopback. Do not expose port 5173 or 8787 directly to the
Internet.

## Run locally or on the server

Build from source and start:

```sh
docker compose up -d --build
docker compose logs -f app
```

Stop without deleting the persistent volume:

```sh
docker compose down
```

Practice data, SQLite, response recordings and database backups live in the `toefl-data` named
volume. Back up that volume regularly. Do not use `docker compose down -v` unless you intend to
remove all persisted app data.

## Publish to Alibaba Cloud ACR

The workflow at `.github/workflows/docker-build.yml` builds and pushes only to Alibaba Cloud ACR.
Add these GitHub Actions repository secrets:

- `ACR_REGISTRY`: registry endpoint without a scheme, such as
  `registry.cn-hangzhou.aliyuncs.com`.
- `ACR_NAMESPACE`: ACR namespace.
- `ACR_USERNAME`: ACR username.
- `ACR_PASSWORD`: ACR password or access credential.

After the workflow publishes the image, set `ACR_IMAGE` in `.env`, for example:

```text
ACR_IMAGE=registry.cn-hangzhou.aliyuncs.com/your-namespace/toefl-prep-tool:latest
```

Then deploy it with:

```sh
docker compose pull
docker compose up -d
```

For a private ACR repository, log in to ACR on the server before pulling.

## Scope and model providers

This deployment is still single-user-data: there are no accounts or per-user data boundaries. Anyone
who passes the shared reverse-proxy password uses the same Attempts, settings and recordings, and
can consume the configured model quota. Set provider-side spending limits and share the password
only with trusted users.

The image includes ffmpeg/ffprobe but does not install Claude/Codex CLIs or copy local CLI login
credentials. Reading and Listening deterministic practice can run from the included Sets. Features
whose configured scoring, generation, verification or arbitration path requires those CLIs need a
separate, deliberate server-side CLI setup; never copy a developer's personal CLI credential folder
into the image.
