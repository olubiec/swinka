using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Cuy.Core;

namespace Cuy
{
    /// <summary>
    /// Retro pixel art status bubble of the guinea pig styled after the bistro UI:
    /// - Wood header bar (--w1/#6f4328, --w2 highlight, --w0 border) with pig name, health pill, close button
    /// - Linen panel (--l2/#efdcb8) and cream needs card (--l3/#fbf0d9) with 6 need bars + percentages
    /// - Row 1: 4 primary icon+label buttons (Feed, Pet, Call, Bistro)
    /// - Row 2: 3 utility buttons (Clean with poop count, Trick, Sound toggle)
    /// - Optional Row 3: Update banner when a newer release is available
    /// - Follows the pig, hides after 4 s without the cursor or after a click elsewhere
    /// - Does not cover the pig, does not steal focus, not in Alt+Tab or on the taskbar
    /// </summary>
    public sealed class StatusBubble : Form
    {
        [DllImport("user32.dll")]
        private static extern short GetAsyncKeyState(int vKey);

        private const int VK_LBUTTON = 0x01;
        private const int VK_RBUTTON = 0x02;

        private const int WS_EX_NOACTIVATE = 0x08000000;
        private const int WS_EX_TOOLWINDOW = 0x00000080;
        private const int WS_EX_TOPMOST = 0x00000008;

        // Bistro palette (matching web/bistro/style.css)
        private static readonly Color ColTransparentKey = Color.FromArgb(255, 0, 255); // Magenta
        private static readonly Color ColWood0 = Color.FromArgb(71, 40, 28);           // --w0 (#47281c)
        private static readonly Color ColWood1 = Color.FromArgb(111, 67, 40);          // --w1 (#6f4328)
        private static readonly Color ColWood2 = Color.FromArgb(155, 98, 56);          // --w2 (#9b6238)
        private static readonly Color ColLinen0 = Color.FromArgb(183, 157, 120);       // --l0 (#b79d78)
        private static readonly Color ColLinen1 = Color.FromArgb(217, 192, 150);       // --l1 (#d9c096)
        private static readonly Color ColLinen2 = Color.FromArgb(239, 220, 184);       // --l2 (#efdcb8)
        private static readonly Color ColLinen3 = Color.FromArgb(251, 240, 217);       // --l3 (#fbf0d9)
        private static readonly Color ColGroove = Color.FromArgb(36, 24, 36);          // --plum (#241824)

        private static readonly Color ColMoss0 = Color.FromArgb(71, 95, 63);           // --moss0 (#475f3f)
        private static readonly Color ColMoss1 = Color.FromArgb(108, 128, 80);         // --moss (#6c8050)
        private static readonly Color ColMoss2 = Color.FromArgb(151, 165, 105);        // --moss2 (#97a569)
        private static readonly Color ColMossSoft = Color.FromArgb(227, 234, 180);     // #e3eab4
        private static readonly Color ColMossHigh = Color.FromArgb(195, 201, 138);     // #c3c98a

        private static readonly Color ColHay = Color.FromArgb(233, 200, 113);          // --hay (#e9c871)
        private static readonly Color ColHayShadow = Color.FromArgb(209, 165, 72);     // #d1a548
        private static readonly Color ColHayHigh = Color.FromArgb(246, 226, 160);      // #f6e2a0
        private static readonly Color ColHayDark = Color.FromArgb(169, 122, 47);       // --hay0 (#a97a2f)

        private static readonly Color ColBrick = Color.FromArgb(184, 96, 74);          // --brick (#b8604a)
        private static readonly Color ColBrickHigh = Color.FromArgb(217, 135, 107);    // #d9876b
        private static readonly Color ColBrickDark = Color.FromArgb(138, 63, 47);      // #8a3f2f

        private static readonly Color ColRose = Color.FromArgb(242, 181, 160);         // #f2b5a0
        private static readonly Color ColRoseShadow = Color.FromArgb(201, 137, 116);   // #c98974
        private static readonly Color ColRoseHigh = Color.FromArgb(249, 212, 198);     // #f9d4c6

        private static readonly Color ColDusk = Color.FromArgb(185, 201, 196);         // #b9c9c4
        private static readonly Color ColDuskShadow = Color.FromArgb(142, 163, 157);   // #8ea39d
        private static readonly Color ColDuskHigh = Color.FromArgb(216, 228, 224);     // #d8e4e0

        private static readonly Color ColMutedText = Color.FromArgb(124, 92, 67);      // #7c5c43

        private const int BubbleWidth = 232;
        private const int HeaderHeight = 28;
        private const int BaseBoxHeight = 186;
        private const int UpdateExtraHeight = 28;
        private const int TailHeight = 10;

        // Button IDs
        private const int BtnClose = 10;
        private const int BtnFeed = 0;
        private const int BtnPet = 1;
        private const int BtnCall = 2;
        private const int BtnHome = 3;
        private const int BtnClean = 4;
        private const int BtnTrick = 5;
        private const int BtnSound = 6;
        private const int BtnUpdate = 7;

        private readonly FormPet _petForm;
        private readonly Timer _updateTimer;
        private readonly ToolTip _toolTip;
        private readonly Random _rng = new Random();

        // Message mode (short status alerts above pig)
        private bool _isMessageMode = false;
        private string _currentMessageText = null;
        private bool _needsBubbleWasOpen = false;
        private readonly Timer _messageTimer;
        private readonly System.Collections.Generic.Queue<Tuple<string, int>> _messageQueue =
            new System.Collections.Generic.Queue<Tuple<string, int>>();

        // Time without the cursor (to auto-hide after 4 s)
        private TimeSpan _timeWithoutCursor = TimeSpan.Zero;
        private bool _wasMouseDownOutside = false;

        // Pixelify Sans fonts
        private static PrivateFontCollection _fontCollection;
        private static FontFamily _pixelFamily;
        private Font _fontName;
        private Font _fontLabel;
        private Font _fontPercent;
        private Font _fontSmall;

