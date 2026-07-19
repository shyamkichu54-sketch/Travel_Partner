# VoyageAI - Project Concept Note & Architecture Report

## 1. Executive Summary
VoyageAI is an advanced SaaS application designed to revolutionize travel planning through Artificial Intelligence. By leveraging LLMs (Large Language Models) via the OpenAI API, VoyageAI transforms sparse user preferences into highly detailed, actionable, and personalized travel itineraries within seconds.

## 2. Problem Statement
Travelers often spend hours or even days researching destinations, reading reviews, and compiling spreadsheets to plan a trip. Existing platforms offer generic packages that lack personalization or require tedious manual assembly. 

## 3. The Solution
VoyageAI introduces an interactive, AI-driven planner. Users input simple constraints (destination, dates, budget, interests) and receive a comprehensive, structured itinerary. 

### Core Differentiators:
- **Streaming AI Response**: Reduces perceived latency by streaming the response in real-time.
- **Premium User Experience**: Utilizes smooth Framer Motion animations and glassmorphism for a luxury feel.

## 4. System Architecture

```mermaid
graph TD
    Client[Web Browser - React UI] --> |HTTPS REST / SSE| API[FastAPI Backend]
    API --> |JWT| Auth[Authentication Service]
    API --> |SQLAlchemy Async| DB[(PostgreSQL)]
    API --> |Async HTTP| OpenAI[OpenAI API]
```

## 5. Database ER Diagram

```mermaid
erDiagram
    USERS ||--o{ TRIPS : creates
    USERS {
        int id PK
        string email
        string hashed_password
        string full_name
        datetime created_at
    }
    TRIPS {
        int id PK
        int user_id FK
        string destination
        string start_date
        string end_date
        string budget
        json interests
        json itinerary
    }
```

## 6. Deployment Strategy (AWS App Runner)
VoyageAI is containerized using Docker.
- **Frontend**: Deployed via AWS App Runner or Amplify as a static site/container.
- **Backend**: Containerized FastAPI application deployed on AWS App Runner, providing auto-scaling, HTTPS, and managed infrastructure.
- **Database**: Amazon RDS for PostgreSQL.

## 7. Prompt Engineering
The core AI capability is powered by a highly structured System Prompt stored in `backend/app/prompts/system.py`. It uses instruction-tuning techniques:
1. **Role Playing**: "You are an elite, professional AI travel architect..."
2. **Strict Output Formatting**: Enforces Markdown structure and specific headings.
3. **Variable Injection**: Dynamically injects user parameters.

## 8. Conclusion
VoyageAI successfully demonstrates the integration of modern web technologies, asynchronous Python backend programming, and cutting-edge generative AI to solve a real-world problem effectively.
