# The server answers only local requests

## Status

Accepted.

## Context

The API's only intended client is the page this repo's Vite server serves, on the learner's own
machine. But every other page the learner has open can reach `127.0.0.1` too. With no Host or Origin
check, a foreign page's `text/plain` POST (a CORS "simple" request, so no preflight) created an
Attempt, and a request carrying a foreign Host was answered. `POST /api/generate` queues paid work.
Hono parses a JSON body whatever its declared Content-Type, so the content type was no defence.

## Decision

The server binds `127.0.0.1` only, and one middleware, `localRequestGuard`
(`server/src/lib/localRequestGuard.ts`), runs in front of every `/api/*` route. By default it accepts
only loopback Host and Origin values. A reverse-proxy deployment may set `APP_PUBLIC_ORIGIN` to one
HTTPS origin; that exact Host and state-changing Origin are then additionally accepted. The proxy
must authenticate every path, including `/api/*`, and the application port must not be exposed
directly to the public network.

- **Host** must be loopback or the configured public host. A DNS-rebinding page's unrelated name is
  refused, so it cannot read responses.
- **Origin**, on a state-changing request, must be loopback or exactly the configured public origin
  when present. Browsers attach it to every cross-origin POST.
- **Content-Type**: a body on a JSON route must be `application/json`, and an upload
  `multipart/form-data`, compared on the media type.
- **Uploads** are capped at 25 MB on the wire, before a handler buffers them.

The Vite proxy (`client/vite.config.ts`) forwards to `127.0.0.1` without changing the origin, so the
server sees the browser's own Host and Origin.

## Considered Options

- **A shared secret or token in the page**: not adopted. It adds setup for a single-user local
  tool, and the guard closes the cross-site paths without one.
- **CORS headers alone**: rejected. CORS restricts reading responses, not sending simple requests,
  and the damage here (queued paid work, a created Attempt) is done by the request.

## Consequences

Without `APP_PUBLIC_ORIGIN`, the app works only from the machine it runs on. A reverse-proxy
deployment is supported only when the operator sets its HTTPS origin, protects the whole app with
authentication, and keeps the published application port private. The origin allow-list is not
authentication and does not provide per-user data isolation.

Pinned by `server/test/localRequestGuard.test.ts`.
