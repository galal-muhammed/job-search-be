# Job Search API

A NestJS backend for a job search platform. Users can apply to jobs with a PDF resume, and company HRs can post jobs and review applications.

## Features

- User authentication with JWT access/refresh tokens stored in HTTP-only cookies
- Refresh token allowlist with rotation and reuse detection
- Role-based access control (`User`, `Company_HR`)
- Company and job management
- Job filtering and search with pagination
- Job applications with PDF resume upload to Supabase Storage
- Paginated list/search endpoints
- Password reset via email OTP
- Swagger API documentation
- Request and exception logging
- Unit tests for authentication, JWT, guards, and role-based access control

## Tech Stack

- [NestJS](https://nestjs.com/)
- [MongoDB](https://www.mongodb.com/) + Mongoose
- [Supabase Storage](https://supabase.com/storage)
- [Nodemailer](https://nodemailer.com/)
- JWT cookies
- Swagger/OpenAPI

## Prerequisites

- Node.js 20+
- MongoDB instance (local or Atlas)
- Supabase project with a public `resumes` bucket
- SMTP credentials (e.g., Gmail app password)

## Installation

```bash
git clone <repo-url>
cd job-search-be
npm install
cp .env.example .env
```

## Environment Variables

Fill in your `.env` file:

```env
PORT=3000
NODE_ENV=development

# CORS (set to your frontend URL in production)
FRONTEND_URL=http://localhost:5173

# MongoDB
MONGODB_URI=mongodb://localhost:27017/job-search

# JWT
JWT_ACCESS_SECRET=your-access-token-secret
JWT_REFRESH_SECRET=your-refresh-token-secret

# SMTP
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=your-email@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_FROM="Job Search <your-email@gmail.com>"

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_BUCKET_NAME=resumes

# Optional
BCRYPT_SALT_ROUNDS=10
```

## Running the App

```bash
# Development
npm run start:dev

# Production build
npm run build
npm run start:prod
```

The API is available at `http://localhost:3000/api/v1`.

## API Documentation

Swagger UI is available at:

```
http://localhost:3000/api/v1/docs
```

## Authentication Flow

1. `POST /api/v1/auth/signup` — create an account.
2. `POST /api/v1/auth/signin` — receive HTTP-only cookies (`accessToken`, `refreshToken`).
3. Send cookies automatically with every request.
4. When the access token expires (15 minutes), call `POST /api/v1/auth/refresh` to receive new cookies.
5. `POST /api/v1/auth/logout` — clear cookies and revoke the refresh token.

### Security notes

- Access and refresh tokens use different secrets and carry different `type` claims.
- Refresh tokens are stored in an allowlist (MongoDB TTL collection) and rotated on every refresh.
- Password change and password reset revoke all active refresh tokens.

## Pagination

List and search endpoints support pagination via `page` and `limit` query parameters:

```http
GET /api/v1/job?page=1&limit=10
GET /api/v1/job/filter?jobTitle=backend&page=2&limit=20
GET /api/v1/company/search?name=Acme&page=1&limit=10
```

- `page` defaults to `1`.
- `limit` defaults to `10` and cannot exceed `100`.
- Paginated responses include a `meta` object:

```json
{
  "statusCode": 200,
  "message": "Jobs retrieved successfully",
  "data": [...],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "totalPages": 5
  }
}
```

## Main Endpoints

| Module | Endpoint | Description |
|---|---|---|
| Auth | `POST /auth/signup` | Register a new account |
| Auth | `POST /auth/signin` | Login and receive auth cookies |
| Auth | `POST /auth/logout` | Logout and revoke refresh token |
| Auth | `POST /auth/forgot-password` | Request password reset OTP |
| Auth | `POST /auth/verify-otp` | Verify password reset OTP |
| Auth | `POST /auth/password-reset` | Reset password after OTP verification |
| Auth | `POST /auth/refresh` | Refresh access and refresh tokens |
| Auth | `PATCH /auth/update-password` | Update password while logged in |
| User | `GET /user/me` | Get current user data |
| User | `PATCH /user/me` | Update current user profile |
| User | `DELETE /user/me` | Delete current user account |
| User | `GET /user/by-recovery-email` | Find accounts by recovery email |
| User | `GET /user/:id` | Get public profile of a user |
| Company | `POST /company` | Create a company (HR only) |
| Company | `GET /company/search` | Search companies by name (paginated) |
| Company | `GET /company/my-companies` | List companies owned by current HR (paginated) |
| Company | `GET /company/:id` | Get company details |
| Company | `PATCH /company/:id` | Update a company |
| Company | `DELETE /company/:id` | Delete a company |
| Job | `POST /job` | Create a job (HR only) |
| Job | `GET /job/filter` | Filter jobs by criteria (paginated) |
| Job | `GET /job/by-company` | Get jobs by company name (paginated) |
| Job | `GET /job` | List all jobs (paginated) |
| Job | `PATCH /job/:id` | Update a job |
| Job | `DELETE /job/:id` | Delete a job |
| Application | `POST /application` | Apply to a job with PDF resume |
| Application | `GET /application/my-applications` | Get current user applications (paginated) |
| Application | `GET /application/job/:jobId` | HR views applications for a job (paginated) |
| Application | `GET /application/:id` | Get a single application |
| Application | `PATCH /application/:id/status` | HR updates application status |
| Application | `DELETE /application/:id` | Withdraw an application |

## Folder Structure

```
src/
├── common/          # Guards, interceptors, filters, decorators, pipes, utils
├── modules/         # Auth, User, Company, Job, Application
├── shared/          # Shared services (email, storage)
├── app.module.ts
└── main.ts
```

## Scripts

```bash
npm run start:dev    # Start in watch mode
npm run build        # Build for production
npm run start:prod   # Run production build
npm run test         # Run unit tests
npm run test:e2e     # Run end-to-end tests
npm run lint         # Run linter
npm run format       # Format code with Prettier
```

## Testing

Run unit tests:

```bash
npm run test
```

Run tests in watch mode:

```bash
npm run test:watch
```

### Unit test coverage

The project includes unit tests for:

- JWT token generation and verification (`src/modules/jwt/jwt.service.spec.ts`)
- Authentication logic including refresh-token rotation, reuse detection, and OTP trial counters (`src/modules/auth/auth.service.spec.ts`)
- Access-token guard validation (`src/common/guards/jwtAuth.guard.spec.ts`)
- Role-based access control (`src/common/guards/roles.guard.spec.ts`)

## Deployment Notes

- Set `NODE_ENV=production`.
- Set `FRONTEND_URL` to your frontend origin. The app will refuse to start in production without it.
- Use HTTPS in production so secure cookies work.
- Replace the in-memory cache with Redis for OTP storage before scaling horizontally.
- Use a managed MongoDB service.
- Provision a Supabase project for resume storage.

## License

UNLICENSED

