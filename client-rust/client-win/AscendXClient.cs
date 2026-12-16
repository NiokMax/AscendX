using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.IO.Pipes;
using System.Media;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace AscendXClient
{
    public class AccountEntry
    {
        public string username { get; set; }
        public string mode { get; set; }
        public string uuid { get; set; }
        public string skin_model { get; set; }
        public string custom_skin_path { get; set; }
    }

    public class ProfileEntry
    {
        public string id { get; set; }
        public string name { get; set; }
        public string version { get; set; }
        public string loader { get; set; }
        public string renderer { get; set; }
        public int ram_mb { get; set; }
        public string jvm_preset { get; set; }
    }

    public class ServerEntry
    {
        public string name { get; set; }
        public string address { get; set; }
        public string note { get; set; }
    }

    public class ServerPingResult
    {
        public bool online;
        public int latencyMs;
        public int playersOnline;
        public int playersMax;
        public string motd;
        public string versionName;
        public string error;
    }

    public class BuiltInModEntry
    {
        public string id { get; set; }
        public string name { get; set; }
        public bool enabled { get; set; }
    }

    public class CreatorSettings
    {
        public bool show_chat { get; set; }
        public bool show_views { get; set; }
        public bool show_subs { get; set; }
        public bool show_likes { get; set; }
        public bool show_timer { get; set; }
        public bool show_goal { get; set; }
        public bool show_announcements { get; set; }
        public bool sound_enabled { get; set; }
        public string goal_title { get; set; }
        public int goal_current { get; set; }
        public int goal_target { get; set; }
        public bool twitch_enabled { get; set; }
        public bool youtube_enabled { get; set; }
        public bool kick_enabled { get; set; }
    }

    public class ClientProfile
    {
        public List<AccountEntry> accounts { get; set; }
        public int active_account_idx { get; set; }
        public List<ProfileEntry> profiles { get; set; }
        public int active_profile_idx { get; set; }
        public List<ServerEntry> servers { get; set; }
        public string selected_version { get; set; }
        public string selected_loader { get; set; }
        public string renderer { get; set; }
        public string present_mode { get; set; }
        public int chunk_threads { get; set; }
        public int ram_mb { get; set; }
        public string jvm_preset { get; set; }
        public string custom_jvm_args { get; set; }
        public int win_width { get; set; }
        public int win_height { get; set; }
        public bool show_snapshots { get; set; }
        public string theme_accent { get; set; }
        public string theme_surface { get; set; }
        public bool sidebar_collapsed { get; set; }
        public bool hide_3d_character { get; set; }
        public bool discord_rpc { get; set; }
        public bool show_hat_layer { get; set; }
        public bool show_jacket_layer { get; set; }
        public bool show_cape { get; set; }
        public List<string> installed_mods { get; set; }
        public List<BuiltInModEntry> builtin_mods { get; set; }
        public CreatorSettings creator { get; set; }
        public string custom_game_dir { get; set; }
        public string custom_java_path { get; set; }
    }

    public class InstallPaths
    {
        public string launcher_dir { get; set; }
        public string game_data_dir { get; set; }
        public string java_path { get; set; }
    }

    public class ModSearchItem
    {
        public string slug { get; set; }
        public string project_id { get; set; }
        public string title { get; set; }
        public string summary { get; set; }
        public string author { get; set; }
        public string icon_url { get; set; }
        public string project_type { get; set; }
        public long downloads { get; set; }
        public Image icon_image { get; set; }
    }

    public class MojangVersionMeta
    {
        public string id { get; set; }
        public string type { get; set; }
        public string url { get; set; }
    }

    public class DownloadTaskRecord
    {
        public string label;
        public string detail;
        public string status;
        public int pct;
    }

    // Authentic 64x64 Steve/Alex fallback skins + auto-slim detection + cape generator + Mojang head crop
    public static class SkinTools
    {
        public static bool DetectSlimAlpha(Bitmap bmp)
        {
            if (bmp == null || bmp.Width != 64 || bmp.Height != 64) return false;
            try
            {
                for (int y = 20; y < 32; y++)
                {
                    for (int x = 54; x <= 55; x++)
                    {
                        if (bmp.GetPixel(x, y).A > 0) return false;
                    }
                }
                return true;
            }
            catch
            {
                return false;
            }
        }

        public static Bitmap BuildDefaultCape(Color accent)
        {
            Bitmap cape = new Bitmap(64, 32, PixelFormat.Format32bppArgb);
            using (Graphics g = Graphics.FromImage(cape))
            {
                g.Clear(Color.FromArgb(15, 18, 26));
                using (SolidBrush br = new SolidBrush(accent))
                {
                    g.FillRectangle(br, 1, 1, 10, 16);
                }
                using (SolidBrush dark = new SolidBrush(Color.FromArgb(20, 24, 34)))
                {
                    g.FillRectangle(dark, 2, 2, 8, 14);
                }
                using (SolidBrush stripe = new SolidBrush(accent))
                {
                    g.FillRectangle(stripe, 3, 5, 6, 2);
                    g.FillRectangle(stripe, 5, 7, 2, 6);
                }
            }
            return cape;
        }

        public static Bitmap BuildDefaultSkin(bool slimAlex)
        {
            Bitmap bmp = new Bitmap(64, 64, PixelFormat.Format32bppArgb);
            using (Graphics g = Graphics.FromImage(bmp))
            {
                g.Clear(Color.Transparent);
            }

            Color skinLight = slimAlex ? Color.FromArgb(245, 198, 165) : Color.FromArgb(204, 154, 118);
            Color skinDark = slimAlex ? Color.FromArgb(224, 173, 140) : Color.FromArgb(182, 132, 97);
            Color hair = slimAlex ? Color.FromArgb(201, 102, 43) : Color.FromArgb(62, 40, 26);
            Color hairShade = slimAlex ? Color.FromArgb(172, 82, 31) : Color.FromArgb(46, 29, 18);
            Color eyeIris = slimAlex ? Color.FromArgb(49, 118, 42) : Color.FromArgb(64, 52, 140);
            Color shirt = slimAlex ? Color.FromArgb(78, 140, 56) : Color.FromArgb(0, 168, 168);
            Color shirtShade = slimAlex ? Color.FromArgb(61, 114, 43) : Color.FromArgb(0, 134, 136);
            Color pants = slimAlex ? Color.FromArgb(84, 61, 43) : Color.FromArgb(46, 56, 148);
            Color pantsShade = slimAlex ? Color.FromArgb(66, 47, 33) : Color.FromArgb(35, 43, 116);
            Color boots = Color.FromArgb(72, 72, 78);

            FillRect(bmp, 0, 8, 32, 8, skinLight);
            FillRect(bmp, 8, 0, 8, 8, hair);
            FillRect(bmp, 16, 0, 8, 8, skinDark);
            FillRect(bmp, 24, 8, 8, 8, hair);
            FillRect(bmp, 0, 8, 8, 3, hair);
            FillRect(bmp, 16, 8, 8, 3, hair);
            FillRect(bmp, 8, 8, 8, 2, hair);

            if (slimAlex)
            {
                FillRect(bmp, 8, 10, 1, 2, hairShade);
                FillRect(bmp, 15, 10, 1, 2, hairShade);
            }
            SetPx(bmp, 9, 12, Color.White); SetPx(bmp, 10, 12, eyeIris);
            SetPx(bmp, 13, 12, eyeIris); SetPx(bmp, 14, 12, Color.White);
            FillRect(bmp, 11, 13, 2, 1, skinDark);
            if (!slimAlex)
            {
                FillRect(bmp, 10, 14, 4, 2, hairShade);
                FillRect(bmp, 11, 14, 2, 1, Color.FromArgb(160, 92, 74));
            }
            else
            {
                FillRect(bmp, 11, 14, 2, 1, Color.FromArgb(196, 118, 102));
            }

            FillRect(bmp, 16, 16, 24, 16, shirt);
            FillRect(bmp, 16, 20, 4, 12, shirtShade);
            FillRect(bmp, 28, 20, 4, 12, shirtShade);
            FillRect(bmp, 22, 20, 4, 2, skinDark);
            if (slimAlex) FillRect(bmp, 20, 30, 8, 2, pants);

            int armW = slimAlex ? 3 : 4;
            FillArm(bmp, 40, 16, armW, shirt, shirtShade, skinLight, skinDark);
            FillArm(bmp, 32, 48, armW, shirt, shirtShade, skinLight, skinDark);

            FillLeg(bmp, 0, 16, pants, pantsShade, boots);
            FillLeg(bmp, 16, 48, pants, pantsShade, boots);

            return bmp;
        }

        private static void FillArm(Bitmap bmp, int ox, int oy, int w, Color sleeve, Color sleeveShade, Color hand, Color handShade)
        {
            FillRect(bmp, ox + w, oy, w, 4, sleeve);
            FillRect(bmp, ox + w * 2, oy, w, 4, handShade);
            FillRect(bmp, ox, oy + 4, w, 5, sleeveShade);
            FillRect(bmp, ox + w, oy + 4, w, 5, sleeve);
            FillRect(bmp, ox + w * 2, oy + 4, w, 5, sleeveShade);
            FillRect(bmp, ox + w * 3, oy + 4, w, 5, sleeveShade);
            FillRect(bmp, ox, oy + 9, w, 7, handShade);
            FillRect(bmp, ox + w, oy + 9, w, 7, hand);
            FillRect(bmp, ox + w * 2, oy + 9, w, 7, handShade);
            FillRect(bmp, ox + w * 3, oy + 9, w, 7, handShade);
        }

        private static void FillLeg(Bitmap bmp, int ox, int oy, Color pants, Color shade, Color boots)
        {
            FillRect(bmp, ox, oy + 4, 16, 10, shade);
            FillRect(bmp, ox + 4, oy + 4, 4, 10, pants);
            FillRect(bmp, ox + 4, oy, 4, 4, pants);
            FillRect(bmp, ox, oy + 14, 16, 2, boots);
            FillRect(bmp, ox + 8, oy, 4, 4, boots);
        }

        private static void FillRect(Bitmap bmp, int x, int y, int w, int h, Color c)
        {
            for (int yy = y; yy < y + h && yy < bmp.Height; yy++)
            {
                for (int xx = x; xx < x + w && xx < bmp.Width; xx++)
                {
                    if (xx >= 0 && yy >= 0) bmp.SetPixel(xx, yy, c);
                }
            }
        }

        private static void SetPx(Bitmap bmp, int x, int y, Color c)
        {
            if (x >= 0 && y >= 0 && x < bmp.Width && y < bmp.Height) bmp.SetPixel(x, y, c);
        }

        public static Bitmap ExtractHeadAvatar(Bitmap skin, int size)
        {
            Bitmap head = new Bitmap(size, size, PixelFormat.Format32bppArgb);
            using (Graphics g = Graphics.FromImage(head))
            {
                g.InterpolationMode = InterpolationMode.NearestNeighbor;
                g.PixelOffsetMode = PixelOffsetMode.Half;
                g.Clear(Color.FromArgb(18, 22, 30));
                if (skin != null)
                {
                    g.DrawImage(skin, new Rectangle(0, 0, size, size), new Rectangle(8, 8, 8, 8), GraphicsUnit.Pixel);
                    if (skin.Width >= 64 && skin.Height >= 32)
                    {
                        g.DrawImage(skin, new Rectangle(0, 0, size, size), new Rectangle(40, 8, 8, 8), GraphicsUnit.Pixel);
                    }
                }
            }
            return head;
        }
    }

    // Native double-buffered 3D Minecraft Skin & Cape Viewer (all 6 limbs + all 6 outer layers + cape)
    public class Skin3DControl : Control
    {
        public Bitmap SkinBitmap;
        public Bitmap CapeBitmap;
        public bool IsSlim;
        public bool ShowHat = true;
        public bool ShowJacket = true;
        public bool ShowSleeves = true;
        public bool ShowPants = true;
        public bool ShowCape = true;
        public float Yaw = 0.42f;
        public float Pitch = -0.10f;
        public string PoseMode = "idle";
        public string Caption = "";
        public Color AccentColor = Color.FromArgb(237, 64, 85);

        private bool _dragging;
        private Point _lastMouse;

        public Skin3DControl()
        {
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.UserPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw, true);
            Cursor = Cursors.SizeAll;
        }

        protected override void OnMouseDown(MouseEventArgs e)
        {
            base.OnMouseDown(e);
            if (e.Button == MouseButtons.Left)
            {
                _dragging = true;
                _lastMouse = e.Location;
            }
        }

        protected override void OnMouseUp(MouseEventArgs e)
        {
            base.OnMouseUp(e);
            _dragging = false;
        }

        protected override void OnMouseMove(MouseEventArgs e)
        {
            base.OnMouseMove(e);
            if (_dragging)
            {
                Yaw += (e.X - _lastMouse.X) * 0.015f;
                Pitch = Math.Max(-0.65f, Math.Min(0.65f, Pitch + (e.Y - _lastMouse.Y) * 0.010f));
                _lastMouse = e.Location;
                Invalidate();
            }
        }

        protected override void OnDoubleClick(EventArgs e)
        {
            base.OnDoubleClick(e);
            Yaw = 0.42f;
            Pitch = -0.10f;
            Invalidate();
        }

        private struct Pt3
        {
            public float X, Y, Z;
            public Pt3(float x, float y, float z) { X = x; Y = y; Z = z; }
        }

        private class FaceQuad
        {
            public PointF P0, P1, P3;
            public Rectangle Src;
            public Bitmap Tex;
            public float Depth;
        }

        private Pt3 Project(float x, float y, float z, float cx, float cy, float scale, float cyR, float syR, float cxR, float sxR)
        {
            float x1 = x * cyR - z * syR;
            float z1 = x * syR + z * cyR;
            float y2 = y * cxR - z1 * sxR;
            float z2 = y * sxR + z1 * cxR;
            float persp = 150f / (150f - z2);
            return new Pt3(cx + x1 * scale * persp, cy + y2 * scale * persp, z2);
        }

        private void AddBoxFaces(List<FaceQuad> list, Bitmap tex, float x, float y, float z, float dx, float dy, float dz,
            Rectangle[] uvs, float cx, float cy, float scale, float cyR, float syR, float cxR, float sxR)
        {
            float x0 = x, x1 = x + dx, y0 = y, y1 = y + dy, z0 = z, z1 = z + dz;
            Pt3[][] defs = new Pt3[][]
            {
                new Pt3[] { new Pt3(x0,y0,z1), new Pt3(x1,y0,z1), new Pt3(x0,y1,z1) },
                new Pt3[] { new Pt3(x1,y0,z0), new Pt3(x0,y0,z0), new Pt3(x1,y1,z0) },
                new Pt3[] { new Pt3(x0,y0,z0), new Pt3(x1,y0,z0), new Pt3(x0,y0,z1) },
                new Pt3[] { new Pt3(x0,y1,z1), new Pt3(x1,y1,z1), new Pt3(x0,y1,z0) },
                new Pt3[] { new Pt3(x0,y0,z0), new Pt3(x0,y0,z1), new Pt3(x0,y1,z0) },
                new Pt3[] { new Pt3(x1,y0,z1), new Pt3(x1,y0,z0), new Pt3(x1,y1,z1) }
            };

            for (int i = 0; i < 6; i++)
            {
                if (uvs[i].Width <= 0 || uvs[i].Height <= 0) continue;
                Pt3 p0 = Project(defs[i][0].X, defs[i][0].Y, defs[i][0].Z, cx, cy, scale, cyR, syR, cxR, sxR);
                Pt3 p1 = Project(defs[i][1].X, defs[i][1].Y, defs[i][1].Z, cx, cy, scale, cyR, syR, cxR, sxR);
                Pt3 p3 = Project(defs[i][2].X, defs[i][2].Y, defs[i][2].Z, cx, cy, scale, cyR, syR, cxR, sxR);
                float cross = (p1.X - p0.X) * (p3.Y - p0.Y) - (p1.Y - p0.Y) * (p3.X - p0.X);
                if (cross > 0.01f)
                {
                    FaceQuad fq = new FaceQuad();
                    fq.P0 = new PointF(p0.X, p0.Y);
                    fq.P1 = new PointF(p1.X, p1.Y);
                    fq.P3 = new PointF(p3.X, p3.Y);
                    fq.Src = uvs[i];
                    fq.Tex = tex;
                    fq.Depth = (p0.Z + p1.Z + p3.Z) / 3f;
                    list.Add(fq);
                }
            }
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            base.OnPaint(e);
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;

            // Clean FastClient studio gradient (no distracting wireframe grid)
            using (LinearGradientBrush bg = new LinearGradientBrush(ClientRectangle, Color.FromArgb(16, 19, 27), Color.FromArgb(11, 13, 18), LinearGradientMode.Vertical))
            {
                g.FillRectangle(bg, ClientRectangle);
            }
            using (Pen borderPen = new Pen(Color.FromArgb(34, 39, 51), 1f))
            {
                g.DrawRectangle(borderPen, 0, 0, Width - 1, Height - 1);
            }

            // Ground plinth ring
            int shadowW = Math.Max(80, Width / 3);
            int shadowY = Height - 44;
            using (SolidBrush shadowBr = new SolidBrush(Color.FromArgb(65, 0, 0, 0)))
            {
                g.FillEllipse(shadowBr, (Width - shadowW) / 2, shadowY, shadowW, 18);
            }
            using (Pen rimPen = new Pen(Color.FromArgb(95, AccentColor.R, AccentColor.G, AccentColor.B), 1.5f))
            {
                g.DrawEllipse(rimPen, (Width - shadowW) / 2, shadowY, shadowW, 18);
            }

            Bitmap skin = SkinBitmap ?? SkinTools.BuildDefaultSkin(IsSlim);
            bool modern64 = skin.Height >= 64;
            int aw = IsSlim ? 3 : 4;
            float rArmX = IsSlim ? -7f : -8f;

            float scale = Math.Max(4.2f, Math.Min(Height / 39f, Width / 25f));
            float cx = Width / 2f;
            float cy = Height * 0.49f;
            float cyR = (float)Math.Cos(Yaw), syR = (float)Math.Sin(Yaw);
            float cxR = (float)Math.Cos(Pitch), sxR = (float)Math.Sin(Pitch);

            List<FaceQuad> faces = new List<FaceQuad>();

            // Cape behind back
            if (ShowCape)
            {
                Bitmap cape = CapeBitmap ?? SkinTools.BuildDefaultCape(AccentColor);
                AddBoxFaces(faces, cape, -5f, -7.8f, -3.4f, 10f, 16f, 1f, new Rectangle[] {
                    new Rectangle(12,1,10,16), new Rectangle(1,1,10,16), new Rectangle(1,0,10,1),
                    new Rectangle(11,0,10,1), new Rectangle(0,1,1,16), new Rectangle(11,1,1,16)
                }, cx, cy, scale, cyR, syR, cxR, sxR);
            }

            // Head + Torso + Arms + Legs (inner layer)
            AddBoxFaces(faces, skin, -4, -16, -4, 8, 8, 8, new Rectangle[] {
                new Rectangle(8,8,8,8), new Rectangle(24,8,8,8), new Rectangle(8,0,8,8),
                new Rectangle(16,0,8,8), new Rectangle(0,8,8,8), new Rectangle(16,8,8,8)
            }, cx, cy, scale, cyR, syR, cxR, sxR);

            AddBoxFaces(faces, skin, -4, -8, -2, 8, 12, 4, new Rectangle[] {
                new Rectangle(20,20,8,12), new Rectangle(32,20,8,12), new Rectangle(20,16,8,4),
                new Rectangle(28,16,8,4), new Rectangle(16,20,4,12), new Rectangle(28,20,4,12)
            }, cx, cy, scale, cyR, syR, cxR, sxR);

            float waveOffset = PoseMode == "wave" ? -4.5f : 0f;
            AddBoxFaces(faces, skin, rArmX, -8, -2, aw, 12, 4, new Rectangle[] {
                new Rectangle(44,20,aw,12), new Rectangle(48+aw,20,aw,12), new Rectangle(44,16,aw,4),
                new Rectangle(44+aw,16,aw,4), new Rectangle(40,20,4,12), new Rectangle(44+aw,20,4,12)
            }, cx, cy, scale, cyR, syR, cxR, sxR);

            AddBoxFaces(faces, skin, 4, -8 + waveOffset, -2, aw, 12, 4, modern64 ? new Rectangle[] {
                new Rectangle(36,52,aw,12), new Rectangle(40+aw,52,aw,12), new Rectangle(36,48,aw,4),
                new Rectangle(36+aw,48,aw,4), new Rectangle(32,52,4,12), new Rectangle(36+aw,52,4,12)
            } : new Rectangle[] {
                new Rectangle(44,20,aw,12), new Rectangle(48+aw,20,aw,12), new Rectangle(44,16,aw,4),
                new Rectangle(44+aw,16,aw,4), new Rectangle(40,20,4,12), new Rectangle(44+aw,20,4,12)
            }, cx, cy, scale, cyR, syR, cxR, sxR);

            AddBoxFaces(faces, skin, -4, 4, -2, 4, 12, 4, new Rectangle[] {
                new Rectangle(4,20,4,12), new Rectangle(12,20,4,12), new Rectangle(4,16,4,4),
                new Rectangle(8,16,4,4), new Rectangle(0,20,4,12), new Rectangle(8,20,4,12)
            }, cx, cy, scale, cyR, syR, cxR, sxR);

            AddBoxFaces(faces, skin, 0, 4, -2, 4, 12, 4, modern64 ? new Rectangle[] {
                new Rectangle(20,52,4,12), new Rectangle(28,52,4,12), new Rectangle(20,48,4,4),
                new Rectangle(24,48,4,4), new Rectangle(16,52,4,12), new Rectangle(24,52,4,12)
            } : new Rectangle[] {
                new Rectangle(4,20,4,12), new Rectangle(12,20,4,12), new Rectangle(4,16,4,4),
                new Rectangle(8,16,4,4), new Rectangle(0,20,4,12), new Rectangle(8,20,4,12)
            }, cx, cy, scale, cyR, syR, cxR, sxR);

            // Outer layers
            if (ShowHat)
            {
                AddBoxFaces(faces, skin, -4.45f, -16.45f, -4.45f, 8.9f, 8.9f, 8.9f, new Rectangle[] {
                    new Rectangle(40,8,8,8), new Rectangle(56,8,8,8), new Rectangle(40,0,8,8),
                    new Rectangle(48,0,8,8), new Rectangle(32,8,8,8), new Rectangle(48,8,8,8)
                }, cx, cy, scale, cyR, syR, cxR, sxR);
            }

            if (modern64 && ShowJacket)
            {
                AddBoxFaces(faces, skin, -4.3f, -8.3f, -2.3f, 8.6f, 12.6f, 4.6f, new Rectangle[] {
                    new Rectangle(20,36,8,12), new Rectangle(32,36,8,12), new Rectangle(20,32,8,4),
                    new Rectangle(28,32,8,4), new Rectangle(16,36,4,12), new Rectangle(28,36,4,12)
                }, cx, cy, scale, cyR, syR, cxR, sxR);
            }

            if (modern64 && ShowSleeves)
            {
                AddBoxFaces(faces, skin, rArmX - 0.25f, -8.25f, -2.25f, aw + 0.5f, 12.5f, 4.5f, new Rectangle[] {
                    new Rectangle(44,36,aw,12), new Rectangle(48+aw,36,aw,12), new Rectangle(44,32,aw,4),
                    new Rectangle(44+aw,32,aw,4), new Rectangle(40,36,4,12), new Rectangle(44+aw,36,4,12)
                }, cx, cy, scale, cyR, syR, cxR, sxR);
                AddBoxFaces(faces, skin, 3.75f, -8.25f + waveOffset, -2.25f, aw + 0.5f, 12.5f, 4.5f, new Rectangle[] {
                    new Rectangle(52,52,aw,12), new Rectangle(56+aw,52,aw,12), new Rectangle(52,48,aw,4),
                    new Rectangle(52+aw,48,aw,4), new Rectangle(48,52,4,12), new Rectangle(52+aw,52,4,12)
                }, cx, cy, scale, cyR, syR, cxR, sxR);
            }

            if (modern64 && ShowPants)
            {
                AddBoxFaces(faces, skin, -4.25f, 3.75f, -2.25f, 4.5f, 12.5f, 4.5f, new Rectangle[] {
                    new Rectangle(4,36,4,12), new Rectangle(12,36,4,12), new Rectangle(4,32,4,4),
                    new Rectangle(8,32,4,4), new Rectangle(0,36,4,12), new Rectangle(8,36,4,12)
                }, cx, cy, scale, cyR, syR, cxR, sxR);
                AddBoxFaces(faces, skin, -0.25f, 3.75f, -2.25f, 4.5f, 12.5f, 4.5f, new Rectangle[] {
                    new Rectangle(4,52,4,12), new Rectangle(12,52,4,12), new Rectangle(4,48,4,4),
                    new Rectangle(8,48,4,4), new Rectangle(0,52,4,12), new Rectangle(8,52,4,12)
                }, cx, cy, scale, cyR, syR, cxR, sxR);
            }

            faces.Sort(delegate(FaceQuad a, FaceQuad b) { return a.Depth.CompareTo(b.Depth); });

            g.InterpolationMode = InterpolationMode.NearestNeighbor;
            g.PixelOffsetMode = PixelOffsetMode.Half;

            foreach (FaceQuad fq in faces)
            {
                if (fq.Tex == null || fq.Src.Right > fq.Tex.Width || fq.Src.Bottom > fq.Tex.Height) continue;
                PointF[] dest = new PointF[] { fq.P0, fq.P1, fq.P3 };
                g.DrawImage(fq.Tex, dest, fq.Src, GraphicsUnit.Pixel);
            }

            if (!string.IsNullOrEmpty(Caption))
            {
                using (Font f = new Font("Segoe UI", 9.5f, FontStyle.Bold))
                using (SolidBrush txtBr = new SolidBrush(Color.White))
                using (SolidBrush pillBr = new SolidBrush(Color.FromArgb(190, 14, 16, 22)))
                {
                    SizeF sz = g.MeasureString(Caption, f);
                    float px = (Width - sz.Width - 20f) / 2f;
                    g.FillRectangle(pillBr, px, 12f, sz.Width + 20f, 24f);
                    g.DrawString(Caption, f, txtBr, px + 10f, 15f);
                }
            }
        }
    }

    // Real TCP Minecraft Server List Ping (SLP) client (no fake status/player counts)
    public static class ServerPinger
    {
        private static readonly JavaScriptSerializer Json = new JavaScriptSerializer();

        private static void WriteVarInt(Stream s, int value)
        {
            uint u = (uint)value;
            while ((u & 0xffffff80u) != 0)
            {
                s.WriteByte((byte)((u & 0x7fu) | 0x80u));
                u >>= 7;
            }
            s.WriteByte((byte)u);
        }

        private static int ReadVarInt(Stream s)
        {
            int numRead = 0;
            int result = 0;
            int read;
            do
            {
                read = s.ReadByte();
                if (read < 0) throw new EndOfStreamException();
                int value = (read & 0x7f);
                result |= (value << (7 * numRead));
                numRead++;
                if (numRead > 5) throw new Exception("VarInt too big");
            } while ((read & 0x80) != 0);
            return result;
        }

        private static void WriteMcString(Stream s, string str)
        {
            byte[] b = Encoding.UTF8.GetBytes(str);
            WriteVarInt(s, b.Length);
            s.Write(b, 0, b.Length);
        }

        private static string ExtractMotd(object desc)
        {
            if (desc == null) return "";
            if (desc is string) return Regex.Replace((string)desc, "\u00A7.", "").Trim();
            Dictionary<string, object> d = desc as Dictionary<string, object>;
            if (d == null) return desc.ToString();
            StringBuilder sb = new StringBuilder();
            if (d.ContainsKey("text") && d["text"] != null) sb.Append(d["text"].ToString());
            if (d.ContainsKey("extra") && d["extra"] is IList)
            {
                foreach (object part in (IList)d["extra"])
                {
                    sb.Append(ExtractMotd(part));
                }
            }
            return Regex.Replace(sb.ToString(), "\u00A7.", "").Trim();
        }

        public static ServerPingResult Ping(string address)
        {
            ServerPingResult res = new ServerPingResult { online = false, motd = "", versionName = "", error = "Unreachable" };
            if (string.IsNullOrWhiteSpace(address)) return res;

            string host = address.Trim();
            int port = 25565;
            int col = host.LastIndexOf(':');
            if (col > 0)
            {
                int p;
                if (int.TryParse(host.Substring(col + 1), out p) && p > 0 && p < 65536)
                {
                    port = p;
                    host = host.Substring(0, col);
                }
            }

            try
            {
                Stopwatch sw = Stopwatch.StartNew();
                using (TcpClient client = new TcpClient())
                {
                    IAsyncResult ar = client.BeginConnect(host, port, null, null);
                    if (!ar.AsyncWaitHandle.WaitOne(2600, false))
                    {
                        res.error = "Connection timed out";
                        return res;
                    }
                    client.EndConnect(ar);
                    client.ReceiveTimeout = 2600;
                    client.SendTimeout = 2600;

                    using (NetworkStream ns = client.GetStream())
                    {
                        using (MemoryStream hs = new MemoryStream())
                        {
                            WriteVarInt(hs, 0);
                            WriteVarInt(hs, 767);
                            WriteMcString(hs, host);
                            hs.WriteByte((byte)((port >> 8) & 0xff));
                            hs.WriteByte((byte)(port & 0xff));
                            WriteVarInt(hs, 1);
                            byte[] hsBytes = hs.ToArray();
                            WriteVarInt(ns, hsBytes.Length);
                            ns.Write(hsBytes, 0, hsBytes.Length);
                        }

                        ns.WriteByte(1);
                        ns.WriteByte(0);
                        ns.Flush();

                        int pktLen = ReadVarInt(ns);
                        int pktId = ReadVarInt(ns);
                        int jsonLen = ReadVarInt(ns);
                        byte[] buf = new byte[Math.Min(65536, Math.Max(0, jsonLen))];
                        int readTotal = 0;
                        while (readTotal < buf.Length)
                        {
                            int r = ns.Read(buf, readTotal, buf.Length - readTotal);
                            if (r <= 0) break;
                            readTotal += r;
                        }
                        sw.Stop();

                        string json = Encoding.UTF8.GetString(buf, 0, readTotal);
                        Dictionary<string, object> parsed = Json.Deserialize<Dictionary<string, object>>(json);
                        if (parsed != null)
                        {
                            res.online = true;
                            res.latencyMs = (int)Math.Max(1, sw.ElapsedMilliseconds);
                            res.error = "";
                            Dictionary<string, object> players = parsed.ContainsKey("players") ? parsed["players"] as Dictionary<string, object> : null;
                            if (players != null)
                            {
                                if (players.ContainsKey("online") && players["online"] != null) res.playersOnline = Convert.ToInt32(players["online"]);
                                if (players.ContainsKey("max") && players["max"] != null) res.playersMax = Convert.ToInt32(players["max"]);
                            }
                            Dictionary<string, object> ver = parsed.ContainsKey("version") ? parsed["version"] as Dictionary<string, object> : null;
                            if (ver != null && ver.ContainsKey("name") && ver["name"] != null)
                            {
                                res.versionName = ver["name"].ToString();
                            }
                            if (parsed.ContainsKey("description"))
                            {
                                res.motd = ExtractMotd(parsed["description"]);
                            }
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                res.error = ex.Message;
            }
            return res;
        }
    }

    // Native Windows Discord Rich Presence over Named Pipe (\\.\pipe\discord-ipc-0..5)
    public class DiscordRpcClient
    {
        private const string ClientId = "1580864417552400437";
        private readonly JavaScriptSerializer _json = new JavaScriptSerializer();
        private readonly object _pipeLock = new object();
        private NamedPipeClientStream _pipe;
        private bool _connected;
        private long _startEpoch;

        public bool IsConnected { get { return _connected; } }

        public DiscordRpcClient()
        {
            TimeSpan t = DateTime.UtcNow - new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc);
            _startEpoch = (long)t.TotalSeconds;
        }

        private bool EnsureConnected()
        {
            if (_connected && _pipe != null && _pipe.IsConnected) return true;
            DisposePipe();
            for (int i = 0; i <= 5; i++)
            {
                try
                {
                    NamedPipeClientStream p = new NamedPipeClientStream(".", "discord-ipc-" + i, PipeDirection.InOut, PipeOptions.None);
                    p.Connect(120);
                    _pipe = p;
                    Dictionary<string, object> hs = new Dictionary<string, object>();
                    hs["v"] = 1;
                    hs["client_id"] = ClientId;
                    SendFrame(0, _json.Serialize(hs));
                    _connected = true;
                    return true;
                }
                catch { }
            }
            _connected = false;
            return false;
        }

        private void SendFrame(int op, string jsonPayload)
        {
            byte[] data = Encoding.UTF8.GetBytes(jsonPayload);
            byte[] frame = new byte[8 + data.Length];
            BitConverter.GetBytes(op).CopyTo(frame, 0);
            BitConverter.GetBytes(data.Length).CopyTo(frame, 4);
            Buffer.BlockCopy(data, 0, frame, 8, data.Length);
            _pipe.Write(frame, 0, frame.Length);
            _pipe.Flush();
        }

        public void SetPresenceAsync(bool enabled, string details, string stateText)
        {
            ThreadPool.QueueUserWorkItem(delegate
            {
                lock (_pipeLock)
                {
                    if (!enabled)
                    {
                        DisposePipe();
                        return;
                    }
                    try
                    {
                        if (!EnsureConnected()) return;
                        Dictionary<string, object> timestamps = new Dictionary<string, object>();
                        timestamps["start"] = _startEpoch;

                        Dictionary<string, object> assets = new Dictionary<string, object>();
                        assets["large_text"] = "AscendX Minecraft Client";

                        Dictionary<string, object> activity = new Dictionary<string, object>();
                        activity["details"] = details;
                        activity["state"] = stateText;
                        activity["timestamps"] = timestamps;
                        activity["assets"] = assets;

                        Dictionary<string, object> args = new Dictionary<string, object>();
                        args["pid"] = Process.GetCurrentProcess().Id;
                        args["activity"] = activity;

                        Dictionary<string, object> cmd = new Dictionary<string, object>();
                        cmd["cmd"] = "SET_ACTIVITY";
                        cmd["args"] = args;
                        cmd["nonce"] = Guid.NewGuid().ToString("N");

                        SendFrame(1, _json.Serialize(cmd));
                    }
                    catch
                    {
                        DisposePipe();
                    }
                }
            });
        }

        public void DisposePipe()
        {
            _connected = false;
            try
            {
                if (_pipe != null) { _pipe.Dispose(); _pipe = null; }
            }
            catch { }
        }
    }

    public class AscendXMainForm : Form
    {
        [DllImport("user32.dll")]
        private static extern int SendMessage(IntPtr hWnd, int Msg, int wParam, int lParam);
        [DllImport("user32.dll")]
        private static extern bool ReleaseCapture();

        private readonly JavaScriptSerializer _json = new JavaScriptSerializer();
        private readonly DiscordRpcClient _rpc = new DiscordRpcClient();
        private ClientProfile _profile;
        private InstallPaths _paths;

        private readonly Dictionary<string, Bitmap> _skinBitmaps = new Dictionary<string, Bitmap>(StringComparer.OrdinalIgnoreCase);
        private readonly Dictionary<string, Bitmap> _capeBitmaps = new Dictionary<string, Bitmap>(StringComparer.OrdinalIgnoreCase);
        private readonly Dictionary<string, bool> _skinIsSlim = new Dictionary<string, bool>(StringComparer.OrdinalIgnoreCase);
        private readonly List<MojangVersionMeta> _mojangVersions = new List<MojangVersionMeta>();
        private readonly List<ModSearchItem> _searchResults = new List<ModSearchItem>();
        private readonly List<DownloadTaskRecord> _downloadHistory = new List<DownloadTaskRecord>();

        // Modern #0C0E12 / #15181F / #20242D / #ED4055 AscendX design palette
        private Color C_Bg = Color.FromArgb(12, 14, 18);
        private Color C_Rail = Color.FromArgb(17, 19, 25);
        private Color C_Surface = Color.FromArgb(21, 24, 31);
        private Color C_Surface2 = Color.FromArgb(32, 36, 45);
        private Color C_Border = Color.FromArgb(40, 46, 58);
        private Color C_Text = Color.FromArgb(244, 244, 245);
        private Color C_Muted = Color.FromArgb(146, 152, 165);
        private Color C_Accent = Color.FromArgb(237, 64, 85);
        private Color C_AccentFg = Color.White;
        private Color C_Good = Color.FromArgb(34, 197, 94);

        private string _activePage = "home";
        private volatile bool _isLaunching;
        private volatile bool _cancelLaunchRequested;
        private int _runningPid;
        private Form _hudWindow;
        private bool _crashDetected;

        // Core layout containers
        private Panel _railPanel;
        private Panel _headerPanel;
        private Panel _contentPanel;
        private Button[] _navButtons;
        private Label _hdrUserLbl;
        private PictureBox _hdrAvatar;
        private Label _hdrRpcLbl;
        private Button _hdrThemeBtn;

        // Home / Wardrobe / Profile controls
        private Skin3DControl _activeSkin3D;
        private ComboBox _cmbVersion;
        private ComboBox _cmbLoader;
        private Button _btnPlay;
        private Button _btnCancelPlay;
        private ProgressBar _launchBar;
        private Label _lblLaunchStatus;
        private TextBox _txtGameConsole;

        // Discover / Mods controls
        private FlowLayoutPanel _modListFlow;
        private TextBox _txtModSearch;
        private ComboBox _cmbModType;
        private ComboBox _cmbModSort;
        private Label _lblExploreStatus;
        private string _installedSubFolder = "mods";

        public AscendXMainForm()
        {
            _json.MaxJsonLength = 32 * 1024 * 1024;
            ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072 | (SecurityProtocolType)768;

            _paths = LoadInstallPaths();
            _profile = LoadOrDefaultProfile();
            ApplyPalette();

            Text = "AscendX Client";
            FormBorderStyle = FormBorderStyle.None;
            Size = new Size(1240, 780);
            MinimumSize = new Size(1020, 660);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = C_Bg;
            ForeColor = C_Text;
            Font = new Font("Segoe UI", 9.5f);
            DoubleBuffered = true;

            BuildChrome();
            RenderPage("home");

            Load += delegate
            {
                FetchVersionsAsync();
                RefreshAllSkinsAsync();
                UpdateDiscordPresence("Idle in Launcher");
            };
            FormClosed += delegate { _rpc.DisposePipe(); };
        }

        private void ApplyPalette()
        {
            if (_profile != null && _profile.theme_surface == "light")
            {
                C_Bg = Color.FromArgb(241, 245, 249);
                C_Rail = Color.FromArgb(226, 232, 240);
                C_Surface = Color.White;
                C_Surface2 = Color.FromArgb(241, 245, 249);
                C_Border = Color.FromArgb(203, 213, 225);
                C_Text = Color.FromArgb(15, 23, 42);
                C_Muted = Color.FromArgb(100, 116, 139);
            }
            else if (_profile != null && _profile.theme_surface == "oled")
            {
                C_Bg = Color.Black;
                C_Rail = Color.FromArgb(8, 9, 12);
                C_Surface = Color.FromArgb(16, 18, 24);
                C_Surface2 = Color.FromArgb(28, 32, 40);
                C_Border = Color.FromArgb(38, 43, 54);
                C_Text = Color.FromArgb(244, 244, 245);
                C_Muted = Color.FromArgb(146, 152, 165);
            }
            else
            {
                C_Bg = Color.FromArgb(12, 14, 18);
                C_Rail = Color.FromArgb(17, 19, 25);
                C_Surface = Color.FromArgb(21, 24, 31);
                C_Surface2 = Color.FromArgb(32, 36, 45);
                C_Border = Color.FromArgb(40, 46, 58);
                C_Text = Color.FromArgb(244, 244, 245);
                C_Muted = Color.FromArgb(146, 152, 165);
            }

            if (_profile != null && _profile.theme_accent == "orange")
            {
                C_Accent = Color.FromArgb(249, 115, 22);
                C_AccentFg = Color.White;
            }
            else
            {
                C_Accent = Color.FromArgb(237, 64, 85);
                C_AccentFg = Color.White;
            }

            BackColor = C_Bg;
            ForeColor = C_Text;
        }

        private string AppDataDir()
        {
            string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "AscendXClient", "data");
            Directory.CreateDirectory(dir);
            return dir;
        }

        private InstallPaths LoadInstallPaths()
        {
            try
            {
                string f1 = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "install-paths.json");
                if (File.Exists(f1)) { InstallPaths p = _json.Deserialize<InstallPaths>(File.ReadAllText(f1, Encoding.UTF8)); if (p != null) return p; }
                string f2 = Path.Combine(AppDataDir(), "install-paths.json");
                if (File.Exists(f2)) { InstallPaths p = _json.Deserialize<InstallPaths>(File.ReadAllText(f2, Encoding.UTF8)); if (p != null) return p; }
            }
            catch { }
            return new InstallPaths();
        }

        private string ResolveGameDataRoot()
        {
            if (_profile != null && !string.IsNullOrWhiteSpace(_profile.custom_game_dir))
            {
                Directory.CreateDirectory(_profile.custom_game_dir);
                return _profile.custom_game_dir;
            }
            if (_paths != null && !string.IsNullOrWhiteSpace(_paths.game_data_dir))
            {
                Directory.CreateDirectory(_paths.game_data_dir);
                return _paths.game_data_dir;
            }
            string def = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), ".ascendx-minecraft");
            Directory.CreateDirectory(def);
            return def;
        }

        private static int InferJavaMajor(string versionId)
        {
            if (string.IsNullOrWhiteSpace(versionId)) return 21;
            string v = versionId.Trim();
            if (v.StartsWith("26.") || v.StartsWith("26-") || v.StartsWith("26w")) return 25;
            if (v.StartsWith("25w")) return 21;
            Match m = Regex.Match(v, @"^1\.(\d+)(?:\.(\d+))?");
            if (m.Success)
            {
                int minor = int.Parse(m.Groups[1].Value);
                int patch = m.Groups[2].Success ? int.Parse(m.Groups[2].Value) : 0;
                if (minor >= 21 || (minor == 20 && patch >= 5)) return 21;
                if (minor >= 17) return 17;
                return 8;
            }
            return 21;
        }

        private int GetJavaMajorVersion(string javaExePath)
        {
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo
                {
                    FileName = javaExePath,
                    Arguments = "-version",
                    RedirectStandardError = true,
                    RedirectStandardOutput = true,
                    UseShellExecute = false,
                    CreateNoWindow = true
                };
                using (Process p = Process.Start(psi))
                {
                    string outText = p.StandardError.ReadToEnd() + "\n" + p.StandardOutput.ReadToEnd();
                    p.WaitForExit(2000);
                    int idx = outText.IndexOf("version \"", StringComparison.OrdinalIgnoreCase);
                    if (idx >= 0)
                    {
                        int q1 = idx + 9;
                        int q2 = outText.IndexOf('"', q1);
                        if (q2 > q1)
                        {
                            string verStr = outText.Substring(q1, q2 - q1);
                            if (verStr.StartsWith("1.8")) return 8;
                            string[] pts = verStr.Split('.', '-', '_', '+');
                            int maj;
                            if (pts.Length > 0 && int.TryParse(pts[0], out maj)) return maj;
                        }
                    }
                }
            }
            catch { }
            return 0;
        }

        private string ResolveJavaBinary(int requiredMajor)
        {
            if (_profile != null && !string.IsNullOrWhiteSpace(_profile.custom_java_path) && File.Exists(_profile.custom_java_path))
            {
                if (requiredMajor <= 0 || GetJavaMajorVersion(_profile.custom_java_path) >= requiredMajor)
                    return _profile.custom_java_path;
            }
            if (requiredMajor > 0)
            {
                string exactRuntime = Path.Combine(ResolveGameDataRoot(), "runtime", "java-" + requiredMajor, "bin", "java.exe");
                if (File.Exists(exactRuntime)) return exactRuntime;
            }
            if (_paths != null && !string.IsNullOrWhiteSpace(_paths.java_path) && File.Exists(_paths.java_path))
            {
                if (requiredMajor <= 0 || GetJavaMajorVersion(_paths.java_path) == requiredMajor)
                    return _paths.java_path;
            }
            foreach (int candMaj in new int[] { 25, 21, 17, 8 })
            {
                if (requiredMajor > 0 && candMaj != requiredMajor) continue;
                string localJ = Path.Combine(ResolveGameDataRoot(), "runtime", "java-" + candMaj, "bin", "java.exe");
                if (File.Exists(localJ)) return localJ;
            }

            string[] roots = new string[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Eclipse Adoptium"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Java"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Zulu")
            };
            foreach (string r in roots)
            {
                try
                {
                    if (!Directory.Exists(r)) continue;
                    string[] hits = Directory.GetFiles(r, "java.exe", SearchOption.AllDirectories);
                    if (hits != null)
                    {
                        foreach (string h in hits)
                        {
                            if (requiredMajor <= 0 || GetJavaMajorVersion(h) == requiredMajor) return h;
                        }
                    }
                }
                catch { }
            }
            string pathEnv = Environment.GetEnvironmentVariable("PATH") ?? "";
            foreach (string seg in pathEnv.Split(';'))
            {
                try
                {
                    if (string.IsNullOrWhiteSpace(seg)) continue;
                    string cand = Path.Combine(seg.Trim(), "java.exe");
                    if (File.Exists(cand) && (requiredMajor <= 0 || GetJavaMajorVersion(cand) == requiredMajor)) return cand;
                }
                catch { }
            }
            return null;
        }

        private string ResolveJavaBinary()
        {
            return ResolveJavaBinary(0);
        }

        private static string GenerateOfflineUuid(string username)
        {
            byte[] input = Encoding.UTF8.GetBytes("OfflinePlayer:" + username.Trim());
            using (MD5 md5 = MD5.Create())
            {
                byte[] hash = md5.ComputeHash(input);
                hash[6] = (byte)((hash[6] & 0x0f) | 0x30);
                hash[8] = (byte)((hash[8] & 0x3f) | 0x80);
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < hash.Length; i++)
                {
                    sb.Append(hash[i].ToString("x2"));
                    if (i == 3 || i == 5 || i == 7 || i == 9) sb.Append('-');
                }
                return sb.ToString();
            }
        }

        private ClientProfile LoadOrDefaultProfile()
        {
            string f = Path.Combine(AppDataDir(), "ascendx-profile.json");
            try
            {
                if (File.Exists(f))
                {
                    ClientProfile p = _json.Deserialize<ClientProfile>(File.ReadAllText(f, Encoding.UTF8));
                    if (p != null) { EnsureDefaults(p); return p; }
                }
            }
            catch { }
            ClientProfile def = new ClientProfile();
            EnsureDefaults(def);
            return def;
        }

        private void EnsureDefaults(ClientProfile p)
        {
            if (p.accounts == null || p.accounts.Count == 0)
            {
                p.accounts = new List<AccountEntry>
                {
                    new AccountEntry { username = "Steve", mode = "Offline", uuid = GenerateOfflineUuid("Steve"), skin_model = "classic" }
                };
            }
            if (p.profiles == null || p.profiles.Count == 0)
            {
                p.profiles = new List<ProfileEntry>
                {
                    new ProfileEntry { id = "main-26-4", name = "AscendX Latest 26.4", version = "26.4", loader = "Fabric", renderer = "Vulkan", ram_mb = 4096, jvm_preset = "ZGC Low-Latency" },
                    new ProfileEntry { id = "smp-1-21-11", name = "SMP 1.21.11 LTS", version = "1.21.11", loader = "Fabric", renderer = "Vulkan", ram_mb = 4096, jvm_preset = "G1GC Balanced" },
                    new ProfileEntry { id = "pvp-1-8-9", name = "Classic 1.8.9 PvP", version = "1.8.9", loader = "Vanilla", renderer = "OpenGl", ram_mb = 2048, jvm_preset = "Minimal Flags" }
                };
            }
            if (p.servers == null || p.servers.Count == 0)
            {
                p.servers = new List<ServerEntry>
                {
                    new ServerEntry { name = "Hypixel Network", address = "mc.hypixel.net", note = "Competitive Minigames" },
                    new ServerEntry { name = "MCC Island", address = "play.mccisland.net", note = "Modern Fabric Mini-Games" },
                    new ServerEntry { name = "Minemen Club", address = "minemen.club", note = "Practice PvP" }
                };
            }
            if (p.builtin_mods == null || p.builtin_mods.Count == 0)
            {
                p.builtin_mods = new List<BuiltInModEntry>
                {
                    new BuiltInModEntry { id = "keystrokes", name = "Keystrokes HUD", enabled = true },
                    new BuiltInModEntry { id = "fps", name = "FPS & Ping Overlay", enabled = true },
                    new BuiltInModEntry { id = "coords", name = "Coordinates & Biome", enabled = true },
                    new BuiltInModEntry { id = "togglesprint", name = "ToggleSprint", enabled = true },
                    new BuiltInModEntry { id = "armor", name = "Armor Status HUD", enabled = true },
                    new BuiltInModEntry { id = "zoom", name = "Smooth Zoom", enabled = true }
                };
            }
            if (p.creator == null)
            {
                p.creator = new CreatorSettings
                {
                    show_chat = true, show_views = true, show_subs = true, show_likes = true,
                    show_timer = true, show_goal = true, show_announcements = true, sound_enabled = true,
                    goal_title = "Stream Goal", goal_current = 0, goal_target = 100,
                    twitch_enabled = true, youtube_enabled = true, kick_enabled = true
                };
            }
            if (p.installed_mods == null) p.installed_mods = new List<string>();
            if (string.IsNullOrWhiteSpace(p.selected_version)) p.selected_version = "26.4";
            if (string.IsNullOrWhiteSpace(p.selected_loader)) p.selected_loader = "Fabric";
            if (string.IsNullOrWhiteSpace(p.renderer)) p.renderer = "Vulkan";
            if (string.IsNullOrWhiteSpace(p.present_mode)) p.present_mode = "Mailbox";
            if (string.IsNullOrWhiteSpace(p.jvm_preset)) p.jvm_preset = "G1GC Balanced";
            if (string.IsNullOrWhiteSpace(p.theme_accent)) p.theme_accent = "rose";
            if (string.IsNullOrWhiteSpace(p.theme_surface)) p.theme_surface = "dark";
            p.show_hat_layer = true;
            p.show_jacket_layer = true;
            p.show_cape = true;
            if (p.chunk_threads <= 0) p.chunk_threads = 6;
            if (p.ram_mb <= 0) p.ram_mb = 4096;
            if (p.win_width <= 0) p.win_width = 1280;
            if (p.win_height <= 0) p.win_height = 720;
            if (string.IsNullOrWhiteSpace(p.custom_game_dir) && _paths != null) p.custom_game_dir = _paths.game_data_dir;
            if (string.IsNullOrWhiteSpace(p.custom_java_path) && _paths != null) p.custom_java_path = _paths.java_path;
        }

        private void SaveProfile()
        {
            try
            {
                File.WriteAllText(Path.Combine(AppDataDir(), "ascendx-profile.json"), _json.Serialize(_profile), Encoding.UTF8);
            }
            catch { }
        }

        private AccountEntry ActiveAccount()
        {
            int idx = Math.Max(0, Math.Min(_profile.active_account_idx, _profile.accounts.Count - 1));
            return _profile.accounts[idx];
        }

        private void UpdateDiscordPresence(string customState)
        {
            AccountEntry acc = ActiveAccount();
            string details = _runningPid > 0
                ? string.Format("Playing {0} ({1} · {2})", _profile.selected_version, _profile.selected_loader, _profile.renderer)
                : string.Format("AscendX Client · {0}", _profile.selected_version);
            string stateLine = string.IsNullOrEmpty(customState)
                ? string.Format("Player: {0}", acc.username)
                : customState;
            _rpc.SetPresenceAsync(_profile.discord_rpc, details, stateLine);
            SafeUi(delegate
            {
                if (_hdrRpcLbl != null)
                {
                    if (!_profile.discord_rpc)
                    {
                        _hdrRpcLbl.Text = "RPC Off";
                        _hdrRpcLbl.ForeColor = C_Muted;
                    }
                    else if (_rpc.IsConnected)
                    {
                        _hdrRpcLbl.Text = "Discord IPC Connected";
                        _hdrRpcLbl.ForeColor = C_Good;
                    }
                    else
                    {
                        _hdrRpcLbl.Text = "Discord IPC Ready";
                        _hdrRpcLbl.ForeColor = C_Muted;
                    }
                }
            });
        }

        private void SafeUi(Action act)
        {
            if (IsDisposed) return;
            if (InvokeRequired)
            {
                try { BeginInvoke(act); } catch { }
            }
            else act();
        }

        private static string RedactLog(string line)
        {
            if (string.IsNullOrEmpty(line)) return line;
            string s = Regex.Replace(line, @"(--accessToken\s+)(?:""[^""]*""|\S+)", "$1[REDACTED]", RegexOptions.IgnoreCase);
            s = Regex.Replace(s, @"(Bearer\s+)[A-Za-z0-9._~+/-]+=*", "$1[REDACTED]", RegexOptions.IgnoreCase);
            return s;
        }

        private void RefreshAllSkinsAsync()
        {
            foreach (AccountEntry a in _profile.accounts)
            {
                FetchSkinForAccountAsync(a, false);
            }
        }

        private void FetchSkinForAccountAsync(AccountEntry acc, bool forceNetwork)
        {
            if (acc == null || string.IsNullOrWhiteSpace(acc.username)) return;
            ThreadPool.QueueUserWorkItem(delegate
            {
                string key = acc.username;
                Bitmap loaded = null;
                Bitmap loadedCape = null;
                bool slim = acc.skin_model == "slim";

                if (!string.IsNullOrWhiteSpace(acc.custom_skin_path) && File.Exists(acc.custom_skin_path))
                {
                    try
                    {
                        using (Bitmap raw = new Bitmap(acc.custom_skin_path))
                        {
                            loaded = new Bitmap(raw);
                            slim = SkinTools.DetectSlimAlpha(loaded);
                            acc.skin_model = slim ? "slim" : "classic";
                        }
                    }
                    catch { }
                }

                string cacheDir = Path.Combine(AppDataDir(), "skins");
                Directory.CreateDirectory(cacheDir);
                string cacheFile = Path.Combine(cacheDir, key.ToLowerInvariant() + ".png");
                string capeFile = Path.Combine(cacheDir, key.ToLowerInvariant() + "_cape.png");
                if (loaded == null && !forceNetwork && File.Exists(cacheFile) && (DateTime.UtcNow - File.GetLastWriteTimeUtc(cacheFile)).TotalHours < 24)
                {
                    try { using (Bitmap raw = new Bitmap(cacheFile)) { loaded = new Bitmap(raw); } } catch { }
                    if (File.Exists(capeFile))
                    {
                        try { using (Bitmap rc = new Bitmap(capeFile)) { loadedCape = new Bitmap(rc); } } catch { }
                    }
                }

                if (loaded == null && !key.Equals("Steve", StringComparison.OrdinalIgnoreCase) && !key.Equals("Alex", StringComparison.OrdinalIgnoreCase))
                {
                    try
                    {
                        using (WebClient wc = new WebClient())
                        {
                            wc.Headers.Add("User-Agent", "AscendX-Client/1.0");
                            string uJson = wc.DownloadString("https://api.mojang.com/users/profiles/minecraft/" + Uri.EscapeDataString(key));
                            Dictionary<string, object> uObj = _json.Deserialize<Dictionary<string, object>>(uJson);
                            string id = SafeStr(uObj, "id");
                            if (!string.IsNullOrEmpty(id))
                            {
                                string pJson = wc.DownloadString("https://sessionserver.mojang.com/session/minecraft/profile/" + Uri.EscapeDataString(id));
                                Dictionary<string, object> pObj = _json.Deserialize<Dictionary<string, object>>(pJson);
                                object[] props = SafeArr(pObj, "properties");
                                if (props != null)
                                {
                                    foreach (object pr in props)
                                    {
                                        Dictionary<string, object> pd = pr as Dictionary<string, object>;
                                        if (SafeStr(pd, "name") == "textures")
                                        {
                                            string b64 = SafeStr(pd, "value");
                                            if (string.IsNullOrEmpty(b64)) continue;
                                            string decoded = Encoding.UTF8.GetString(Convert.FromBase64String(b64));
                                            Dictionary<string, object> tex = _json.Deserialize<Dictionary<string, object>>(decoded);
                                            Dictionary<string, object> texs = SafeDict(tex, "textures");
                                            Dictionary<string, object> sk = SafeDict(texs, "SKIN");
                                            Dictionary<string, object> cp = SafeDict(texs, "CAPE");
                                            Dictionary<string, object> meta = SafeDict(sk, "metadata");
                                            if (SafeStr(meta, "model") == "slim")
                                            {
                                                slim = true;
                                                acc.skin_model = "slim";
                                            }
                                            string pngUrl = SafeStr(sk, "url");
                                            if (!string.IsNullOrEmpty(pngUrl))
                                            {
                                                byte[] pngBytes = wc.DownloadData(pngUrl.Replace("http://", "https://"));
                                                File.WriteAllBytes(cacheFile, pngBytes);
                                                using (MemoryStream ms = new MemoryStream(pngBytes))
                                                using (Bitmap raw = new Bitmap(ms))
                                                {
                                                    loaded = new Bitmap(raw);
                                                }
                                            }
                                            string cpUrl = SafeStr(cp, "url");
                                            if (!string.IsNullOrEmpty(cpUrl))
                                            {
                                                byte[] cpBytes = wc.DownloadData(cpUrl.Replace("http://", "https://"));
                                                File.WriteAllBytes(capeFile, cpBytes);
                                                using (MemoryStream ms = new MemoryStream(cpBytes))
                                                using (Bitmap rawc = new Bitmap(ms))
                                                {
                                                    loadedCape = new Bitmap(rawc);
                                                }
                                            }
                                            break;
                                        }
                                    }
                                }
                            }
                        }
                    }
                    catch { }
                }

                if (loaded == null)
                {
                    if (key.Equals("Alex", StringComparison.OrdinalIgnoreCase)) slim = true;
                    else if (key.Equals("Steve", StringComparison.OrdinalIgnoreCase)) slim = false;
                    loaded = SkinTools.BuildDefaultSkin(slim);
                }

                lock (_skinBitmaps)
                {
                    _skinBitmaps[key] = loaded;
                    if (loadedCape != null) _capeBitmaps[key] = loadedCape;
                    _skinIsSlim[key] = slim;
                }

                SafeUi(UpdateAccountVisuals);
            });
        }

        private void UpdateAccountVisuals()
        {
            AccountEntry acc = ActiveAccount();
            Bitmap skin = null;
            Bitmap cape = null;
            bool slim = acc.skin_model == "slim";
            lock (_skinBitmaps)
            {
                if (_skinBitmaps.ContainsKey(acc.username)) skin = _skinBitmaps[acc.username];
                if (_capeBitmaps.ContainsKey(acc.username)) cape = _capeBitmaps[acc.username];
                if (_skinIsSlim.ContainsKey(acc.username)) slim = _skinIsSlim[acc.username];
            }
            if (skin == null) skin = SkinTools.BuildDefaultSkin(slim);

            if (_hdrUserLbl != null) _hdrUserLbl.Text = acc.username;
            if (_hdrAvatar != null)
            {
                Image prevImg = _hdrAvatar.Image;
                _hdrAvatar.Image = SkinTools.ExtractHeadAvatar(skin, 22);
                if (prevImg != null) prevImg.Dispose();
            }
            if (_activeSkin3D != null && !_activeSkin3D.IsDisposed)
            {
                _activeSkin3D.SkinBitmap = skin;
                _activeSkin3D.CapeBitmap = cape;
                _activeSkin3D.IsSlim = slim;
                _activeSkin3D.ShowHat = _profile.show_hat_layer;
                _activeSkin3D.ShowJacket = _profile.show_jacket_layer;
                _activeSkin3D.ShowCape = _profile.show_cape;
                _activeSkin3D.AccentColor = C_Accent;
                _activeSkin3D.Caption = acc.username;
                _activeSkin3D.Invalidate();
            }
        }

        private void FetchVersionsAsync()
        {
            ThreadPool.QueueUserWorkItem(delegate
            {
                List<MojangVersionMeta> fetched = new List<MojangVersionMeta>();
                try
                {
                    using (WebClient wc = new WebClient())
                    {
                        wc.Headers.Add("User-Agent", "AscendX-Client/1.0");
                        string raw = wc.DownloadString("https://piston-meta.mojang.com/mc/game/version_manifest_v2.json");
                        Dictionary<string, object> obj = _json.Deserialize<Dictionary<string, object>>(raw);
                        object[] list = SafeArr(obj, "versions");
                        if (list != null)
                        {
                            foreach (object item in list)
                            {
                                Dictionary<string, object> d = item as Dictionary<string, object>;
                                string id = SafeStr(d, "id");
                                string type = SafeStr(d, "type");
                                string url = SafeStr(d, "url");
                                if (!string.IsNullOrEmpty(id) && (type == "release" || type == "snapshot"))
                                {
                                    fetched.Add(new MojangVersionMeta { id = id, type = type, url = url });
                                }
                            }
                        }
                    }
                }
                catch { }

                if (fetched.Count == 0)
                {
                    string[] fallback = new string[] { "26.4", "26.3", "26.1.2", "1.21.11", "1.21.5", "1.21.4", "1.21.1", "1.20.4", "1.20.1", "1.19.4", "1.18.2", "1.16.5", "1.12.2", "1.8.9", "1.7.10" };
                    foreach (string v in fallback) fetched.Add(new MojangVersionMeta { id = v, type = "release" });
                }

                lock (_mojangVersions)
                {
                    _mojangVersions.Clear();
                    _mojangVersions.AddRange(fetched);
                }
                SafeUi(PopulateVersionCombo);
            });
        }

        private void PopulateVersionCombo()
        {
            if (_cmbVersion == null) return;
            _cmbVersion.BeginUpdate();
            _cmbVersion.Items.Clear();
            lock (_mojangVersions)
            {
                foreach (MojangVersionMeta v in _mojangVersions)
                {
                    if (_profile.show_snapshots || v.type == "release") _cmbVersion.Items.Add(v.id);
                }
            }
            if (_cmbVersion.Items.Count == 0) _cmbVersion.Items.Add(_profile.selected_version);
            if (_cmbVersion.Items.Contains(_profile.selected_version))
                _cmbVersion.SelectedItem = _profile.selected_version;
            else
                _cmbVersion.SelectedIndex = 0;
            _cmbVersion.EndUpdate();
        }

        private Button MakeFlatBtn(string text, bool primary)
        {
            Button b = new Button();
            b.Text = text;
            b.FlatStyle = FlatStyle.Flat;
            b.FlatAppearance.BorderSize = primary ? 0 : 1;
            b.FlatAppearance.BorderColor = C_Border;
            b.BackColor = primary ? C_Accent : C_Surface2;
            b.ForeColor = primary ? C_AccentFg : C_Text;
            b.Font = new Font("Segoe UI", 9.2f, FontStyle.Bold);
            b.Cursor = Cursors.Hand;
            return b;
        }

        private void DragFormOnMouseDown(object sender, MouseEventArgs e)
        {
            if (e.Button == MouseButtons.Left)
            {
                ReleaseCapture();
                SendMessage(Handle, 0xA1, 0x2, 0);
            }
        }

        private void BuildChrome()
        {
            int railW = _profile.sidebar_collapsed ? 68 : 196;
            _railPanel = new Panel { Dock = DockStyle.Left, Width = railW, BackColor = C_Rail };
            _headerPanel = new Panel { Dock = DockStyle.Top, Height = 52, BackColor = C_Bg };
            _contentPanel = new Panel { Dock = DockStyle.Fill, BackColor = C_Bg, Padding = new Padding(18) };

            Controls.Add(_contentPanel);
            Controls.Add(_headerPanel);
            Controls.Add(_railPanel);

            // Brand logo + Collapse button
            Label logo = new Label
            {
                Text = "AX",
                Size = new Size(34, 34),
                Location = new Point(16, 12),
                BackColor = C_Accent,
                ForeColor = C_AccentFg,
                TextAlign = ContentAlignment.MiddleCenter,
                Font = new Font("Segoe UI", 11.5f, FontStyle.Bold)
            };
            _railPanel.Controls.Add(logo);

            if (!_profile.sidebar_collapsed)
            {
                Label brandRail = new Label
                {
                    Text = "ASCENDX",
                    Location = new Point(58, 18),
                    AutoSize = true,
                    ForeColor = C_Text,
                    Font = new Font("Segoe UI", 10f, FontStyle.Bold)
                };
                _railPanel.Controls.Add(brandRail);
            }

            Button btnCollapse = MakeFlatBtn(_profile.sidebar_collapsed ? ">" : "<", false);
            btnCollapse.Size = new Size(26, 26);
            btnCollapse.Location = new Point(railW - 34, 16);
            btnCollapse.Click += delegate
            {
                _profile.sidebar_collapsed = !_profile.sidebar_collapsed;
                SaveProfile();
                Controls.Clear();
                BuildChrome();
                RenderPage(_activePage);
            };
            if (!_profile.sidebar_collapsed) _railPanel.Controls.Add(btnCollapse);

            string[][] navDefs = new string[][]
            {
                new string[] { "home", "Home" },
                new string[] { "instances", "Instances" },
                new string[] { "discover", "Discover" },
                new string[] { "mods", "Mods" },
                new string[] { "servers", "Servers" },
                new string[] { "wardrobe", "Wardrobe" },
                new string[] { "profile", "Profile" },
                new string[] { "friends", "Friends" },
                new string[] { "creator", "Creator" },
                new string[] { "downloads", "Downloads" },
                new string[] { "console", "Logs" },
                new string[] { "settings", "Settings" }
            };
            _navButtons = new Button[navDefs.Length];
            for (int i = 0; i < navDefs.Length; i++)
            {
                string key = navDefs[i][0];
                string lbl = _profile.sidebar_collapsed ? navDefs[i][1].Substring(0, 2).ToUpper() : navDefs[i][1];
                Button nb = new Button
                {
                    Text = lbl,
                    Tag = key,
                    Size = new Size(railW - 16, 36),
                    Location = new Point(8, 60 + i * 40),
                    FlatStyle = FlatStyle.Flat,
                    TextAlign = _profile.sidebar_collapsed ? ContentAlignment.MiddleCenter : ContentAlignment.MiddleLeft,
                    Padding = _profile.sidebar_collapsed ? new Padding(0) : new Padding(10, 0, 0, 0),
                    Font = new Font("Segoe UI", 9f, FontStyle.Bold),
                    Cursor = Cursors.Hand
                };
                nb.FlatAppearance.BorderSize = 0;
                nb.Click += delegate(object s, EventArgs ev)
                {
                    RenderPage((string)((Button)s).Tag);
                };
                _navButtons[i] = nb;
                _railPanel.Controls.Add(nb);
            }

            if (_profile.sidebar_collapsed)
            {
                btnCollapse.Location = new Point(21, 560);
                _railPanel.Controls.Add(btnCollapse);
            }

            // Borderless draggable top bar
            _headerPanel.MouseDown += DragFormOnMouseDown;

            Label hdrTitle = new Label
            {
                Text = "ASCENDX CLIENT",
                Location = new Point(16, 15),
                AutoSize = true,
                Font = new Font("Segoe UI", 10.5f, FontStyle.Bold),
                ForeColor = C_Text
            };
            hdrTitle.MouseDown += DragFormOnMouseDown;
            _headerPanel.Controls.Add(hdrTitle);

            _hdrRpcLbl = new Label
            {
                Text = "Discord IPC Ready",
                Location = new Point(156, 18),
                AutoSize = true,
                Font = new Font("Segoe UI", 8.5f),
                ForeColor = C_Muted
            };
            _headerPanel.Controls.Add(_hdrRpcLbl);

            Panel rightHdr = new Panel { Dock = DockStyle.Right, Width = 430, BackColor = C_Bg };
            _headerPanel.Controls.Add(rightHdr);

            _hdrThemeBtn = MakeFlatBtn(_profile.theme_accent == "orange" ? "Orange" : "Crimson", false);
            _hdrThemeBtn.Size = new Size(76, 28);
            _hdrThemeBtn.Location = new Point(4, 12);
            _hdrThemeBtn.Click += delegate
            {
                _profile.theme_accent = _profile.theme_accent == "orange" ? "rose" : "orange";
                SaveProfile();
                ApplyPalette();
                Controls.Clear();
                BuildChrome();
                RenderPage(_activePage);
            };
            rightHdr.Controls.Add(_hdrThemeBtn);

            Panel accPill = new Panel
            {
                Size = new Size(192, 30),
                BackColor = C_Surface,
                Location = new Point(88, 11),
                Cursor = Cursors.Hand
            };
            _hdrAvatar = new PictureBox { Size = new Size(22, 22), Location = new Point(6, 4), SizeMode = PictureBoxSizeMode.Zoom };
            _hdrUserLbl = new Label { Location = new Point(34, 6), Size = new Size(150, 18), ForeColor = C_Text, Font = new Font("Segoe UI", 8.8f, FontStyle.Bold) };
            accPill.Controls.Add(_hdrAvatar);
            accPill.Controls.Add(_hdrUserLbl);
            accPill.Click += delegate { RenderPage("profile"); };
            _hdrUserLbl.Click += delegate { RenderPage("profile"); };
            _hdrAvatar.Click += delegate { RenderPage("profile"); };
            rightHdr.Controls.Add(accPill);

            // Window Chrome Buttons (_, [], X)
            Button btnMin = MakeFlatBtn("_", false); btnMin.Size = new Size(34, 28); btnMin.Location = new Point(292, 12);
            btnMin.Click += delegate { WindowState = FormWindowState.Minimized; };
            Button btnMax = MakeFlatBtn("[]", false); btnMax.Size = new Size(38, 28); btnMax.Location = new Point(330, 12);
            btnMax.Click += delegate { WindowState = WindowState == FormWindowState.Maximized ? FormWindowState.Normal : FormWindowState.Maximized; };
            Button btnCls = MakeFlatBtn("X", true); btnCls.Size = new Size(40, 28); btnCls.Location = new Point(372, 12);
            btnCls.Click += delegate { Close(); };
            rightHdr.Controls.AddRange(new Control[] { btnMin, btnMax, btnCls });

            Panel hLine = new Panel { Dock = DockStyle.Bottom, Height = 1, BackColor = C_Border };
            _headerPanel.Controls.Add(hLine);
        }

        private void RenderPage(string page)
        {
            _activePage = page;
            _activeSkin3D = null;
            foreach (Button nb in _navButtons)
            {
                bool active = ((string)nb.Tag) == page;
                nb.BackColor = active ? C_Surface2 : C_Rail;
                nb.ForeColor = active ? C_Accent : C_Muted;
            }

            _contentPanel.SuspendLayout();
            _contentPanel.Controls.Clear();

            if (page == "home") BuildHomePage();
            else if (page == "instances") BuildInstancesPage();
            else if (page == "discover") BuildDiscoverPage(false);
            else if (page == "mods") BuildDiscoverPage(true);
            else if (page == "servers") BuildServersPage();
            else if (page == "wardrobe") BuildWardrobePage();
            else if (page == "profile") BuildProfilePage();
            else if (page == "friends") BuildFriendsPage();
            else if (page == "creator") BuildCreatorPage();
            else if (page == "downloads") BuildDownloadsPage();
            else if (page == "console") BuildConsolePage();
            else if (page == "settings") BuildSettingsPage();

            _contentPanel.ResumeLayout();
            UpdateAccountVisuals();
        }

        private void BuildHomePage()
        {
            // Cinematic Hero Panel (procedural dusk obsidian citadel horizon — zero grid or oversized character)
            Panel hero = new Panel { Dock = DockStyle.Top, Height = 280, BackColor = C_Surface };
            hero.Paint += delegate(object s, PaintEventArgs e)
            {
                Graphics g = e.Graphics;
                g.SmoothingMode = SmoothingMode.AntiAlias;
                Rectangle r = hero.ClientRectangle;
                using (LinearGradientBrush sky = new LinearGradientBrush(r, Color.FromArgb(24, 16, 28), Color.FromArgb(14, 16, 22), LinearGradientMode.ForwardDiagonal))
                {
                    g.FillRectangle(sky, r);
                }
                using (SolidBrush moon = new SolidBrush(Color.FromArgb(75, C_Accent.R, C_Accent.G, C_Accent.B)))
                {
                    g.FillEllipse(moon, r.Width - 220, 26, 136, 136);
                }
                Point[] ridge = new Point[] {
                    new Point(0, r.Height), new Point(0, 175), new Point(160, 142), new Point(320, 166),
                    new Point(490, 118), new Point(660, 152), new Point(840, 108), new Point(r.Width, 148),
                    new Point(r.Width, r.Height)
                };
                using (SolidBrush sil = new SolidBrush(Color.FromArgb(20, 22, 30)))
                {
                    g.FillPolygon(sil, ridge);
                }
                using (Pen edge = new Pen(C_Border, 1f))
                {
                    g.DrawRectangle(edge, 0, 0, r.Width - 1, r.Height - 1);
                }
            };

            Label heroBadge = new Label
            {
                Text = "MINECRAFT 1.7.10 – 26.4  ·  " + _profile.renderer.ToUpperInvariant() + " PIPELINE",
                Location = new Point(24, 22),
                AutoSize = true,
                ForeColor = C_Accent,
                BackColor = Color.Transparent,
                Font = new Font("Segoe UI", 8.8f, FontStyle.Bold)
            };
            Label heroTitle = new Label
            {
                Text = "Ready to Play " + _profile.selected_version,
                Location = new Point(22, 46),
                AutoSize = true,
                ForeColor = Color.White,
                BackColor = Color.Transparent,
                Font = new Font("Segoe UI", 22f, FontStyle.Bold)
            };
            Label heroSub = new Label
            {
                Text = string.Format("Active Profile: {0}  ·  Loader: {1}  ·  Java {2}  ·  RAM: {3} MB", ActiveAccount().username, _profile.selected_loader, InferJavaMajor(_profile.selected_version), _profile.ram_mb),
                Location = new Point(24, 92),
                Size = new Size(760, 22),
                ForeColor = Color.FromArgb(200, 206, 218),
                BackColor = Color.Transparent,
                Font = new Font("Segoe UI", 9.8f)
            };

            // Bottom Launch Dock inside Hero
            Panel dock = new Panel { Dock = DockStyle.Bottom, Height = 112, BackColor = Color.FromArgb(215, 14, 16, 22), Padding = new Padding(18, 12, 18, 12) };

            Label lblVer = new Label { Text = "Version", Location = new Point(22, 10), AutoSize = true, ForeColor = C_Muted, BackColor = Color.Transparent, Font = new Font("Segoe UI", 8.2f) };
            _cmbVersion = new ComboBox { Location = new Point(22, 28), Width = 156, DropDownStyle = ComboBoxStyle.DropDownList, BackColor = C_Surface2, ForeColor = C_Text, FlatStyle = FlatStyle.Flat };
            PopulateVersionCombo();
            _cmbVersion.SelectedIndexChanged += delegate
            {
                if (_cmbVersion.SelectedItem != null)
                {
                    _profile.selected_version = _cmbVersion.SelectedItem.ToString();
                    SaveProfile();
                    heroTitle.Text = "Ready to Play " + _profile.selected_version;
                    UpdateDiscordPresence("Ready to Play " + _profile.selected_version);
                }
            };

            Label lblLdr = new Label { Text = "Loader", Location = new Point(190, 10), AutoSize = true, ForeColor = C_Muted, BackColor = Color.Transparent, Font = new Font("Segoe UI", 8.2f) };
            _cmbLoader = new ComboBox { Location = new Point(190, 28), Width = 122, DropDownStyle = ComboBoxStyle.DropDownList, BackColor = C_Surface2, ForeColor = C_Text, FlatStyle = FlatStyle.Flat };
            _cmbLoader.Items.AddRange(new object[] { "Fabric", "Vanilla", "Quilt", "NeoForge", "Forge" });
            _cmbLoader.SelectedItem = _cmbLoader.Items.Contains(_profile.selected_loader) ? _profile.selected_loader : "Fabric";
            _cmbLoader.SelectedIndexChanged += delegate
            {
                if (_cmbLoader.SelectedItem != null) { _profile.selected_loader = _cmbLoader.SelectedItem.ToString(); SaveProfile(); }
            };

            _btnPlay = MakeFlatBtn(_isLaunching ? "LAUNCHING..." : "PLAY MINECRAFT", true);
            _btnPlay.Size = new Size(194, 44);
            _btnPlay.Location = new Point(328, 16);
            _btnPlay.Enabled = !_isLaunching;
            _btnPlay.Click += delegate { StartMinecraftLaunch(null); };

            _btnCancelPlay = MakeFlatBtn("Cancel", false);
            _btnCancelPlay.Size = new Size(88, 34);
            _btnCancelPlay.Location = new Point(530, 21);
            _btnCancelPlay.Visible = _isLaunching;
            _btnCancelPlay.Click += delegate { _cancelLaunchRequested = true; SetLaunchProgress("Cancelling...", 0); };

            Button btnWardrobeQuick = MakeFlatBtn("3D Wardrobe", false);
            btnWardrobeQuick.Size = new Size(116, 34);
            btnWardrobeQuick.Location = new Point(626, 21);
            btnWardrobeQuick.Click += delegate { RenderPage("wardrobe"); };

            Button btnDiscQuick = MakeFlatBtn("Discover Mods", false);
            btnDiscQuick.Size = new Size(122, 34);
            btnDiscQuick.Location = new Point(750, 21);
            btnDiscQuick.Click += delegate { RenderPage("discover"); };

            _lblLaunchStatus = new Label
            {
                Text = _runningPid > 0 ? "Running Minecraft (PID " + _runningPid + ")" : "Ready · Select a version (1.7.10 – 26.4) and click PLAY MINECRAFT",
                Location = new Point(22, 68),
                Size = new Size(920, 18),
                ForeColor = C_Muted,
                BackColor = Color.Transparent,
                Font = new Font("Segoe UI", 8.5f)
            };
            _launchBar = new ProgressBar { Location = new Point(22, 88), Size = new Size(920, 7), Anchor = AnchorStyles.Left | AnchorStyles.Right | AnchorStyles.Bottom };

            dock.Controls.AddRange(new Control[] { lblVer, _cmbVersion, lblLdr, _cmbLoader, _btnPlay, _btnCancelPlay, btnWardrobeQuick, btnDiscQuick, _lblLaunchStatus, _launchBar });
            hero.Controls.AddRange(new Control[] { dock, heroSub, heroTitle, heroBadge });

            // Bottom Split: Quick Instances + Real Server Ping Strip
            Panel bottomGrid = new Panel { Dock = DockStyle.Fill, Padding = new Padding(0, 16, 0, 0) };
            Panel instBox = new Panel { Dock = DockStyle.Left, Width = 540, BackColor = C_Surface, Padding = new Padding(16) };
            Panel srvBox = new Panel { Dock = DockStyle.Fill, BackColor = C_Surface, Padding = new Padding(16) };
            Panel gap = new Panel { Dock = DockStyle.Left, Width = 16 };

            Label lInstHdr = new Label { Text = "QUICK INSTANCES", Location = new Point(16, 14), AutoSize = true, ForeColor = C_Accent, Font = new Font("Segoe UI", 8.8f, FontStyle.Bold) };
            instBox.Controls.Add(lInstHdr);
            int iy = 44;
            for (int i = 0; i < Math.Min(3, _profile.profiles.Count); i++)
            {
                int pIdx = i;
                ProfileEntry pr = _profile.profiles[i];
                Panel row = new Panel { Location = new Point(16, iy), Size = new Size(504, 58), BackColor = C_Surface2 };
                Label pn = new Label { Text = pr.name, Location = new Point(12, 8), Size = new Size(320, 20), ForeColor = C_Text, Font = new Font("Segoe UI", 9.8f, FontStyle.Bold) };
                Label pm = new Label { Text = string.Format("MC {0} · {1} · {2} · Java {3}", pr.version, pr.loader, pr.renderer, InferJavaMajor(pr.version)), Location = new Point(12, 30), Size = new Size(340, 18), ForeColor = C_Muted, Font = new Font("Segoe UI", 8.2f) };
                Button bRun = MakeFlatBtn("Select & Play", true); bRun.Size = new Size(106, 30); bRun.Location = new Point(386, 14);
                bRun.Click += delegate
                {
                    _profile.active_profile_idx = pIdx;
                    _profile.selected_version = pr.version;
                    _profile.selected_loader = pr.loader;
                    _profile.renderer = pr.renderer;
                    _profile.ram_mb = pr.ram_mb;
                    SaveProfile();
                    RenderPage("home");
                };
                row.Controls.AddRange(new Control[] { pn, pm, bRun });
                instBox.Controls.Add(row);
                iy += 68;
            }

            Label lSrvHdr = new Label { Text = "SERVERS (LIVE TCP PING)", Location = new Point(16, 14), AutoSize = true, ForeColor = C_Accent, Font = new Font("Segoe UI", 8.8f, FontStyle.Bold) };
            srvBox.Controls.Add(lSrvHdr);
            int sy = 44;
            for (int j = 0; j < Math.Min(3, _profile.servers.Count); j++)
            {
                ServerEntry sv = _profile.servers[j];
                Panel row = new Panel { Location = new Point(16, sy), Size = new Size(410, 58), Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right, BackColor = C_Surface2 };
                Label sn = new Label { Text = sv.name, Location = new Point(12, 8), Size = new Size(200, 20), ForeColor = C_Text, Font = new Font("Segoe UI", 9.5f, FontStyle.Bold) };
                Label st = new Label { Text = sv.address + " · Pinging...", Location = new Point(12, 30), Size = new Size(290, 18), ForeColor = C_Muted, Font = new Font("Segoe UI", 8.2f) };
                Button jb = MakeFlatBtn("Join", false); jb.Size = new Size(68, 30); jb.Location = new Point(row.Width - 80, 14); jb.Anchor = AnchorStyles.Top | AnchorStyles.Right;
                jb.Click += delegate { StartMinecraftLaunch(sv.address); };
                row.Controls.AddRange(new Control[] { sn, st, jb });
                srvBox.Controls.Add(row);
                sy += 68;

                ThreadPool.QueueUserWorkItem(delegate
                {
                    ServerPingResult res = ServerPinger.Ping(sv.address);
                    SafeUi(delegate
                    {
                        if (!st.IsDisposed)
                        {
                            st.Text = res.online
                                ? string.Format("{0}ms · {1}/{2} online", res.latencyMs, res.playersOnline, res.playersMax)
                                : (sv.address + " · Offline / Unreachable");
                            st.ForeColor = res.online ? C_Good : C_Muted;
                        }
                    });
                });
            }

            bottomGrid.Controls.Add(srvBox);
            bottomGrid.Controls.Add(gap);
            bottomGrid.Controls.Add(instBox);

            _contentPanel.Controls.Add(bottomGrid);
            _contentPanel.Controls.Add(hero);
        }

        private void BuildWardrobePage()
        {
            Label title = new Label { Text = "3D Wardrobe & Skin Customizer", Dock = DockStyle.Top, Height = 34, Font = new Font("Segoe UI", 14.5f, FontStyle.Bold), ForeColor = C_Text };
            Panel rightStage = new Panel { Dock = DockStyle.Right, Width = 420, BackColor = C_Surface, Padding = new Padding(12) };
            Panel leftCatalog = new Panel { Dock = DockStyle.Fill, BackColor = C_Surface, Padding = new Padding(18) };
            Panel midGap = new Panel { Dock = DockStyle.Right, Width = 16 };

            _activeSkin3D = new Skin3DControl { Dock = DockStyle.Fill, AccentColor = C_Accent };
            rightStage.Controls.Add(_activeSkin3D);

            AccountEntry acc = ActiveAccount();
            Label lHdr = new Label { Text = "Player Skin & Armor Layers (" + acc.username + ")", Location = new Point(18, 16), AutoSize = true, Font = new Font("Segoe UI", 11f, FontStyle.Bold), ForeColor = C_Text };

            Button bSteve = MakeFlatBtn("Use Default Steve", false); bSteve.Location = new Point(18, 52); bSteve.Size = new Size(154, 34);
            Button bAlex = MakeFlatBtn("Use Default Alex", false); bAlex.Location = new Point(182, 52); bAlex.Size = new Size(154, 34);
            Button bPng = MakeFlatBtn("Upload Local PNG...", true); bPng.Location = new Point(346, 52); bPng.Size = new Size(168, 34);
            Button bFetch = MakeFlatBtn("Fetch Mojang Skin", false); bFetch.Location = new Point(18, 96); bFetch.Size = new Size(154, 34);
            Button bModel = MakeFlatBtn("Model: " + (acc.skin_model == "slim" ? "Alex (Slim)" : "Steve (Classic)"), false); bModel.Location = new Point(182, 96); bModel.Size = new Size(184, 34);

            bSteve.Click += delegate { acc.custom_skin_path = null; acc.skin_model = "classic"; SaveProfile(); FetchSkinForAccountAsync(acc, false); RenderPage("wardrobe"); };
            bAlex.Click += delegate { acc.custom_skin_path = null; acc.skin_model = "slim"; SaveProfile(); FetchSkinForAccountAsync(acc, false); RenderPage("wardrobe"); };
            bFetch.Click += delegate { FetchSkinForAccountAsync(acc, true); };
            bModel.Click += delegate { acc.skin_model = acc.skin_model == "slim" ? "classic" : "slim"; SaveProfile(); FetchSkinForAccountAsync(acc, false); RenderPage("wardrobe"); };
            bPng.Click += delegate
            {
                using (OpenFileDialog ofd = new OpenFileDialog { Filter = "Minecraft Skin PNG (*.png)|*.png" })
                {
                    if (ofd.ShowDialog() == DialogResult.OK)
                    {
                        acc.custom_skin_path = ofd.FileName;
                        SaveProfile();
                        FetchSkinForAccountAsync(acc, false);
                    }
                }
            };

            CheckBox cbHat = new CheckBox { Text = "Show Hat Overlay Layer", Location = new Point(18, 152), AutoSize = true, Checked = _profile.show_hat_layer, ForeColor = C_Text };
            CheckBox cbJacket = new CheckBox { Text = "Show Jacket / Sleeves / Pants Outer Layers", Location = new Point(18, 182), AutoSize = true, Checked = _profile.show_jacket_layer, ForeColor = C_Text };
            CheckBox cbCape = new CheckBox { Text = "Show Back Cape (Official Mojang or AscendX)", Location = new Point(18, 212), AutoSize = true, Checked = _profile.show_cape, ForeColor = C_Text };
            cbHat.CheckedChanged += delegate { _profile.show_hat_layer = cbHat.Checked; UpdateAccountVisuals(); };
            cbJacket.CheckedChanged += delegate { _profile.show_jacket_layer = cbJacket.Checked; UpdateAccountVisuals(); };
            cbCape.CheckedChanged += delegate { _profile.show_cape = cbCape.Checked; UpdateAccountVisuals(); };

            Button bPoseIdle = MakeFlatBtn("Pose: Idle", false); bPoseIdle.Location = new Point(18, 256); bPoseIdle.Size = new Size(106, 30);
            Button bPoseWave = MakeFlatBtn("Pose: Wave", false); bPoseWave.Location = new Point(132, 256); bPoseWave.Size = new Size(106, 30);
            bPoseIdle.Click += delegate { if (_activeSkin3D != null) { _activeSkin3D.PoseMode = "idle"; _activeSkin3D.Invalidate(); } };
            bPoseWave.Click += delegate { if (_activeSkin3D != null) { _activeSkin3D.PoseMode = "wave"; _activeSkin3D.Invalidate(); } };

            Label lScope = new Label
            {
                Text = "Skins and official Mojang capes sync straight from Mojang session servers or local 64x64 PNGs. Drag the 3D stage to orbit or double-click to reset.",
                Location = new Point(18, 306),
                Size = new Size(500, 48),
                ForeColor = C_Muted,
                Font = new Font("Segoe UI", 8.5f)
            };

            leftCatalog.Controls.AddRange(new Control[] { lHdr, bSteve, bAlex, bPng, bFetch, bModel, cbHat, cbJacket, cbCape, bPoseIdle, bPoseWave, lScope });
            _contentPanel.Controls.Add(leftCatalog);
            _contentPanel.Controls.Add(midGap);
            _contentPanel.Controls.Add(rightStage);
            _contentPanel.Controls.Add(title);
        }

        private void BuildProfilePage()
        {
            Label title = new Label { Text = "Player Profile & Account Vault", Dock = DockStyle.Top, Height = 34, Font = new Font("Segoe UI", 14.5f, FontStyle.Bold), ForeColor = C_Text };
            Panel rightStage = new Panel { Dock = DockStyle.Right, Width = 360, BackColor = C_Surface, Padding = new Padding(12) };
            Panel leftCard = new Panel { Dock = DockStyle.Fill, BackColor = C_Surface, Padding = new Padding(18) };
            Panel midGap = new Panel { Dock = DockStyle.Right, Width = 16 };

            _activeSkin3D = new Skin3DControl { Dock = DockStyle.Fill, AccentColor = C_Accent };
            rightStage.Controls.Add(_activeSkin3D);

            AccountEntry active = ActiveAccount();
            Label lblInfo = new Label { Text = string.Format("Active: {0}  [{1}]  UUID: {2}", active.username, active.mode, active.uuid), Location = new Point(18, 18), Size = new Size(540, 22), Font = new Font("Segoe UI", 10f, FontStyle.Bold), ForeColor = C_Text };
            TextBox txtName = new TextBox { Location = new Point(18, 54), Size = new Size(270, 26), BackColor = C_Bg, ForeColor = C_Text, BorderStyle = BorderStyle.FixedSingle };
            Button btnAdd = MakeFlatBtn("Add Offline Account", true); btnAdd.Location = new Point(296, 53); btnAdd.Size = new Size(164, 28);

            ListBox lb = new ListBox { Location = new Point(18, 94), Size = new Size(442, 210), BackColor = C_Bg, ForeColor = C_Text, BorderStyle = BorderStyle.FixedSingle };
            Action reloadList = delegate
            {
                lb.Items.Clear();
                foreach (AccountEntry a in _profile.accounts) lb.Items.Add(string.Format("{0}  [{1} · {2}]", a.username, a.mode, a.skin_model == "slim" ? "Alex/Slim" : "Steve/Classic"));
                if (_profile.active_account_idx < lb.Items.Count) lb.SelectedIndex = _profile.active_account_idx;
            };
            reloadList();

            Button btnUse = MakeFlatBtn("Set Active", true); btnUse.Location = new Point(18, 320); btnUse.Size = new Size(124, 32);
            Button btnSync = MakeFlatBtn("Fetch Mojang Skin", false); btnSync.Location = new Point(150, 320); btnSync.Size = new Size(156, 32);
            Button btnDel = MakeFlatBtn("Remove", false); btnDel.Location = new Point(314, 320); btnDel.Size = new Size(100, 32);

            btnAdd.Click += delegate
            {
                string u = txtName.Text.Trim();
                if (u.Length < 3 || u.Length > 16) { MessageBox.Show("Username must be 3 to 16 characters."); return; }
                AccountEntry entry = new AccountEntry { username = u, mode = "Offline", uuid = GenerateOfflineUuid(u), skin_model = "classic" };
                _profile.accounts.Add(entry);
                _profile.active_account_idx = _profile.accounts.Count - 1;
                SaveProfile();
                FetchSkinForAccountAsync(entry, true);
                RenderPage("profile");
            };
            btnUse.Click += delegate
            {
                if (lb.SelectedIndex >= 0) { _profile.active_account_idx = lb.SelectedIndex; SaveProfile(); RenderPage("profile"); }
            };
            btnSync.Click += delegate { FetchSkinForAccountAsync(ActiveAccount(), true); };
            btnDel.Click += delegate
            {
                if (_profile.accounts.Count > 1 && lb.SelectedIndex >= 0)
                {
                    _profile.accounts.RemoveAt(lb.SelectedIndex);
                    _profile.active_account_idx = 0;
                    SaveProfile();
                    RenderPage("profile");
                }
            };

            leftCard.Controls.AddRange(new Control[] { lblInfo, txtName, btnAdd, lb, btnUse, btnSync, btnDel });
            _contentPanel.Controls.Add(leftCard);
            _contentPanel.Controls.Add(midGap);
            _contentPanel.Controls.Add(rightStage);
            _contentPanel.Controls.Add(title);
        }

        private void BuildInstancesPage()
        {
            Label title = new Label { Text = "Instances & Game Directories", Location = new Point(0, 0), AutoSize = true, Font = new Font("Segoe UI", 14.5f, FontStyle.Bold), ForeColor = C_Text };
            Button btnNew = MakeFlatBtn("+ New Instance", true);
            btnNew.Size = new Size(146, 34);
            btnNew.Location = new Point(0, 40);
            btnNew.Click += delegate
            {
                string name = "AscendX-" + _profile.selected_version;
                _profile.profiles.Add(new ProfileEntry { id = "p-" + DateTime.Now.Ticks, name = name, version = _profile.selected_version, loader = _profile.selected_loader, renderer = _profile.renderer, ram_mb = _profile.ram_mb, jvm_preset = _profile.jvm_preset });
                SaveProfile();
                RenderPage("instances");
            };

            FlowLayoutPanel flow = new FlowLayoutPanel { Location = new Point(0, 88), Size = new Size(_contentPanel.ClientSize.Width - 36, _contentPanel.ClientSize.Height - 110), Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right, AutoScroll = true };
            for (int i = 0; i < _profile.profiles.Count; i++)
            {
                int idx = i;
                ProfileEntry pr = _profile.profiles[i];
                Panel card = new Panel { Size = new Size(300, 140), BackColor = C_Surface, Margin = new Padding(0, 0, 14, 14), Padding = new Padding(14) };
                Label pn = new Label { Text = pr.name, Location = new Point(14, 14), Size = new Size(270, 22), Font = new Font("Segoe UI", 10.5f, FontStyle.Bold), ForeColor = C_Text };
                Label pm = new Label { Text = string.Format("{0} · {1} · {2} · Java {3}", pr.loader, pr.version, pr.renderer, InferJavaMajor(pr.version)), Location = new Point(14, 40), Size = new Size(270, 20), ForeColor = C_Muted };
                Button bUse = MakeFlatBtn("Use & Play", true); bUse.Location = new Point(14, 88); bUse.Size = new Size(116, 32);
                bUse.Click += delegate
                {
                    _profile.active_profile_idx = idx;
                    _profile.selected_version = pr.version;
                    _profile.selected_loader = pr.loader;
                    _profile.renderer = pr.renderer;
                    _profile.ram_mb = pr.ram_mb;
                    SaveProfile();
                    RenderPage("home");
                };
                Button bDir = MakeFlatBtn("Open Folder", false); bDir.Location = new Point(138, 88); bDir.Size = new Size(100, 32);
                bDir.Click += delegate
                {
                    string inst = Path.Combine(ResolveGameDataRoot(), "instances", pr.version + "-" + pr.loader.ToLowerInvariant());
                    Directory.CreateDirectory(inst);
                    Process.Start("explorer.exe", inst);
                };
                card.Controls.AddRange(new Control[] { pn, pm, bUse, bDir });
                flow.Controls.Add(card);
            }
            _contentPanel.Controls.AddRange(new Control[] { title, btnNew, flow });
        }

        private void BuildServersPage()
        {
            Label title = new Label { Text = "Multiplayer Servers (Live TCP Status)", Dock = DockStyle.Top, Height = 36, Font = new Font("Segoe UI", 14.5f, FontStyle.Bold), ForeColor = C_Text };
            Panel addRow = new Panel { Dock = DockStyle.Top, Height = 46 };
            TextBox tSrvName = new TextBox { Location = new Point(0, 8), Width = 180, BackColor = C_Surface, ForeColor = C_Text, BorderStyle = BorderStyle.FixedSingle };
            TextBox tSrvIp = new TextBox { Location = new Point(190, 8), Width = 240, BackColor = C_Surface, ForeColor = C_Text, BorderStyle = BorderStyle.FixedSingle };
            Button bAdd = MakeFlatBtn("+ Add Server", true); bAdd.Location = new Point(440, 6); bAdd.Size = new Size(124, 30);
            bAdd.Click += delegate
            {
                if (string.IsNullOrWhiteSpace(tSrvIp.Text)) return;
                _profile.servers.Add(new ServerEntry { name = string.IsNullOrWhiteSpace(tSrvName.Text) ? tSrvIp.Text.Trim() : tSrvName.Text.Trim(), address = tSrvIp.Text.Trim(), note = "Custom server" });
                SaveProfile();
                RenderPage("servers");
            };
            addRow.Controls.AddRange(new Control[] { tSrvName, tSrvIp, bAdd });

            FlowLayoutPanel flow = new FlowLayoutPanel { Dock = DockStyle.Fill, AutoScroll = true, FlowDirection = FlowDirection.TopDown, WrapContents = false };
            for (int i = 0; i < _profile.servers.Count; i++)
            {
                int idx = i;
                ServerEntry sv = _profile.servers[i];
                Panel row = new Panel { Size = new Size(860, 66), BackColor = C_Surface, Margin = new Padding(0, 0, 0, 10) };
                Label sn = new Label { Text = sv.name + " (" + sv.address + ")", Location = new Point(16, 12), Size = new Size(460, 20), ForeColor = C_Text, Font = new Font("Segoe UI", 10f, FontStyle.Bold) };
                Label st = new Label { Text = "Checking TCP ping...", Location = new Point(16, 36), Size = new Size(460, 18), ForeColor = C_Muted, Font = new Font("Segoe UI", 8.5f) };
                Button jb = MakeFlatBtn("Join", true); jb.Location = new Point(664, 17); jb.Size = new Size(92, 32);
                Button rb = MakeFlatBtn("Remove", false); rb.Location = new Point(764, 17); rb.Size = new Size(80, 32);
                jb.Click += delegate { StartMinecraftLaunch(sv.address); };
                rb.Click += delegate { _profile.servers.RemoveAt(idx); SaveProfile(); RenderPage("servers"); };
                row.Controls.AddRange(new Control[] { sn, st, jb, rb });
                flow.Controls.Add(row);

                ThreadPool.QueueUserWorkItem(delegate
                {
                    ServerPingResult res = ServerPinger.Ping(sv.address);
                    SafeUi(delegate
                    {
                        if (!st.IsDisposed)
                        {
                            st.Text = res.online
                                ? string.Format("{0}ms · {1}/{2} online · {3}", res.latencyMs, res.playersOnline, res.playersMax, res.motd)
                                : ("Offline or unreachable (" + res.error + ")");
                            st.ForeColor = res.online ? C_Good : C_Muted;
                        }
                    });
                });
            }

            _contentPanel.Controls.Add(flow);
            _contentPanel.Controls.Add(addRow);
            _contentPanel.Controls.Add(title);
        }

        private void BuildDiscoverPage(bool showInstalledMode)
        {
            Panel topTool = new Panel { Dock = DockStyle.Top, Height = 82 };
            Label title = new Label { Text = showInstalledMode ? "Installed Instance Content & Conflict Checker" : "Modrinth Discover Explorer", Location = new Point(0, 0), AutoSize = true, Font = new Font("Segoe UI", 14.5f, FontStyle.Bold), ForeColor = C_Text };

            _txtModSearch = new TextBox { Location = new Point(0, 36), Width = 250, BackColor = C_Surface, ForeColor = C_Text, BorderStyle = BorderStyle.FixedSingle, Font = new Font("Segoe UI", 10.5f) };
            _cmbModType = new ComboBox { Location = new Point(260, 36), Width = 122, DropDownStyle = ComboBoxStyle.DropDownList, BackColor = C_Surface, ForeColor = C_Text, FlatStyle = FlatStyle.Flat };
            _cmbModType.Items.AddRange(new object[] { "mod", "modpack", "shader", "resourcepack", "datapack" });
            _cmbModType.SelectedIndex = 0;

            _cmbModSort = new ComboBox { Location = new Point(390, 36), Width = 116, DropDownStyle = ComboBoxStyle.DropDownList, BackColor = C_Surface, ForeColor = C_Text, FlatStyle = FlatStyle.Flat };
            _cmbModSort.Items.AddRange(new object[] { "downloads", "relevance", "updated", "newest" });
            _cmbModSort.SelectedIndex = 0;

            Button btnSearch = MakeFlatBtn("Search", true); btnSearch.Location = new Point(514, 35); btnSearch.Size = new Size(92, 30);
            Button btnOpenMods = MakeFlatBtn("Open Folder", false); btnOpenMods.Location = new Point(614, 35); btnOpenMods.Size = new Size(106, 30);
            Button btnAddJar = MakeFlatBtn("+ Local .jar", false); btnAddJar.Location = new Point(728, 35); btnAddJar.Size = new Size(102, 30);

            _lblExploreStatus = new Label { Dock = DockStyle.Bottom, Height = 22, Text = "Ready for " + _profile.selected_version + " (" + _profile.selected_loader + ")", ForeColor = C_Muted };
            _modListFlow = new FlowLayoutPanel { Dock = DockStyle.Fill, AutoScroll = true, FlowDirection = FlowDirection.LeftToRight, WrapContents = true };

            topTool.Controls.AddRange(new Control[] { title, _txtModSearch, _cmbModType, _cmbModSort, btnSearch, btnOpenMods, btnAddJar });
            _contentPanel.Controls.Add(_modListFlow);
            _contentPanel.Controls.Add(_lblExploreStatus);
            _contentPanel.Controls.Add(topTool);

            btnSearch.Click += delegate { SearchModrinthAsync(); };
            _txtModSearch.KeyDown += delegate(object s, KeyEventArgs e) { if (e.KeyCode == Keys.Enter) { e.SuppressKeyPress = true; SearchModrinthAsync(); } };
            _cmbModType.SelectedIndexChanged += delegate
            {
                string pt = _cmbModType.SelectedItem != null ? _cmbModType.SelectedItem.ToString() : "mod";
                _installedSubFolder = pt == "shader" ? "shaderpacks" : (pt == "resourcepack" ? "resourcepacks" : "mods");
                if (showInstalledMode) RenderInstalledMods(); else SearchModrinthAsync();
            };
            _cmbModSort.SelectedIndexChanged += delegate { if (!showInstalledMode) SearchModrinthAsync(); };
            btnOpenMods.Click += delegate { Process.Start("explorer.exe", GetActiveInstanceSubdir(_installedSubFolder)); };
            btnAddJar.Click += delegate
            {
                using (OpenFileDialog ofd = new OpenFileDialog { Filter = "Minecraft Mods/Packs (*.jar;*.zip)|*.jar;*.zip", Multiselect = true })
                {
                    if (ofd.ShowDialog() == DialogResult.OK)
                    {
                        string d = GetActiveInstanceSubdir(_installedSubFolder);
                        foreach (string f in ofd.FileNames) File.Copy(f, Path.Combine(d, Path.GetFileName(f)), true);
                        RenderInstalledMods();
                    }
                }
            };

            if (showInstalledMode) RenderInstalledMods();
            else SearchModrinthAsync();
        }

        private string GetActiveInstanceSubdir(string sub)
        {
            string ver = string.IsNullOrWhiteSpace(_profile.selected_version) ? "26.4" : _profile.selected_version;
            string ldr = string.IsNullOrWhiteSpace(_profile.selected_loader) ? "fabric" : _profile.selected_loader.ToLowerInvariant();
            string d = Path.Combine(ResolveGameDataRoot(), "instances", ver + "-" + ldr, sub);
            Directory.CreateDirectory(d);
            return d;
        }

        private void SearchModrinthAsync()
        {
            string q = _txtModSearch != null ? _txtModSearch.Text.Trim() : "";
            string ptype = _cmbModType != null && _cmbModType.SelectedItem != null ? _cmbModType.SelectedItem.ToString() : "mod";
            string sortIdx = _cmbModSort != null && _cmbModSort.SelectedItem != null ? _cmbModSort.SelectedItem.ToString() : "downloads";
            if (!string.IsNullOrEmpty(q) && sortIdx == "downloads") sortIdx = "relevance";
            string loader = (_profile.selected_loader ?? "Fabric").ToLowerInvariant();

            if (_lblExploreStatus != null) _lblExploreStatus.Text = "Searching Modrinth API v2...";
            ThreadPool.QueueUserWorkItem(delegate
            {
                List<ModSearchItem> hits = new List<ModSearchItem>();
                string sourceNote = "Live Modrinth";
                try
                {
                    List<string> facets = new List<string> { "[\"project_type:" + ptype + "\"]" };
                    if (ptype == "mod" && loader != "vanilla") facets.Add("[\"categories:" + loader + "\"]");
                    string url = "https://api.modrinth.com/v2/search?limit=21&index=" + Uri.EscapeDataString(sortIdx) + "&facets=" + Uri.EscapeDataString("[" + string.Join(",", facets.ToArray()) + "]");
                    if (!string.IsNullOrEmpty(q)) url += "&query=" + Uri.EscapeDataString(q);

                    using (WebClient wc = new WebClient())
                    {
                        wc.Headers.Add("User-Agent", "AscendX-Client/1.0");
                        Dictionary<string, object> parsed = _json.Deserialize<Dictionary<string, object>>(wc.DownloadString(url));
                        object[] arr = SafeArr(parsed, "hits");
                        if (arr != null)
                        {
                            foreach (object item in arr)
                            {
                                Dictionary<string, object> h = item as Dictionary<string, object>;
                                if (h == null) continue;
                                ModSearchItem m = new ModSearchItem
                                {
                                    slug = SafeStr(h, "slug") ?? "",
                                    project_id = SafeStr(h, "project_id") ?? "",
                                    title = SafeStr(h, "title") ?? "",
                                    summary = SafeStr(h, "description") ?? "",
                                    author = SafeStr(h, "author") ?? "",
                                    icon_url = SafeStr(h, "icon_url") ?? "",
                                    project_type = ptype,
                                    downloads = h.ContainsKey("downloads") && h["downloads"] != null ? Convert.ToInt64(h["downloads"]) : 0
                                };
                                hits.Add(m);
                            }
                        }
                    }
                }
                catch (Exception ex)
                {
                    sourceNote = "Offline Curated Catalog (" + ex.Message + ")";
                    string[][] seeds = new string[][]
                    {
                        new string[] { "vulkanmod", "VulkanMod", "Replaces OpenGL renderer with fast Vulkan 1.3 pipeline", "xCollateral", "12400000" },
                        new string[] { "fabric-api", "Fabric API", "Essential core hooks required by Fabric mods", "modmuss50", "302200000" },
                        new string[] { "lithium", "Lithium", "Physics & tick rate optimization mod", "jellysquid3", "151900000" },
                        new string[] { "ferrite-core", "FerriteCore", "Reduces Java memory usage significantly", "malte0811", "175400000" },
                        new string[] { "sodium", "Sodium", "Modern high-FPS OpenGL rendering engine", "jellysquid3", "265200000" },
                        new string[] { "modmenu", "Mod Menu", "Adds in-game screen for managing installed mods", "Prospector", "169300000" },
                        new string[] { "entityculling", "EntityCulling", "Skips rendering hidden entities behind blocks", "tr7zw", "199800000" },
                        new string[] { "iris", "Iris Shaders", "Modern shaders mod compatible with Sodium", "coderbot", "134800000" }
                    };
                    foreach (string[] s in seeds)
                    {
                        if (!string.IsNullOrEmpty(q) && s[1].IndexOf(q, StringComparison.OrdinalIgnoreCase) < 0) continue;
                        hits.Add(new ModSearchItem { slug = s[0], title = s[1], summary = s[2], author = s[3], downloads = long.Parse(s[4]), project_type = ptype });
                    }
                }

                lock (_searchResults) { _searchResults.Clear(); _searchResults.AddRange(hits); }
                SafeUi(delegate { if (_activePage == "discover") RenderSearchResults(sourceNote); });
            });
        }

        private void RenderSearchResults(string statusNote)
        {
            if (_modListFlow == null) return;
            _modListFlow.SuspendLayout();
            _modListFlow.Controls.Clear();
            List<ModSearchItem> copy;
            lock (_searchResults) { copy = new List<ModSearchItem>(_searchResults); }

            if (copy.Count == 0)
            {
                _modListFlow.Controls.Add(new Label { Text = "No Modrinth results matched your query for this filter.", AutoSize = true, ForeColor = C_Muted, Padding = new Padding(8) });
            }

            foreach (ModSearchItem m in copy)
            {
                ModSearchItem item = m;
                bool installed = _profile.installed_mods.Contains(item.slug);
                Panel card = new Panel { Size = new Size(340, 118), BackColor = C_Surface, Margin = new Padding(0, 0, 12, 12) };

                PictureBox iconBox = new PictureBox { Location = new Point(12, 12), Size = new Size(46, 46), BackColor = C_Surface2, SizeMode = PictureBoxSizeMode.Zoom };
                Label init = new Label { Text = item.title.Length > 0 ? item.title.Substring(0, 1).ToUpper() : "M", Dock = DockStyle.Fill, TextAlign = ContentAlignment.MiddleCenter, ForeColor = C_Accent, Font = new Font("Segoe UI", 14f, FontStyle.Bold) };
                if (item.icon_image != null)
                {
                    iconBox.Image = item.icon_image;
                }
                else
                {
                    iconBox.Controls.Add(init);
                    if (!string.IsNullOrEmpty(item.icon_url))
                    {
                        ThreadPool.QueueUserWorkItem(delegate
                        {
                            try
                            {
                                using (WebClient wc = new WebClient())
                                {
                                    wc.Headers.Add("User-Agent", "AscendX-Client/1.0");
                                    byte[] imgB = wc.DownloadData(item.icon_url);
                                    using (MemoryStream ms = new MemoryStream(imgB))
                                    {
                                        Bitmap bmp = new Bitmap(ms);
                                        item.icon_image = bmp;
                                        SafeUi(delegate
                                        {
                                            if (!iconBox.IsDisposed) { iconBox.Controls.Clear(); iconBox.Image = bmp; }
                                        });
                                    }
                                }
                            }
                            catch { }
                        });
                    }
                }

                Label nameLbl = new Label { Text = item.title, Location = new Point(66, 12), Size = new Size(170, 20), ForeColor = C_Text, Font = new Font("Segoe UI", 10f, FontStyle.Bold) };
                Label metaLbl = new Label { Text = string.Format("{0:N0} downloads · {1}", item.downloads, item.author), Location = new Point(66, 34), Size = new Size(170, 16), ForeColor = C_Muted, Font = new Font("Segoe UI", 8f) };
                Label descLbl = new Label { Text = item.summary, Location = new Point(12, 66), Size = new Size(316, 40), ForeColor = C_Muted, Font = new Font("Segoe UI", 8.2f) };

                Button btnInst = MakeFlatBtn(installed ? "Installed" : "Install", !installed);
                btnInst.Location = new Point(244, 14);
                btnInst.Size = new Size(84, 30);
                if (installed) btnInst.ForeColor = C_Good;

                btnInst.Click += delegate
                {
                    btnInst.Enabled = false;
                    btnInst.Text = "...";
                    ThreadPool.QueueUserWorkItem(delegate
                    {
                        try
                        {
                            string fn = DownloadModrinthArtifact(item.slug, item.project_type);
                            SafeUi(delegate
                            {
                                btnInst.Text = "Installed";
                                btnInst.BackColor = C_Surface2;
                                btnInst.ForeColor = C_Good;
                                btnInst.Enabled = true;
                                if (_lblExploreStatus != null) _lblExploreStatus.Text = "Installed " + fn + " cleanly.";
                            });
                        }
                        catch (Exception ex)
                        {
                            SafeUi(delegate
                            {
                                btnInst.Text = "Retry";
                                btnInst.Enabled = true;
                                if (_lblExploreStatus != null) _lblExploreStatus.Text = "Install failed: " + ex.Message;
                            });
                        }
                    });
                };

                card.Controls.AddRange(new Control[] { iconBox, nameLbl, metaLbl, descLbl, btnInst });
                _modListFlow.Controls.Add(card);
            }
            _modListFlow.ResumeLayout();
            if (_lblExploreStatus != null) _lblExploreStatus.Text = string.Format("{0} · Showing {1} items for {2} ({3})", statusNote, copy.Count, _profile.selected_version, _profile.selected_loader);
        }

        private void RenderInstalledMods()
        {
            if (_modListFlow == null) return;
            _modListFlow.SuspendLayout();
            _modListFlow.Controls.Clear();
            string modsDir = GetActiveInstanceSubdir(_installedSubFolder);
            string[] files = Directory.GetFiles(modsDir);
            bool hasVk = false;
            bool hasSod = false;
            foreach (string f in files)
            {
                string low = Path.GetFileName(f).ToLowerInvariant();
                if (low.Contains("vulkanmod") && !low.EndsWith(".disabled")) hasVk = true;
                if (low.Contains("sodium") && !low.EndsWith(".disabled")) hasSod = true;
            }
            if (hasVk && hasSod)
            {
                Label warn = new Label { Text = "CONFLICT: Both VulkanMod and Sodium are active in this folder. Disable one before launching!", AutoSize = true, ForeColor = C_Accent, Font = new Font("Segoe UI", 9.5f, FontStyle.Bold), Padding = new Padding(0, 4, 0, 8) };
                _modListFlow.Controls.Add(warn);
            }
            if (files.Length == 0)
            {
                _modListFlow.Controls.Add(new Label { Text = "No files inside " + modsDir + " yet.", AutoSize = true, ForeColor = C_Muted, Padding = new Padding(8) });
            }
            foreach (string path in files)
            {
                string fPath = path;
                string fName = Path.GetFileName(fPath);
                bool disabled = fName.EndsWith(".disabled", StringComparison.OrdinalIgnoreCase);
                Panel row = new Panel { Size = new Size(760, 48), BackColor = C_Surface, Margin = new Padding(0, 0, 0, 8) };
                Label fn = new Label { Text = fName, Location = new Point(14, 14), Size = new Size(520, 20), ForeColor = disabled ? C_Muted : C_Text, Font = new Font("Segoe UI", 9.2f, FontStyle.Bold) };
                Button bToggle = MakeFlatBtn(disabled ? "Enable" : "Disable", false); bToggle.Location = new Point(548, 9); bToggle.Size = new Size(92, 30);
                Button bDel = MakeFlatBtn("Delete", false); bDel.Location = new Point(648, 9); bDel.Size = new Size(92, 30);

                bToggle.Click += delegate
                {
                    string target = disabled ? fPath.Substring(0, fPath.Length - 9) : fPath + ".disabled";
                    if (File.Exists(fPath)) File.Move(fPath, target);
                    RenderInstalledMods();
                };
                bDel.Click += delegate
                {
                    if (File.Exists(fPath)) File.Delete(fPath);
                    RenderInstalledMods();
                };
                row.Controls.AddRange(new Control[] { fn, bToggle, bDel });
                _modListFlow.Controls.Add(row);
            }
            _modListFlow.ResumeLayout();
            if (_lblExploreStatus != null) _lblExploreStatus.Text = string.Format("Instance {0}/ folder: {1} ({2} files)", _installedSubFolder, modsDir, files.Length);
        }

        private string DownloadModrinthArtifact(string slug, string projectType)
        {
            string ver = string.IsNullOrWhiteSpace(_profile.selected_version) ? "26.4" : _profile.selected_version;
            string loader = string.IsNullOrWhiteSpace(_profile.selected_loader) ? "fabric" : _profile.selected_loader.ToLowerInvariant();
            string targetSub = projectType == "shader" ? "shaderpacks" : (projectType == "resourcepack" ? "resourcepacks" : "mods");
            string destDir = GetActiveInstanceSubdir(targetSub);

            using (WebClient wc = new WebClient())
            {
                wc.Headers.Add("User-Agent", "AscendX-Client/1.0");
                string baseUrl = string.Format("https://api.modrinth.com/v2/project/{0}/version", Uri.EscapeDataString(slug));
                object[] versions = null;
                try
                {
                    string qUrl = baseUrl + "?game_versions=" + Uri.EscapeDataString("[\"" + ver + "\"]");
                    if (projectType == "mod" && loader != "vanilla") qUrl += "&loaders=" + Uri.EscapeDataString("[\"" + loader + "\"]");
                    versions = DeserializeArray(wc.DownloadString(qUrl));
                }
                catch { }
                if (versions == null || versions.Length == 0)
                {
                    versions = DeserializeArray(wc.DownloadString(baseUrl));
                }
                if (versions == null || versions.Length == 0) throw new Exception("No release files on Modrinth.");

                Dictionary<string, object> chosen = null;
                foreach (object vo in versions)
                {
                    Dictionary<string, object> vd = vo as Dictionary<string, object>;
                    object[] gvs = SafeArr(vd, "game_versions");
                    object[] lds = SafeArr(vd, "loaders");
                    bool vm = gvs == null || Array.Exists(gvs, delegate(object x) { return x != null && x.ToString() == ver; });
                    bool lm = projectType != "mod" || loader == "vanilla" || lds == null || Array.Exists(lds, delegate(object x) { return x != null && x.ToString().Equals(loader, StringComparison.OrdinalIgnoreCase); });
                    if (vm && lm) { chosen = vd; break; }
                }
                if (chosen == null) chosen = versions[0] as Dictionary<string, object>;

                object[] files = SafeArr(chosen, "files");
                if (files == null || files.Length == 0) throw new Exception("Release has no downloadable file.");
                Dictionary<string, object> fObj = files[0] as Dictionary<string, object>;
                string dlUrl = SafeStr(fObj, "url");
                string fn = SafeStr(fObj, "filename") ?? (slug + ".jar");
                wc.DownloadFile(dlUrl, Path.Combine(destDir, fn));
                _downloadHistory.Insert(0, new DownloadTaskRecord { label = fn, detail = "Modrinth " + projectType, status = "Completed", pct = 100 });

                object[] deps = SafeArr(chosen, "dependencies");
                if (deps != null && targetSub == "mods")
                {
                    foreach (object doObj in deps)
                    {
                        Dictionary<string, object> dep = doObj as Dictionary<string, object>;
                        if (SafeStr(dep, "dependency_type") == "required")
                        {
                            string depProj = SafeStr(dep, "project_id");
                            if (!string.IsNullOrEmpty(depProj) && !_profile.installed_mods.Contains(depProj))
                            {
                                try { DownloadModrinthArtifact(depProj, "mod"); } catch { }
                            }
                        }
                    }
                }

                if (!_profile.installed_mods.Contains(slug)) _profile.installed_mods.Add(slug);
                SaveProfile();
                return fn;
            }
        }

        private void BuildFriendsPage()
        {
            Label title = new Label { Text = "Friends & Discord Rich Presence", Location = new Point(0, 0), AutoSize = true, Font = new Font("Segoe UI", 14.5f, FontStyle.Bold), ForeColor = C_Text };
            Panel card = new Panel { Location = new Point(0, 44), Size = new Size(760, 260), BackColor = C_Surface, Padding = new Padding(20) };
            Label hdr = new Label { Text = "No Social Relay Connected", Location = new Point(20, 20), AutoSize = true, Font = new Font("Segoe UI", 12f, FontStyle.Bold), ForeColor = C_Text };
            Label body = new Label
            {
                Text = "AscendX never fabricates fake friends or simulated lobbies. Native Discord Rich Presence runs directly over local Windows IPC pipes (discord-ipc-0..5) whenever Discord desktop is open.",
                Location = new Point(20, 56),
                Size = new Size(700, 56),
                ForeColor = C_Muted
            };
            CheckBox cbRpc = new CheckBox { Text = "Enable Native Discord Rich Presence (Shows current version & active account)", Location = new Point(20, 126), AutoSize = true, Checked = _profile.discord_rpc, ForeColor = C_Text };
            cbRpc.CheckedChanged += delegate { _profile.discord_rpc = cbRpc.Checked; SaveProfile(); UpdateDiscordPresence(null); };
            card.Controls.AddRange(new Control[] { hdr, body, cbRpc });
            _contentPanel.Controls.AddRange(new Control[] { title, card });
        }

        private void BuildDownloadsPage()
        {
            Label title = new Label { Text = "Downloads & Queue History", Dock = DockStyle.Top, Height = 36, Font = new Font("Segoe UI", 14.5f, FontStyle.Bold), ForeColor = C_Text };
            FlowLayoutPanel flow = new FlowLayoutPanel { Dock = DockStyle.Fill, AutoScroll = true, FlowDirection = FlowDirection.TopDown, WrapContents = false };
            if (_downloadHistory.Count == 0)
            {
                flow.Controls.Add(new Label { Text = "No recent downloads yet. Launch Minecraft or install a Modrinth mod to inspect transfers.", AutoSize = true, ForeColor = C_Muted, Padding = new Padding(0, 12, 0, 0) });
            }
            foreach (DownloadTaskRecord d in _downloadHistory)
            {
                Panel row = new Panel { Size = new Size(780, 52), BackColor = C_Surface, Margin = new Padding(0, 0, 0, 8) };
                Label l1 = new Label { Text = d.label, Location = new Point(14, 8), Size = new Size(460, 18), ForeColor = C_Text, Font = new Font("Segoe UI", 9.5f, FontStyle.Bold) };
                Label l2 = new Label { Text = d.detail, Location = new Point(14, 28), Size = new Size(460, 16), ForeColor = C_Muted, Font = new Font("Segoe UI", 8.2f) };
                Label l3 = new Label { Text = d.status + " (" + d.pct + "%)", Location = new Point(580, 16), Size = new Size(180, 20), ForeColor = C_Good, TextAlign = ContentAlignment.MiddleRight };
                row.Controls.AddRange(new Control[] { l1, l2, l3 });
                flow.Controls.Add(row);
            }
            _contentPanel.Controls.Add(flow);
            _contentPanel.Controls.Add(title);
        }

        private void BuildCreatorPage()
        {
            CreatorSettings c = _profile.creator;
            Label title = new Label { Text = "Creator Mode & Stream HUD Studio", Location = new Point(0, 0), AutoSize = true, Font = new Font("Segoe UI", 14.5f, FontStyle.Bold), ForeColor = C_Text };
            _contentPanel.Controls.Add(title);

            Panel left = new Panel { Location = new Point(0, 42), Size = new Size(480, 460), BackColor = C_Surface, Padding = new Padding(16) };
            Panel right = new Panel { Location = new Point(498, 42), Size = new Size(390, 320), BackColor = C_Surface, Padding = new Padding(16) };
            _contentPanel.Controls.Add(left);
            _contentPanel.Controls.Add(right);

            string[][] checks = new string[][]
            {
                new string[] { "show_chat", "Unified Multi-Chat Overlay" },
                new string[] { "twitch_enabled", "Include Twitch Live Chat" },
                new string[] { "youtube_enabled", "Include YouTube Live Chat" },
                new string[] { "kick_enabled", "Include Kick Live Chat" },
                new string[] { "show_views", "Show Viewers Counter" },
                new string[] { "show_subs", "Show Subscribers Counter" },
                new string[] { "show_likes", "Show Likes Counter" },
                new string[] { "show_timer", "Show Stream Session Timer" },
                new string[] { "show_goal", "Show Stream Goal Progress Bar" },
                new string[] { "sound_enabled", "Play Sound Chime on Announcements" }
            };
            int cy = 18;
            foreach (string[] item in checks)
            {
                string prop = item[0];
                CheckBox cb = new CheckBox { Text = item[1], Location = new Point(16, cy), Size = new Size(440, 24), ForeColor = C_Text };
                cb.Checked = (bool)typeof(CreatorSettings).GetProperty(prop).GetValue(c, null);
                cb.CheckedChanged += delegate
                {
                    typeof(CreatorSettings).GetProperty(prop).SetValue(c, cb.Checked, null);
                    SaveProfile();
                };
                left.Controls.Add(cb);
                cy += 34;
            }

            Label gLbl = new Label { Text = "Goal Title", Location = new Point(16, 18), AutoSize = true, ForeColor = C_Muted };
            TextBox tGoal = new TextBox { Text = c.goal_title, Location = new Point(16, 38), Width = 348, BackColor = C_Bg, ForeColor = C_Text, BorderStyle = BorderStyle.FixedSingle };
            Label curLbl = new Label { Text = "Current / Target", Location = new Point(16, 76), AutoSize = true, ForeColor = C_Muted };
            NumericUpDown nCur = new NumericUpDown { Location = new Point(16, 98), Width = 166, Maximum = 1000000, Value = Math.Max(0, c.goal_current), BackColor = C_Bg, ForeColor = C_Text };
            NumericUpDown nTgt = new NumericUpDown { Location = new Point(198, 98), Width = 166, Minimum = 1, Maximum = 1000000, Value = Math.Max(1, c.goal_target), BackColor = C_Bg, ForeColor = C_Text };

            Button btnSave = MakeFlatBtn("Save Creator Settings", true); btnSave.Location = new Point(16, 150); btnSave.Size = new Size(180, 34);
            Button btnHud = MakeFlatBtn("Toggle Floating HUD", false); btnHud.Location = new Point(206, 150); btnHud.Size = new Size(158, 34);

            btnSave.Click += delegate
            {
                c.goal_title = tGoal.Text;
                c.goal_current = (int)nCur.Value;
                c.goal_target = (int)nTgt.Value;
                SaveProfile();
            };
            btnHud.Click += delegate { ToggleCreatorHud(); };

            right.Controls.AddRange(new Control[] { gLbl, tGoal, curLbl, nCur, nTgt, btnSave, btnHud });
        }

        private void ToggleCreatorHud()
        {
            if (_hudWindow != null && !_hudWindow.IsDisposed) { _hudWindow.Close(); _hudWindow = null; return; }
            CreatorSettings c = _profile.creator;
            Form hud = new Form
            {
                Text = "AscendX Creator HUD",
                Size = new Size(320, 210),
                TopMost = true,
                FormBorderStyle = FormBorderStyle.FixedToolWindow,
                StartPosition = FormStartPosition.Manual,
                Location = new Point(30, 30),
                BackColor = C_Rail,
                ForeColor = C_Text
            };
            StringBuilder sb = new StringBuilder();
            if (c.show_goal) sb.AppendLine(string.Format("{0}: {1} / {2}", c.goal_title, c.goal_current, c.goal_target));
            if (c.show_views) sb.AppendLine("Viewers: 0 (Connect OBS/Twitch)");
            if (c.show_subs) sb.AppendLine("Subscribers: 0");
            if (c.show_likes) sb.AppendLine("Likes: 0");
            Label hdr = new Label { Text = "ASCENDX CREATOR HUD", Dock = DockStyle.Top, Height = 28, ForeColor = C_Accent, Font = new Font("Segoe UI", 9f, FontStyle.Bold), Padding = new Padding(10, 6, 10, 0) };
            Label body = new Label { Text = sb.ToString(), Dock = DockStyle.Fill, Padding = new Padding(12, 4, 12, 10), UseMnemonic = false };
            hud.Controls.Add(body);
            hud.Controls.Add(hdr);
            hud.Show();
            _hudWindow = hud;
        }

        private void BuildConsolePage()
        {
            Panel top = new Panel { Dock = DockStyle.Top, Height = 38 };
            Label title = new Label { Text = "Diagnostics & Redacted Game Logs", Location = new Point(0, 4), AutoSize = true, Font = new Font("Segoe UI", 14.5f, FontStyle.Bold), ForeColor = C_Text };
            Button btnCopy = MakeFlatBtn("Copy Redacted Logs", false); btnCopy.Size = new Size(150, 28); btnCopy.Location = new Point(620, 2);
            btnCopy.Click += delegate { if (_txtGameConsole != null) Clipboard.SetText(RedactLog(_txtGameConsole.Text)); };
            top.Controls.AddRange(new Control[] { title, btnCopy });

            if (_crashDetected)
            {
                Label crashBanner = new Label { Text = "Crash exit code detected — inspect JVM logs below.", Dock = DockStyle.Top, Height = 26, BackColor = C_Accent, ForeColor = Color.White, TextAlign = ContentAlignment.MiddleLeft, Padding = new Padding(10, 0, 0, 0), Font = new Font("Segoe UI", 8.8f, FontStyle.Bold) };
                _contentPanel.Controls.Add(crashBanner);
            }

            if (_txtGameConsole == null)
            {
                _txtGameConsole = new TextBox
                {
                    Multiline = true,
                    ReadOnly = true,
                    ScrollBars = ScrollBars.Both,
                    BackColor = C_Rail,
                    ForeColor = Color.FromArgb(200, 210, 230),
                    Font = new Font("Consolas", 9f),
                    BorderStyle = BorderStyle.FixedSingle,
                    Text = "Game console ready (tokens redacted automatically).\r\n"
                };
            }
            _txtGameConsole.Dock = DockStyle.Fill;
            _contentPanel.Controls.Add(_txtGameConsole);
            _contentPanel.Controls.Add(top);
        }

        private void AppendConsole(string line)
        {
            if (string.IsNullOrEmpty(line)) return;
            string clean = RedactLog(line);
            SafeUi(delegate
            {
                if (_txtGameConsole == null)
                {
                    _txtGameConsole = new TextBox { Multiline = true, ReadOnly = true, ScrollBars = ScrollBars.Both, BackColor = C_Rail, ForeColor = Color.FromArgb(200, 210, 230), Font = new Font("Consolas", 9f) };
                }
                _txtGameConsole.AppendText(clean + "\r\n");
                if (_txtGameConsole.Text.Length > 32000) _txtGameConsole.Text = _txtGameConsole.Text.Substring(_txtGameConsole.Text.Length - 24000);
            });
        }

        private void BuildSettingsPage()
        {
            Label title = new Label { Text = "Settings · Engine, Java 8/17/21/25, Themes & Discord RPC", Dock = DockStyle.Top, Height = 36, Font = new Font("Segoe UI", 14.5f, FontStyle.Bold), ForeColor = C_Text };
            Panel box = new Panel { Dock = DockStyle.Fill, AutoScroll = true };
            _contentPanel.Controls.Add(box);
            _contentPanel.Controls.Add(title);

            int y = 8;
            Panel pTheme = new Panel { Location = new Point(0, y), Size = new Size(820, 62), BackColor = C_Surface };
            Label lTheme = new Label { Text = "Launcher Surface Theme", Location = new Point(16, 10), AutoSize = true, Font = new Font("Segoe UI", 10f, FontStyle.Bold), ForeColor = C_Text };
            Button bDark = MakeFlatBtn("Dark", _profile.theme_surface == "dark"); bDark.Location = new Point(16, 30); bDark.Size = new Size(90, 26);
            Button bOled = MakeFlatBtn("OLED", _profile.theme_surface == "oled"); bOled.Location = new Point(114, 30); bOled.Size = new Size(90, 26);
            Button bLight = MakeFlatBtn("Light", _profile.theme_surface == "light"); bLight.Location = new Point(212, 30); bLight.Size = new Size(90, 26);
            bDark.Click += delegate { _profile.theme_surface = "dark"; SaveProfile(); ApplyPalette(); Controls.Clear(); BuildChrome(); RenderPage("settings"); };
            bOled.Click += delegate { _profile.theme_surface = "oled"; SaveProfile(); ApplyPalette(); Controls.Clear(); BuildChrome(); RenderPage("settings"); };
            bLight.Click += delegate { _profile.theme_surface = "light"; SaveProfile(); ApplyPalette(); Controls.Clear(); BuildChrome(); RenderPage("settings"); };
            pTheme.Controls.AddRange(new Control[] { lTheme, bDark, bOled, bLight });
            box.Controls.Add(pTheme);
            y += 72;

            Panel pPipe = new Panel { Location = new Point(0, y), Size = new Size(820, 62), BackColor = C_Surface };
            Label lPipe = new Label { Text = "Graphics Pipeline (" + (File.Exists(Path.Combine(Environment.SystemDirectory, "vulkan-1.dll")) ? "Vulkan 1.3 Supported" : "OpenGL Fallback") + ")", Location = new Point(16, 12), AutoSize = true, Font = new Font("Segoe UI", 10f, FontStyle.Bold), ForeColor = C_Text };
            RadioButton rbVk = new RadioButton { Text = "Vulkan 1.3 (VulkanMod on Fabric)", Location = new Point(16, 34), AutoSize = true, Checked = _profile.renderer != "OpenGl", ForeColor = C_Text };
            RadioButton rbGl = new RadioButton { Text = "OpenGL 4.6", Location = new Point(360, 34), AutoSize = true, Checked = _profile.renderer == "OpenGl", ForeColor = C_Text };
            rbVk.CheckedChanged += delegate { if (rbVk.Checked) { _profile.renderer = "Vulkan"; SaveProfile(); } };
            rbGl.CheckedChanged += delegate { if (rbGl.Checked) { _profile.renderer = "OpenGl"; SaveProfile(); } };
            pPipe.Controls.AddRange(new Control[] { lPipe, rbVk, rbGl });
            box.Controls.Add(pPipe);
            y += 72;

            Panel pRam = new Panel { Location = new Point(0, y), Size = new Size(820, 66), BackColor = C_Surface };
            Label lRam = new Label { Text = "Allocated RAM: " + _profile.ram_mb + " MB", Location = new Point(16, 10), AutoSize = true, Font = new Font("Segoe UI", 10f, FontStyle.Bold), ForeColor = C_Text };
            TrackBar tbRam = new TrackBar { Location = new Point(14, 30), Size = new Size(340, 30), Minimum = 1024, Maximum = 16384, TickFrequency = 1024, SmallChange = 512, LargeChange = 1024, Value = Math.Max(1024, Math.Min(16384, _profile.ram_mb)) };
            tbRam.Scroll += delegate { _profile.ram_mb = (tbRam.Value / 512) * 512; lRam.Text = "Allocated RAM: " + _profile.ram_mb + " MB"; SaveProfile(); };
            Label lJvm = new Label { Text = "JVM GC Preset", Location = new Point(390, 10), AutoSize = true, ForeColor = C_Muted };
            ComboBox cJvm = new ComboBox { Location = new Point(390, 32), Width = 220, DropDownStyle = ComboBoxStyle.DropDownList, BackColor = C_Surface2, ForeColor = C_Text };
            cJvm.Items.AddRange(new object[] { "G1GC Balanced", "ZGC Low-Latency", "Minimal Flags" });
            cJvm.SelectedItem = cJvm.Items.Contains(_profile.jvm_preset) ? _profile.jvm_preset : "G1GC Balanced";
            cJvm.SelectedIndexChanged += delegate { _profile.jvm_preset = cJvm.SelectedItem.ToString(); SaveProfile(); };
            pRam.Controls.AddRange(new Control[] { lRam, tbRam, lJvm, cJvm });
            box.Controls.Add(pRam);
            y += 76;

            Panel pOpts = new Panel { Location = new Point(0, y), Size = new Size(820, 74), BackColor = C_Surface };
            CheckBox cbRpc = new CheckBox { Text = "Enable Native Discord Rich Presence (IPC Pipe)", Location = new Point(16, 12), Size = new Size(760, 24), Checked = _profile.discord_rpc, ForeColor = C_Text };
            CheckBox cbSnap = new CheckBox { Text = "Show Mojang Snapshot & Release Candidate Builds (26.4.1-rc-4, etc.)", Location = new Point(16, 40), Size = new Size(760, 24), Checked = _profile.show_snapshots, ForeColor = C_Text };
            cbRpc.CheckedChanged += delegate { _profile.discord_rpc = cbRpc.Checked; SaveProfile(); UpdateDiscordPresence(null); };
            cbSnap.CheckedChanged += delegate { _profile.show_snapshots = cbSnap.Checked; SaveProfile(); };
            pOpts.Controls.AddRange(new Control[] { cbRpc, cbSnap });
            box.Controls.Add(pOpts);
            y += 84;

            Panel pPaths = new Panel { Location = new Point(0, y), Size = new Size(820, 114), BackColor = C_Surface };
            Label lGame = new Label { Text = "Game Data Folder: " + ResolveGameDataRoot(), Location = new Point(16, 14), Size = new Size(540, 20), ForeColor = C_Text };
            Button bGame = MakeFlatBtn("Change Folder...", false); bGame.Location = new Point(572, 10); bGame.Size = new Size(116, 28);
            Button bOpenG = MakeFlatBtn("Open", false); bOpenG.Location = new Point(696, 10); bOpenG.Size = new Size(92, 28);
            bGame.Click += delegate { using (FolderBrowserDialog f = new FolderBrowserDialog { SelectedPath = ResolveGameDataRoot() }) { if (f.ShowDialog() == DialogResult.OK) { _profile.custom_game_dir = f.SelectedPath; SaveProfile(); RenderPage("settings"); } } };
            bOpenG.Click += delegate { Process.Start("explorer.exe", ResolveGameDataRoot()); };

            string curJava = ResolveJavaBinary();
            Label lJava = new Label { Text = "Java: " + (curJava ?? "Auto-installs 8 / 17 / 21 / 25 on Launch"), Location = new Point(16, 56), Size = new Size(380, 20), ForeColor = curJava == null ? C_Muted : C_Good };
            Button bJava = MakeFlatBtn("Browse...", false); bJava.Location = new Point(408, 52); bJava.Size = new Size(84, 28);
            Button bInstJ8 = MakeFlatBtn("Java 8", false); bInstJ8.Location = new Point(498, 52); bInstJ8.Size = new Size(68, 28);
            Button bInstJ17 = MakeFlatBtn("Java 17", false); bInstJ17.Location = new Point(572, 52); bInstJ17.Size = new Size(72, 28);
            Button bInstJ21 = MakeFlatBtn("Java 21", false); bInstJ21.Location = new Point(650, 52); bInstJ21.Size = new Size(72, 28);
            Button bInstJ25 = MakeFlatBtn("Java 25", true); bInstJ25.Location = new Point(728, 52); bInstJ25.Size = new Size(74, 28);
            bJava.Click += delegate { using (OpenFileDialog o = new OpenFileDialog { Filter = "java.exe|java.exe;javaw.exe" }) { if (o.ShowDialog() == DialogResult.OK) { _profile.custom_java_path = o.FileName; SaveProfile(); RenderPage("settings"); } } };
            bInstJ8.Click += delegate { bInstJ8.Enabled = false; bInstJ8.Text = "..."; ThreadPool.QueueUserWorkItem(delegate { InstallJavaSync(8); SafeUi(delegate { RenderPage("settings"); }); }); };
            bInstJ17.Click += delegate { bInstJ17.Enabled = false; bInstJ17.Text = "..."; ThreadPool.QueueUserWorkItem(delegate { InstallJavaSync(17); SafeUi(delegate { RenderPage("settings"); }); }); };
            bInstJ21.Click += delegate { bInstJ21.Enabled = false; bInstJ21.Text = "..."; ThreadPool.QueueUserWorkItem(delegate { InstallJavaSync(21); SafeUi(delegate { RenderPage("settings"); }); }); };
            bInstJ25.Click += delegate { bInstJ25.Enabled = false; bInstJ25.Text = "..."; ThreadPool.QueueUserWorkItem(delegate { InstallJavaSync(25); SafeUi(delegate { RenderPage("settings"); }); }); };
            pPaths.Controls.AddRange(new Control[] { lGame, bGame, bOpenG, lJava, bJava, bInstJ8, bInstJ17, bInstJ21, bInstJ25 });
            box.Controls.Add(pPaths);
        }

        private void SetLaunchProgress(string text, int pct)
        {
            SafeUi(delegate
            {
                if (_lblLaunchStatus != null && !_lblLaunchStatus.IsDisposed) _lblLaunchStatus.Text = text;
                if (_launchBar != null && !_launchBar.IsDisposed) _launchBar.Value = Math.Max(0, Math.Min(100, pct));
            });
            AppendConsole("[AscendX] " + text);
        }

        private void InstallJavaSync(int majorVersion)
        {
            if (majorVersion <= 0) majorVersion = 21;
            string dataRoot = ResolveGameDataRoot();
            string jreZip = Path.Combine(Path.GetTempPath(), "ascendx-temurin-" + majorVersion + ".zip");
            string tmpDir = Path.Combine(Path.GetTempPath(), "ascendx-jre-ex-" + majorVersion);
            string url = "https://api.adoptium.net/v3/binary/latest/" + majorVersion + "/ga/windows/x64/jre/hotspot/normal/eclipse";
            DownloadWithProgress(url, jreZip, "Java " + majorVersion + " Runtime", 15, 28);
            if (Directory.Exists(tmpDir)) Directory.Delete(tmpDir, true);
            ExtractZipSilently(jreZip, tmpDir);
            try { File.Delete(jreZip); } catch { }
            string[] dirs = Directory.GetDirectories(tmpDir);
            if (dirs.Length > 0)
            {
                string dest = Path.Combine(dataRoot, "runtime", "java-" + majorVersion);
                Directory.CreateDirectory(Path.GetDirectoryName(dest));
                if (Directory.Exists(dest)) Directory.Delete(dest, true);
                Directory.Move(dirs[0], dest);
            }
        }

        private void DownloadWithProgress(string url, string dest, string label, int pctStart, int pctEnd)
        {
            if (_cancelLaunchRequested) throw new Exception("Cancelled by user.");
            string dir = Path.GetDirectoryName(dest);
            if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);

            HttpWebRequest req = (HttpWebRequest)WebRequest.Create(url);
            req.UserAgent = "AscendX-Client/1.0";
            req.Timeout = 20000;
            using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
            using (Stream net = resp.GetResponseStream())
            using (FileStream fs = new FileStream(dest, FileMode.Create, FileAccess.Write, FileShare.None))
            {
                long total = resp.ContentLength;
                long received = 0;
                byte[] buf = new byte[32768];
                Stopwatch sw = Stopwatch.StartNew();
                long lastUiMs = 0;
                int n;
                while ((n = net.Read(buf, 0, buf.Length)) > 0)
                {
                    if (_cancelLaunchRequested) throw new Exception("Cancelled by user.");
                    fs.Write(buf, 0, n);
                    received += n;
                    long ms = sw.ElapsedMilliseconds;
                    if (ms - lastUiMs > 180)
                    {
                        lastUiMs = ms;
                        double bps = received / Math.Max(0.05, ms / 1000.0);
                        double mbDone = received / (1024.0 * 1024.0);
                        double mbPerSec = bps / (1024.0 * 1024.0);
                        int pct = total > 0 ? pctStart + (int)((pctEnd - pctStart) * ((double)received / total)) : pctStart;
                        string etaTxt = total > 0 && bps > 1 ? (" · ETA " + Math.Max(1, (int)((total - received) / bps)) + "s") : "";
                        string msg = total > 0
                            ? string.Format("Downloading {0}: {1:0.0} / {2:0.0} MB ({3:0.0} MB/s{4})", label, mbDone, total / (1024.0 * 1024.0), mbPerSec, etaTxt)
                            : string.Format("Downloading {0}: {1:0.0} MB ({2:0.0} MB/s)", label, mbDone, mbPerSec);
                        SafeUi(delegate
                        {
                            if (_lblLaunchStatus != null && !_lblLaunchStatus.IsDisposed) _lblLaunchStatus.Text = msg;
                            if (_launchBar != null && !_launchBar.IsDisposed) _launchBar.Value = Math.Max(0, Math.Min(100, pct));
                        });
                    }
                }
            }
        }

        private static void ExtractZipSilently(string zipFile, string destDir)
        {
            Directory.CreateDirectory(destDir);
            try
            {
                Assembly a = Assembly.LoadWithPartialName("System.IO.Compression.FileSystem");
                if (a != null)
                {
                    Type zf = a.GetType("System.IO.Compression.ZipFile");
                    if (zf != null)
                    {
                        zf.InvokeMember("ExtractToDirectory", BindingFlags.InvokeMethod | BindingFlags.Public | BindingFlags.Static, null, null, new object[] { zipFile, destDir });
                        return;
                    }
                }
            }
            catch { }

            string script = string.Format("Expand-Archive -Path '{0}' -DestinationPath '{1}' -Force", zipFile.Replace("'", "''"), destDir.Replace("'", "''"));
            string enc = Convert.ToBase64String(Encoding.Unicode.GetBytes(script));
            ProcessStartInfo psi = new ProcessStartInfo
            {
                FileName = "powershell.exe",
                Arguments = "-NoProfile -WindowStyle Hidden -EncodedCommand " + enc,
                CreateNoWindow = true,
                WindowStyle = ProcessWindowStyle.Hidden,
                UseShellExecute = false
            };
            Process p = Process.Start(psi);
            if (p != null) p.WaitForExit();
        }

        private void StartMinecraftLaunch(string quickServerAddress)
        {
            if (_isLaunching) return;
            _isLaunching = true;
            _cancelLaunchRequested = false;
            _crashDetected = false;
            if (_btnPlay != null) { _btnPlay.Enabled = false; _btnPlay.Text = "LAUNCHING..."; }
            if (_btnCancelPlay != null) _btnCancelPlay.Visible = true;

            ThreadPool.QueueUserWorkItem(delegate
            {
                try
                {
                    LaunchGameSync(quickServerAddress);
                }
                catch (Exception ex)
                {
                    SetLaunchProgress("Launch failed: " + ex.Message, 0);
                    SafeUi(delegate { MessageBox.Show("Minecraft launch error:\n" + ex.Message, "AscendX Launch Error", MessageBoxButtons.OK, MessageBoxIcon.Warning); });
                }
                finally
                {
                    _isLaunching = false;
                    SafeUi(delegate
                    {
                        if (_btnPlay != null && !_btnPlay.IsDisposed) { _btnPlay.Enabled = true; _btnPlay.Text = "PLAY MINECRAFT"; }
                        if (_btnCancelPlay != null && !_btnCancelPlay.IsDisposed) _btnCancelPlay.Visible = false;
                    });
                }
            });
        }

        private static bool EvaluateOsRules(object[] rules)
        {
            if (rules == null || rules.Length == 0) return true;
            bool allowed = false;
            foreach (object ro in rules)
            {
                Dictionary<string, object> r = ro as Dictionary<string, object>;
                if (r == null) continue;
                string act = SafeStr(r, "action") ?? "allow";
                bool osOk = true;
                Dictionary<string, object> os = SafeDict(r, "os");
                if (os != null)
                {
                    string on = SafeStr(os, "name");
                    string arch = SafeStr(os, "arch");
                    if (!string.IsNullOrEmpty(on)) osOk = (on == "windows");
                    if (osOk && !string.IsNullOrEmpty(arch)) osOk = (arch == "x64" || arch == "x86_64" || arch == "amd64");
                }
                if (osOk) allowed = (act == "allow");
            }
            return allowed;
        }

        private static void CollectMojangJvmArgs(List<string> target, object[] rawArgs, string nativesDir, string libsDir)
        {
            if (rawArgs == null) return;
            foreach (object item in rawArgs)
            {
                string s = item as string;
                if (s != null)
                {
                    if (s == "-cp" || s == "${classpath}") continue;
                    target.Add(ExpandMojangToken(s, nativesDir, libsDir));
                    continue;
                }
                Dictionary<string, object> obj = item as Dictionary<string, object>;
                if (obj == null) continue;
                if (!EvaluateOsRules(SafeArr(obj, "rules"))) continue;
                object val = obj.ContainsKey("value") ? obj["value"] : null;
                if (val is string)
                {
                    string sv = (string)val;
                    if (sv != "-cp" && sv != "${classpath}") target.Add(ExpandMojangToken(sv, nativesDir, libsDir));
                }
                else if (val is IList)
                {
                    foreach (object sub in (IList)val)
                    {
                        if (sub is string) target.Add(ExpandMojangToken((string)sub, nativesDir, libsDir));
                    }
                }
            }
        }

        private static string ExpandMojangToken(string token, string nativesDir, string libsDir)
        {
            string res = token
                .Replace("${natives_directory}", nativesDir)
                .Replace("${library_directory}", libsDir)
                .Replace("${classpath_separator}", ";")
                .Replace("${launcher_name}", "AscendX")
                .Replace("${launcher_version}", "1.0");
            if (res.IndexOf(' ') >= 0 && !res.StartsWith("\"") && !res.Contains("=\""))
            {
                int eq = res.IndexOf('=');
                if (eq > 0) return res.Substring(0, eq + 1) + "\"" + res.Substring(eq + 1) + "\"";
                return "\"" + res + "\"";
            }
            return res;
        }

        private void LaunchGameSync(string quickServerAddress)
        {
            AccountEntry acc = ActiveAccount();
            string versionId = string.IsNullOrWhiteSpace(_profile.selected_version) ? "26.4" : _profile.selected_version;
            string loader = (string.IsNullOrWhiteSpace(_profile.selected_loader) ? "Fabric" : _profile.selected_loader).ToLowerInvariant();

            string dataRoot = ResolveGameDataRoot();
            string gameDir = Path.Combine(dataRoot, "instances", versionId + "-" + loader);
            string modsDir = Path.Combine(gameDir, "mods");
            string cfgDir = Path.Combine(gameDir, "config");
            string verDir = Path.Combine(dataRoot, "versions", versionId);
            string nativesDir = Path.Combine(verDir, "natives");
            string libsDir = Path.Combine(dataRoot, "libraries");
            string assetsDir = Path.Combine(dataRoot, "assets");

            Directory.CreateDirectory(modsDir);
            Directory.CreateDirectory(cfgDir);
            Directory.CreateDirectory(nativesDir);
            Directory.CreateDirectory(Path.Combine(nativesDir, "java"));
            Directory.CreateDirectory(Path.Combine(nativesDir, "jna"));
            Directory.CreateDirectory(Path.Combine(nativesDir, "lwjgl"));
            Directory.CreateDirectory(Path.Combine(nativesDir, "netty"));
            Directory.CreateDirectory(libsDir);
            Directory.CreateDirectory(Path.Combine(assetsDir, "indexes"));
            Directory.CreateDirectory(Path.Combine(assetsDir, "objects"));

            UpdateDiscordPresence("Preparing Minecraft " + versionId);
            using (WebClient wc = new WebClient())
            {
                wc.Headers.Add("User-Agent", "AscendX-Client/1.0");
                SetLaunchProgress("Fetching Mojang manifest for " + versionId + "...", 6);
                string manifestRaw = wc.DownloadString("https://piston-meta.mojang.com/mc/game/version_manifest_v2.json");
                Dictionary<string, object> manifest = _json.Deserialize<Dictionary<string, object>>(manifestRaw);
                object[] versions = SafeArr(manifest, "versions");
                string verUrl = null;
                if (versions != null)
                {
                    foreach (object item in versions)
                    {
                        Dictionary<string, object> v = item as Dictionary<string, object>;
                        if (SafeStr(v, "id") == versionId) { verUrl = SafeStr(v, "url"); break; }
                    }
                }
                if (string.IsNullOrEmpty(verUrl)) throw new Exception("Version '" + versionId + "' not found on Mojang.");
                if (_cancelLaunchRequested) throw new Exception("Cancelled by user.");

                Dictionary<string, object> verJson = _json.Deserialize<Dictionary<string, object>>(wc.DownloadString(verUrl));

                int reqJava = InferJavaMajor(versionId);
                Dictionary<string, object> jvObj = SafeDict(verJson, "javaVersion");
                if (jvObj != null && jvObj.ContainsKey("majorVersion") && jvObj["majorVersion"] != null)
                {
                    reqJava = Convert.ToInt32(jvObj["majorVersion"]);
                }
                SetLaunchProgress("Checking Java " + reqJava + " runtime...", 14);
                string javaExe = ResolveJavaBinary(reqJava);
                if (string.IsNullOrEmpty(javaExe) || !File.Exists(javaExe))
                {
                    SetLaunchProgress("Downloading Eclipse Temurin Java " + reqJava + " runtime...", 16);
                    InstallJavaSync(reqJava);
                    javaExe = ResolveJavaBinary(reqJava);
                    if (string.IsNullOrEmpty(javaExe) || !File.Exists(javaExe))
                        throw new Exception("Java " + reqJava + " could not be installed. Open Settings to select java.exe manually.");
                }

                Dictionary<string, object> dls = SafeDict(verJson, "downloads");
                Dictionary<string, object> clientObj = SafeDict(dls, "client");
                string clientUrl = SafeStr(clientObj, "url");
                if (string.IsNullOrEmpty(clientUrl)) throw new Exception("Mojang version JSON missing client download.");
                string clientJar = Path.Combine(verDir, versionId + ".jar");

                if (!File.Exists(clientJar) || (!string.IsNullOrEmpty(SafeStr(clientObj, "sha1")) && !Sha1File(clientJar).Equals(SafeStr(clientObj, "sha1"), StringComparison.OrdinalIgnoreCase)))
                {
                    DownloadWithProgress(clientUrl, clientJar, "Minecraft " + versionId + ".jar", 28, 42);
                }

                List<string> cpEntries = new List<string> { clientJar };
                object[] libs = SafeArr(verJson, "libraries");
                SetLaunchProgress("Verifying Java libraries & OS natives...", 44);
                if (libs != null)
                {
                    foreach (object lo in libs)
                    {
                        if (_cancelLaunchRequested) throw new Exception("Cancelled by user.");
                        Dictionary<string, object> lib = lo as Dictionary<string, object>;
                        if (lib == null) continue;
                        if (!EvaluateOsRules(SafeArr(lib, "rules"))) continue;

                        Dictionary<string, object> ldl = SafeDict(lib, "downloads");
                        Dictionary<string, object> art = SafeDict(ldl, "artifact");
                        string aUrl = SafeStr(art, "url");
                        string aPath = SafeStr(art, "path");
                        if (!string.IsNullOrEmpty(aUrl) && !string.IsNullOrEmpty(aPath))
                        {
                            string dest = Path.Combine(libsDir, aPath.Replace('/', Path.DirectorySeparatorChar));
                            try { DownloadVerified(wc, aUrl, dest, SafeStr(art, "sha1")); if (!cpEntries.Contains(dest)) cpEntries.Add(dest); } catch { }
                        }

                        Dictionary<string, object> cls = SafeDict(ldl, "classifiers");
                        Dictionary<string, object> nat = SafeDict(cls, "natives-windows") ?? SafeDict(cls, "natives-windows-64");
                        string nUrl = SafeStr(nat, "url");
                        string nPath = SafeStr(nat, "path");
                        if (!string.IsNullOrEmpty(nUrl) && !string.IsNullOrEmpty(nPath))
                        {
                            string ndest = Path.Combine(libsDir, nPath.Replace('/', Path.DirectorySeparatorChar));
                            try { DownloadVerified(wc, nUrl, ndest, SafeStr(nat, "sha1")); ExtractZipSilently(ndest, nativesDir); } catch { }
                        }
                    }
                }

                string mainClass = SafeStr(verJson, "mainClass") ?? "net.minecraft.client.main.Main";
                List<string> jvmArgs = new List<string>();
                jvmArgs.Add("-Xms512M");
                jvmArgs.Add("-Xmx" + _profile.ram_mb + "M");
                if (_profile.jvm_preset.StartsWith("ZGC") && reqJava >= 21) jvmArgs.Add("-XX:+UseZGC");
                else if (_profile.jvm_preset.StartsWith("G1GC")) { jvmArgs.Add("-XX:+UseG1GC"); jvmArgs.Add("-XX:+UnlockExperimentalVMOptions"); jvmArgs.Add("-XX:G1NewSizePercent=20"); }
                if (!string.IsNullOrWhiteSpace(_profile.custom_jvm_args)) jvmArgs.Add(_profile.custom_jvm_args.Trim());

                Dictionary<string, object> vArgs = SafeDict(verJson, "arguments");
                object[] rawJvmArgs = SafeArr(vArgs, "jvm");
                if (rawJvmArgs != null && rawJvmArgs.Length > 0)
                {
                    CollectMojangJvmArgs(jvmArgs, rawJvmArgs, nativesDir, libsDir);
                }
                else
                {
                    jvmArgs.Add("-Djava.library.path=\"" + nativesDir + "\"");
                }

                // Fabric / Quilt Loader resolution
                if (loader == "fabric" || loader == "quilt")
                {
                    try
                    {
                        string metaBase = loader == "quilt" ? "https://meta.quiltmc.org/v3/versions/loader/" : "https://meta.fabricmc.net/v2/versions/loader/";
                        SetLaunchProgress("Resolving " + loader.ToUpperInvariant() + " loader for " + versionId + "...", 56);
                        object[] flList = DeserializeArray(wc.DownloadString(metaBase + Uri.EscapeDataString(versionId)));
                        if (flList != null && flList.Length > 0)
                        {
                            Dictionary<string, object> first = flList[0] as Dictionary<string, object>;
                            string loaderVer = SafeStr(SafeDict(first, "loader"), "version");
                            if (!string.IsNullOrEmpty(loaderVer))
                            {
                                string pUrl = string.Format("{0}{1}/{2}/profile/json", metaBase, Uri.EscapeDataString(versionId), Uri.EscapeDataString(loaderVer));
                                Dictionary<string, object> fp = _json.Deserialize<Dictionary<string, object>>(wc.DownloadString(pUrl));
                                string fMain = SafeStr(fp, "mainClass");
                                Dictionary<string, object> fArgs = SafeDict(fp, "arguments");
                                CollectMojangJvmArgs(jvmArgs, SafeArr(fArgs, "jvm"), nativesDir, libsDir);
                                object[] fLibs = SafeArr(fp, "libraries");
                                if (fLibs != null)
                                {
                                    foreach (object flo in fLibs)
                                    {
                                        Dictionary<string, object> fl = flo as Dictionary<string, object>;
                                        string coord = SafeStr(fl, "name");
                                        string repo = SafeStr(fl, "url") ?? (loader == "quilt" ? "https://maven.quiltmc.org/repository/release/" : "https://maven.fabricmc.net/");
                                        if (string.IsNullOrEmpty(coord)) continue;
                                        string[] pts = coord.Split(':');
                                        if (pts.Length >= 3)
                                        {
                                            string rel = pts[0].Replace('.', '/') + "/" + pts[1] + "/" + pts[2] + "/" + pts[1] + "-" + pts[2] + ".jar";
                                            string dest = Path.Combine(libsDir, rel.Replace('/', Path.DirectorySeparatorChar));
                                            try { DownloadVerified(wc, repo.TrimEnd('/') + "/" + rel, dest, null); if (!cpEntries.Contains(dest)) cpEntries.Add(dest); } catch { }
                                        }
                                    }
                                }
                                if (!string.IsNullOrEmpty(fMain)) mainClass = fMain;
                            }
                        }
                    }
                    catch { }

                    if (loader == "fabric" && _profile.renderer == "Vulkan" && Directory.GetFiles(modsDir, "*vulkanmod*.jar").Length == 0)
                    {
                        SetLaunchProgress("Installing VulkanMod + Fabric API for " + versionId + "...", 64);
                        try { DownloadModrinthArtifact("vulkanmod", "mod"); } catch { }
                    }
                }
                else if (loader == "forge" || loader == "neoforge")
                {
                    AppendConsole("[AscendX] Note: " + loader + " installer jars run best via an existing local profile json; launching base libraries for " + versionId + ".");
                }

                string assetIndexId = "17";
                Dictionary<string, object> ai = SafeDict(verJson, "assetIndex");
                if (ai != null)
                {
                    string aiId = SafeStr(ai, "id");
                    string aiUrl = SafeStr(ai, "url");
                    if (!string.IsNullOrEmpty(aiId)) assetIndexId = aiId;
                    if (!string.IsNullOrEmpty(aiUrl))
                    {
                        string aiDest = Path.Combine(assetsDir, "indexes", assetIndexId + ".json");
                        DownloadVerified(wc, aiUrl, aiDest, SafeStr(ai, "sha1"));
                        SyncAssetObjects(aiDest, assetsDir);
                    }
                }

                if (_profile.renderer == "Vulkan")
                {
                    Dictionary<string, object> vkOpts = new Dictionary<string, object>();
                    vkOpts["presentMode"] = _profile.present_mode == "Immediate" ? 0 : (_profile.present_mode == "Fifo" ? 2 : 1);
                    vkOpts["chunkBuilderThreads"] = Math.Max(1, Math.Min(16, _profile.chunk_threads));
                    vkOpts["indirectDraw"] = true;
                    vkOpts["entityCulling"] = true;
                    File.WriteAllText(Path.Combine(cfgDir, "vulkanmod_settings.json"), _json.Serialize(vkOpts));
                }

                SetLaunchProgress("Starting Java " + reqJava + " process...", 94);
                string cp = string.Join(";", cpEntries.ToArray());
                string extraQuickPlay = "";
                if (!string.IsNullOrEmpty(quickServerAddress))
                {
                    bool legacyVer = versionId.StartsWith("1.7") || versionId.StartsWith("1.8") || versionId.StartsWith("1.12") || versionId.StartsWith("1.16") || versionId.StartsWith("1.18") || versionId.StartsWith("1.19");
                    if (legacyVer)
                    {
                        string[] hp = quickServerAddress.Split(':');
                        extraQuickPlay = " --server \"" + hp[0] + "\"" + (hp.Length > 1 ? " --port " + hp[1] : "");
                    }
                    else
                    {
                        extraQuickPlay = " --quickPlayMultiplayer \"" + quickServerAddress + "\"";
                    }
                }

                string legacyUserProps = reqJava == 8 ? " --userProperties {}" : "";
                string fullArgs = string.Format(
                    "{0} -cp \"{1}\" {2} --username \"{3}\" --version \"{4}\" --gameDir \"{5}\" --assetsDir \"{6}\" --assetIndex \"{7}\" --uuid \"{8}\" --accessToken \"0\" --userType legacy{9} --width {10} --height {11}{12}",
                    string.Join(" ", jvmArgs.ToArray()),
                    cp,
                    mainClass,
                    acc.username,
                    versionId,
                    gameDir,
                    assetsDir,
                    assetIndexId,
                    acc.uuid,
                    legacyUserProps,
                    _profile.win_width,
                    _profile.win_height,
                    extraQuickPlay
                );

                ProcessStartInfo psi = new ProcessStartInfo
                {
                    FileName = javaExe,
                    Arguments = fullArgs,
                    WorkingDirectory = gameDir,
                    UseShellExecute = false,
                    RedirectStandardOutput = true,
                    RedirectStandardError = true,
                    CreateNoWindow = true
                };
                Process proc = new Process { StartInfo = psi, EnableRaisingEvents = true };
                proc.OutputDataReceived += delegate(object s, DataReceivedEventArgs ev) { AppendConsole(ev.Data); };
                proc.ErrorDataReceived += delegate(object s, DataReceivedEventArgs ev) { AppendConsole("[ERR] " + ev.Data); };
                proc.Exited += delegate
                {
                    _runningPid = 0;
                    _crashDetected = proc.ExitCode != 0;
                    UpdateDiscordPresence("Idle in Launcher");
                    SetLaunchProgress("Minecraft exited (code " + proc.ExitCode + "). Check Logs tab if it crashed.", 0);
                };

                proc.Start();
                proc.BeginOutputReadLine();
                proc.BeginErrorReadLine();
                _runningPid = proc.Id;
                _downloadHistory.Insert(0, new DownloadTaskRecord { label = "Minecraft " + versionId, detail = loader + " · Java " + reqJava, status = "Running", pct = 100 });
                SetLaunchProgress("Running Minecraft " + versionId + " (PID " + proc.Id + ")", 100);
                UpdateDiscordPresence("Playing " + (string.IsNullOrEmpty(quickServerAddress) ? "Singleplayer / Launcher" : quickServerAddress));
            }
        }

        private void SyncAssetObjects(string indexJsonPath, string assetsDir)
        {
            if (!File.Exists(indexJsonPath)) return;
            Dictionary<string, object> parsed = _json.Deserialize<Dictionary<string, object>>(File.ReadAllText(indexJsonPath, Encoding.UTF8));
            Dictionary<string, object> objects = SafeDict(parsed, "objects");
            if (objects == null || objects.Count == 0) return;

            List<string> missingHashes = new List<string>();
            foreach (KeyValuePair<string, object> kv in objects)
            {
                Dictionary<string, object> meta = kv.Value as Dictionary<string, object>;
                string hash = SafeStr(meta, "hash");
                if (string.IsNullOrEmpty(hash) || hash.Length < 2) continue;
                string objPath = Path.Combine(assetsDir, "objects", hash.Substring(0, 2), hash);
                if (!File.Exists(objPath)) missingHashes.Add(hash);
            }
            if (missingHashes.Count == 0) return;

            SetLaunchProgress("Syncing " + missingHashes.Count + " Minecraft asset files...", 74);
            int done = 0;
            int total = missingHashes.Count;
            Parallel.ForEach(missingHashes, new ParallelOptions { MaxDegreeOfParallelism = 6 }, delegate(string hash)
            {
                if (_cancelLaunchRequested) return;
                try
                {
                    string prefix = hash.Substring(0, 2);
                    string objPath = Path.Combine(assetsDir, "objects", prefix, hash);
                    Directory.CreateDirectory(Path.GetDirectoryName(objPath));
                    using (WebClient wc = new WebClient())
                    {
                        wc.DownloadFile("https://resources.download.minecraft.net/" + prefix + "/" + hash, objPath);
                    }
                }
                catch { }
                int cur = Interlocked.Increment(ref done);
                if (cur % 100 == 0 || cur == total)
                {
                    SetLaunchProgress(string.Format("Syncing assets ({0} / {1})...", cur, total), 74 + (cur * 18 / Math.Max(1, total)));
                }
            });
            if (_cancelLaunchRequested) throw new Exception("Cancelled by user.");
        }

        private static string Sha1File(string path)
        {
            using (FileStream fs = File.OpenRead(path))
            using (SHA1 sha1 = SHA1.Create())
            {
                byte[] hash = sha1.ComputeHash(fs);
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < hash.Length; i++) sb.Append(hash[i].ToString("x2"));
                return sb.ToString();
            }
        }

        private static void DownloadVerified(WebClient wc, string url, string dest, string expectedSha1)
        {
            if (string.IsNullOrEmpty(url)) return;
            if (File.Exists(dest) && (string.IsNullOrEmpty(expectedSha1) || Sha1File(dest).Equals(expectedSha1, StringComparison.OrdinalIgnoreCase)))
                return;
            string dir = Path.GetDirectoryName(dest);
            if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
            wc.DownloadFile(url, dest);
        }

        private object[] DeserializeArray(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return null;
            object parsed = _json.DeserializeObject(raw);
            IList list = parsed as IList;
            if (list == null) return null;
            object[] arr = new object[list.Count];
            list.CopyTo(arr, 0);
            return arr;
        }

        private static string SafeStr(Dictionary<string, object> dict, string key)
        {
            if (dict == null || string.IsNullOrEmpty(key)) return null;
            object val;
            if (!dict.TryGetValue(key, out val) || val == null) return null;
            return val.ToString();
        }

        private static Dictionary<string, object> SafeDict(Dictionary<string, object> dict, string key)
        {
            if (dict == null || string.IsNullOrEmpty(key)) return null;
            object val;
            if (!dict.TryGetValue(key, out val)) return null;
            return val as Dictionary<string, object>;
        }

        private static object[] SafeArr(Dictionary<string, object> dict, string key)
        {
            if (dict == null || string.IsNullOrEmpty(key)) return null;
            object val;
            if (!dict.TryGetValue(key, out val) || val == null) return null;
            IList list = val as IList;
            if (list == null) return null;
            object[] arr = new object[list.Count];
            list.CopyTo(arr, 0);
            return arr;
        }

        [STAThread]
        public static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new AscendXMainForm());
        }
    }
}
