# TOEFL Prep Tool

**English** | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md)

A practice app for the TOEFL iBT® test in the format ETS introduced in January 2026. It runs locally
by default, or can be self-hosted with Docker Compose, and covers all four sections: timed Drills,
exam-condition Simulations and full-length Full-Test Runs, with Speaking and Writing scored by AI
and Reading and Listening scored from the answer key.

It is for test takers preparing on their own who want realistic practice and specific feedback: what
cost each point, a rewrite of their own answer, and an estimate of where each section stands.

**Every band and score this app shows is an unofficial estimate, not a TOEFL score.** TOEFL and TOEFL
iBT are registered trademarks of ETS. This project is not affiliated with ETS and is not endorsed by
it.

## Screenshots

The Dashboard: a Band Estimate for each section against the Target you set, and one suggested next
step.

![The Dashboard, with an Overall band and four section Band Estimates against their Targets](docs/images/dashboard.png)

A Reading Simulation, part-way through its Router Module.

![A Reading Simulation showing an academic passage beside one of its questions, with a clock and a question navigator](docs/images/simulation.png)

An Attempt review: the Score Report for an email, with each Deduction marked in the Response and a
Model Rewrite beside it.

![A Score Report for a Write an Email Item: summary, the Response with two Deductions underlined, the Model Rewrite, and the Deductions with their fixes](docs/images/attempt-review.png)

These show the demo data (`npm run demo`), an invented User's practice, not anyone's real history.

## Quick start

### Set up with a coding agent

If you already use Claude Code or Codex, it can do the setup. Clone the repository, start the agent
from the repo root and paste:

```text
Set up this TOEFL prep app so I can practise. Read README.md first. Check that Node matches .nvmrc
and that ffmpeg is on PATH, and tell me which of `claude auth status` / `codex login status`
succeeds. Run `npm ci`, copy .env.example to .env, and tell me which lines of .env to fill in
myself. Never ask me to paste an API key into this chat. Then run `npm start` and tell me when
http://localhost:5173 is up. If anything fails, show me the exact error before working around it.
```

### Set up by hand

