# UpScale RealEstate Platform

> AI-powered real estate technology platform for property sales, marketing, management, construction tracking, and investment optimization.

🌐 **Live:** [https://realestate.rufpaa.org](https://realestate.rufpaa.org)

---

## 📁 Repository Structure

```
upscale-realestate/
├── backend/                  # Node.js + Express REST API
│   ├── src/
│   │   ├── config/           # DB, JWT, app configuration
│   │   ├── controllers/      # Route handler logic
│   │   ├── middleware/       # Auth, error handling, rate limiting
│   │   ├── models/           # Mongoose/Sequelize data models
│   │   ├── routes/           # API route definitions
│   │   └── utils/            # Helpers and shared utilities
│   ├── tests/                # Unit and integration tests
│   ├── Dockerfile
│   └── package.json
├── infrastructure/
│   └── terraform/            # AWS Infrastructure as Code
│       ├── modules/          # Reusable VPC, EC2, RDS, S3 modules
│       └── environments/     # dev / prod workspaces
├── docker/
│   └── docker-compose.yml    # Local dev orchestration
├── .github/
│   └── workflows/            # GitHub Actions CI/CD pipelines
└── README.md
```

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Node.js, Express.js, JWT Auth |
| **Database** | PostgreSQL (RDS), MongoDB |
| **Cloud** | AWS (EC2, S3, RDS, CloudWatch) |
| **IaC** | Terraform |
| **Containers** | Docker, Docker Compose |
| **CI/CD** | GitHub Actions |
| **Security** | OAuth2/JWT, OWASP headers, RBAC |

---

## 🚀 Quick Start (Local Dev)

### Prerequisites
- Docker & Docker Compose
- Node.js >= 18
- AWS CLI configured
- Terraform >= 1.5

### 1. Clone & configure environment
```bash
git clone https://github.com/Fmbravoglobal/upscale-realestate.git
cd upscale-realestate
cp backend/.env.example backend/.env
# Fill in your values in backend/.env
```

### 2. Run with Docker Compose
```bash
cd docker
docker-compose up --build
```

API will be live at: `http://localhost:3000`

### 3. Run backend standalone
```bash
cd backend
npm install
npm run dev
```

---

## ☁️ AWS Deployment

### Initialize Terraform
```bash
cd infrastructure/terraform/environments/dev
terraform init
terraform plan
terraform apply
```

### Environment Variables Required
See `backend/.env.example` for full list. Set these as GitHub Secrets for CI/CD:
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `AWS_REGION`
- `ECR_REGISTRY`
- `JWT_SECRET`
- `DB_PASSWORD`

---

## 🔄 CI/CD Pipeline

GitHub Actions runs on every push:
1. **Lint** — ESLint + Prettier check
2. **Test** — Jest unit + integration tests
3. **Security Scan** — OWASP dependency check
4. **Build** — Docker image build
5. **Push** — Push to AWS ECR
6. **Deploy** — SSH deploy to EC2 (prod on `main` branch only)

---

## 🔐 Security

- JWT-based authentication with refresh token rotation
- Role-Based Access Control (Admin / Agent / Tenant / Landlord)
- Helmet.js for HTTP security headers (OWASP compliant)
- Rate limiting on all public endpoints
- Environment secrets via `.env` (never committed)
- SSL/TLS enforced in production

---

## 📋 API Endpoints

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Register user | Public |
| POST | `/api/auth/login` | Login & get JWT | Public |
| GET | `/api/properties` | List properties | Public |
| POST | `/api/properties` | Create listing | Agent+ |
| GET | `/api/properties/:id` | Property detail | Public |
| PUT | `/api/properties/:id` | Update listing | Agent+ |
| DELETE | `/api/properties/:id` | Delete listing | Admin |
| POST | `/api/leads` | Submit lead | Public |
| GET | `/api/leads` | View leads | Agent+ |
| GET | `/api/dashboard/stats` | Platform analytics | Admin |

---

## 🧪 Testing
```bash
cd backend
npm test              # Run all tests
npm run test:coverage # With coverage report
```

---

## 👤 Author

**Femi (Oluwafemi Alabi Okunlola)**  
Cloud Security Engineer & DevSecOps Specialist  
🔗 [linkedin.com/in/oluwafemi-okunlola](https://linkedin.com/in/oluwafemi-okunlola)  
🐙 [github.com/Fmbravoglobal](https://github.com/Fmbravoglobal)
