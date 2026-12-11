# Portfolio Manager Telegram Bot

A Telegram bot that works as a small admin panel for my personal portfolio website. It lets the owner add new portfolio projects and posts with images straight from a chat, without touching code or using a heavy third-party CMS.

## Why

I update my portfolio often, and a full CMS (or editing code and redeploying) is too heavy for adding one project or post. The bot lets me do it from my phone in under a minute. It is built for a single user, the site owner.

## Screenshots

| Add a project                                      | Add a project (continued)                          |
| -------------------------------------------------- | -------------------------------------------------- |
| ![Adding a project, step 1](docs/Screenshot_1.png) | ![Adding a project, step 2](docs/Screenshot_2.png) |
| ![Saved project](docs/Screenshot_3.png)            | ![Result](docs/Screenshot_4.png)                   |

## Features

- **Content management from a chat:** add portfolio projects (photo, title, description, optional link) and posts (photo and text) step by step.
- **Media handling:** images are uploaded to Cloudinary and saved by their secure URL.
- **Database persistence:** projects and posts are stored in MongoDB through Mongoose.
- **Restricted access:** only the Telegram user whose ID is set in `ADMIN_ID` can use the bot; messages from everyone else are ignored.
- **Simple navigation:** a custom keyboard and the `/start`, `/help` and `/cancel` commands. Unexpected messages get a hint about the current step.

## Tech Stack

- **Runtime:** Node.js
- **Bot framework:** Telegraf.js (Telegram Bot API)
- **Database:** MongoDB and Mongoose
- **Image storage:** Cloudinary SDK
- **Web server:** Express (health-check route for hosting)
- **Deployment:** Render

## How It Works

1. The admin opens the bot and sends `/start`, then taps "Завантажити проект" (upload a project) or "Завантажити пост" (upload a post).
2. The admin sends a photo. The bot uploads it to Cloudinary and gets a secure URL.
3. The bot asks for a title, a description and an optional link (projects), or for the text (posts).
4. The data and the image URL are saved to MongoDB.
5. The portfolio frontend (React/Next.js) uses the saved data.

## Installation & Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/YaroslavHuryk/portfolioMangerTelegramBot.git
   cd portfolioMangerTelegramBot
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create your `.env` from the template and fill in the values:

   ```bash
   cp .env.example .env
   ```

   | Variable                                                               | Description                                               |
   | ---------------------------------------------------------------------- | --------------------------------------------------------- |
   | `BOT_TOKEN`                                                            | Token from @BotFather                                     |
   | `MONGO_URI`                                                            | MongoDB connection string                                 |
   | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary credentials                                    |
   | `ADMIN_ID`                                                             | Telegram user ID of the only allowed user                 |
   | `PORT`                                                                 | Optional, defaults to `3000`; set automatically on Render |

   Never commit the `.env` file.

4. Run the bot:

   ```bash
   npm start
   ```

   The bot stops with an error message if a required variable is missing.

## Scripts

| Command                                   | What it does                            |
| ----------------------------------------- | --------------------------------------- |
| `npm start`                               | Run the bot                             |
| `npm run lint` / `npm run lint:fix`       | Check / auto-fix code with ESLint       |
| `npm run format` / `npm run format:check` | Format / check formatting with Prettier |

Husky runs lint-staged before each commit and commitlint checks commit messages (Conventional Commits).

## Notes

Telegram allows only one polling instance per token. Stop the local bot before the Render deploy runs, otherwise you get a 409 conflict.

## Roadmap

- Editing and deleting projects and posts
