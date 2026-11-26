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

// 4. Запуск прослуховування порту
app.listen(PORT, () => {
  console.log(`Web server is listening on port ${PORT}`);
});
cloudinary.config({ 
        cloud_name: CLOUDINARY_CLOUD_NAME, 
        api_key: CLOUDINARY_API_KEY, 
        api_secret: CLOUDINARY_API_SECRET // Click 'View API Keys' above to copy your API secret
    });

// (async function() {

    // Configuration
    
    
    // Upload an image
    //  const uploadResult = await cloudinary.uploader
    //    .upload(
    //        'https://res.cloudinary.com/demo/image/upload/getting-started/shoes.jpg', {
    //            public_id: 'shoes',
    //        }
    //    )
    //    .catch((error) => {
    //        console.log(error);
    //    });
    
    // console.log(uploadResult);
    
    // Optimize delivery by resizing and applying auto-format and auto-quality
//     const optimizeUrl = cloudinary.url('shoes', {
//         fetch_format: 'auto',
//         quality: 'auto'
//     });
    
//     console.log(optimizeUrl);
    
//     // Transform the image: auto-crop to square aspect_ratio
//     const autoCropUrl = cloudinary.url('shoes', {
//         crop: 'auto',
//         gravity: 'auto',
//         width: 500,
//         height: 500,
//     });
    
//     console.log(autoCropUrl);    
// })();

// 1. Вставте сюди ваш токен, який ви отримали від @BotFather у Telegram
// Токен має бути в одинарних лапках!
const bot = new Telegraf(BOT_TOKEN);


mongoose.connect(MONGO_URI)
    .then(() => console.log('Підключення до MongoDB успішне!'))
    .catch((err) => console.error('Помилка підключення до MongoDB:', err));

    const projectSchema = new mongoose.Schema({
    type: String, // 'photo' або 'text'
    content: String, // URL для фото або текст для текстових повідомлень
    title: String, // Додаткове поле для збереження назви проекту
    description: String, // Опис для фото (можна залишити порожнім для текстових повідомлень)
    link: String, // Додаткове поле для збереження посилання (якщо потрібно)
    date: { type: Date, default: Date.now } // Дата створення поста
});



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

// const ADMIN_ID = Number(process.env.ADMIN_ID);
// if (!Number.isInteger(ADMIN_ID) || ADMIN_ID <= 0) {
//   throw new Error('ADMIN_ID не задано');
// }

// bot.use((ctx, next) => {
//   if (ctx.from?.id !== ADMIN_ID) return;
//   return next();
// });

bot.start((ctx) => {
    ctx.reply(`Ваш ID: ${ctx.from.id}`); 
});
// bot.start((ctx) => {
//     ctx.reply('Привіт! Я твій новий бот на Telegraf 🚀',
//         Markup.keyboard([
//             ['Завантажити проект'],
//             ['Завантажити пост'],
//             ['Допомога']
//         ]).resize());
// });

bot.hears('Допомога', (ctx) => {
    ctx.reply('Ось список команд, які я підтримую:\n/start - Почати спілкування з ботом\n/help - Показати це повідомлення');
});


// 1. Обробка кнопок меню
bot.hears('Завантажити проект', (ctx) => {
    ctx.session = { isUploadingPhoto: true }; // Скидаємо сесію та ставимо прапорець
    ctx.reply('Відправте фото для ПРОЕКТУ:');
});

bot.hears('Завантажити пост', (ctx) => {
    ctx.session = { isUploadingPhotoPost: true }; // Скидаємо сесію та ставимо прапорець
    ctx.reply('Відправте фото для ПОСТУ:');
});

// 2. ЄДИНИЙ обробник фото
bot.on('photo', async (ctx) => {
    const isProject = ctx.session?.isUploadingPhoto;
    const isPost = ctx.session?.isUploadingPhotoPost;

    if (isProject || isPost) {
        const loadingMessage = await ctx.reply('⏳ Завантажую фото...');
        try {
            const photo = ctx.message.photo[ctx.message.photo.length - 1];
            const fileLink = await ctx.telegram.getFileLink(photo.file_id);
            const cloudResult = await cloudinary.uploader.upload(fileLink.href, { folder: 'portfolio_bot' });

            ctx.session.tempImageUrl = cloudResult.secure_url;
            await ctx.telegram.deleteMessage(ctx.chat.id, loadingMessage.message_id);

            if (isProject) {
                ctx.session.isUploadingPhoto = false;
                ctx.session.isWaitingForTitle = true;
                ctx.reply('✅ Фото проекту готове! Тепер надішліть НАЗВУ ПРОЕКТУ:');
            } else {
                ctx.session.isUploadingPhotoPost = false;
                ctx.session.isWaitingForTextPost = true;
                ctx.reply('✅ Фото посту готове! Тепер надішліть ТЕКСТ ПОСТУ:');
            }
        } catch (e) {
            ctx.reply('❌ Помилка завантаження.');
        }
    }
});

// 3. ЄДИНИЙ обробник тексту
bot.on('text', async (ctx) => {
    const session = ctx.session;
    if (!session) return;

    const text = ctx.message.text;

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
            console.error('Помилка збереження проекту:', e);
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
            console.error('Помилка збереження посту:', e);
            return ctx.reply('❌ Помилка БД.');
        }
    }
});

// 4. Запуск бота
bot.launch();

console.log('Бот успішно запущений! Перейдіть у Telegram і напишіть йому /start');