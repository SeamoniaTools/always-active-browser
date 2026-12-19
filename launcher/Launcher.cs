using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("Always Active Browser Launcher")]
[assembly: AssemblyDescription("Chromium launcher with anti-throttling flags and Always Active Tab extension")]
[assembly: AssemblyCompany("Seamonia")]
[assembly: AssemblyProduct("Always Active Browser by Seamonia")]
[assembly: AssemblyCopyright("Copyright (c) 2026 Seamonia. Non-commercial use only.")]
[assembly: AssemblyVersion("1.2.0.0")]
[assembly: AssemblyFileVersion("1.2.0.0")]

namespace AlwaysActiveLauncher
{
    public class BrowserEntry
    {
        public string Name { get; set; }
        public string ExePath { get; set; }
        public string ProcessName { get; set; }

        public override string ToString()
        {
            return Name;
        }
    }

    public class MainForm : Form
    {
        private const string BaseFlags =
            "--disable-background-timer-throttling " +
            "--disable-backgrounding-occluded-windows " +
            "--disable-renderer-backgrounding " +
            "--disable-features=CalculateNativeWinOcclusion,IntensiveWakeUpThrottling";

        private readonly string _extDir;
        private ComboBox _browserCombo;
        private Button _browseBtn;
        private CheckBox _restartCheck;
        private CheckBox _loadExtCheck;
        private Button _launchBtn;
        private Button _shortcutBtn;
        private Button _openExtBtn;
        private Label _statusLabel;

        public MainForm()
        {
            _extDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "AlwaysActiveTab",
                "extension"
            );

            InitUi();
            ExtractExtension();
            DetectBrowsers();
        }