        // Layout rectangles (232 px wide)
        private readonly Rectangle _rcNeedsCard = new Rectangle(8, 34, 216, 64);
        private readonly Rectangle _rcBtnClose = new Rectangle(207, 5, 18, 18);

        // Row 1: 4 primary buttons (51x36, 4 px gap -> 8..224)
        private readonly Rectangle _rcBtnFeed = new Rectangle(8, 104, 51, 36);
        private readonly Rectangle _rcBtnPet = new Rectangle(63, 104, 51, 36);
        private readonly Rectangle _rcBtnCall = new Rectangle(118, 104, 51, 36);
        private readonly Rectangle _rcBtnHome = new Rectangle(173, 104, 51, 36);

        // Row 2: 3 utility buttons (69x28, 4.5 px gap -> 8..224)
        private readonly Rectangle _rcBtnClean = new Rectangle(8, 146, 69, 28);
        private readonly Rectangle _rcBtnTrick = new Rectangle(81, 146, 70, 28);
        private readonly Rectangle _rcBtnSound = new Rectangle(155, 146, 69, 28);

        // Optional Row 3: Update banner (only when IsUpdateAvailable)
        private readonly Rectangle _rcBtnUpdate = new Rectangle(8, 180, 216, 24);

        private int _hoveredButton = -1;
        private int _pressedButton = -1;
        private string _lastHoveredTip = null;
        private int _boxHeight = BaseBoxHeight;

        public StatusBubble(FormPet petForm)
        {
            _petForm = petForm ?? throw new ArgumentNullException(nameof(petForm));

            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            TopMost = true;
            DoubleBuffered = true;
            BackColor = ColTransparentKey;
            TransparencyKey = ColTransparentKey;
            Size = new Size(BubbleWidth, BaseBoxHeight + TailHeight);

            InitFonts();

            _messageTimer = new Timer();
            _messageTimer.Tick += OnMessageTimerTick;

            _toolTip = new ToolTip
            {
                InitialDelay = 200,
                ReshowDelay = 100,
                AutoPopDelay = 3000,
                ShowAlways = true
            };

            _updateTimer = new Timer
            {
                Interval = 30
            };
            _updateTimer.Tick += OnUpdateTimerTick;

            SyncHeight();
            UpdatePosition();
        }

        protected override bool ShowWithoutActivation => true;

        protected override CreateParams CreateParams
        {
            get
            {
                CreateParams cp = base.CreateParams;
                cp.ExStyle |= WS_EX_NOACTIVATE;
                cp.ExStyle |= WS_EX_TOOLWINDOW;
                cp.ExStyle |= WS_EX_TOPMOST;
                return cp;
            }
        }

        private static bool HasUpdate => Cuy.Features.SettingsFeature.IsUpdateAvailable;

        private void SyncHeight()
        {
            int desiredBox = (!_isMessageMode && HasUpdate) ? (BaseBoxHeight + UpdateExtraHeight) : BaseBoxHeight;
            int desiredTotal = desiredBox + TailHeight;
            if (_boxHeight != desiredBox || this.Height != desiredTotal || this.Width != BubbleWidth)
            {
                _boxHeight = desiredBox;
                this.Size = new Size(BubbleWidth, desiredTotal);
            }
        }

        private static void EnsurePixelFontLoaded()
        {
            if (_pixelFamily != null) return;
            try
            {
                _fontCollection = new PrivateFontCollection();
                string[] relativeFolders = { Path.Combine("assets", "fonts") };
                string[] fontFiles = { "PixelifySans-Regular.ttf", "PixelifySans-Bold.ttf" };

                var roots = new System.Collections.Generic.List<string>();
                string dir = AppDomain.CurrentDomain.BaseDirectory;
                for (int i = 0; i < 5 && !string.IsNullOrEmpty(dir); i++)
                {
                    roots.Add(dir);
                    dir = Directory.GetParent(dir)?.FullName;
                }
                string cwd = Directory.GetCurrentDirectory();
                if (!string.IsNullOrEmpty(cwd) && !roots.Contains(cwd))
                {
                    roots.Add(cwd);
                }

                foreach (string root in roots)
                {
                    foreach (string rel in relativeFolders)
                    {
                        string folder = Path.Combine(root, rel);
                        if (!Directory.Exists(folder)) continue;

                        bool addedAny = false;
                        foreach (string file in fontFiles)
                        {
                            string p = Path.Combine(folder, file);
                            if (File.Exists(p))
                            {
                                _fontCollection.AddFontFile(Path.GetFullPath(p));
                                addedAny = true;
                            }
                        }

                        if (addedAny && _fontCollection.Families.Length > 0)
                        {
                            _pixelFamily = _fontCollection.Families[0];
                            return;
                        }
                    }
                }
            }
            catch (Exception ex) { BrainController.Log("[WARN] StatusBubble.EnsurePixelFontLoaded: " + ex.Message); }

            if (_pixelFamily == null)
            {
                _pixelFamily = FontFamily.GenericSansSerif;
            }
        }

        internal static Font CreatePixelFont(float sizePx, FontStyle style = FontStyle.Regular)
        {
            EnsurePixelFontLoaded();
            try
            {
                if (_pixelFamily.IsStyleAvailable(style))
                {
                    return new Font(_pixelFamily, sizePx, style, GraphicsUnit.Pixel);
                }
                if (_pixelFamily.IsStyleAvailable(FontStyle.Regular))
                {
                    return new Font(_pixelFamily, sizePx, FontStyle.Regular, GraphicsUnit.Pixel);
                }
            }
            catch
            {
                // Fall through to system fallback
            }
            return new Font(FontFamily.GenericSansSerif, sizePx, style, GraphicsUnit.Pixel);
        }

        private void InitFonts()
        {
            EnsurePixelFontLoaded();
            _fontName = CreatePixelFont(13f, FontStyle.Bold);
            _fontLabel = CreatePixelFont(10f, FontStyle.Bold);
            _fontPercent = CreatePixelFont(10f, FontStyle.Bold);
            _fontSmall = CreatePixelFont(9f, FontStyle.Bold);
        }