You need [Node.js](https://nodejs.org/) at the version in `.nvmrc` (24) and Chrome. Recording uses
the browser's MediaRecorder, and Chrome is the browser this is tested in.

```sh
git clone https://github.com/jayin92/toefl-prep-tool.git
cd toefl-prep-tool
nvm use            # or install the Node version in .nvmrc another way
npm ci
cp .env.example .env
npm start
```

Open <http://localhost:5173>. `npm start` builds the client first, so the first start takes a
moment. The `.env` file must exist even if you leave it as copied.

### Self-host with Docker Compose

To run the app on your own server, follow [the Docker deployment guide](docs/deployment-docker.md).
It covers the Compose setup, persistent storage, Alibaba Cloud ACR publishing and reverse-proxy
configuration. The app has no accounts or per-user data isolation: anyone admitted by the shared
proxy password uses the same Attempts, settings and recordings.

The essential Compose settings look like this (the complete template is [`compose.yaml`](compose.yaml)):

```yaml
services:
  app:
    image: ${ACR_IMAGE:-toefl-prep-tool:local}
    build:
      context: .
    restart: unless-stopped
    init: true
    env_file:
      - .env
    environment:
      NODE_ENV: production
      PORT: "8787"
      PREVIEW_HOST: 0.0.0.0
      TOEFL_DATA_DIR: /app/data
      APP_PUBLIC_ORIGIN: ${APP_PUBLIC_ORIGIN:?Set APP_PUBLIC_ORIGIN in .env}
    ports:
      - "127.0.0.1:${APP_PORT:-5180}:5173"
    volumes:
      - toefl-data:/app/data
    stop_grace_period: 45s

volumes:
  toefl-data:
```

`env_file: .env` passes API keys to the server container only; do not put credentials in Compose YAML.
Copy `.env.example` to `.env`, set `APP_PUBLIC_ORIGIN` to your HTTPS domain and add the model keys
you need. `QWEN_BASE_URL` must match your Qwen key's region; optionally set
`QWEN_COMPATIBLE_BASE_URL` to the Workspace-specific HTTPS origin for compatible endpoints. Then run
`docker compose up -d --build`. Configure your reverse proxy to use
`http://127.0.0.1:5180` and protect the whole site, including `/api/*`, with HTTPS and authentication.

**Just want a look first?** Run `npm run demo` to see every screen of the app (the Dashboard's Band
Estimates, Score Reports with their Deductions marked, Full-Test Run reports) filled with three weeks
of invented practice, with no API keys or CLI needed. It runs in its own temporary directory and on
its own ports, never touches your practice data, and is described in
[docs/demo-data.md](docs/demo-data.md).

**What works straight away, with no keys:** Reading and Listening Drills and Simulations, with their
review and Band Estimates; scoring runs entirely on your machine. Build a Sentence Drills work too.
The bank ships with Sets for all four sections.

**What each piece adds:**

- **A DeepSeek API key or one logged-in CLI (Claude Code/Codex).** These routes handle text reasoning,
  Set generation and arbitration. DeepSeek also supplies one Writing/Speaking Judge and locates focus
  objects in new Speaking scene illustrations.
- **A Qwen API key** for the other Judge, Speaking transcription and audio judging, Qwen TTS for new
  Speaking/Listening Sets, and Qwen Image scene illustrations. Its key and API host must use the same
  region.
- **ffmpeg and ffprobe** on your `PATH`, for Speaking recordings and for generating Speaking and
  Listening Sets.

The app's Setup checklist shows what is ready and what each missing piece turns off. The same report
is at <http://localhost:8787/api/setup-status>. Put keys in `.env` and restart. Every other setting
is documented in [`.env.example`](.env.example).

## Pages

| Page | Path | What it is for |
|---|---|---|
| Dashboard | `/` | The Setup checklist, one suggested next step, Band Estimates against your Targets, the next unattempted Sets, Full-Test Runs, recent Attempts, generating Sets |
| Progress | `/progress` | Trends per Task Type, your most common Deductions, how closely the two Judges agree, the full Attempt log |
| Sets | `/sets` | The whole Set bank, with a Simulation launcher per section |
| Drill Lab | `/drill-lab` | Backward buildup over Listen and Repeat sentences: practice only, never scored into a band |
| Drill | `/speaking/:setId` and likewise for the other sections | Relaxed practice: pick Task Types, see feedback as you go |
| Simulation | `/simulate/:section` | One section under exam conditions, feedback at the end |
| Full-Test Run | `/full-test/:runId` | All four sections in exam order, one combined report |
| Attempt review | `/attempts/:id` | Every Response, its score, Deductions, Model Rewrite or Explanation, and the Attempt's band |

Practise with `npm start`. `npm run dev` restarts the server whenever a source file changes, which is
right for development and wrong in the middle of a Simulation.

## How scoring works

- **Reading and Listening** are scored on your machine against each Set's answer key, with a
  pre-written Explanation (錯題解析) per Item. Their Simulations are two-stage adaptive, like the
  real test: the Router Module's score picks an easier or a harder second module.
- **Speaking and Writing** go to two independent AI Judges, DeepSeek and Qwen. Qwen hears Speaking
  recordings; DeepSeek judges the transcript and Delivery Report. An Arbiter, DeepSeek, Claude or
  Codex, then commits its own score
  before reading the Judges' scores, and reconciles the three into a Score Report. The report has a
  0–5 score, the Deductions with quotes from your Response, a summary in Traditional Chinese, and a
  Model Rewrite built from your own ideas.
- **A Band Estimate** appears only for an Attempt whose every Item is scored (a skipped Item counts
  as 0), across every Task Type of the section. The Overall band appears only when all four sections
  have one.

[`docs/architecture.md`](docs/architecture.md) has the full pipeline. The decisions behind it are in
[`docs/adr/`](docs/adr/).

## Cost

- **Reading and Listening practice is free.** Scoring makes no network call.
- **Reasoning and Set generation** use DeepSeek when configured, with Claude/Codex CLI fallback;
  CLI calls use subscription quota, while DeepSeek and Qwen calls are billed by their providers.
- **Speaking scoring** sends each recording to Qwen for transcription and audio judging, and sends its
  transcript/Delivery Report to DeepSeek. A full Speaking Simulation can include several minutes of
  audio, so check both provider dashboards for current rates.
- **Writing scoring** calls both text Judges when configured and continues with one if the other fails;
  usage is billed by each configured API.
- **Generating Sets.** A Reading or Writing Set uses text reasoning calls. A Speaking Set also renders 13
  audio clips with Qwen TTS and makes one Qwen Image call plus one DeepSeek vision call. A Listening Set
  renders one clip per Stimulus, so its count depends on the Set. A clip whose pace misses its range
  is rendered again. The Generate Sets dialog shows the cost as you choose, and a request for more
  than one Set asks first, with its call counts.

Provider prices change; your provider dashboards are the authority.

## Your practice data stays where you host it

For a local install, the database (Attempts, scores, Targets), recordings and `.env` live under
`data/` and the repo root. A Docker Compose install stores app data in the persistent `toefl-data`
volume instead. Git ignores local secrets and runtime data. A fresh install creates an empty database;
before a database migration, the server saves a copy in `data/backups/` (the three most recent are
kept). Back up the Compose volume separately; removing it deletes the hosted practice data.

Scoring does send each Response, a recording or an essay, to the model providers you configured, and
generation sends prompts to them. There are no accounts or analytics. The API accepts only local
requests by default; a self-hosted deployment must set `APP_PUBLIC_ORIGIN` and protect the entire
site, including `/api/*`, with HTTPS and reverse-proxy authentication
([ADR 0012](docs/adr/0012-server-answers-only-local-requests.md)).

## The Set bank

Practice content lives in `data/question-sets/`, with audio in `data/audio/stimuli/` and Speaking
scene illustrations in `data/images/scenarios/`. Sets are generated by the same pipeline the
Dashboard runs, and each one is checked before it publishes. A Set that is usable but imperfect
carries advisory notes; the app shows the ones that change what you practise before you start.

Generated a good Set? Contribute it back: every new Set is one more unseen Set for everyone. Only
`"source": "generated"` Sets are accepted.
[`CONTRIBUTING.md`](.github/CONTRIBUTING.md#contributing-sets) says which files to commit and how
to check them.

## Official rubrics (optional)

The rubrics the Judges and the Arbiter score against ship in this project's own words, not ETS's.
If you have ETS's official scoring guides, you can supply them locally and the app will score
against them instead. [`docs/official-rubrics.md`](docs/official-rubrics.md) says how.

## Contributing

Pull requests are welcome: fixes, new Sets, UI and documentation. Start with
[`CONTRIBUTING.md`](.github/CONTRIBUTING.md), which covers how to verify a change, where code goes,
what a review looks for, and how to work on the project with a coding agent. Bugs and ideas go in
[issues](https://github.com/jayin92/toefl-prep-tool/issues).

## License

[MIT](LICENSE), © 2026 Jie-Ying Lee.
