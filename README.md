# Learn The Map 🗺️

A gamified country discovery application where users explore a world map by revealing one random country per day. Built with Nuxt 4, NuxtUI, and DrizzleORM.

![Learn The Map](https://img.shields.io/badge/Nuxt-4.x-00DC82?style=for-the-badge&logo=nuxt.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript)
![Drizzle](https://img.shields.io/badge/Drizzle-ORM-C5F74F?style=for-the-badge)

## ✨ Features

- **🗺️ Interactive World Map**: Explore a beautifully styled dark world map using Leaflet
- **🎯 Daily Discovery**: Reveal one random country every 24 hours
- **📊 Progress Tracking**: Track your discovered countries and continents
- **🔐 User Authentication**: Secure registration and login with Argon2id password hashing
- **📱 Responsive Design**: Beautiful on all devices
- **🌙 Dark Theme**: Premium dark UI built with NuxtUI

## 🛠️ Tech Stack

- **Frontend**: [Nuxt 4](https://nuxt.com) + [NuxtUI](https://ui.nuxt.com)
- **Map**: [nuxt-leaflet](https://github.com/nuxt-modules/leaflet)
- **Database**: SQLite with [DrizzleORM](https://orm.drizzle.team)
- **Authentication**: Custom auth with [@node-rs/argon2](https://github.com/napi-rs/node-rs/tree/main/packages/argon2)
- **Validation**: [Zod](https://zod.dev)
- **Hosting**: [NuxtHub](https://hub.nuxt.com) (Cloudflare)

## 📦 Project Structure

```
learn-the-map/
├── app/
│   ├── components/       # Vue components
│   │   ├── CountryModal.vue
│   │   ├── ProgressSidebar.vue
│   │   ├── UserMenu.vue
│   │   └── WorldMap.vue
│   ├── composables/      # Vue composables
│   │   ├── useAuth.ts
│   │   └── useDiscoveries.ts
│   ├── middleware/       # Route middleware
│   │   └── auth.ts
│   ├── pages/           # Application pages
│   │   ├── index.vue
│   │   ├── login.vue
│   │   └── register.vue
│   └── assets/css/      # Stylesheets
├── server/
│   ├── api/             # API endpoints
│   │   ├── auth/
│   │   │   ├── login.post.ts
│   │   │   ├── logout.post.ts
│   │   │   ├── me.get.ts
│   │   │   └── register.post.ts
│   │   └── discoveries/
│   │       ├── discover.post.ts
│   │       └── index.get.ts
│   ├── db/              # Database (NuxtHub v0.10+)
│   │   ├── schema.ts
│   │   └── migrations/  # Auto-generated migrations
│   ├── data/            # Static data
│   │   └── countries.ts
│   └── utils/           # Server utilities
│       └── auth.ts
├── drizzle.config.ts    # Drizzle configuration
├── nuxt.config.ts       # Nuxt configuration
└── package.json
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd learn-the-map
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Generate database migrations**

   ```bash
   pnpm drizzle-kit generate
   ```

4. **Start the development server**

   ```bash
   pnpm dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

### Database Setup

The application uses SQLite with NuxtHub. For local development, the database is automatically created in the `.data` directory.

To apply migrations:

```bash
pnpm drizzle-kit push
```

To view the database:

```bash
pnpm drizzle-kit studio
```

## 📖 API Endpoints

### Authentication

| Method | Endpoint             | Description         |
| ------ | -------------------- | ------------------- |
| POST   | `/api/auth/register` | Register a new user |
| POST   | `/api/auth/login`    | Login user          |
| POST   | `/api/auth/logout`   | Logout user         |
| GET    | `/api/auth/me`       | Get current user    |

### Discoveries

| Method | Endpoint                    | Description                      |
| ------ | --------------------------- | -------------------------------- |
| GET    | `/api/discoveries`          | Get user's discoveries and stats |
| POST   | `/api/discoveries/discover` | Discover a new country           |

## 🎮 How to Play

1. **Create an account** or login
2. **Click "Discover Country"** to reveal your first country
3. **Explore the map** - discovered countries turn green
4. **Click on discovered countries** to learn more about them
5. **Come back daily** to discover a new country (24-hour cooldown)
6. **Track your progress** in the sidebar

## 🗄️ Database Schema

### Users

```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at INTEGER,
  last_discovery_at INTEGER
);
```

### Discoveries

```sql
CREATE TABLE discoveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  country_code TEXT NOT NULL,
  discovered_at INTEGER,
  UNIQUE(user_id, country_code)
);
```

### Sessions

```sql
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  expires_at INTEGER NOT NULL,
  created_at INTEGER
);
```

## 🎨 Customization

### Theme Colors

Edit `app/app.config.ts` to change the primary color:

```typescript
export default defineAppConfig({
  ui: {
    colors: {
      primary: "emerald", // Change to any Tailwind color
      neutral: "slate",
    },
  },
});
```

### Country Data

Country information is stored in `server/data/countries.ts`. You can modify or add countries as needed.

## 🚢 Deployment

### NuxtHub (Recommended)

1. **Install NuxtHub CLI**

   ```bash
   npx nuxthub deploy
   ```

2. **Follow the prompts** to deploy to Cloudflare

### Manual Deployment

1. **Build the application**

   ```bash
   pnpm build
   ```

2. **Deploy to your preferred platform**

## 📝 Scripts

| Script           | Description              |
| ---------------- | ------------------------ |
| `pnpm dev`       | Start development server |
| `pnpm build`     | Build for production     |
| `pnpm preview`   | Preview production build |
| `pnpm lint`      | Run ESLint               |
| `pnpm typecheck` | Run TypeScript check     |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Nuxt](https://nuxt.com) - The Intuitive Vue Framework
- [NuxtUI](https://ui.nuxt.com) - Beautiful UI components
- [Leaflet](https://leafletjs.com) - Interactive maps
- [DrizzleORM](https://orm.drizzle.team) - TypeScript ORM
- [Natural Earth](https://www.naturalearthdata.com) - GeoJSON data

---

Built with ❤️ using Nuxt 4
