# Hosting the PostgreSQL starter

Run the app on a Node.js-compatible host connected to a persistent PostgreSQL service. The application's filesystem does not hold your database.

## Production environment

Set private values through your host:

```dotenv
DATABASE_URL=postgresql://user:password@database-host:5432/app
BETTER_AUTH_SECRET=your-random-secret-at-least-32-characters
BETTER_AUTH_URL=https://your-app.example
# Optional direct connection when the runtime URL uses a pooler:
MIGRATION_DATABASE_URL=postgresql://user:password@direct-host:5432/app
```

Keep provider-required TLS settings. Do not disable certificate verification. The example credentials are placeholders, not defaults.

```sh
npm ci
npm run db:migrate
npm run build
npm start
```

Apply migrations once per release. `MIGRATION_DATABASE_URL` takes precedence only for migration/Drizzle tooling; the app uses `DATABASE_URL`. Use a role with schema permissions for migrations and the permissions needed by your application at runtime. Auth migrations contain `public` tables and a Drizzle migration-history schema.

## Deploy di VPS (Docker Compose + Nginx)

`compose.prod.yaml` menjalankan satu container aplikasi Next.js standalone (tanpa PostgreSQL) yang terikat ke `127.0.0.1:3001`, siap diteruskan lewat Nginx/reverse proxy di host yang sama.

1. **Build dan jalankan aplikasi di VPS:**

   ```sh
   docker compose -f compose.prod.yaml up -d --build
   ```

   Tidak perlu file `.env` untuk nilai default (`127.0.0.1:3001`). Jika ingin memakai port lain, jalankan dengan:

   ```sh
   APP_PORT=3002 docker compose -f compose.prod.yaml up -d --build
   ```

2. **Pasang reverse proxy Nginx + HTTPS (Certbot):**

   ```nginx
   server {
       listen 80;
       server_name vonmuslim.example.com;

       location / {
           proxy_pass http://127.0.0.1:3001;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection "upgrade";
       }
   }
   ```

   Aktifkan HTTPS dengan `sudo certbot --nginx -d vonmuslim.example.com`. HTTPS wajib agar **PWA, Service Worker (`/sw.js`), dan fitur bagikan/lokasi** berjalan penuh di browser & HP.

3. **Operasional harian (update & log):**

   ```sh
   # Update setelah git pull
   docker compose -f compose.prod.yaml up -d --build

   # Cek status & log
   docker compose -f compose.prod.yaml ps
   docker compose -f compose.prod.yaml logs -f app
   ```

## Deploy dengan Dokploy

`compose.prod.yaml` menjalankan PostgreSQL, migrasi sekali jalan, lalu aplikasi. Dokploy membangun dan menjalankannya langsung dari GitHub.

1. Di Dokploy, buat **Project**, lalu **Create Service**, pilih **Compose**. Provider: **GitHub**, repo `aldivonray/von-muslim`, branch `main`, Compose Type **Docker Compose**, Compose Path `./compose.prod.yaml`.
2. Tab **Environment**: isi `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET` (keduanya `openssl rand -hex 32`), dan `BETTER_AUTH_URL` (sama persis dengan domain, mis. `https://domain-anda.com`).
3. Tab **Domains**: tambah domain, pilih service `app`, port `3000`, aktifkan HTTPS (Let's Encrypt). Arahkan DNS domain ke IP server Dokploy.
4. Tab **Advanced**: aktifkan **Isolated Deployments** agar jaringan antar service terpisah dari aplikasi lain.
5. Klik **Deploy**. Tab **General**: aktifkan **Auto Deploy** agar setiap push ke `main` memicu deploy baru.

Migrasi berjalan otomatis sebelum app baru start. Data ada di volume `postgres-data`; jangan hapus volume lewat Dokploy. Backup bisa lewat tab **Schedules** atau `pg_dump -U vonmuslim vonmuslim` di container `postgres`.

Auto Deploy memicu deploy pada setiap push tanpa menunggu CI GitHub. Jalankan `npm run check` dan `npm run test:e2e` sebelum push ke `main`.

## Docker image

`Dockerfile` builds two targets from one `next build`. The default `runner` target ships `.next/standalone`: a minimal server, the traced runtime files, and nothing else. The `migrator` target adds `drizzle-orm` and the committed SQL so a release can migrate before the new app starts.

```sh
docker build -t my-app .
docker build --target migrator -t my-app-migrate .
```

`next build` reads `DATABASE_URL` and `BETTER_AUTH_SECRET` while collecting page data, so the builder stage sets throwaway placeholders on that single command. They are not stored in image metadata and are never used at runtime. Pass real values to the running container instead; do not put secrets in `--build-arg`, `ENV`, or the image.

```sh
docker run --rm \
  -e DATABASE_URL="$DATABASE_URL" \
  my-app-migrate

docker run -d -p 3000:3000 \
  -e DATABASE_URL="$DATABASE_URL" \
  -e BETTER_AUTH_SECRET="$BETTER_AUTH_SECRET" \
  -e BETTER_AUTH_URL="https://your-app.example" \
  my-app
```

`BETTER_AUTH_URL` must be the origin browsers actually use, including the port. Cookie-authenticated mutations reject any other origin. Behind a proxy or load balancer, set it to the public URL, not the container address.

The app listens on `PORT` (default `3000`) and `HOSTNAME` (default `0.0.0.0`), and runs as the unprivileged `node` user. The `HEALTHCHECK` requests a static asset, so it reports liveness only: a database outage will not restart a healthy process. Add your own readiness probe if your platform needs one that checks PostgreSQL.

Rebuild the image for each release. The image holds no data, so scale it horizontally and keep the connection-pool guidance below in mind. Set `ARG NODE_VERSION` to pin a specific Node.js tag.

## Connection pooling

The app uses a shared node-postgres pool with at most five connections per process and a connection timeout. Development hot reloads reuse that pool. Multiple instances multiply the connection count: use your database provider's recommended pooler and tune the pool size to the deployment. Verify your host supports Node.js and TCP PostgreSQL connections. No Edge-specific driver is included.

## Local Docker versus hosted data

`compose.dev.yaml` is a local convenience. It publishes PostgreSQL on loopback only and stores data in a named volume. `npm run db:down` keeps that volume. Do not delete volumes containing data you need.

Use PostgreSQL backups or your provider's backup service and test restoration. Docker volumes are persistence, not backups. On hosted services, setup does not provision a database or purchase resources; supply an existing connection.

Account emails are not verified by the base. Add an email provider for verification and password recovery when needed. Reassess shared auth rate limiting when scaling to multiple app instances.

References: [Drizzle PostgreSQL](https://orm.drizzle.team/docs/get-started-postgresql), [node-postgres pooling](https://node-postgres.com/features/pooling), [Better Auth Drizzle adapter](https://better-auth.com/docs/adapters/drizzle), [PostgreSQL Docker image](https://hub.docker.com/_/postgres).
