"""Минимальный Telegram-бот, который открывает ассистента как Mini App.

Запуск:
    pip install "aiogram>=3.20,<4"
    export TELEGRAM_BOT_TOKEN=<токен от @BotFather>
    export APP_URL=https://<ваш-домен>/index.html
    python examples/telegram_bot.py
"""
import asyncio
import os

from aiogram import Bot, Dispatcher
from aiogram.filters import CommandStart
from aiogram.types import (
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    MenuButtonWebApp,
    Message,
    WebAppInfo,
)

APP_URL = os.environ["APP_URL"]  # HTTPS-адрес index.html
bot = Bot(os.environ["TELEGRAM_BOT_TOKEN"])
dp = Dispatcher()


@dp.message(CommandStart())
async def start(message: Message) -> None:
    keyboard = InlineKeyboardMarkup(inline_keyboard=[[
        InlineKeyboardButton(text="Открыть ассистента", web_app=WebAppInfo(url=APP_URL)),
    ]])
    await message.answer(
        "Загрузите статью и получите ключевые цитаты по разделам.",
        reply_markup=keyboard,
    )


async def main() -> None:
    # Кнопка «Конспект» рядом с полем ввода во всех чатах с ботом
    await bot.set_chat_menu_button(
        menu_button=MenuButtonWebApp(text="Конспект", web_app=WebAppInfo(url=APP_URL)),
    )
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
