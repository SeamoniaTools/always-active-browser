# Always Active Browser & Extension by Seamonia

[🇷🇺 Русский](#-русский) | [🇬🇧 English](#-english)

---

## 🇷🇺 Русский

Бесплатный портативный лаунчер и расширение для Chromium-браузеров (**Edge, Chrome, Яндекс.Браузер, Brave, Vivaldi, Opera**), чтобы при свернутом окне браузер не «усыплял» вкладку и не терял прогресс просмотра видео на обучающих платформах (iSpring и др.).

### Возможности

- **Работа в свернутом окне без потери прогресса:** запускает браузер с флагами против фонового троттлинга таймеров + расширение удерживает активный статус вкладки (`visibilityState`, `hasFocus`, Web Lock).
- **Ускорение видео (`1x` – `2.5x`):** плавная смена скорости воспроизведения для `.mp4` и потоковых HLS (`blob:`) видео с сохранением естественного тембра голоса (`preservesPitch`).
- **Скачивание видео (`.mp4` и HLS `.m3u8`):** сохранение открытых роликов для офлайн-просмотра в один клик (включая склейку сегментов HLS в максимальном качестве).
- **Сохранение презентаций в PDF:** автоматическое пролистывание слайдов iSpring и сборка в один многостраничный `.pdf`-файл (только область слайда, без рамок и меню).
- **Автообновление с GitHub:** при запуске лаунчер сам проверяет новые релизы и предлагает обновиться в один клик вместе со встроенным расширением.
- **Двуязычный интерфейс (`RU / EN`):** переключение языка в один клик прямо в расширении и лаунчере.

### Быстрый старт (Windows 10/11)

1. Скачайте **`AlwaysActiveBrowser.exe`** из [последнего релиза](https://github.com/SeamoniaTools/always-active-browser/releases/latest).
2. Запустите файл *(если Windows SmartScreen покажет предупреждение о неподписанном `.exe` — нажмите **«Подробнее» → «Выполнить в любом случае»**)*.
3. Выберите ваш браузер из списка и нажмите **«Запустить браузер с флагами»**.
4. При желании нажмите **«Ярлык на рабочий стол»**, чтобы в дальнейшем запускать браузер в один клик.

> **Для новых версий Google Chrome (137+):** Google отключил автозагрузку через `--load-extension`, поэтому расширение нужно добавить один раз вручную: нажмите в лаунчере **«Папка расширения»** (путь скопируется в буфер) → откройте `chrome://extensions` → включите **«Режим разработчика»** → **«Загрузить распакованное»** → вставьте путь (`Ctrl+V`).

### Поддержать проект

Инструмент полностью бесплатный для личного использования.  
Если он оказался полезен и вы хотите отблагодарить автора — свяжитесь с разработчиком через [GitHub (SeamoniaTools)](https://github.com/SeamoniaTools).

---

## 🇬🇧 English

Free portable launcher and browser extension for Chromium-based browsers (**Edge, Chrome, Yandex, Brave, Vivaldi, Opera**) that prevents background tab throttling when minimized so video progress on learning platforms (iSpring, etc.) is tracked accurately.

### Features

- **Minimized window without losing progress:** launches your browser with anti-throttling flags while the bundled extension keeps the tab active (`visibilityState`, `hasFocus`, Web Lock).
- **Playback speed control (`1x` – `2.5x`):** smooth speed control for `.mp4` and HLS (`blob:`) videos while preserving natural voice pitch (`preservesPitch`).
- **One-click video downloader (`.mp4` & HLS `.m3u8`):** saves open course videos for offline viewing (including multi-segment HLS stitching at maximum quality).
- **Save presentations as PDF:** automatically steps through iSpring HTML5 slides and compiles them into a clean multi-page `.pdf` file.
- **Auto-updates from GitHub:** automatically checks GitHub Releases on startup and updates both the launcher and bundled extension in one click.
- **Bilingual UI (`RU / EN`):** instant language toggle inside both the extension and the launcher.

### Quick Start (Windows 10/11)

1. Download **`AlwaysActiveBrowser.exe`** from the [latest release](https://github.com/SeamoniaTools/always-active-browser/releases/latest).
2. Run the file *(if Windows SmartScreen warns about an unsigned `.exe`, click **More info → Run anyway**)*.
3. Select your browser and click **Launch Browser with Flags**.
4. Optionally click **Desktop Shortcut** for one-click daily launches.

> **Google Chrome 137+ note:** Google removed `--load-extension` in branded Chrome builds. Load the extension once manually: click **Extension Folder** in the launcher (copies the path) → open `chrome://extensions` → enable **Developer mode** → **Load unpacked** → paste the path (`Ctrl+V`).

### Support

This tool is completely free for personal, non-commercial use.  
If you find it helpful and want to thank the author, please reach out via [GitHub (SeamoniaTools)](https://github.com/SeamoniaTools).

---

## License

© 2026 **Seamonia**. Free for personal, non-commercial use only. Commercial use, resale, or redistribution of modified versions without permission is prohibited. See [LICENSE.txt](LICENSE.txt).