        private static int GetPoopCount()
        {
            var pet = BrainController.Instance?.Pet;
            if (pet == null) return 0;
            return Math.Max(pet.State.PoopCount, pet.State.Poops != null ? pet.State.Poops.Count : 0);
        }

        private static bool HasUnlockedTrick()
        {
            var pet = BrainController.Instance?.Pet;
            if (pet == null) return false;
            return pet.GetTricks().Any(t => t.Unlocked);
        }

        private static bool IsSoundEnabled()
        {
            return SoundManager.Instance == null || SoundManager.Instance.SoundsEnabled;
        }

        public void ShowMessage(string text, int durationMs = 3000)
        {
            if (_petForm == null || _petForm.IsDisposed || !_petForm.Visible || _petForm.IsInHome)
            {
                return;
            }
            if (durationMs <= 0) durationMs = 3000;
            if (_isMessageMode)
            {
                if (_messageQueue.Count >= 3)
                {
                    _messageQueue.Dequeue();
                }
                _messageQueue.Enqueue(Tuple.Create(text, durationMs));
                return;
            }

            _needsBubbleWasOpen = Visible && !_isMessageMode;
            _isMessageMode = true;
            _currentMessageText = text ?? string.Empty;

            _messageTimer.Stop();
            _messageTimer.Interval = durationMs;
            _messageTimer.Start();

            _timeWithoutCursor = TimeSpan.Zero;
            _wasMouseDownOutside = false;
            SyncHeight();
            UpdatePosition();
            if (!Visible) Show();
            BringToFront();
            _updateTimer.Start();
            Invalidate();
        }

        private void OnMessageTimerTick(object sender, EventArgs e)
        {
            _messageTimer.Stop();
            if (_petForm == null || _petForm.IsDisposed || !_petForm.Visible || _petForm.IsInHome)
            {
                Cancel();
                return;
            }
            if (_messageQueue.Count > 0)
            {
                var next = _messageQueue.Dequeue();
                _isMessageMode = false;
                ShowMessage(next.Item1, next.Item2);
            }
            else
            {
                _isMessageMode = false;
                _currentMessageText = null;
                if (_needsBubbleWasOpen)
                {
                    _needsBubbleWasOpen = false;
                    ShowBubble();
                }
                else
                {
                    HideBubble();
                }
            }
        }

        public void ShowBubble()
        {
            if (_petForm == null || _petForm.IsDisposed || !_petForm.Visible || _petForm.IsInHome)
            {
                return;
            }
            _timeWithoutCursor = TimeSpan.Zero;
            _wasMouseDownOutside = false;
            SyncHeight();
            UpdatePosition();
            if (!Visible) Show();
            BringToFront();
            _updateTimer.Start();
            Invalidate();
        }

        public void HideBubble()
        {
            _updateTimer.Stop();
            _toolTip.Hide(this);
            Hide();
        }

        public void Cancel()
        {
            _messageTimer.Stop();
            _messageQueue.Clear();
            _isMessageMode = false;
            _currentMessageText = null;
            _needsBubbleWasOpen = false;
            HideBubble();
        }

        public void ToggleBubble()
        {
            if (Visible) HideBubble();
            else ShowBubble();
        }

        private void OnUpdateTimerTick(object sender, EventArgs e)
        {
            if (!Visible)
            {
                _updateTimer.Stop();
                return;
            }

            if (_petForm == null || _petForm.IsDisposed || !_petForm.Visible || _petForm.IsInHome)
            {
                Cancel();
                return;
            }

            SyncHeight();
            UpdatePosition();

            Point mousePos = Cursor.Position;
            bool overBubble = this.Bounds.Contains(mousePos);
            bool overPet = _petForm.Bounds.Contains(mousePos);

            if (overBubble || overPet)
            {
                _timeWithoutCursor = TimeSpan.Zero;
            }
            else
            {
                _timeWithoutCursor += TimeSpan.FromMilliseconds(_updateTimer.Interval);
                if (_timeWithoutCursor >= TimeSpan.FromSeconds(4.0))
                {
                    HideBubble();
                    return;
                }
            }

            bool isLDown = (GetAsyncKeyState(VK_LBUTTON) & 0x8000) != 0;
            bool isRDown = (GetAsyncKeyState(VK_RBUTTON) & 0x8000) != 0;

            if (isLDown || isRDown)
            {
                if (!overBubble && !overPet)
                {
                    if (!_wasMouseDownOutside)
                    {
                        HideBubble();
                        return;
                    }
                }
                _wasMouseDownOutside = true;
            }
            else
            {
                _wasMouseDownOutside = false;
            }

            Invalidate();
        }

        private void UpdatePosition()
        {
            if (_petForm == null || _petForm.IsDisposed || !_petForm.Visible || _petForm.IsInHome) return;

            Rectangle workingArea = Screen.FromControl(_petForm).WorkingArea;

            int pigCenterX = _petForm.Left + (_petForm.Width / 2);
            int targetX = pigCenterX - (this.Width / 2);
            int targetY = _petForm.Top - this.Height + 4;

            if (targetY < workingArea.Top)
            {
                targetY = _petForm.Bottom - 2;
            }

            targetX = Math.Max(workingArea.Left + 2, Math.Min(workingArea.Right - this.Width - 2, targetX));

            Point newLocation = new Point(targetX, targetY);
            if (this.Location != newLocation)
            {
                this.Location = newLocation;
            }
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.InterpolationMode = InterpolationMode.NearestNeighbor;
            g.PixelOffsetMode = PixelOffsetMode.Half;
            g.SmoothingMode = SmoothingMode.None;
            g.TextRenderingHint = TextRenderingHint.SingleBitPerPixelGridFit;

            DrawBubbleFrame(g);
            DrawHeader(g);

            if (_isMessageMode)
            {
                DrawMessage(g);
                return;
            }

            DrawNeedsCard(g);
            DrawButtons(g);

            if (HasUpdate)
            {
                DrawUpdateBanner(g);
            }
        }

