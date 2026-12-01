# Diagrams (Mermaid, paste into your README; GitHub renders them)

## job platform er

```mermaid
erDiagram
    USER ||--o{ COMPANY : "is HR of"
    USER ||--o{ JOB : "added by"
    COMPANY ||--o{ JOB : "has"
    USER ||--o{ APPLICATION : "applies"
    JOB ||--o{ APPLICATION : "receives"
    USER ||--o{ REFRESH_TOKEN : "owns"
    USER {
        string email UK
        string mobileNumber UK
        string password
        string role "User or Company_HR"
        string status
    }
    COMPANY {
        string companyName UK
        string companyEmail UK
        ObjectId companyHR FK
    }
    JOB {
        string jobTitle
        string jobLocation
        string[] technicalSkills
        ObjectId addedBy FK
        ObjectId companyId FK
    }
    APPLICATION {
        ObjectId jobId FK
        ObjectId userId FK
        string status
        object resume
    }
    REFRESH_TOKEN {
        string userId
        string jti UK
        date expiresAt "TTL index"
    }
```

## request flow

```mermaid
flowchart LR
    A[Request] --> B[helmet<br/>security headers]
    B --> C[ThrottlerGuard<br/>rate limit]
    C -->|too many| X1[429]
    C --> D[JwtAuthGuard<br/>verify token]
    D -->|invalid| X2[401]
    D --> E[RolesGuard<br/>check role]
    E -->|wrong role| X3[403]
    E --> F[ValidationPipe<br/>DTO check]
    F -->|bad input| X4[400]
    F --> G[Controller]
    G --> H[Service<br/>ownership check]
    H -->|not owner| X5[403]
    H --> I[(MongoDB)]
    I --> H
    H --> J[ResponseInterceptor]
    J --> K[Response]
    X1 & X2 & X3 & X4 & X5 -.-> L[Exception filter<br/>one error format]
```

## token flow

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    participant DB as MongoDB
    C->>A: POST /auth/signin
    A->>DB: store refresh jti (TTL)
    A-->>C: access 15 min + refresh 7 days (HTTP-only cookies)
    C->>A: requests with access cookie
    Note over C,A: access token expires
    C->>A: POST /auth/refresh (refresh cookie)
    A->>DB: findOneAndDelete(jti) atomic
    alt jti found
        A->>DB: store new jti
        A-->>C: new access and refresh
    else jti missing, already used
        A->>DB: revoke all tokens of user
        A-->>C: 401 reuse detected
    end
```

