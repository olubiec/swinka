using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Threading.Tasks;
using Newtonsoft.Json.Linq;
using Cuy.Core;

namespace Cuy.Features
{
    public class SettingsFeature : HomeFeatureBase
    {
        public override string Id => "settings";

        private static bool _updateAvailable = false;
        private static string _updateVersion = "1.0.0";
        private static string _updateStatus = "idle";
        private static string _updateNotes = "";
        private static string _updateDownloadUrl = "";
        private static int _updateProgress = 0;
        private static bool _updateDownloading = false;
        private static bool _updatePopupDismissed = false;
        private static System.Threading.Timer _bgUpdateTimer;

        public static bool IsUpdateAvailable => _updateAvailable;
        public static string AvailableVersion => _updateVersion;

        public static void StartBackgroundCheck()
        {
            if (_bgUpdateTimer != null) return;
            _bgUpdateTimer = new System.Threading.Timer(async _ =>
            {
                await RunUpdateCheckAsync(clearCache: false, notifyToastIfAvailable: true);
                // Right after the computer starts there is often no network yet: try again soon, not in four hours.
                if (_updateStatus == "error") _bgUpdateTimer.Change(TimeSpan.FromMinutes(5), TimeSpan.FromHours(4));
            }, null, TimeSpan.FromSeconds(15), TimeSpan.FromHours(4));
        }

        private static async Task RunUpdateCheckAsync(bool clearCache, bool notifyToastIfAvailable, bool isManual = false)
        {
            try
            {
                System.Net.ServicePointManager.SecurityProtocol |= System.Net.SecurityProtocolType.Tls12;
                if (clearCache)
                {
                    Cuy.Core.Platform.UpdateChecker.ClearCache();
                }

                var info = await Cuy.Core.Platform.UpdateChecker
                    .CheckForUpdateAsync(CurrentVersion, "olubiec/swinka")
                    .ConfigureAwait(false);

                if (info != null)
                {
                    _updateAvailable = info.IsNewer;
                    _updateVersion = string.IsNullOrEmpty(info.Version) ? CurrentVersion : info.Version;
                    _updateDownloadUrl = info.DownloadUrl ?? "";
                    _updateNotes = info.ReleaseNotes ?? "";
                    _updateStatus = info.IsNewer ? "available" : "up_to_date";
                    if (info.IsNewer && notifyToastIfAvailable)
                    {
                        _updatePopupDismissed = false;
                    }
                    HomeWindow.NotifyStateChanged();
                    if (info.IsNewer)
                    {
                        if (isManual)
                        {
                            HomeWindow.PostToPage(new { type = "toast", text = $"New version {_updateVersion} is available!" });
                        }
                        if (notifyToastIfAvailable)
                        {
                            HomeWindow.PostToPage(new
                            {
                                type = "update_available",
                                version = _updateVersion,
                                notes = _updateNotes
                            });
#if !DEBUG
                            // Once per version by itself. If installing fails, Cuy must not restart over and over;
                            // the Update button still works.
                            if (!string.IsNullOrEmpty(_updateDownloadUrl) && !_updateDownloading
                                && Cuy.Core.Platform.UpdateChecker.ClaimAutoUpdate(_updateVersion, AttemptFile))
                            {
                                BrainController.Log($"[Settings] Auto-updating to {_updateVersion}...");
                                StartAutoOrManualUpdate();
                            }
#endif
                        }
                    }
                    else if (isManual)
                    {
                        HomeWindow.PostToPage(new { type = "toast", text = $"You are on the latest version ({CurrentVersion})." });
                    }
                    return;
                }

                _updateAvailable = false;
                _updateStatus = "error";
                if (isManual)
                {
                    HomeWindow.PostToPage(new { type = "toast", text = "Could not check for updates right now." });
                }
            }
            catch (Exception ex)
            {
                BrainController.Log("[Settings] Check update error: " + ex.Message);
                _updateAvailable = false;
                _updateStatus = "error";
                if (isManual)
                {
                    HomeWindow.PostToPage(new { type = "toast", text = "Could not check for updates right now." });
                }
            }
            finally
            {
                HomeWindow.NotifyStateChanged();
            }
        }

