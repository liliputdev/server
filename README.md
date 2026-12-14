# SalonBook – Server

SalonBook Server is the backend application of the SalonBook appointment booking platform. It provides RESTful APIs for authentication, user management, salon services, appointment booking, payments, and administrative operations.

The backend uses Express.js and MongoDB to manage application data and business logic.

## Important Features

- **Authentication:** User authentication and session management using Better Auth.
- **Google OAuth:** Google account authentication.
- **Role-Based Authorization:** Separate permissions for customers and administrators.
- **User Management:** Retrieve and update customer profile information.
- **Profile Image Upload:** Upload and host profile pictures using ImgBB.
- **Service Management:** Create, update, retrieve, and manage salon services.
- **Appointment Management:** Handle appointment creation and administrative status updates.
- **Payment Integration:** Stripe Checkout integration for online payments.
- **Stripe Webhooks:** Process payment events and update payment records.
- **Transaction Management:** Store and retrieve transaction information.
- **Admin APIs:** Manage customers, services, appointments, and transactions.
- **Security:** Helmet, CORS configuration, authentication middleware, and role-based access control.
- **Database:** MongoDB integration for persistent application data.

## Technology Stack

- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose
- Better Auth
- MongoDB Adapter
- Stripe
- Multer
- ImgBB API
- Helmet
- CORS
- Zod

## Installation Instructions

### Prerequisites

- Node.js (LTS recommended)
- npm
- Git
- MongoDB database
- ImgBB API key
- Stripe account

### Clone the Repository

```bash
git clone https://github.com/liliputdev/server.git
```

### Navigate to the Project Directory

```bash
cd server
```

### Install Dependencies

```bash
npm install
```

## Required Environment Variables

Create a `.env` file in the server root directory.

Configure the following environment variables:

| Variable | Description |
|---|---|
| `PORT` | Backend server port |
| `DATABASE_URL` | MongoDB connection string |
| `BETTER_AUTH_SECRET` | Better Auth secret key |
| `BETTER_AUTH_URL` | Backend application URL |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `CLIENT_URL` | Frontend application URL |
| `IMGBB_API_KEY` | ImgBB image hosting API key |
| `STRIPE_SECRET_KEY` | Stripe secret API key |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |

**Important:** Never upload your `.env` file or expose secret credentials in your GitHub repository.

## How to Run the Project Locally

After configuring the environment variables, start the development server:

```bash
npm run dev
```

The backend API will be available at:

```text
http://localhost:5000
```

You can check the backend health endpoint at:

```text
http://localhost:5000/api/health
```

Make sure MongoDB is accessible and all required environment variables are configured before starting the server.

## Live Website

Frontend: https://salonbook-kohl.vercel.app

Backend: https://salonbook-server-eta.vercel.app

## Repository Links

- **Client Repository:** https://github.com/liliputdev/client
- **Server Repository:** https://github.com/liliputdev/server