        private void DrawBubbleFrame(Graphics g)
        {
            int w = BubbleWidth;
            int boxH = _boxHeight;

            int pigCenterX = _petForm != null && !_petForm.IsDisposed
                ? _petForm.Left + (_petForm.Width / 2)
                : this.Left + (w / 2);
            int localPigCenter = pigCenterX - this.Left;
            int tailX = Math.Max(22, Math.Min(w - 40, localPigCenter - 9));

            // 1. Linen body (--l2)
            using (SolidBrush bodyBrush = new SolidBrush(ColLinen2))
            {
                g.FillRectangle(bodyBrush, 2, 2, w - 4, boxH - 4);
                g.FillRectangle(bodyBrush, 1, 4, 1, boxH - 8);
                g.FillRectangle(bodyBrush, w - 2, 4, 1, boxH - 8);
                g.FillRectangle(bodyBrush, 4, 1, w - 8, 1);
                g.FillRectangle(bodyBrush, 4, boxH - 2, w - 8, 1);

                Point[] tailPoints =
                {
                    new Point(tailX, boxH - 2),
                    new Point(tailX + 18, boxH - 2),
                    new Point(tailX + 9, boxH + TailHeight - 1)
                };
                g.FillPolygon(bodyBrush, tailPoints);
            }

            // 2. Wood header bar (--w1 with --w2 top bevel)
            using (SolidBrush headerBrush = new SolidBrush(ColWood1))
            {
                g.FillRectangle(headerBrush, 2, 2, w - 4, HeaderHeight - 2);
            }
            using (SolidBrush bevelBrush = new SolidBrush(ColWood2))
            {
                g.FillRectangle(bevelBrush, 3, 2, w - 6, 2);
            }
            using (Pen sepPen = new Pen(ColWood0, 2f))
            {
                g.DrawLine(sepPen, 2, HeaderHeight, w - 2, HeaderHeight);
            }

            // 3. Bottom inner bevel on linen body (--l1)
            using (Pen innerLow = new Pen(ColLinen1, 2f))
            {
                g.DrawLine(innerLow, 2, boxH - 3, tailX, boxH - 3);
                g.DrawLine(innerLow, tailX + 18, boxH - 3, w - 2, boxH - 3);
            }

            // 4. Outer dark wood pixel border (2 px thick, cut corners)
            using (Pen borderPen = new Pen(ColWood0, 1f))
            {
                g.DrawLine(borderPen, 3, 0, w - 4, 0);
                g.DrawLine(borderPen, 2, 1, w - 3, 1);

                g.DrawLine(borderPen, 0, 3, 0, boxH - 4);
                g.DrawLine(borderPen, 1, 2, 1, boxH - 3);

                g.DrawLine(borderPen, w - 1, 3, w - 1, boxH - 4);
                g.DrawLine(borderPen, w - 2, 2, w - 2, boxH - 3);

                g.DrawLine(borderPen, 3, boxH - 1, tailX, boxH - 1);
                g.DrawLine(borderPen, 2, boxH - 2, tailX, boxH - 2);

                g.DrawLine(borderPen, tailX + 18, boxH - 1, w - 4, boxH - 1);
                g.DrawLine(borderPen, tailX + 18, boxH - 2, w - 3, boxH - 2);

                g.DrawLine(borderPen, 1, 2, 2, 1);
                g.DrawLine(borderPen, w - 2, 1, w - 3, 2);
                g.DrawLine(borderPen, 1, boxH - 3, 2, boxH - 2);
                g.DrawLine(borderPen, w - 2, boxH - 3, w - 3, boxH - 2);

                // Tail edges
                g.DrawLine(borderPen, tailX, boxH - 1, tailX + 9, boxH + TailHeight - 1);
                g.DrawLine(borderPen, tailX + 1, boxH - 1, tailX + 9, boxH + TailHeight - 2);

                g.DrawLine(borderPen, tailX + 18, boxH - 1, tailX + 9, boxH + TailHeight - 1);
                g.DrawLine(borderPen, tailX + 17, boxH - 1, tailX + 9, boxH + TailHeight - 2);
            }
        }