        private void InitUi()
        {
            Text = "Always Active Browser by Seamonia (v1.2)";
            ClientSize = new Size(460, 380);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(15, 23, 42);
            ForeColor = Color.FromArgb(248, 250, 252);
            Font = new Font("Segoe UI", 9.5f);

            try
            {
                Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            }
            catch { }

            var title = new Label
            {
                Text = "Always Active Browser · Seamonia",
                Font = new Font("Segoe UI", 13.5f, FontStyle.Bold),
                ForeColor = Color.White,
                Location = new Point(20, 16),
                AutoSize = true
            };

            var subtitle = new Label
            {
                Text = "Запуск Chromium-браузера без троттлинга фоновых вкладок + расширение (скорость видео, скачивание .mp4/HLS)",
                ForeColor = Color.FromArgb(148, 163, 184),
                Location = new Point(20, 46),
                Size = new Size(420, 36)
            };

            var browserLabel = new Label
            {
                Text = "Выберите браузер:",
                ForeColor = Color.FromArgb(226, 232, 240),
                Location = new Point(20, 92),
                AutoSize = true
            };

            _browserCombo = new ComboBox
            {
                Location = new Point(20, 114),
                Size = new Size(330, 28),
                DropDownStyle = ComboBoxStyle.DropDownList,
                BackColor = Color.FromArgb(30, 41, 59),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat
            };

            _browseBtn = new Button
            {
                Text = "Обзор...",
                Location = new Point(358, 113),
                Size = new Size(82, 27),
                BackColor = Color.FromArgb(51, 65, 85),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Cursor = Cursors.Hand
            };
            _browseBtn.FlatAppearance.BorderSize = 0;
            _browseBtn.Click += OnBrowseBrowser;

            _restartCheck = new CheckBox
            {
                Text = "Перезапустить браузер, если он уже открыт (чтобы флаги применились)",
                Checked = true,
                ForeColor = Color.FromArgb(203, 213, 225),
                Location = new Point(20, 152),
                Size = new Size(425, 24)
            };

            _loadExtCheck = new CheckBox
            {
                Text = "Подключить расширение автоматически (--load-extension)",
                Checked = true,
                ForeColor = Color.FromArgb(203, 213, 225),
                Location = new Point(20, 178),
                Size = new Size(425, 24)
            };

            _launchBtn = new Button
            {
                Text = "Запустить браузер с флагами",
                Location = new Point(20, 214),
                Size = new Size(420, 40),
                BackColor = Color.FromArgb(22, 163, 74),
                ForeColor = Color.White,
                Font = new Font("Segoe UI", 10.5f, FontStyle.Bold),
                FlatStyle = FlatStyle.Flat,
                Cursor = Cursors.Hand
            };
            _launchBtn.FlatAppearance.BorderSize = 0;
            _launchBtn.Click += OnLaunchClick;

            _shortcutBtn = new Button
            {
                Text = "Ярлык на рабочий стол",
                Location = new Point(20, 264),
                Size = new Size(205, 34),
                BackColor = Color.FromArgb(37, 99, 235),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Cursor = Cursors.Hand
            };
            _shortcutBtn.FlatAppearance.BorderSize = 0;
            _shortcutBtn.Click += OnCreateShortcut;

            _openExtBtn = new Button
            {
                Text = "Папка расширения",
                Location = new Point(235, 264),
                Size = new Size(205, 34),
                BackColor = Color.FromArgb(51, 65, 85),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Cursor = Cursors.Hand
            };
            _openExtBtn.FlatAppearance.BorderSize = 0;
            _openExtBtn.Click += OnOpenExtFolder;

            _statusLabel = new Label
            {
                Text = "Готово к запуску.",
                ForeColor = Color.FromArgb(148, 163, 184),
                Location = new Point(20, 308),
                Size = new Size(420, 38)
            };

            var footerLabel = new LinkLabel
            {
                Text = "© 2026 Seamonia · Хотите отблагодарить? Связаться с разработчиком",
                ForeColor = Color.FromArgb(148, 163, 184),
                LinkColor = Color.FromArgb(96, 165, 250),
                ActiveLinkColor = Color.FromArgb(147, 197, 253),
                VisitedLinkColor = Color.FromArgb(96, 165, 250),
                Font = new Font("Segoe UI", 8.2f),
                Location = new Point(16, 352),
                Size = new Size(428, 22),
                TextAlign = ContentAlignment.MiddleCenter
            };
            int linkStart = footerLabel.Text.IndexOf("Связаться");
            if (linkStart >= 0)
            {
                footerLabel.Links.Add(linkStart, footerLabel.Text.Length - linkStart, "https://github.com/SeamoniaTools");
            }
            footerLabel.LinkClicked += (s, args) =>
            {
                try { Process.Start("https://github.com/SeamoniaTools"); } catch { }
            };

            Controls.AddRange(new Control[]
            {
                title, subtitle, browserLabel, _browserCombo, _browseBtn,
                _restartCheck, _loadExtCheck, _launchBtn, _shortcutBtn,
                _openExtBtn, _statusLabel, footerLabel
            });
        }

