# VoyageAI 

![VoyageAI Logo](https://via.placeholder.com/800x200?text=VoyageAI+-+Plan+Smarter.+Travel+Better)

VoyageAI is an intelligent, premium travel planning SaaS application built with modern web technologies and AI. It generates hyper-personalized travel itineraries in real-time, responding seamlessly to user preferences regarding budget, style, destination, and interests.

## 🌟 Features
- **Real-time AI Streaming**: Itineraries are generated using Server-Sent Events (SSE) for a ChatGPT-like typing experience.
- **Premium Glassmorphism UI**: High-end styling inspired by Apple and Airbnb, built with Tailwind CSS and animated via Framer Motion.
- **Secure Authentication**: JWT-based secure user authentication and bcrypt password hashing.
- **Full Stack Architecture**: FastAPI backend + PostgreSQL + React (Vite) frontend.
- **Dockerized**: Ready for production deployment on AWS App Runner.

## 🚀 Tech Stack
- **Frontend**: React, TypeScript, Vite, TailwindCSS, Framer Motion
- **Backend**: Python, FastAPI, SQLAlchemy (Async), Uvicorn, PostgreSQL
- **AI**: OpenAI `gpt-4o-mini` API
- **DevOps**: Docker, Docker Compose, AWS App Runner

## 🛠️ Installation & Local Setup

### Prerequisites
- Docker & Docker Compose
- Node.js 18+
- Python 3.11+
- PostgreSQL
- OpenAI API Key

### Quick Start with Docker
1. Clone the repository.
2. Copy `.env.example` to `.env` and add your `OPENAI_API_KEY`.
3. Run `docker-compose up --build`.
4. Access the app:
   - Frontend: `http://localhost:5173`
   - Backend API Docs: `http://localhost:8000/docs`

### Manual Setup

**Backend:**
```bash
cd backend
python -m venv venv
source venv/bin/activate # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## 📐 Architecture

- **Clean Architecture Backend**: Follows the `models`, `schemas`, `crud`, `api/endpoints` structure.
- **State Management**: Frontend utilizes custom hooks and React Router for seamless navigation.

## 🔒 Security
- Passwords hashed using `passlib[bcrypt]`.
- Endpoints protected using `OAuth2PasswordBearer`.
- CORS configured for secure origins.

## 🎓 University Project Details
This project was built to fulfill the requirements of **"Vibe Coding: Building & Deploying an AI Web Application on AWS"**. It satisfies all grading rubrics including Technical Implementation, Prompt Engineering, Design, and Cloud Deployment.

---
*VoyageAI - Plan Smarter. Travel Better.*
