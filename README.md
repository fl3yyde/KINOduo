# KINO.duo — Telegram Mini App starter

Проект на Expo Router + React Native и Node.js/Express/Socket.IO.

## Поддержка ссылок

- YouTube: ссылки `youtu.be`, `youtube.com/watch`, `/embed/` и `/shorts/` преобразуются во встроенный YouTube IFrame Player. Веб-версия использует IFrame API через `postMessage` для play/pause/seek.
- RUTUBE: ссылки `/video/{id}` и `/shorts/{id}` преобразуются в `https://rutube.ru/play/embed/{id}`. Используются документированные команды плеера через `postMessage`.
- VK Видео: ссылки вида `vk.com/video-123_456` и `vkvideo.ru/video-123_456` преобразуются в `video_ext.php` с `js_api=1`; подключается VK Video Player JS API. Для некоторых ссылок нужен hash из официального кода вставки.

Площадка или автор могут запретить встраивание; приватные/возрастные/географически ограниченные ролики могут не открыться. Веб-плееры работают в web-версии (в том числе Telegram Mini App).

## Важно о текущей синхронизации

Комнаты, участники и чат используют Socket.IO сервер. Команды управления YouTube и RUTUBE отправляются во встроенный плеер. VK API зависит от версии/доступности виджета. Для надёжной синхронизации нужен дальнейший прогон на реальных видео и двух устройствах: реклама, ограничения autoplay и особенности iframe могут влиять на точность.

## Запуск локально

```bash
npm install
npm run web
```

Сервер отдельно:

```bash
cd server
npm install
npm run dev
```

В корневом `.env` задайте `EXPO_PUBLIC_SERVER_URL=https://ВАШ-СЕРВЕР`. Для Telegram Mini App обязательно опубликовать web build на HTTPS и указать этот URL в BotFather → Mini Apps → Main App. Сервер также должен быть доступен по HTTPS/WSS.

## Ограничения

Сервер хранит комнаты в памяти: после перезапуска они исчезают. В этой версии нет авторизации, постоянного хранения, модерации чата и проверки членства в комнате. Не добавляйте секреты/токены Telegram в клиентский код.