        private void ExtractExtension()
        {
            try
            {
                string iconsDir = Path.Combine(_extDir, "icons");
                Directory.CreateDirectory(iconsDir);

                var map = new Dictionary<string, string>
                {
                    { "ext_manifest.json", Path.Combine(_extDir, "manifest.json") },
                    { "ext_background.js", Path.Combine(_extDir, "background.js") },
                    { "ext_content-main.js", Path.Combine(_extDir, "content-main.js") },
                    { "ext_popup.html", Path.Combine(_extDir, "popup.html") },
                    { "ext_popup.js", Path.Combine(_extDir, "popup.js") },
                    { "ext_license.txt", Path.Combine(_extDir, "LICENSE.txt") },
                    { "ext_icon16.png", Path.Combine(iconsDir, "icon16.png") },
                    { "ext_icon48.png", Path.Combine(iconsDir, "icon48.png") },
                    { "ext_icon128.png", Path.Combine(iconsDir, "icon128.png") }
                };

                var asm = Assembly.GetExecutingAssembly();
                foreach (var kv in map)
                {
                    using (Stream s = asm.GetManifestResourceStream(kv.Key))
                    {
                        if (s == null) continue;
                        using (var fs = new FileStream(kv.Value, FileMode.Create, FileAccess.Write))
                        {
                            s.CopyTo(fs);
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                SetStatus("Ошибка распаковки расширения: " + ex.Message, true);
            }
        }

        private void DetectBrowsers()
        {
            string pf = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
            string pf86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);

            var candidates = new List<Tuple<string, string, string[]>>
            {
                Tuple.Create("Microsoft Edge", "msedge", new[]
                {
                    Path.Combine(pf86, @"Microsoft\Edge\Application\msedge.exe"),
                    Path.Combine(pf, @"Microsoft\Edge\Application\msedge.exe"),
                    Path.Combine(local, @"Microsoft\Edge\Application\msedge.exe")
                }),
                Tuple.Create("Google Chrome", "chrome", new[]
                {
                    Path.Combine(pf, @"Google\Chrome\Application\chrome.exe"),
                    Path.Combine(pf86, @"Google\Chrome\Application\chrome.exe"),
                    Path.Combine(local, @"Google\Chrome\Application\chrome.exe")
                }),
                Tuple.Create("Яндекс.Браузер", "browser", new[]
                {
                    Path.Combine(local, @"Yandex\YandexBrowser\Application\browser.exe"),
                    Path.Combine(pf86, @"Yandex\YandexBrowser\Application\browser.exe"),
                    Path.Combine(pf, @"Yandex\YandexBrowser\Application\browser.exe")
                }),
                Tuple.Create("Brave", "brave", new[]
                {
                    Path.Combine(pf, @"BraveSoftware\Brave-Browser\Application\brave.exe"),
                    Path.Combine(pf86, @"BraveSoftware\Brave-Browser\Application\brave.exe"),
                    Path.Combine(local, @"BraveSoftware\Brave-Browser\Application\brave.exe")
                }),
                Tuple.Create("Vivaldi", "vivaldi", new[]
                {
                    Path.Combine(local, @"Vivaldi\Application\vivaldi.exe"),
                    Path.Combine(pf, @"Vivaldi\Application\vivaldi.exe")
                }),
                Tuple.Create("Opera", "opera", new[]
                {
                    Path.Combine(local, @"Programs\Opera\opera.exe"),
                    Path.Combine(pf, @"Opera\opera.exe")
                })
            };

            _browserCombo.Items.Clear();
            foreach (var c in candidates)
            {
                foreach (string path in c.Item3)
                {
                    if (!string.IsNullOrEmpty(path) && File.Exists(path))
                    {
                        _browserCombo.Items.Add(new BrowserEntry
                        {
                            Name = c.Item1,
                            ProcessName = c.Item2,
                            ExePath = path
                        });
                        break;
                    }
                }
            }

            if (_browserCombo.Items.Count > 0)
            {
                _browserCombo.SelectedIndex = 0;
                SetStatus("Найдено браузеров: " + _browserCombo.Items.Count + ". Расширение готово.", false);
            }
            else
            {
                SetStatus("Chromium-браузеры не найдены автоматически. Нажмите «Обзор...».", true);
            }
        }

        private void OnBrowseBrowser(object sender, EventArgs e)
        {
            using (var dlg = new OpenFileDialog())
            {
                dlg.Title = "Выберите исполняемый файл Chromium-браузера (.exe)";
                dlg.Filter = "Программы (*.exe)|*.exe";
                if (dlg.ShowDialog() == DialogResult.OK)
                {
                    string proc = Path.GetFileNameWithoutExtension(dlg.FileName);
                    var entry = new BrowserEntry
                    {
                        Name = proc + " (выбран вручную)",
                        ExePath = dlg.FileName,
                        ProcessName = proc
                    };
                    _browserCombo.Items.Add(entry);
                    _browserCombo.SelectedItem = entry;
                    SetStatus("Выбран браузер: " + dlg.FileName, false);
                }
            }
        }

        private string BuildArguments(bool includeRestore)
        {
            string args = BaseFlags;
            if (_loadExtCheck.Checked)
            {
                args += " --load-extension=\"" + _extDir + "\"";
            }
            if (includeRestore)
            {
                args += " --restore-last-session";
            }
            return args;
        }

        private void OnLaunchClick(object sender, EventArgs e)
        {
            var browser = _browserCombo.SelectedItem as BrowserEntry;
            if (browser == null || !File.Exists(browser.ExePath))
            {
                SetStatus("Сначала выберите установленный браузер.", true);
                return;
            }

            _launchBtn.Enabled = false;
            try
            {
                ExtractExtension();
                bool wasRunning = false;

                if (_restartCheck.Checked)
                {
                    var procs = Process.GetProcessesByName(browser.ProcessName);
                    if (procs.Length > 0)
                    {
                        wasRunning = true;
                        SetStatus("Закрываем фоновые процессы " + browser.Name + "...", false);
                        Application.DoEvents();

                        foreach (var p in procs)
                        {
                            try { p.CloseMainWindow(); } catch { }
                        }
                        Thread.Sleep(1500);

                        foreach (var p in Process.GetProcessesByName(browser.ProcessName))
                        {
                            try { p.Kill(); } catch { }
                        }
                        Thread.Sleep(800);
                    }
                }

                string args = BuildArguments(wasRunning);
                var psi = new ProcessStartInfo
                {
                    FileName = browser.ExePath,
                    Arguments = args,
                    WorkingDirectory = Path.GetDirectoryName(browser.ExePath),
                    UseShellExecute = true
                };
                Process.Start(psi);

                SetStatus(
                    browser.Name + " запущен с флагами! Если расширение не появилось (Chrome 137+), нажмите «Папка расширения» и добавьте её вручную.",
                    false
                );
            }
            catch (Exception ex)
            {
                SetStatus("Ошибка запуска: " + ex.Message, true);
            }
            finally
            {
                _launchBtn.Enabled = true;
            }
        }

        private void OnCreateShortcut(object sender, EventArgs e)
        {
            var browser = _browserCombo.SelectedItem as BrowserEntry;
            if (browser == null || !File.Exists(browser.ExePath))
            {
                SetStatus("Сначала выберите браузер.", true);
                return;
            }

            try
            {
                ExtractExtension();
                string desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                string safeName = browser.Name.Replace(":", "").Replace("/", "").Replace("\\", "");
                string lnkPath = Path.Combine(desktop, safeName + " (Always Active).lnk");

                Type shellType = Type.GetTypeFromProgID("WScript.Shell");
                dynamic shell = Activator.CreateInstance(shellType);
                dynamic shortcut = shell.CreateShortcut(lnkPath);
                shortcut.TargetPath = browser.ExePath;
                shortcut.Arguments = BuildArguments(false);
                shortcut.WorkingDirectory = Path.GetDirectoryName(browser.ExePath);
                shortcut.Description = "Always Active Browser (" + browser.Name + ")";
                shortcut.Save();

                SetStatus("Ярлык создан на рабочем столе: " + Path.GetFileName(lnkPath), false);
            }
            catch (Exception ex)
            {
                SetStatus("Не удалось создать ярлык: " + ex.Message, true);
            }
        }

        private void OnOpenExtFolder(object sender, EventArgs e)
        {
            try
            {
                ExtractExtension();
                Clipboard.SetText(_extDir);
                Process.Start("explorer.exe", _extDir);
                SetStatus("Папка открыта, путь скопирован в буфер обмена.", false);
            }
            catch (Exception ex)
            {
                SetStatus("Ошибка: " + ex.Message, true);
            }
        }

        private void SetStatus(string text, bool isError)
        {
            _statusLabel.Text = text;
            _statusLabel.ForeColor = isError
                ? Color.FromArgb(248, 113, 113)
                : Color.FromArgb(74, 222, 128);
        }

        [STAThread]
        public static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainForm());
        }
    }
}