        private void DrawHeader(Graphics g)
        {
            var pet = BrainController.Instance?.Pet;
            string petName = !string.IsNullOrWhiteSpace(_petForm?.Profile?.Name)
                ? _petForm.Profile.Name
                : (pet?.State?.Name ?? "Cuy");

            // Pig head icon
            Bitmap iconHead = PetIcons.GetAppIconBitmap();
            if (iconHead != null)
            {
                g.DrawImage(iconHead, new Rectangle(7, 6, 16, 16), new Rectangle(0, 0, 16, 16), GraphicsUnit.Pixel);
            }

            // Pig name in cream (--l3) with dark wood shadow
            using (SolidBrush shadowBrush = new SolidBrush(ColWood0))
            using (SolidBrush textBrush = new SolidBrush(ColLinen3))
            {
                g.DrawString(petName, _fontName, shadowBrush, new PointF(28, 8));
                g.DrawString(petName, _fontName, textBrush, new PointF(27, 7));
            }

            if (!_isMessageMode)
            {
                // Health pill next to close button
                var needs = BrainController.Instance?.Needs;
                double rawHealth = needs != null ? needs.Health : 100.0;
                double healthDisplay = pet != null ? Math.Max(5.0, rawHealth - pet.HealthPenalty) : rawHealth;
                string healthStr = $"{healthDisplay:0}%";
                Color dotColor = healthDisplay > 60.0 ? ColMoss2 : (healthDisplay >= 30.0 ? ColHay : ColBrick);

                SizeF sz = g.MeasureString(healthStr, _fontSmall);
                int pillW = (int)Math.Ceiling(sz.Width) + 15;
                int pillX = _rcBtnClose.Left - pillW - 5;
                int pillY = 6;
                int pillH = 16;

                using (SolidBrush pillBg = new SolidBrush(ColWood0))
                {
                    g.FillRectangle(pillBg, pillX + 1, pillY, pillW - 2, pillH);
                    g.FillRectangle(pillBg, pillX, pillY + 1, pillW, pillH - 2);
                }
                using (SolidBrush dotBrush = new SolidBrush(dotColor))
                {
                    g.FillRectangle(dotBrush, pillX + 4, pillY + 5, 6, 6);
                }
                using (SolidBrush textBrush = new SolidBrush(ColLinen3))
                {
                    g.DrawString(healthStr, _fontSmall, textBrush, new PointF(pillX + 12, pillY + 3));
                }

                if (pet != null && pet.IsSick)
                {
                    Bitmap vetIcon = PetIcons.GetIconBitmap("vet");
                    if (vetIcon != null)
                    {
                        g.DrawImage(vetIcon, new Rectangle(pillX - 18, 6, 16, 16), new Rectangle(0, 0, 16, 16), GraphicsUnit.Pixel);
                    }
                }
            }

            // Close button (×)
            bool closeHover = _hoveredButton == BtnClose;
            bool closePress = _pressedButton == BtnClose;
            Color closeBg = closePress ? ColBrickDark : (closeHover ? ColBrick : ColWood2);
            DrawCardBox(g, _rcBtnClose, closeBg, closePress ? ColWood0 : ColLinen3, ColWood0, 1);
            using (Pen xPen = new Pen(ColLinen3, 2f))
            {
                int cx = _rcBtnClose.X + _rcBtnClose.Width / 2;
                int cy = _rcBtnClose.Y + _rcBtnClose.Height / 2 + (closePress ? 1 : 0);
                g.DrawLine(xPen, cx - 3, cy - 3, cx + 3, cy + 3);
                g.DrawLine(xPen, cx + 3, cy - 3, cx - 3, cy + 3);
            }
        }

        private void DrawMessage(Graphics g)
        {
            if (string.IsNullOrEmpty(_currentMessageText)) return;

            Rectangle card = new Rectangle(10, 38, BubbleWidth - 20, _boxHeight - 50);
            DrawCardBox(g, card, ColLinen3, ColLinen3, ColLinen1, 2);

            Rectangle textRect = new Rectangle(card.X + 8, card.Y + 8, card.Width - 16, card.Height - 16);
            using (SolidBrush textBrush = new SolidBrush(ColWood0))
            using (StringFormat sf = new StringFormat
            {
                Alignment = StringAlignment.Center,
                LineAlignment = StringAlignment.Center,
                FormatFlags = StringFormatFlags.LineLimit,
                Trimming = StringTrimming.EllipsisWord
            })
            {
                g.DrawString(_currentMessageText, _fontName ?? SystemFonts.DefaultFont, textBrush, textRect, sf);
            }
        }

        private void DrawNeedsCard(Graphics g)
        {
            DrawCardBox(g, _rcNeedsCard, ColLinen3, ColLinen3, ColLinen1, 2);

            var needs = BrainController.Instance?.Needs;
            double satiety = needs != null ? needs.Satiety : 85.0;
            double vitC = needs != null ? needs.VitaminC : 80.0;
            double energy = needs != null ? needs.Energy : 90.0;
            double mood = needs != null ? needs.Mood : 75.0;
            double clean = needs != null ? needs.Cleanliness : 65.0;
            double teeth = needs != null ? needs.Teeth : 88.0;

            int leftX = _rcNeedsCard.X + 6;
            int rightX = _rcNeedsCard.X + 111;
            int y0 = _rcNeedsCard.Y + 6;

            DrawNeedItem(g, leftX, y0, "need_fullness", satiety);
            DrawNeedItem(g, rightX, y0, "need_vitamin_c", vitC);

            DrawNeedItem(g, leftX, y0 + 18, "need_energy", energy);
            DrawNeedItem(g, rightX, y0 + 18, "need_mood", mood);

            DrawNeedItem(g, leftX, y0 + 36, "need_cleanliness", clean);
            DrawNeedItem(g, rightX, y0 + 36, "need_teeth", teeth);
        }

        private void DrawNeedItem(Graphics g, int x, int y, string iconName, double value)
        {
            Bitmap iconBmp = PetIcons.GetIconBitmap(iconName);
            if (iconBmp != null)
            {
                g.DrawImage(iconBmp, new Rectangle(x, y, 16, 16), new Rectangle(0, 0, 16, 16), GraphicsUnit.Pixel);
            }

            int barX = x + 18;
            int barY = y + 3;
            int barW = 58;
            int barH = 10;

            // Dark groove matching bistro .meter / .xp
            using (SolidBrush grooveBrush = new SolidBrush(ColGroove))
            {
                g.FillRectangle(grooveBrush, barX + 1, barY + 1, barW - 2, barH - 2);
            }
            using (Pen groovePen = new Pen(ColWood0, 1f))
            {
                g.DrawLine(groovePen, barX + 1, barY, barX + barW - 2, barY);
                g.DrawLine(groovePen, barX + 1, barY + barH - 1, barX + barW - 2, barY + barH - 1);
                g.DrawLine(groovePen, barX, barY + 1, barX, barY + barH - 2);
                g.DrawLine(groovePen, barX + barW - 1, barY + 1, barX + barW - 1, barY + barH - 2);
            }

            double clamped = Math.Max(0.0, Math.Min(100.0, value));
            Color fillColor, highlightColor, shadowColor;
            if (clamped > 60.0)
            {
                fillColor = ColMoss2;
                highlightColor = ColMossHigh;
                shadowColor = ColMoss1;
            }
            else if (clamped >= 30.0)
            {
                fillColor = ColHay;
                highlightColor = ColHayHigh;
                shadowColor = ColHayShadow;
            }
            else
            {
                fillColor = ColBrick;
                highlightColor = ColBrickHigh;
                shadowColor = ColBrickDark;
            }

            int innerW = barW - 2;
            int fillW = (int)Math.Round((clamped / 100.0) * innerW);

            if (fillW > 0)
            {
                using (SolidBrush fillBrush = new SolidBrush(fillColor))
                {
                    g.FillRectangle(fillBrush, barX + 1, barY + 1, fillW, barH - 2);
                }
                using (Pen highPen = new Pen(highlightColor, 1f))
                {
                    g.DrawLine(highPen, barX + 1, barY + 1, barX + fillW, barY + 1);
                }
                using (Pen lowPen = new Pen(shadowColor, 1f))
                {
                    g.DrawLine(lowPen, barX + 1, barY + barH - 2, barX + fillW, barY + barH - 2);
                }
            }

            // Crisp right-aligned percentage
            string pct = $"{clamped:0}";
            Rectangle pctRect = new Rectangle(barX + barW + 2, y + 2, 24, 14);
            using (SolidBrush textBrush = new SolidBrush(clamped < 30.0 ? ColBrickDark : ColWood0))
            using (StringFormat sf = new StringFormat { Alignment = StringAlignment.Far, LineAlignment = StringAlignment.Center })
            {
                g.DrawString(pct, _fontSmall, textBrush, pctRect, sf);
            }
        }

