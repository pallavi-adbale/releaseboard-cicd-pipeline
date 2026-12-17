Here is a clean, tightened version using **only** your exact project details, commands, and notes—without adding anything extra or repeating sections:

````markdown
# Releaseboard — CI/CD Pipeline with Jenkins, Docker, Trivy & Kubernetes

A DevOps CI/CD pipeline that automates Node.js testing, Docker image builds, Trivy vulnerability scanning, Docker Hub publishing, and multi-environment Kubernetes deployments (`dev`, `staging`, `prod`) with manual Production approval and rollback.

## What This Solves

- Automates testing, Docker builds, image publishing, and Kubernetes deployments through Jenkins.
- Uses Trivy as a security gate to fail the pipeline on fixable `HIGH` or `CRITICAL` vulnerabilities before pushing to Docker Hub.
- Isolates deployments using separate Kubernetes namespaces (`dev`, `staging`, `prod`).
- Requires manual approval in Jenkins before deploying to Production.
- Uses Jenkins build numbers as image tags for traceability and Kubernetes `rollout undo` for recovery.

## Architecture

```mermaid
flowchart TD
    DEV["Developer"] --> GH["GitHub Repository"]
    GH --> J["Jenkins CI/CD Pipeline"]

    J --> T["Install Dependencies & Run Tests"]
    T --> B["Build Docker Image"]
    B --> S["Trivy Security Scan"]

    S -->|Scan Passed| DH["Docker Hub"]
    S -->|HIGH / CRITICAL Findings| FAIL["Pipeline Failure"]

    DH --> D["Kubernetes Dev"]
    D --> ST["Kubernetes Staging"]
    ST --> A{"Manual Production Approval"}

    A -->|Approved| P["Kubernetes Production"]
    A -->|Rejected| STOP["Deployment Stopped"]

    P --> APP["Releaseboard Application"]
```

## Technology Stack

| Technology | Purpose |
|---|---|
| Git & GitHub | Source code management |
| Jenkins | CI/CD automation (9-stage Declarative Pipeline) |
| Node.js | Application runtime and automated testing |
| Docker | Containerization |
| Docker Hub | Container image registry |
| Trivy | Container image vulnerability scanning |
| Kubernetes | Container orchestration and deployment |
| Linux / AWS EC2 | Host environment |

## Repository Structure

```text
releaseboard-cicd-pipeline/
│
├── app/
│   ├── app.js
│   ├── app.test.js
│   ├── server.js
│   ├── package.json
│   ├── package-lock.json
│   └── public/
├── K8s/
│   └── app.yaml
├── screenshots/
├── Dockerfile
├── Jenkinsfile
├── .dockerignore
├── .gitignore
└── README.md
```

## CI/CD Pipeline (`Jenkinsfile`)

Stages:
1. **Source Checkout** – Pulls code from GitHub.
2. **Test** – Runs `npm ci` and `npm test`.
3. **Build** – Builds `pallaviadbale/releaseboard:${env.BUILD_NUMBER}`.
4. **Security Scan** – Runs Trivy for `HIGH` and `CRITICAL` vulnerabilities.
5. **Push** – Publishes the image to Docker Hub.
6. **Dev** – Deploys to the `dev` namespace.
7. **Staging** – Deploys to the `staging` namespace.
8. **Approval** – Prompts `"Do you want to deploy to Production?"`.
9. **Production** – Deploys the approved image to the `prod` namespace.

Image tagging and shared deployment function used across all three namespaces:

```groovy
environment {
    IMAGE = "pallaviadbale/releaseboard:${env.BUILD_NUMBER}"
}

def deploy(String name) {
    sh """
    sed -e 's|ENV_NAME|${name}|g' \
        -e 's|IMAGE_NAME|${env.IMAGE}|g' \
        K8s/app.yaml | kubectl apply -f -

    kubectl rollout status deployment/releaseboard \
        -n ${name} --timeout=120s
    """
}
```

## Application & Dockerfile

The Node.js app listens on port `3000`:
- `/` – Application homepage
- `/health` – Health status endpoint
- `/api/info` – Returns version, environment, uptime, and hostname

```dockerfile
FROM node:24-alpine

WORKDIR /app

COPY app/app.js app/server.js ./
COPY app/public ./public

ARG APP_VERSION=local
ENV APP_VERSION=$APP_VERSION

USER node

EXPOSE 3000

CMD ["node", "server.js"]
```

