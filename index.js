const cloudinary = require('cloudinary').v2;
const { Telegraf, Markup, session } = require('telegraf');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();
const BOT_TOKEN = process.env.BOT_TOKEN;
const MONGO_URI = process.env.MONGO_URI;
const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY;
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;
const express = require('express');
const app = express();

const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => {
  res.send('Bot is alive and running!');
});

const required = ['BOT_TOKEN', 'MONGO_URI', 'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET', 'ADMIN_ID'];
const missing = required.filter((name) => !process.env[name]?.trim());

if (missing.length > 0) {
    console.error(`Не задані змінні: ${missing.join(', ')}`);
    process.exit(1);
}

const ADMIN_ID = Number(process.env.ADMIN_ID);
if (!Number.isInteger(ADMIN_ID) || ADMIN_ID <= 0) {
    console.error('ADMIN_ID має бути додатним цілим числом');
    process.exit(1);
}

// 4. Запуск прослуховування порту
app.listen(PORT, () => {
  console.log(`Web server is listening on port ${PORT}`);
});
cloudinary.config({ 
        cloud_name: CLOUDINARY_CLOUD_NAME, 
        api_key: CLOUDINARY_API_KEY, 
        api_secret: CLOUDINARY_API_SECRET // Click 'View API Keys' above to copy your API secret
    });

const bot = new Telegraf(BOT_TOKEN);

const projectSchema = new mongoose.Schema({
    type: String, // 'photo' або 'text'
    content: String, // URL для фото або текст для текстових повідомлень
    title: String, // Додаткове поле для збереження назви проекту
    description: String, // Опис для фото (можна залишити порожнім для текстових повідомлень)
    link: String, // Додаткове поле для збереження посилання (якщо потрібно)
    date: { type: Date, default: Date.now } // Дата створення поста
})

const postSchema = new mongoose.Schema({
    type: String, // 'photo' або 'text'
    content: String, // URL для фото або текст для текстових повідомлень
    description: String, // Опис для фото (можна залишити порожнім для текстових повідомлень)
    date: { type: Date, default: Date.now } // Дата створення поста

});

const Post = mongoose.model('Post', postSchema);
const Project = mongoose.model('Project', projectSchema);

// 2. Реакція на команду /start

bot.use(session());

bot.use((ctx, next) => {
  if (ctx.from?.id !== ADMIN_ID) return;
  return next();
});

bot.start((ctx) => {
    ctx.session = {}; // Скидаю сесію при старті
    return ctx.reply('Привіт! Я твій новий бот на Telegraf 🚀',
        Markup.keyboard([
            ['Завантажити проект'],
            ['Завантажити пост'],
            ['Допомога'],
            ['Відміна']
        ]).resize());
});

const showHelpMessage = (ctx) => {
    return ctx.reply('Ось список команд, які я підтримую:\n/start - Почати спілкування з ботом\n/help - Показати це повідомлення\n/cancel - Скасувати поточну дію');
}

bot.help((ctx) => {
    return showHelpMessage(ctx);
});

bot.hears('Допомога', (ctx) => {
    return showHelpMessage(ctx);
});

const showCancelMessage = (ctx) => {
    ctx.session = {}; // Скидаю сесію при відміні
    return ctx.reply('Дія скасована. Ви можете почати спочатку або вибрати іншу опцію.',
        Markup.keyboard([
            ['Завантажити проект'],
            ['Завантажити пост'],  
            ['Допомога'],
            ['Відміна']
        ]).resize());
    }

bot.hears('Відміна', (ctx) => {
    return showCancelMessage(ctx);
});

bot.command('cancel', (ctx) => {
    return showCancelMessage(ctx);
});

// 1. Обробка кнопок меню
bot.hears('Завантажити проект', (ctx) => {
    ctx.session = { isUploadingPhoto: true }; // Скидаємо сесію та ставимо прапорець
    return ctx.reply('Відправте фото для ПРОЕКТУ:');
});

bot.hears('Завантажити пост', (ctx) => {
    ctx.session = { isUploadingPhotoPost: true }; // Скидаємо сесію та ставимо прапорець
    return ctx.reply('Відправте фото для ПОСТУ:');
});

function getHint(session) {
    if (session?.isUploadingPhoto || session?.isUploadingPhotoPost) {
        return 'Чекаю фото (не файлом).';
    }
    if (session?.isWaitingForTitle) return 'Чекаю назву проєкту текстом.';
    if (session?.isWaitingForText) return 'Чекаю опис проекту текстом.';
    if (session?.isWaitingForLink) return 'Чекаю посилання текстом.';
    if (session?.isWaitingForTextPost) return 'Чекаю текст посту текстом.';
    return 'Спочатку оберіть "Завантажити проект" або "Завантажити пост".';
}