        private void DrawButtons(Graphics g)
        {
            // Row 1: Primary action buttons (icon + label)
            DrawPrimaryButton(g, _rcBtnFeed, "m_feed", "Feed", BtnFeed, true, ColHay, ColHayHigh, ColHayShadow);
            DrawPrimaryButton(g, _rcBtnPet, "need_mood", "Pet", BtnPet, true, ColRose, ColRoseHigh, ColRoseShadow);
            DrawPrimaryButton(g, _rcBtnCall, "m_call", "Call", BtnCall, true, ColDusk, ColDuskHigh, ColDuskShadow);
            DrawPrimaryButton(g, _rcBtnHome, "house", "Bistro", BtnHome, true, ColMoss2, ColMossHigh, ColMoss1);

            // Row 2: Utility buttons
            int poops = GetPoopCount();
            bool hasPoop = poops > 0;
            string cleanLabel = hasPoop ? $"Clean ({poops})" : "Clean";
            DrawUtilityButton(g, _rcBtnClean, "m_clean", cleanLabel, BtnClean, hasPoop,
                hasPoop ? ColMossSoft : ColLinen1, hasPoop ? ColLinen3 : ColLinen1, hasPoop ? ColMoss2 : ColLinen0);

            bool hasTrick = HasUnlockedTrick();
            DrawUtilityButton(g, _rcBtnTrick, "m_tricks", "Trick", BtnTrick, hasTrick,
                hasTrick ? ColLinen3 : ColLinen1, ColLinen3, hasTrick ? ColLinen1 : ColLinen0);

            bool soundOn = IsSoundEnabled();
            DrawUtilityButton(g, _rcBtnSound, soundOn ? "sound_on" : "sound_off", soundOn ? "Sound" : "Muted", BtnSound, true,
                soundOn ? ColLinen3 : ColLinen1, ColLinen3, ColLinen0);
        }

        private void DrawUpdateBanner(Graphics g)
        {
            string ver = Cuy.Features.SettingsFeature.AvailableVersion;
            string label = string.IsNullOrEmpty(ver) ? "Update available!" : $"Update available: v{ver}";
            bool isHover = _hoveredButton == BtnUpdate;
            bool isPress = _pressedButton == BtnUpdate;
            Color bg = isPress ? ColHayShadow : (isHover ? ColHayHigh : ColHay);
            DrawCardBox(g, _rcBtnUpdate, bg, isPress ? ColHayShadow : ColHayHigh, ColHayDark, 2);

            Bitmap iconBmp = PetIcons.GetIconBitmap("upgrade_arrow");
            int textOffset = 0;
            int iconY = _rcBtnUpdate.Y + (_rcBtnUpdate.Height - 16) / 2 + (isPress ? 1 : 0);
            if (iconBmp != null)
            {
                g.DrawImage(iconBmp, new Rectangle(_rcBtnUpdate.X + 8, iconY, 16, 16), new Rectangle(0, 0, 16, 16), GraphicsUnit.Pixel);
                textOffset = 20;
            }
            Rectangle tr = new Rectangle(_rcBtnUpdate.X + textOffset, _rcBtnUpdate.Y + (isPress ? 1 : 0), _rcBtnUpdate.Width - textOffset - 6, _rcBtnUpdate.Height);
            using (SolidBrush textBrush = new SolidBrush(ColWood0))
            using (StringFormat sf = new StringFormat { Alignment = StringAlignment.Center, LineAlignment = StringAlignment.Center })
            {
                g.DrawString(label, _fontLabel, textBrush, tr, sf);
            }
        }

        private void DrawPrimaryButton(Graphics g, Rectangle r, string iconName, string label, int btnIndex,
            bool isEnabled, Color bgColor, Color highColor, Color shadowColor)
        {
            bool isHover = isEnabled && _hoveredButton == btnIndex;
            bool isPress = isEnabled && _pressedButton == btnIndex;
            Color bg = !isEnabled ? ColLinen1 : (isPress ? shadowColor : (isHover ? highColor : bgColor));
            DrawCardBox(g, r, bg, isPress ? shadowColor : highColor, shadowColor, isPress ? 1 : 3);

            int yOff = isPress ? 1 : 0;
            Bitmap iconBmp = PetIcons.GetIconBitmap(iconName);
            if (iconBmp != null)
            {
                int ix = r.X + (r.Width - 16) / 2;
                int iy = r.Y + 4 + yOff;
                DrawBitmap(g, iconBmp, ix, iy, isEnabled ? 1f : 0.45f);
            }

            Rectangle tr = new Rectangle(r.X + 1, r.Y + 20 + yOff, r.Width - 2, 13);
            using (SolidBrush textBrush = new SolidBrush(isEnabled ? ColWood0 : ColMutedText))
            using (StringFormat sf = new StringFormat { Alignment = StringAlignment.Center, LineAlignment = StringAlignment.Center })
            {
                g.DrawString(label, _fontLabel, textBrush, tr, sf);
            }
        }

