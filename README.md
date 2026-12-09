# Portfolio Manager Telegram Bot

A Telegram bot that works as a small admin panel for my personal portfolio website. It lets the owner add new portfolio projects and posts with images straight from a chat, without touching code or using a heavy third-party CMS.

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

3. Create a `.env` file in the root directory:

   ```env
   BOT_TOKEN=your_telegram_bot_token
   MONGO_URI=your_mongodb_connection_string
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   ADMIN_ID=your_telegram_user_id
   ```

   `PORT` is optional (default `3000`); hosting platforms such as Render set it automatically. Never commit the `.env` file.

4. Run the bot:

   ```bash
   npm start
   ```

   The bot stops with an error message if a required variable is missing.

## Roadmap

- Editing and deleting projects and posts