async function uploadFromTelegram(ctx, fileId) {
    const fileLink = await ctx.telegram.getFileLink(fileId);
    const response = await fetch(fileLink.href);
    if (!response.ok) {
        throw new Error(`Не вдалося завантажити файл з Telegram: ${response.status}`);
    }
    const buffer = Buffer.from(await response.arrayBuffer());

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder: 'portfolio_bot' },
            (error, result) => (error ? reject(error) : resolve(result))
        );
        stream.end(buffer);
    });
}

// 2. ЄДИНИЙ обробник фото
bot.on('photo', async (ctx) => {
    const isProject = ctx.session?.isUploadingPhoto;
    const isPost = ctx.session?.isUploadingPhotoPost;

    if (isProject || isPost) {
        const loadingMessage = await ctx.reply('⏳ Завантажую фото...');
        try {
            const photo = ctx.message.photo[ctx.message.photo.length - 1];
            const cloudResult = await uploadFromTelegram(ctx, photo.file_id);

            ctx.session.tempImageUrl = cloudResult.secure_url;

            if (isProject) {
                ctx.session.isUploadingPhoto = false;
                ctx.session.isWaitingForTitle = true;
                await ctx.reply('✅ Фото проекту готове! Тепер надішліть НАЗВУ ПРОЕКТУ:');
            } else {
                ctx.session.isUploadingPhotoPost = false;
                ctx.session.isWaitingForTextPost = true;
                await ctx.reply('✅ Фото посту готове! Тепер надішліть ТЕКСТ ПОСТУ:');
            }
        } catch (e) {
            console.error('Помилка завантаження фото:', e);
            await ctx.reply('❌ Помилка завантаження. Надішліть фото ще раз.', e);
        }finally {
            await ctx.telegram
                .deleteMessage(ctx.chat.id, loadingMessage.message_id)
                .catch(() => {}); // якщо не вдалося видалити, це не критично
        }
    }else{
        const hint = getHint(ctx.session);
        return ctx.reply(hint);
    }
});

// 3. ЄДИНИЙ обробник тексту
bot.on('text', async (ctx) => {
    const session = ctx.session ?? {};

    const text = ctx.message.text;
    if (text.startsWith('/')) return ctx.reply('Невідома команда. Список команд: /help');

    
        // 1. КРОК 0: Назва проекту
        if (session.isWaitingForTitle) {
            session.tempTitle = text;
            session.isWaitingForTitle = false;
            session.isWaitingForText = true; // Вмикаємо очікування опису
            return ctx.reply('Назва отримана! Тепер надішліть ОПИС:');
        }

        // 2. КРОК 1: Опис проекту
        if (session.isWaitingForText) {
            session.tempDescription = text;
            session.isWaitingForText = false;
            session.isWaitingForLink = true; // Вмикаємо очікування посилання
            return ctx.reply('Опис отримано! Тепер надішліть ПОСИЛАННЯ (або напишіть "Немає"):');
        }

        // 3. КРОК 2: Посилання + Збереження проекту
        if (session.isWaitingForLink) {
            try {
                // Перевіряємо, чи ввів користувач "Немає" саме на кроці посилання
                const linkValue = text.toLowerCase() === 'немає' ? null : text;

                const newProject = new Project({
                    type: 'project',
                    title: session.tempTitle,
                    content: session.tempImageUrl,
                    description: session.tempDescription,
                    link: linkValue
                });

                await newProject.save();
                ctx.session = {}; // Правильне очищення сесії
                return ctx.reply('🎉 Проект успішно збережено!');
            } catch (e) {
                return ctx.reply('❌ Помилка БД.');
            }
        }

        // 4. ЛОГІКА ПОСТУ: Текст + Збереження
        if (session.isWaitingForTextPost) {
            try {
                const newPost = new Post({
                    type: 'post',
                    content: session.tempImageUrl,
                    description: text
                });

                await newPost.save();
                ctx.session = {}; // Правильне очищення сесії
                return ctx.reply('🎉 Пост успішно збережено!');
            } catch (e) {
                return ctx.reply('❌ Помилка БД.');
            }
        }
    return ctx.reply(getHint(session));
});

bot.on('message', (ctx) => ctx.reply(getHint(ctx.session)));

async function start() {
    await mongoose.connect(MONGO_URI);
    await bot.launch(() => console.log('Бот запущений'));
}

start().catch((err) => {
    process.exit(1);
});