        private void DrawUtilityButton(Graphics g, Rectangle r, string iconName, string label, int btnIndex,
            bool isEnabled, Color bgColor, Color highColor, Color shadowColor)
        {
            bool isHover = isEnabled && _hoveredButton == btnIndex;
            bool isPress = isEnabled && _pressedButton == btnIndex;
            Color bg = !isEnabled ? ColLinen1 : (isPress ? shadowColor : (isHover ? highColor : bgColor));
            DrawCardBox(g, r, bg, isPress ? shadowColor : highColor, shadowColor, isPress ? 1 : 2);

            int yOff = isPress ? 1 : 0;
            Bitmap iconBmp = PetIcons.GetIconBitmap(iconName);
            int textX = r.X + 4;
            if (iconBmp != null)
            {
                int ix = r.X + 5;
                int iy = r.Y + (r.Height - 16) / 2 + yOff - 1;
                DrawBitmap(g, iconBmp, ix, iy, isEnabled ? 1f : 0.45f);
                textX = r.X + 21;
            }

            Rectangle tr = new Rectangle(textX, r.Y + yOff, r.Right - textX - 3, r.Height - 2);
            using (SolidBrush textBrush = new SolidBrush(isEnabled ? ColWood0 : ColMutedText))
            using (StringFormat sf = new StringFormat { Alignment = StringAlignment.Center, LineAlignment = StringAlignment.Center })
            {
                g.DrawString(label, _fontSmall, textBrush, tr, sf);
            }
        }

        private static void DrawCardBox(Graphics g, Rectangle r, Color bg, Color highlight, Color bevel, int bevelH)
        {
            using (SolidBrush b = new SolidBrush(bg))
            {
                g.FillRectangle(b, r.X + 1, r.Y + 1, r.Width - 2, r.Height - 2);
            }
            if (bevelH > 0)
            {
                using (SolidBrush bev = new SolidBrush(bevel))
                {
                    g.FillRectangle(bev, r.X + 1, r.Bottom - 1 - bevelH, r.Width - 2, bevelH);
                }
            }
            using (Pen hp = new Pen(highlight, 1f))
            {
                g.DrawLine(hp, r.X + 1, r.Y + 1, r.Right - 2, r.Y + 1);
            }
            using (Pen fp = new Pen(ColWood0, 1f))
            {
                g.DrawLine(fp, r.X + 1, r.Y, r.Right - 2, r.Y);
                g.DrawLine(fp, r.X + 1, r.Bottom - 1, r.Right - 2, r.Bottom - 1);
                g.DrawLine(fp, r.X, r.Y + 1, r.X, r.Bottom - 2);
                g.DrawLine(fp, r.Right - 1, r.Y + 1, r.Right - 1, r.Bottom - 2);
            }
        }

        private static void DrawBitmap(Graphics g, Bitmap bmp, int x, int y, float alpha)
        {
            if (alpha >= 0.99f)
            {
                g.DrawImage(bmp, new Rectangle(x, y, 16, 16), new Rectangle(0, 0, 16, 16), GraphicsUnit.Pixel);
                return;
            }
            using (ImageAttributes ia = new ImageAttributes())
            {
                ColorMatrix cm = new ColorMatrix { Matrix33 = alpha };
                ia.SetColorMatrix(cm, ColorMatrixFlag.Default, ColorAdjustType.Bitmap);
                g.DrawImage(bmp, new Rectangle(x, y, 16, 16), 0, 0, 16, 16, GraphicsUnit.Pixel, ia);
            }
        }

        private int HitTestButton(Point p)
        {
            if (_rcBtnClose.Contains(p)) return BtnClose;
            if (_isMessageMode) return -1;
            if (_rcBtnFeed.Contains(p)) return BtnFeed;
            if (_rcBtnPet.Contains(p)) return BtnPet;
            if (_rcBtnCall.Contains(p)) return BtnCall;
            if (_rcBtnHome.Contains(p)) return BtnHome;
            if (_rcBtnClean.Contains(p)) return GetPoopCount() > 0 ? BtnClean : -1;
            if (_rcBtnTrick.Contains(p)) return HasUnlockedTrick() ? BtnTrick : -1;
            if (_rcBtnSound.Contains(p)) return BtnSound;
            if (HasUpdate && _rcBtnUpdate.Contains(p)) return BtnUpdate;
            return -1;
        }

        protected override void OnMouseMove(MouseEventArgs e)
        {
            base.OnMouseMove(e);
            _timeWithoutCursor = TimeSpan.Zero;

            int prevHover = _hoveredButton;
            int hit = HitTestButton(e.Location);
            _hoveredButton = hit;
            Cursor = hit >= 0 ? Cursors.Hand : Cursors.Default;

            if (hit == BtnClose) SetToolTip("Close");
            else if (hit == BtnFeed) SetToolTip("Feed (hay)");
            else if (hit == BtnPet) SetToolTip("Pet (+mood, +bond)");
            else if (hit == BtnCall) SetToolTip("Call (runs to the cursor)");
            else if (hit == BtnHome) SetToolTip("Open Bistro & Home");
            else if (hit == BtnClean) SetToolTip("Clean all poops (+clovers, +mood)");
            else if (hit == BtnTrick) SetToolTip("Perform a random trick");
            else if (hit == BtnSound) SetToolTip(IsSoundEnabled() ? "Mute sounds" : "Enable sounds");
            else if (hit == BtnUpdate) SetToolTip("Open update in Home");
            else if (!_isMessageMode)
            {
                int leftX = _rcNeedsCard.X + 6;
                int rightX = _rcNeedsCard.X + 111;
                int y0 = _rcNeedsCard.Y + 6;
                if (_rcBtnClean.Contains(e.Location)) SetToolTip("Cage is clean");
                else if (_rcBtnTrick.Contains(e.Location)) SetToolTip("No tricks unlocked yet");
                else if (new Rectangle(leftX, y0, 102, 16).Contains(e.Location)) SetToolTipNeed("Fullness", BrainController.Instance?.Needs?.Satiety);
                else if (new Rectangle(rightX, y0, 102, 16).Contains(e.Location)) SetToolTipNeed("Vitamin C", BrainController.Instance?.Needs?.VitaminC);
                else if (new Rectangle(leftX, y0 + 18, 102, 16).Contains(e.Location)) SetToolTipNeed("Energy", BrainController.Instance?.Needs?.Energy);
                else if (new Rectangle(rightX, y0 + 18, 102, 16).Contains(e.Location)) SetToolTipNeed("Mood", BrainController.Instance?.Needs?.Mood);
                else if (new Rectangle(leftX, y0 + 36, 102, 16).Contains(e.Location)) SetToolTipNeed("Cleanliness", BrainController.Instance?.Needs?.Cleanliness);
                else if (new Rectangle(rightX, y0 + 36, 102, 16).Contains(e.Location)) SetToolTipNeed("Teeth", BrainController.Instance?.Needs?.Teeth);
                else SetToolTip(null);
            }
            else
            {
                SetToolTip(null);
            }

            if (prevHover != _hoveredButton) Invalidate();
        }