        private static void StartAutoOrManualUpdate()
        {
            if (_updateDownloading) return;
            _updateDownloading = true;
            _updateProgress = 0;
            _updateStatus = "downloading";
            HomeWindow.NotifyStateChanged();

            Task.Run(async () =>
            {
                try
                {
                    System.Net.ServicePointManager.SecurityProtocol |= System.Net.SecurityProtocolType.Tls12;
                    if (string.IsNullOrEmpty(_updateDownloadUrl))
                    {
                        var info = await Cuy.Core.Platform.UpdateChecker
                            .CheckForUpdateAsync(CurrentVersion, "olubiec/swinka")
                            .ConfigureAwait(false);
                        if (info != null && !string.IsNullOrEmpty(info.DownloadUrl))
                        {
                            _updateDownloadUrl = info.DownloadUrl;
                        }
                    }

                    if (string.IsNullOrEmpty(_updateDownloadUrl))
                    {
                        _updateDownloading = false;
                        _updateStatus = "available";
                        HomeWindow.NotifyStateChanged();
                        HomeWindow.PostToPage(new { type = "toast", text = "No update package found in release." });
                        return;
                    }

                    var progress = new Progress<int>(pct =>
                    {
                        if (pct != _updateProgress)
                        {
                            _updateProgress = pct;
                            HomeWindow.NotifyStateChanged();
                        }
                    });

                    string zipPath = await Cuy.Platform.UpdateApplier
                        .DownloadUpdateAsync(_updateDownloadUrl, progress)
                        .ConfigureAwait(false);

                    _updateStatus = "applying";
                    HomeWindow.NotifyStateChanged();

                    // On the UI thread, so that the game is saved and the windows close the normal way.
                    Program.RunOnUiThread(() =>
                    {
                        if (Cuy.Platform.UpdateApplier.ApplyAndRestart(zipPath, AppDomain.CurrentDomain.BaseDirectory)) return;
                        _updateDownloading = false;
                        _updateStatus = "available";
                        HomeWindow.NotifyStateChanged();
                        HomeWindow.PostToPage(new { type = "toast", text = "Could not launch updater script." });
                    });
                }
                catch (Exception ex)
                {
                    BrainController.Log("[Settings] Apply update error: " + ex.Message);
                    _updateDownloading = false;
                    _updateStatus = "available";
                    HomeWindow.NotifyStateChanged();
                    HomeWindow.PostToPage(new { type = "toast", text = "Update failed: " + ex.Message });
                }
            });
        }

        private static string AttemptFile => System.IO.Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Cuy", "update-attempt.txt");

        private static string CurrentVersion =>
            System.Reflection.Assembly.GetExecutingAssembly().GetName().Version.ToString(3);

        public override void AddState(IDictionary<string, object> state, BrainController brain)
        {
            var settings = new Dictionary<string, object>();

            settings["petSize"] = Program.MyData.GetScale() == 1 ? "small" : "big";
            settings["sounds"] = SoundManager.Instance == null || SoundManager.Instance.SoundsEnabled;
            settings["autostart"] = AutoStart.IsEnabled;
            settings["notifyHarvest"] = brain == null || brain.NotifyHarvest;

            if (SoundManager.Instance != null)
            {
                settings["volume"] = (int)(SoundManager.Instance.Volume * 100);

                var qh = SoundManager.Instance.QuietHours;
                var qhObj = new Dictionary<string, object>();
                qhObj["enabled"] = qh.Enabled;
                qhObj["start"] = qh.Start.ToString(@"hh\:mm");
                qhObj["end"] = qh.End.ToString(@"hh\:mm");
                settings["quietHours"] = qhObj;

                settings["muteFullscreen"] = SoundManager.Instance.MuteOnFullScreen;
                settings["soundSuppressed"] = SoundManager.Instance.IsSoundSuppressed(out _);
            }

            var screens = System.Windows.Forms.Screen.AllScreens;
            var monitorList = new List<object>();
            for (int i = 0; i < screens.Length; i++)
            {
                var sc = screens[i];
                monitorList.Add(new
                {
                    index = i,
                    name = sc.DeviceName,
                    width = sc.Bounds.Width,
                    height = sc.Bounds.Height,
                    primary = sc.Primary
                });
            }
            settings["monitors"] = monitorList;
            settings["monitor"] = Program.MyData.GetMonitor();

            state["settings"] = settings;

            var update = new Dictionary<string, object>
            {
                { "available", _updateAvailable },
                { "version", _updateVersion },
                { "currentVersion", CurrentVersion },
                { "status", _updateStatus },
                { "notes", _updateNotes },
                { "downloadUrl", _updateDownloadUrl },
                { "progress", _updateProgress },
                { "downloading", _updateDownloading },
                { "popupDismissed", _updatePopupDismissed }
            };
            state["update"] = update;
        }

