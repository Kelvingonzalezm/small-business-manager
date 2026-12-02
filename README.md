# Small Business Manager

A web application designed to help small business owners manage products, inventory, pricing, and supplier information in one place.

## Team Members

- Kelvin Gonzalez
- Virginia Rocha Guzman
- Kenneth Duron
- Danson Nganga

## Live Application

[Small Business Manager – Production](https://small-business-manager-murex.vercel.app/)

## Features

- User registration and login.
- Secure password hashing with bcryptjs.
- Session-based authentication.
- Protected dashboard and management pages.
- Product management: create, view, update, and delete products.
- Supplier management: create, view, update, and delete suppliers.
- Dashboard metrics for product count, inventory quantity, and inventory value.
- User-specific data access.
- Responsive interface built with Tailwind CSS.

## Technology Stack

- Next.js 16.4.5 (App Router)
- React 19.3.0
- TypeScript
- Tailwind CSS 4
- Neon PostgreSQL
- `@neondatabase/serverless`
- `bcryptjs`
- ESLint
- Prettier

## Getting Started

### Prerequisites

- Node.js
- npm
- A Neon PostgreSQL database

### Installation

Clone the repository:

```bash
git clone https://github.com/Kelvingonzalezm/small-business-manager.git
cd small-business-manager
```

Install dependencies:

```bash
npm install
```

### Environment Variables

Create a `.env.local` file in the project root and add your Neon PostgreSQL connection string:

```env
DATABASE_URL=your_neon_postgresql_connection_string
```

Replace the example value with your actual database connection string. Do not commit `.env.local` or expose database credentials.

### Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server. |
| `npm run build` | Creates a production build. |
| `npm start` | Starts the production server. |
| `npm run lint` | Runs ESLint. |
| `npm test` | Runs the automated tests. |

## Application Pages

- `/` – Dashboard with inventory metrics.
- `/login` – User login.
- `/register` – User registration.
- `/products` – Product catalog and management.
- `/products/[id]` – Individual product details.
- `/suppliers` – Supplier management.

Management pages require an authenticated session.

## API Documentation

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Registers a new user. |
| POST | `/api/auth/login` | Authenticates a user. |
| POST | `/api/auth/logout` | Ends the current session. |
| GET | `/api/auth/me` | Returns the authenticated user. |

### Products

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/products` | Retrieves the user's products. |
| POST | `/api/products` | Creates a product. |
| GET | `/api/products/[id]` | Retrieves a product by ID. |
| PUT | `/api/products/[id]` | Updates a product. |
| DELETE | `/api/products/[id]` | Deletes a product. |

### Suppliers

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/suppliers` | Retrieves the user's suppliers. |
| POST | `/api/suppliers` | Creates a supplier. |
| GET | `/api/suppliers/[id]` | Retrieves a supplier by ID. |
| PUT | `/api/suppliers/[id]` | Updates a supplier. |
| DELETE | `/api/suppliers/[id]` | Deletes a supplier. |

### Database

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/db-test` | Checks the Neon PostgreSQL connection and database information. |

Protected API endpoints require an authenticated session. Product and supplier operations are scoped to the authenticated user.

## Authentication and Data Security

The application uses a custom session-based authentication implementation with bcryptjs password hashing and PostgreSQL session storage. Sessions are managed through secure HTTP cookies.

Database queries use the authenticated user's ID to restrict access to their own products and suppliers.

## Deployment

The application is deployed on Vercel and uses Neon PostgreSQL as its database.

To deploy your own instance:

1. Import the GitHub repository into Vercel.
2. Configure the `DATABASE_URL` environment variable in the Vercel project settings.
3. Deploy the application.
4. Verify the deployment and database connection.

Production URL: https://small-business-manager-murex.vercel.app/

## Product Demo Summary

Small Business Manager helps small business owners organize their inventory and supplier information in one application. It addresses the difficulty of tracking products, prices, quantities, and supplier contact information across separate tools or manual records.

Users can register and sign in, access a protected dashboard, manage products and suppliers through complete CRUD operations, and view individual product details. The dashboard provides inventory metrics that help users understand their current stock and inventory value. By keeping records associated with each authenticated user, the application provides an organized and more convenient way to manage daily business information.

## Known Issues and Future Improvements

- The authentication system is custom-built; integration with Auth.js or Clerk could be considered.
- Additional reusable components could improve consistency across more application pages.
- Accessibility and color contrast testing could be expanded.
- Future improvements could include inventory alerts, supplier-product reports, and additional dashboard analytics.

## License

This project was developed as part of the WDD430 Full Stack Web Development course.