Unnecessary package managers (npm, Corepack, Yarn) are removed from the runtime image.

## Security Scan — Trivy

Trivy runs before pushing to Docker Hub:

```bash
trivy image \
  --exit-code 1 \
  --ignore-unfixed \
  --severity HIGH,CRITICAL \
  IMAGE_NAME
```

- **Initial scan (failed build):** Detected `22` `HIGH` and `0` `CRITICAL` findings (including `tar@7.5.22`), returned a non-zero exit code, and skipped Docker Hub push and Kubernetes deployments.
- **Updated Dockerfile scan:** After removing npm, Corepack, and Yarn from the runtime image, Trivy reported `0` Alpine OS `HIGH`/`CRITICAL` vulnerabilities and `0` language-specific files detected. Because language-specific files were removed from the runtime image, this only covers the Alpine OS scan, not separate application dependency scanning.

## Docker Hub & Kubernetes Verification

Jenkins logs into Docker Hub using credential ID `dockerhub-creds`:

```bash
echo "$DOCKER_PASS" | docker login -u "$DOCKER_USER" --password-stdin
docker push pallaviadbale/releaseboard:5
```

Kubernetes runs separate `dev`, `staging`, and `prod` namespaces (with `prod` exposed as a `NodePort` service):

```bash
kubectl get deployments -A
kubectl get pods -n dev && kubectl get pods -n staging && kubectl get pods -n prod
kubectl get svc -n dev && kubectl get svc -n staging && kubectl get svc -n prod
```

## Kubernetes Rollback (`:6` → `:5`)

Tested Production recovery by rolling back from `pallaviadbale/releaseboard:6` to revision 3 (`pallaviadbale/releaseboard:5`):

```bash
kubectl rollout history deployment/releaseboard -n prod
kubectl rollout history deployment/releaseboard -n prod --revision=3
kubectl rollout undo deployment/releaseboard -n prod --to-revision=3
kubectl rollout status deployment/releaseboard -n prod
```

Verification:

```bash
kubectl get deployment releaseboard -n prod -o jsonpath='{.spec.template.spec.containers[*].image}'
# pallaviadbale/releaseboard:5

kubectl get pods -n prod
# 2/2 pods 1/1 Running, 0 restarts
```

## Challenges Faced

- Trivy initially detected `22` `HIGH` findings (`tar@7.5.22`), failing the security stage before push; resolved by cleaning up the runtime `Dockerfile`.
- Configured `dockerhub-creds` in Jenkins Credentials Manager after Jenkins failed to locate Docker Hub credentials.
- Replaced per-environment deployment repetition with a reusable `deploy()` function targeting `dev`, `staging`, and `prod`.
- Verified Deployment revision history before rolling back Production to revision 3.

## Screenshots (`screenshots/`)

| File | Description |
|---|---|
| `01-jenkins-pipeline-success.png` | Successful 9-stage Jenkins pipeline |
| `02-test-results.png` | Automated test results (`npm test`) |
| `03-trivy-security-scan.png` | Passing Trivy scan after Dockerfile update |
| `04-trivy-failed-build.png` | Earlier failed Trivy scan (22 HIGH findings) |
| `05-kubernetes-pods.png` | Pods across `dev`, `staging`, and `prod` |
| `06-dockerhub-image.png` | Docker Hub repository images |
| `07-production-approval.png` | Jenkins Production approval prompt |
| `08-live-application.png` | Browser verification of Releaseboard |
| `09-github-repository.png` | GitHub repository structure |
| `10-kubernetes-rollback.png` | Production rollback and pod verification |

## Known Limitations & Planned Improvements

**Current limitations:**
- Production external browser access is not yet included in the screenshots.
- The updated image scan reported no language-specific files, so application dependency scanning needs to be improved.
- Uses HTTP without HTTPS termination.
- Monitoring and alerting are not yet integrated.

**Planned improvements:**
- Add Kubernetes Ingress and HTTPS.
- Integrate Prometheus and Grafana.
- Improve application dependency vulnerability scanning.
- Add automated post-deployment health checks, pipeline notifications, and health-based automated rollback.

## Author

**Pallavi Bandu Adbale**  
Computer Science Engineering Graduate — 2026  
Aspiring DevOps Engineer | Cloud | Linux | CI/CD | Containerization  

- GitHub: https://github.com/pallavi-adbale
- LinkedIn: https://www.linkedin.com/in/pallavi-adbale-6b0930325/
````