# Docker Setup for OpenATC

OpenATC includes Docker support for both development and production environments.

## Quick Start

### Development (with live code reloading)

```bash
docker-compose up dev
```

Then open http://localhost:3003/ in your browser.

Changes to `src/`, `public/`, or `assets/` directories will be reflected immediately (volume mounted).

### Production (optimized build)

```bash
docker-compose up prod
```

Production version runs on http://localhost:3004/ (different port to avoid conflicts).

Optimized production image uses Alpine Linux (~70 MB vs 300+ MB for full Node).

---

## Building Images Manually

### Development Image

```bash
docker build -f Dockerfile.dev -t openatc:dev .
docker run -p 3003:3003 -v $(pwd)/src:/app/src openatc:dev
```

**Flags:**
- `-p 3003:3003` — Map port 3003 from container to host
- `-v $(pwd)/src:/app/src` — Mount local src/ directory for live editing

### Production Image

```bash
docker build -f Dockerfile.prod -t openatc:latest .
docker run -p 3003:3003 openatc:latest
```

**Note:** Production image uses multi-stage build:
1. **Builder stage**: Full Node + dev dependencies, builds assets
2. **Runtime stage**: Alpine Node + production dependencies only

---

## Development Workflow

### 1. Start Development Container
```bash
docker-compose up dev
```

### 2. Edit Code
Edit files in `src/`, `public/`, or `assets/` on your local machine.

### 3. Rebuild (if needed)
Inside the container:
```bash
npm run build:dev
```

Or run from host:
```bash
docker-compose exec dev npm run build:dev
```

### 4. Run Tests
```bash
docker-compose exec dev npm test
```

### 5. Lint Code
```bash
docker-compose exec dev npm run lint
```

---

## Environment Variables

Create a `.env` file in the project root (not committed to git):

```bash
NODE_ENV=development  # or production
```

Or pass via docker-compose:
```bash
docker-compose -e NODE_ENV=production up prod
```

---

## Troubleshooting

### Port Already in Use
If port 3003 is already in use:
```bash
docker-compose up -p 3004:3003 dev
# Then access on http://localhost:3004/
```

Or stop the conflicting service:
```bash
lsof -i :3003 | grep node | awk '{print $2}' | xargs kill -9
```

### Volume Mount Issues (Windows/WSL)
On Windows, ensure Docker Desktop has access to your project folder:
1. Docker Desktop → Settings → Resources → File Sharing
2. Add your project directory

### Build Cache Issues
Force rebuild without cache:
```bash
docker-compose build --no-cache
docker-compose up dev
```

### Container Won't Start
Check logs:
```bash
docker-compose logs dev
# or
docker logs openatc-dev
```

---

## Image Sizes

| Image | Size | Base |
|-------|------|------|
| `openatc:dev` | ~300 MB | node:11.3.0 |
| `openatc:latest` (prod) | ~70 MB | node:11.3.0-alpine |

---

## Docker Compose Services

### `dev` Service
- **Build**: Dockerfile.dev
- **Port**: 3003
- **Volumes**: src, public, assets (mounted for live editing)
- **Environment**: NODE_ENV=development
- **Command**: `npm run start`

### `prod` Service
- **Build**: Dockerfile.prod
- **Port**: 3004 (avoids conflict with dev)
- **Volumes**: None (immutable production image)
- **Environment**: NODE_ENV=production
- **Healthcheck**: HTTP check on port 3003 every 30s
- **Restart**: unless-stopped (auto-restart on failure)

---

## Deployment

### Push to Docker Hub (optional)
```bash
docker tag openatc:latest YOUR_USERNAME/openatc:latest
docker push YOUR_USERNAME/openatc:latest
```

### Pull and Run on Another Machine
```bash
docker run -p 3003:3003 YOUR_USERNAME/openatc:latest
```

### Production Deployment (Example: AWS, DigitalOcean, etc.)
Use the production image:
```bash
docker run -d \
  --name openatc \
  -p 80:3003 \
  -e NODE_ENV=production \
  --restart=always \
  openatc:latest
```

---

## References

- [Docker Documentation](https://docs.docker.com/)
- [docker-compose Guide](https://docs.docker.com/compose/)
- [Node.js on Docker Best Practices](https://github.com/nodejs/docker-node#best-practices)
