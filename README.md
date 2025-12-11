# ArchiFlow  
Where Ideas Flow Into Intelligent Architecture

---

## Overview

**ArchiFlow** is an interactive system architecture editor that enables users to design, visualize, and document systems based on **WAM (Webcomposition Architecture Model)**. The editor supports descriptive language for each WAM element and allows both technical and non-technical users to collaboratively understand system structures.

This project uses:

- **Frontend:** Vite + React + TypeScript   
- **Backend:** Node.js + Express
- **Database:** MongoDB (Mongoose)  
- **LLM Integration (Future):** For smart model generation & descriptions  

---

# Backend Setup

Run the following commands and create the required environment file:

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder:

```
PORT=your_backend_port
MONGO_URI=your_mongodb_atlas_connection_string
```

Your MongoDB URI should come from MongoDB Atlas → "Connect" → "Drivers".

Start the backend:

```bash
npm run dev
```

# Frontend Setup

Run the following commands to start the frontend:

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at:

```
http://localhost:5173/
```

---

