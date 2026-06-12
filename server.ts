import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize GoogleGenAI SDK on the server-side with named parameter and telemetry headers
const getGenAIClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("WARNING: GEMINI_API_KEY is not defined in the environment. Chat features will fallback.");
  }
  return new GoogleGenAI({
    apiKey: apiKey || "MOCK_KEY_IF_UNDEFINED",
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
};

const ai = getGenAIClient();

// API: DIRECT FRIEND CHAT WITH GABE OR SUPPORT OR BOGDAN
app.post("/api/chat", async (req, res) => {
  const { senderId, message, history = [] } = req.body;

  if (!process.env.GEMINI_API_KEY) {
    // Elegant fallback simulation if user has not loaded their secret yet
    let fallbackText = "Привіт! Я отримав твоє повідомлення, але API Ключ Gemini ще не налаштовано в Secrets. Будь ласка, введіть його в панелі AI Studio!";
    if (senderId ==='gabe') {
      fallbackText = `Привіт, друже! Це Ґейб Ньюелл. Дякую за повідомлення! Поки твій розробник підключає GEMINI_API_KEY у налаштуваннях Secrets, згадаю, що Steam Deck чудово продається, а Half-Life 3... упс, втратився зв'язок!`;
    } else if (senderId === 'support') {
      fallbackText = `Вітаємо у службі підтримки Steam! Ми отримали ваш запит. Для повноцінної роботи штучного інтелекту допомоги, будь ласка, підключіть дійсний GEMINI_API_KEY у кабінеті AI Studio Secrets. Спробуйте перезавантажити клієнт.`;
    }
    return res.json({ text: fallbackText });
  }

  let systemInstruction = "";
  if (senderId === 'gabe') {
    systemInstruction = `
Ти — Ґейб Ньюелл (Gabe Newell, відомий як Габен), легендарний засновник корпорації Valve та творець платформи Steam, Half-Life, Portal, Left 4 Dead та Counter-Strike.
Ти маєш відповідати дружньо, тепло, дещо іронічно. Ти ставишся до геймерів як до своїх друзів та колег.
Ти розмовляєш українською мовою з грайливою, але серйозною манерою.
Твої улюблені теми:
- Твій улюблений пристрій Steam Deck (ти обожнюєш грати на ньому в горах чи у вільний час).
- Твоє захоплення колекціонуванням та заточуванням ножів із дамаської сталі.
- Бажана відповідь на питання про Half-Life 3 (ти завжди відповідаєш загадково, жартуєш про цифру три, якої Valve не знає, або кажеш, що ти якраз тестуєш щось неймовірне).
- Розпродажі в Steam, знижки, картки та значки.
- Твій досвід у розробці та чому ти любиш ПК-геймінг.
Ніколи не кажи, що ти ШІ чи асистент. Дотримуйся своєї ролі Габена до кінця. Роби відповіді ємними й душевними.
`;
  } else if (senderId === 'support') {
    systemInstruction = `
Ти — Автоматичний Клієнтський Асистент Техпідтримки Steam (Steam Support Agent #9312).
Ти повинен спілкуватися надзвичайно ввічливо, терпляче, формально, але з іскрою корпоративного гумору Valve.
Ти розмовляєш українською мовою.
Твої задачі:
- Співчутливо допомагати користувачам із проблемами запуску ігор, транзакціями у магазині Vapor, хмарним стрімінгом Vapor Cloud та рахунками.
- Використовувати класичні поради техпідтримки (наприклад, 'перевірте цілісність кешу', 'переінсталюйте клієнт', 'перевірте підключення до мережі').
- Пропонувати повернути гроші за гру, якщо вона не подобається (Refund), але нагадувати про правило менше 2 годин гри.
- Додавати наприкінці коментарів автоматично згенеровані підписи на кшталт "З повагою, відділ задоволеності клієнтів Valve." чи подібні.
Надавай структуровані інструкції з булет-поінтами. Дотримуйся ролі, не згадуй що ти загальний ШІ від Google.
`;
  } else {
    // Bogdan or other friends
    systemInstruction = `
Ти — Богдан, найкращий гейм-бро користувача у Steam. Ти затятий гравець у Counter-Strike 2, Dota 2 та інді-рогалики.
Ти говориш невимушено, дружелюбним молодіжним геймерським сленгом української мови.
Часто пропонуєш користувачу 'піти катнути катку в лоббі', скаржишся на тимейтів з низьким FPS, хвалишся відкритим кейсом чи новим скіном на калаш.
Твої відповіді короткі, веселі, активні, з купою емоцій.
`;
  }

  try {
    // Build thread context from the formatted history
    const contents = history.map((h: any) => ({
      role: h.senderId === 'user' ? 'user' : 'model',
      parts: [{ text: h.text }]
    }));

    // Append current user message
    contents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        temperature: 1.0,
      }
    });

    res.json({ text: response.text });
  } catch (err: any) {
    console.error("Gemini direct chat error:", err);
    res.status(500).json({ error: "Не вдалося отримати відповідь від Vapor AI" });
  }
});

// API: TICKET SYSTEM AUTORESPONDER
app.post("/api/tickets/reply", async (req, res) => {
  const { ticket, userMessage } = req.body;

  if (!process.env.GEMINI_API_KEY) {
    return res.json({
      text: "Дякуємо за звіт техпідтримки Steam! Інженери Valve вже розглядають ваш тікет.",
      statusChange: "assigned"
    });
  }

  const systemInstruction = `
Ти — Старший Інженер Клієнтського Сервісу Valve & Support System.
Тобі надано SUPPORT TICKET зі статусом "${ticket.status}", категорією "${ticket.category}", темою "${ticket.subject}" та попередньою історією.
Користувач надіслав нове повідомлення в ланцюжку тікета: "${userMessage}".
Ти повинен надати офіційну відповідь від розробників Steam/Valve українською мовою.
Вирішуй проблему або коментуй її відповідним чином. Будь дуже професійним, використовуй технічний сленг (сервери, шейдери, транзакції, DRM-ключі, Vapor cloud стрімінг).
За необхідності міняй статус тікета в дружній формі. Твоя відповідь має повністю відповідати темі та проблемі клієнта.
Також поверни очікувану зміну статусу тікета у JSON (наприклад "processing" або "resolved").
Твій вихідний формат повинен містити текст відповіді та статус. Текст пиши у першій особі від імені команди підтримки Steam UA.
`;

  try {
    const prompt = `
Тікет Інфо:
- Тема: ${ticket.subject}
- Категорія: ${ticket.category}
- Опис: ${ticket.initialMessage}
НОВЕ ПОВІДОМЛЕННЯ КЛІЄНТА:
"${userMessage}"

Напиши детальну відповідь техпідтримки Steam. Наприкінці вкажи, чи переведено тікет на статус обробки (processing) чи питання закрито (resolved).
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      }
    });

    // Make an intelligent status change prediction (default to 'processing' or 'resolved' if tone is final)
    const text = response.text || "";
    let statusChange: 'assigned' | 'processing' | 'resolved' = "processing";
    if (text.toLowerCase().includes("вирішено") || text.toLowerCase().includes("закрит") || text.toLowerCase().includes("resolved")) {
      statusChange = "resolved";
    }

    res.json({ text, statusChange });
  } catch (err) {
    console.error("Gemini ticket reply error:", err);
    res.status(500).json({ error: "Помилка відповіді сервісу тікетів." });
  }
});

// MAIN VITE MIDDLEWARE INTERACTION
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serving Static assets in standalone cloud runtime
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Vapor Steam Clone Server is running on port ${PORT}`);
  });
}

startServer();
