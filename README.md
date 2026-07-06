# AI-Powered Customer Service Chatbot using Natural Language Processing

A complete, end-to-end web application built as a final-year B.Tech CSE project. The system features a responsive, modern React dashboard (Inter and Outfit typography, HSL indigo/cyan palettes) and a FastAPI backend with SQLite databases. It includes custom Natural Language Processing (NLP) intent classification, entity extraction, multi-turn context memory slot filling, and real-time live support agent chat takeover (with HTTP polling).

---

## Key Features

- **24/7 Automated Support**: Automated replies using an intent classification pipeline.
- **Intent Classification**: Custom Logistic Regression model trained on 16 intents with 20+ examples each, extracting confidence scores.
- **Named Entity Recognition (NER)**: Extracts Order IDs, product categories, date fields, email addresses, and phone numbers.
- **Multi-turn Context Memory**: Tracks slot filling (e.g., asking for an Order ID if missing in context, and resolving the query when supplied).
- **Confidence-based Escalation**:
  - *High Confidence (>= 0.70)*: Auto-replies using intent logic.
  - *Medium Confidence (0.40 - 0.70)*: Searches FAQ using semantic similarity (TF-IDF Cosine Similarity).
  - *Low Confidence (< 0.40)*: Directs to live agent takeover.
- **Live Takeover Console**: Admins can view tickets, claim sessions, and type agent replies directly to the client chat.
- **Analytics Dashboard**: Dynamic Recharts displaying conversation volume, intent splits, CSAT ratings, and machine learning model metrics (Precision, Recall, F1-Score).

---

## System Architecture

```mermaid
graph TD
    A[User Message] --> B[FastAPI Endpoint]
    B --> C[NLP Preprocessor: spaCy]
    C --> D[Intent Classifier: Logistic Regression]
    C --> E[Entity Extraction: Regex + spaCy]
    D --> F{Confidence Check}
    
    F -->|>= 0.70| G[Resolve Intent & Context]
    F -->|0.40 to 0.70| H[FAQ Semantic Cosine Search]
    F -->|< 0.40| I[Escalate to Support Ticket]
    
    G --> J[Database & SQL Logging]
    H --> J
    I --> K[Live Support Takeover Panel]
    
    J --> L[React Customer Chat UI]
    K --> M[React Support Console]
```

---

## Technology Stack

### Backend
- **Core Framework**: Python, FastAPI
- **NLP & Machine Learning**: scikit-learn (TF-IDF Vectorization, Logistic Regression), spaCy (`en_core_web_sm` lemmatizer)
- **Database**: SQLite (SQLAlchemy ORM)
- **Security**: JWT-based Authentication, custom salted SHA-256 password hashing

### Frontend
- **Framework**: React.js with Vite
- **Icons**: Lucide Icons
- **Visual Charts**: Recharts
- **API Client**: Axios

---

## Project Structure

```
customer-service-chatbot/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── database/        # SQLite engine, connection dependencies
│   │   ├── models/          # User, Ticket, Message, FAQ model definitions
│   │   ├── schemas/         # Pydantic validation schemas
│   │   ├── routes/          # API endpoints (auth, chat, FAQ, tickets, analytics)
│   │   ├── services/        # Service layers (NLP, Chat, Ticket)
│   │   └── nlp/             # Preprocessor, Intent classifier, NER
│   ├── data/
│   │   └── intents.json     # 16 intents training dataset
│   ├── models/
│   │   ├── intent_classifier.joblib
│   │   ├── tfidf_vectorizer.joblib
│   │   ├── label_encoder.joblib
│   │   └── evaluation_results.json
│   ├── train_model.py       # Scikit-learn Pipeline trainer (70% split)
│   ├── evaluate_model.py    # Test evaluation metrics calculations
│   └── seed.py              # Prepulates mock database records
│
├── frontend/
│   ├── src/
│   │   ├── components/      # AdminSidebar layout, Metric Card
│   │   ├── pages/           # Login, Register, Chat, AdminDashboard, AdminChats
│   │   ├── services/        # Axios API configurations
│   │   └── context/         # AuthContext JWT operations
│   ├── index.html
│   └── package.json
```

---

## Local Setup Instructions

### Prerequisites
- Python 3.11+
- Node.js 20+