        private void SetToolTipNeed(string name, double? value)
        {
            SetToolTip($"{name}: {value.GetValueOrDefault(100.0):0.#}%");
        }

        private void SetToolTip(string text)
        {
            if (string.Equals(_lastHoveredTip, text, StringComparison.Ordinal)) return;
            _lastHoveredTip = text;
            if (string.IsNullOrEmpty(text)) _toolTip.Hide(this);
            else _toolTip.SetToolTip(this, text);
        }

        protected override void OnMouseDown(MouseEventArgs e)
        {
            base.OnMouseDown(e);
            _timeWithoutCursor = TimeSpan.Zero;
            if (e.Button == MouseButtons.Left)
            {
                _pressedButton = HitTestButton(e.Location);
                Invalidate();
            }
        }

        protected override void OnMouseUp(MouseEventArgs e)
        {
            base.OnMouseUp(e);
            _timeWithoutCursor = TimeSpan.Zero;

            if (e.Button == MouseButtons.Left && _pressedButton >= 0)
            {
                int clicked = _pressedButton;
                _pressedButton = -1;
                Invalidate();

                if (clicked == HitTestButton(e.Location))
                {
                    switch (clicked)
                    {
                        case BtnClose: HideBubble(); break;
                        case BtnFeed: OnBtnFeedClick(); break;
                        case BtnPet: OnBtnPetClick(); break;
                        case BtnCall: OnBtnCallClick(); break;
                        case BtnHome:
                        case BtnUpdate: OnBtnHomeClick(); break;
                        case BtnClean: OnBtnCleanClick(); break;
                        case BtnTrick: OnBtnTrickClick(); break;
                        case BtnSound: OnBtnSoundClick(); break;
                    }
                }
            }
            else
            {
                _pressedButton = -1;
                Invalidate();
            }
        }

        protected override void OnMouseLeave(EventArgs e)
        {
            base.OnMouseLeave(e);
            _hoveredButton = -1;
            _pressedButton = -1;
            SetToolTip(null);
            Invalidate();
        }

        private void OnBtnFeedClick()
        {
            var controller = BrainController.Instance;
            if (controller != null) controller.Feed("hay");
            else if (_petForm != null) _petForm.PlayAnimationByName("eat");
            Invalidate();
        }

        private void OnBtnPetClick()
        {
            var controller = BrainController.Instance;
            if (controller != null) controller.PetPig();
            else if (InteractionManager.Instance != null) InteractionManager.Instance.TriggerPetting();
            else if (_petForm != null) _petForm.PlayAnimationByName("purr_pet");
            Invalidate();
        }

        private void OnBtnCallClick()
        {
            var controller = BrainController.Instance;
            if (controller != null) controller.CallPet();
            else if (InteractionManager.Instance != null) InteractionManager.Instance.CallPet();
            Invalidate();
        }

        private void OnBtnCleanClick()
        {
            var brain = BrainController.Instance;
            var pet = brain?.Pet;
            if (pet == null) return;

            int poops = GetPoopCount();
            if (poops <= 0) return;

            pet.CleanAllPoops();
            PoopManager.Instance?.CloseAllVisuals();
            pet.AddClovers(poops);
            pet.Needs.Mood = Math.Min(100.0, pet.Needs.Mood + 6.0);
            pet.Count("cleanings");
            brain.RequestAnimation("happy");
            BrainController.Log($"[Bubble] Cage cleaned ({poops} poops removed, +{poops} clovers).");
            Invalidate();
        }

        private void OnBtnTrickClick()
        {
            var brain = BrainController.Instance;
            var pet = brain?.Pet;
            if (pet == null) return;

            var unlocked = pet.GetTricks().Where(t => t.Unlocked).ToList();
            if (unlocked.Count == 0) return;

            var trick = unlocked[_rng.Next(unlocked.Count)];
            Cuy.Features.TricksFeature.PerformTrick(trick.Id, brain);
            Invalidate();
        }

        private void OnBtnSoundClick()
        {
            var sm = SoundManager.Instance;
            if (sm == null) return;
            sm.SoundsEnabled = !sm.SoundsEnabled;
            BrainController.Log($"[Bubble] Sounds toggled: {(sm.SoundsEnabled ? "on" : "off")}");
            Invalidate();
        }

        private void OnBtnHomeClick()
        {
            HomeWindow.ShowHome();
        }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            _updateTimer?.Stop();
            _updateTimer?.Dispose();
            _messageTimer?.Stop();
            _messageTimer?.Dispose();
            _toolTip?.Dispose();
            base.OnFormClosing(e);
        }
    }

    /// <summary>Alias for backward compatibility.</summary>
    public static class FormStatusBubble { }
}