        public override bool HandleMessage(string type, JObject message, BrainController brain)
        {
            if (type == "settings_pet_size")
            {
                string size = message["size"]?.ToString();
                if (size != null)
                {
                    SetPetSize(size == "small" ? 1 : 2);
                }
                return true;
            }
            if (type == "settings_sounds")
            {
                bool? on = message["on"]?.ToObject<bool>();
                if (on.HasValue && SoundManager.Instance != null)
                {
                    SoundManager.Instance.SoundsEnabled = on.Value;
                }
                return true;
            }
            if (type == "settings_autostart")
            {
                bool? on = message["on"]?.ToObject<bool>();
                if (on.HasValue)
                {
                    if (on.Value)
                    {
                        AutoStart.Enable();
                    }
                    else
                    {
                        AutoStart.Disable();
                    }
                }
                return true;
            }
            if (type == "settings_volume")
            {
                int? value = message["value"]?.ToObject<int>();
                if (value.HasValue && value.Value >= 0 && value.Value <= 100 && SoundManager.Instance != null)
                {
                    SoundManager.Instance.Volume = value.Value / 100f;
                }
                return true;
            }
            if (type == "settings_quiet_hours")
            {
                bool? enabled = message["enabled"]?.ToObject<bool>();
                string startRaw = message["start"]?.ToString();
                string endRaw = message["end"]?.ToString();

                if (enabled.HasValue && startRaw != null && endRaw != null && SoundManager.Instance != null)
                {
                    if (Cuy.Core.Care.CareInput.TryTime(startRaw, out string startStr) && Cuy.Core.Care.CareInput.TryTime(endRaw, out string endStr))
                    {
                        if (TimeSpan.TryParse(startStr, out TimeSpan start) && TimeSpan.TryParse(endStr, out TimeSpan end))
                        {
                            SoundManager.Instance.SetQuietHours(enabled.Value, start, end);
                        }
                        else
                        {
                            BrainController.Log(string.Format("[Settings] ignored quiet_hours (invalid timespan): {0} - {1}", startRaw, endRaw));
                        }
                    }
                    else
                    {
                        BrainController.Log(string.Format("[Settings] ignored quiet_hours (invalid time format): {0} - {1}", startRaw, endRaw));
                    }
                }
                return true;
            }
            if (type == "settings_notify_harvest")
            {
                bool? on = message["on"]?.ToObject<bool>();
                if (on.HasValue && brain != null)
                {
                    brain.NotifyHarvest = on.Value;
                }
                return true;
            }
            if (type == "settings_mute_fullscreen")
            {
                bool? on = message["on"]?.ToObject<bool>();
                if (on.HasValue && SoundManager.Instance != null)
                {
                    SoundManager.Instance.MuteOnFullScreen = on.Value;
                }
                return true;
            }
            if (type == "dismiss_update_popup")
            {
                _updatePopupDismissed = true;
                HomeWindow.NotifyStateChanged();
                return true;
            }
            if (type == "check_update" || type == "settings_check_update")
            {
                if (message != null && (message["mock"]?.ToObject<bool>() == true || message["force_available"]?.ToObject<bool>() == true))
                {
                    _updateAvailable = true;
                    _updateVersion = "1.1.0";
                    _updateNotes = "Performance improvements and bug fixes.";
                    _updateStatus = "available";
                    _updatePopupDismissed = false;
                    HomeWindow.NotifyStateChanged();
                    return true;
                }

                _updateStatus = "checking";
                HomeWindow.NotifyStateChanged();
                Task.Run(() => RunUpdateCheckAsync(clearCache: true, notifyToastIfAvailable: false, isManual: true));
                return true;
            }
            if (type == "apply_update" || type == "settings_apply_update")
            {
                StartAutoOrManualUpdate();
                return true;
            }

            if (type == "settings_reset_confirmed")
            {
                BrainController.Log("[Settings] Reset confirmed by user.");
                var saveSystem = brain?.Session?.SaveSystem ?? new Cuy.Core.Save.SaveSystem();
                saveSystem.RequestReset();
                HomeWindow.PostToPage(new { type = "toast", text = "Cuy closes now. Start it again to meet your new pig." });

                Task.Run(async () =>
                {
                    await Task.Delay(1500).ConfigureAwait(false);
                    try
                    {
                        BrainController.Instance?.Close();
                    }
                    catch (Exception ex) { BrainController.Log("[WARN] Settings.Reset close: " + ex.Message); }
                    Program.Mainthread?.KillPets(true);
                });

                return true;
            }

            return false;
        }

        public static void SetPetSize(int newScale)
        {
            if (newScale != Program.MyData.GetScale())
            {
                Program.MyData.SetScale(newScale);
                BrainController.Log(string.Format("[Settings] Pet size -> {0}", newScale == 1 ? "Small" : "Big"));
                Program.Mainthread?.ReloadSize();
            }
        }
    }
}