### 1. Backend Setup & Training
1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv .venv
   # Windows:
   .venv\Scripts\activate
   # macOS/Linux:
   source .venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Download spaCy model:
   ```bash
   python -m spacy download en_core_web_sm
   ```
5. Train the NLP intent classifier and generate metrics:
   ```bash
   python train_model.py
   python evaluate_model.py
   ```
6. Seed the SQLite database with FAQs, mock user profiles, and logs:
   ```bash
   python seed.py
   ```
7. Start the FastAPI development server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
   *The Swagger UI documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs).*

### 2. Frontend Setup
1. Open a new terminal tab and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Start the Vite React development server:
   ```bash
   npm run dev
   ```
4. Open the application in your browser: [http://localhost:5173](http://localhost:5173).

---

## Demo Credentials

You can use the following credentials seeded in the database:

| Role | Username | Password | Purpose |
|---|---|---|---|
| **Support Agent / Admin** | `admin` | `admin123` | Accesses analytics plots, Claims tickets, Live Chat Takeover, manages FAQs. |
| **Customer** | `customer` | `customer123` | Simple customer chatting, slot filling checks, CSAT ratings. |
| **Customer 2** | `jane_doe` | `customer123` | Pre-escalated conversation history mock account. |

---

## API Documentation

| Endpoint | Method | Role | Description |
|---|---|---|---|
| `/api/auth/register` | `POST` | Public | Register a new client user profile. |
| `/api/auth/login` | `POST` | Public | Verify credentials and obtain JWT Bearer Token. |
| `/api/auth/me` | `GET` | Logged In | Return current user details. |
| `/api/chat/message` | `POST` | Customer | Sends a query. Runs NLP and replies or triggers tickets. |
| `/api/chat/message-agent` | `POST` | Admin | Sends an agent response to an escalated chat. |
| `/api/chat/conversations` | `GET` | Logged In | Lists conversations (Admins see all). |
| `/api/chat/conversations/{id}`| `GET` | Logged In | Fetches historical message logs. |
| `/api/chat/feedback` | `POST` | Customer | Submits CSAT rating (1-5) and marks chat resolved. |
| `/api/tickets` | `POST`/`GET`| Mixed | Creates escalation ticket / Lists escalated tickets (Admin). |
| `/api/tickets/{id}` | `PUT` | Admin | Claim ticket, change status or priority levels. |
| `/api/knowledge` | `GET`/`POST`/`PUT`/`DELETE` | Mixed | CRUD operations on FAQ entries (Modify requires Admin). |
| `/api/analytics/overview`| `GET` | Admin | Stats overview metrics (Resolution rate, total chats). |
| `/api/analytics/intents` | `GET` | Admin | Returns intent distribution frequency data. |
| `/api/analytics/evaluation`| `GET` | Admin | Returns trained scikit-learn test evaluation metrics. |

---

## Cloud Deployment (Render + Vercel)

You can deploy the backend to Render and the frontend to Vercel for free by following these steps:

### 1. Push Code to GitHub
Initialize git and push your repository to GitHub:
```bash
git init
git add .
git commit -m "Initial commit"
# Push to your GitHub repository
```

### 2. Deploy Backend to Render
1. Log in to [Render](https://render.com/) and click **New** -> **Web Service**.
2. Connect your GitHub repository.
3. Configure the following settings:
   - **Name**: `customer-chatbot-backend`
   - **Region**: Select a region close to you
   - **Language**: `Python 3`
   - **Root Directory**: `backend` *(Crucial: sets commands to run inside the backend folder)*
   - **Build Command**: `pip install -r requirements.txt && python train_model.py && python evaluate_model.py && python seed.py`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Click **Deploy Web Service**.
5. Once deployed, note down your backend URL (e.g. `https://customer-chatbot-backend.onrender.com`).

### 3. Deploy Frontend to Vercel
1. Log in to [Vercel](https://vercel.com/) and click **Add New** -> **Project**.
2. Connect your GitHub repository.
3. Configure the project:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend` *(Crucial: sets compilation to run inside the frontend folder)*
4. Open the **Environment Variables** dropdown and add:
   - **Key**: `VITE_API_URL`
   - **Value**: `https://customer-chatbot-backend.onrender.com/api` *(Replace with your actual Render backend URL followed by `/api`)*
5. Click **Deploy**.
6. Once deployed, Vercel will give you a live frontend URL (e.g., `https://your-chatbot-project.vercel.app`) to access your application globally!
