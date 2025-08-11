# Data Management Platform

A web-based platform for sharing and managing datasets & analytics.

## Access to the Application

The application is deployed on the University VM and is accessible at:  
[http://192.168.64.112/]

**Note:**  
If the application is turned off, please log in to the University VM and run:

```bash
cd Data_Managment_Platform
docker-compose up --build -d
```

## University VM creditentals 

Connecto to the VM: ssh student@192.168.64.112
Password: datamanagement2025

## Features

- User registration, login, and password reset
- Upload, download, search, manage and analyze datasets
- Like/view tracking for users and datasets
- RESTful API (Django REST Framework)
- JWT authentication
- PostgreSQL for production, SQLite for testing
- Dockerized deployment with Nginx, React frontend, Django backend

## Tech Stack

- **Backend:** Django, Django REST Framework
- **Frontend:** React
- **Database:** PostgreSQL (production), SQLite (testing)
- **Containerization:** Docker, Docker Compose
- **Web Server:** Nginx

┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Frontend │────│   Nginx Proxy   │────│  Django Backend │
│   (Port 3000)    │    │   (Port 80)     │    │   (Port 8000)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                                        │
                                                        ▼
                                               ┌─────────────────┐
                                               │   PostgreSQL    │
                                               │   (Port 5432)   │
                                               └─────────────────┘


### Running Tests

By default, tests use SQLite in-memory DB for speed.

```bash
cd backend
source datavenv/bin/activate
python manage.py makemigrations
python manage.py migrate
python manage.py test api.tests.test_views
```

---

*For more details, see the code and comments in each directory.*
