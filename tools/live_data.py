"""LiveOps + cửa hàng (v4.0) — nguồn số liệu duy nhất. make_data.py nhập file này và ghi vào gamedata.json."""
from math import pi, sin, floor, cos, tan
from datetime import date, timedelta

# ---------- Âm lịch Việt Nam (múi giờ 7), thuật toán thiên văn phổ biến ----------
def _jd(d, m, y):
    a = (14 - m) // 12; yy = y + 4800 - a; mm = m + 12 * a - 3
    return d + (153 * mm + 2) // 5 + 365 * yy + yy // 4 - yy // 100 + yy // 400 - 32045
def _newmoon(k):
    T = k / 1236.85; T2 = T * T; T3 = T2 * T; dr = pi / 180
    jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3 + 0.00033 * sin((166.56 + 132.87 * T - 0.009173 * T2) * dr)
    M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3; Mp = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3
    F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3
    C1 = (0.1734 - 0.000393 * T) * sin(M * dr) + 0.0021 * sin(2 * dr * M) - 0.4068 * sin(Mp * dr) + 0.0161 * sin(dr * 2 * Mp) - 0.0004 * sin(dr * 3 * Mp) + 0.0104 * sin(dr * 2 * F) - 0.0051 * sin(dr * (M + Mp)) - 0.0074 * sin(dr * (M - Mp)) + 0.0004 * sin(dr * (2 * F + M)) - 0.0004 * sin(dr * (2 * F - M)) - 0.0006 * sin(dr * (2 * F + Mp)) + 0.0010 * sin(dr * (2 * F - Mp)) + 0.0005 * sin(dr * (2 * Mp + M))
    dt = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 if T < -11 else -0.000278 + 0.000265 * T + 0.000262 * T2
    return floor(jd1 + C1 - dt + 0.5 + 7 / 24)
def _sunlong(jdn):
    T = (jdn - 0.5 - 7 / 24 - 2451545.0) / 36525; T2 = T * T; dr = pi / 180
    M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2; L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2
    DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * sin(dr * M) + (0.019993 - 0.000101 * T) * sin(dr * 2 * M) + 0.000290 * sin(dr * 3 * M)
    L = (L0 + DL) * dr; L -= pi * 2 * floor(L / (pi * 2)); return int(L / pi * 6)
def _m11(yy):
    k = floor((_jd(31, 12, yy) - 2415021) / 29.530588853); nm = _newmoon(k)
    return _newmoon(k - 1) if _sunlong(nm) >= 9 else nm
def lunar2solar(ld, lm, ly):
    a11, b11 = (_m11(ly - 1), _m11(ly)) if lm < 11 else (_m11(ly), _m11(ly + 1))
    k = floor(0.5 + (a11 - 2415021.076998695) / 29.530588853); off = lm - 11 + (12 if lm < 11 else 0)
    if b11 - a11 > 365:      # năm nhuận
        i = 1; last = _sunlong(_newmoon(k + i)); arc = _sunlong(_newmoon(k + i + 1)); leap = 0
        for i in range(1, 14):
            if _sunlong(_newmoon(k + i)) == _sunlong(_newmoon(k + i + 1)): leap = i; break
        if off >= leap: off += 1
    j = _newmoon(k + off) + ld - 1
    return date.fromordinal(j - 1721425)
YEARS = range(2026, 2041)
tet = {str(y): lunar2solar(1, 1, y).isoformat() for y in YEARS}
midautumn = {str(y): lunar2solar(15, 8, y).isoformat() for y in YEARS}

# ---------- Chủ đề điểm: dùng chung cho Đua Lửa và Đấu Gia Tộc ----------
# Độ khó: mốc cuối của một pha 4 giờ = n lượt × unit × (a + b×cấp thành, trần cap), tức "người chơi chăm" ở đúng cấp đó.
# n: số lượt trong pha (trại, quái, lần nâng…). train tính từ sức chứa Doanh Trại và bậc quân thật.
themes = {
    "build":  {"name": "Xây Dựng", "icon": "🏗️", "img": "b_castle5", "how": "Nâng công trình", "stats": {"buildPts": 10}, "n": 7, "unit": 10, "a": 1, "b": 0.7, "cap": 40, "go": "castle"},
    "tech":   {"name": "Nghiên Cứu", "icon": "📜", "img": "h_maren", "how": "Nghiên cứu và nâng công trình", "stats": {"researchPts": 40, "buildPts": 4}, "n": 3, "unit": 40, "a": 1.5, "b": 0.42, "cap": 40, "go": "tech"},
    "train":  {"name": "Luyện Binh", "icon": "⚔️", "img": "u_infantry3", "how": "Luyện quân, bậc cao điểm cao", "stats": {"trainPts": 1}, "n": 6, "unit": 1, "train": True, "go": "train"},
    "hunt":   {"name": "Săn Thú", "icon": "🐾", "img": "x_griffin", "how": "Hạ quái thú và hang ổ", "stats": {"beastPts": 25}, "n": 6, "unit": 25, "a": 1, "b": 0.72, "cap": 40, "go": "hunt"},
    "raid":   {"name": "Chinh Phạt", "icon": "💀", "img": "m_camp", "how": "Phá trại quái", "stats": {"campPts": 20}, "n": 9, "unit": 20, "a": 1, "b": 0.72, "cap": 40, "go": "camp"},
    "gather": {"name": "Khai Thác", "icon": "⛏️", "img": "b_farm", "how": "Thu hoạch, thu thập mỏ", "stats": {"harvMin": 1, "gathers": 60}, "n": 2, "unit": 1, "harvest": True, "go": "gather"},
}
race = {  # Đua Lửa: 6 pha × 4 giờ mỗi ngày
    "hours": 4, "order": ["build", "train", "hunt", "gather", "raid", "tech"], "goals": [0.15, 0.45, 1.0], "double": 2,
    "rewards": [{"res": 0.4, "bag": ["sp5"], "xp": 8}, {"res": 0.7, "bag": ["speed"], "xp": 12}, {"res": 1.0, "bag": ["sp60"], "gems": 10, "medal": 2, "xp": 20}],
    "day": [{"n": 3, "reward": {"res": 0.8, "bag": ["chest"], "xp": 15}}, {"n": 6, "reward": {"res": 1.2, "bag": ["atk", "def"], "gems": 15, "xp": 20}}, {"n": 9, "reward": {"res": 2.0, "bag": ["chest2"], "gems": 25, "medal": 5, "xp": 30}}],
}
duel = {  # Đấu Gia Tộc: 7 ngày, mỗi ngày một chủ đề, đối thủ là máy
    "days": ["gather", "build", "tech", "hunt", "train", "raid", "all"], "worth": [1, 2, 2, 2, 2, 3, 4], "goal": 2.0, "allGoal": 0.8,
    "houses": [{"name": "Gia Tộc Sói Bạc", "icon": "🐺", "img": "e_wolf", "k": 0.7}, {"name": "Gia Tộc Quạ Đen", "icon": "🐦‍⬛", "img": "h_sylra", "k": 0.85}, {"name": "Gia Tộc Búa Sắt", "icon": "🔨", "img": "u_infantry2", "k": 1.0},
               {"name": "Gia Tộc Hồng Liên", "icon": "🪷", "img": "u_mage4", "k": 1.1}, {"name": "Gia Tộc Hải Long", "icon": "🌊", "img": "x_hydra", "k": 1.25}],
    "chests": [0.35, 1.0], "chestReward": [{"res": 0.6, "bag": ["sp5", "speed"], "xp": 10}, {"res": 1.2, "bag": ["chest"], "gems": 10, "xp": 20}],
    "win": {"res": 4.0, "bag": ["chest2", "sp60", "sp60"], "gems": 100, "medal": 20, "gear": True, "xp": 80}, "lose": {"res": 1.5, "medal": 8, "bag": ["chest", "sp60"], "gems": 30, "xp": 40},
}
weeklyK = {"of": {"w_hunt": "raid", "w_build": "build", "w_train": "train", "w_beast": "hunt"}, "k": [1, 3, 6, 11, 18]}   # mốc tuần = bội số mốc pha
rank = {  # bảng xếp hạng sự kiện tuần: 29 lãnh chúa máy
    "n": 30, "top": 1.35, "low": 0.02,
    "names": ["Ravenna", "Bá Tước Orlan", "Thiết Kỵ Dorn", "Nữ Hầu Tước Ysolde", "Lão Tướng Bram", "Kael Mắt Đỏ", "Vua Biển Tharos", "Lyra Gió Bấc", "Garrick Rìu Đôi", "Công Nương Elowen", "Mục Sư Aldous", "Thợ Săn Finn", "Ông Trùm Magnus", "Sera Lửa Lam", "Hiệp Sĩ Cedric",
              "Bá Tước Vane", "Hắc Thương Rurik", "Nữ Tu Isolde", "Tù Trưởng Goran", "Thám Tử Mira", "Lãnh Chúa Hale", "Nhạc Sĩ Rowan", "Kiếm Khách Joren", "Bà Đồng Nyx", "Thuyền Trưởng Petra", "Thợ Rèn Ulf", "Học Giả Quill", "Tập Sự Tobin", "Nông Dân Perrin"],
    "tiers": [{"to": 1, "reward": {"res": 6, "bag": ["chest2", "chest2", "chest2"], "gems": 300, "medal": 40, "gear": True, "xp": 60}}, {"to": 3, "reward": {"res": 4.5, "bag": ["chest2", "chest2"], "gems": 200, "medal": 28, "xp": 50}},
              {"to": 10, "reward": {"res": 3, "bag": ["chest2", "sp60"], "gems": 100, "medal": 16, "xp": 40}}, {"to": 20, "reward": {"res": 2, "bag": ["chest", "sp60"], "gems": 50, "xp": 25}}, {"to": 30, "reward": {"res": 1, "bag": ["chest"], "gems": 20, "xp": 15}}],
}
weekend = [  # cuối tuần (T7–CN) xoay vòng
    {"id": "we_gold", "name": "Mưa Vàng", "icon": "🌧️", "img": "b_mine", "desc": "Sản lượng +50%", "buff": {"prod": 0.5}, "color": "#ffd34a"},
    {"id": "we_moon", "name": "Trăng Máu", "icon": "🌕", "img": "x_hydra", "desc": "Quái thú rơi quà ×2", "buff": {"beast": 1.0}, "color": "#ff5a4a"},
    {"id": "we_build", "name": "Đại Công Trường", "icon": "🏗️", "img": "b_castle5", "desc": "Xây & nghiên cứu nhanh hơn 25%", "buff": {"build": 0.25, "research": 0.25}, "color": "#7ac4ff"},
    {"id": "we_war", "name": "Trống Trận", "icon": "🥁", "img": "u_cavalry3", "desc": "Luyện quân nhanh 30%, trại quái cho quà ×1,5", "buff": {"train": 0.3, "camp": 0.5}, "color": "#e8862a"},
]

# ---------- Dịp lễ ----------
# win: [tháng, ngày] → [tháng, ngày] (dương lịch) hoặc lunar: khóa bảng + số ngày trước/sau. pri: ưu tiên khi trùng nhau.
def H(id, name, icon, tok, tokname, color, c2, fx, desc, frame, img, **k): return dict(id=id, name=name, icon=icon, tok=tok, tokName=tokname, color=color, color2=c2, fx=fx, desc=desc, frame=frame, img=img, **k)
holidays = [
    H("xmas", "Đêm Tuyết Emberhold", "🎄", "t_snow", "Bông Tuyết", "#0e3a52", "#c8323a", "snow", "Tuyết phủ kinh thành. Mọi việc bạn làm đều rơi Bông Tuyết.", "f_xmas", "u_infantry3", win=[[12, 18], [12, 30]], pri=2, buff={"prod": 0.2}),
    H("newyear", "Lửa Giao Thừa", "🎆", "t_spark", "Pháo Hoa", "#1a1440", "#ffb03a", "firework", "Đốt pháo hoa mừng năm mới cùng Emberhold.", "f_newyear", "h_morwen", win=[[12, 31], [1, 5]], pri=3, buff={"build": 0.15}),
    H("tet", "Hội Xuân Đại Cát", "🧧", "t_lixi", "Bao Lì Xì", "#8a0f14", "#ffcf4a", "petal", "Hoa đào nở khắp thành, lì xì rơi khắp nơi.", "f_tet", "x_griffin", lunar="tet", before=7, after=9, pri=5, buff={"prod": 0.25}),
    H("valentine", "Vũ Hội Hoa Hồng", "🌹", "t_rose", "Hoa Hồng", "#5a0f34", "#ff7aa8", "petal", "Đêm vũ hội của Morwen và Aldric.", "f_rose", "h_morwen", win=[[2, 12], [2, 16]], pri=1, buff={"train": 0.15}),
    H("queens", "Ngày Của Nữ Vương", "👸", "t_rose", "Hoa Hồng", "#4a1a6a", "#ffb0e0", "petal", "Tôn vinh các nữ anh hùng Emberhold.", "f_queen", "h_sylra", win=[[3, 6], [3, 10]], pri=1, buff={"train": 0.15}),
    H("spring", "Cuộc Săn Trứng Rồng", "🥚", "t_egg", "Trứng Rồng", "#1a4a2a", "#ffe08a", "petal", "Trứng rồng giấu khắp bản đồ.", "f_spring", "x_treant", win=[[4, 3], [4, 9]], pri=1, buff={"beast": 0.3}),
    H("victory", "Đại Lễ Khải Hoàn", "🎖️", "t_star", "Sao Vinh Quang", "#7a1410", "#ffd04a", "firework", "Diễu binh mừng ngày thắng trận.", "f_victory", "u_cavalry3", win=[[4, 28], [5, 3]], pri=2, buff={"camp": 0.3}),
    H("cubs", "Ngày Hội Thú Con", "🐣", "t_egg", "Trứng Rồng", "#0f4a5a", "#ffd04a", "firefly", "Thú con ra đời, thú đồng hành vui đùa.", "f_cubs", "x_scorpion", win=[[5, 30], [6, 3]], pri=1, buff={"beast": 0.3}),
    H("summer", "Đại Hội Mùa Hè", "🏖️", "t_star", "Sao Vinh Quang", "#0f5a7a", "#ffe45a", "firefly", "Nắng vàng, thi đấu, tiệc nướng quái thú.", "f_summer", "x_hydra", win=[[7, 10], [7, 20]], pri=1, buff={"prod": 0.2}),
    H("nation", "Lễ Hội Cờ Hoa", "🚩", "t_star", "Sao Vinh Quang", "#8a1410", "#ffd83a", "firework", "Cờ hoa rợp trời kinh thành.", "f_nation", "u_infantry4", win=[[8, 31], [9, 4]], pri=2, buff={"camp": 0.3}),
    H("moon", "Đêm Hội Trăng Rằm", "🏮", "t_lantern", "Lồng Đèn", "#3a1a5a", "#ffb03a", "lantern", "Rước đèn dưới trăng, phá cỗ cùng cả thành.", "f_moon", "u_mage4", lunar="midautumn", before=6, after=2, pri=4, buff={"prod": 0.25}),
    H("halloween", "Đêm Bí Ngô", "🎃", "t_pumpkin", "Bí Ngô", "#2a1440", "#ff8a1a", "bat", "Cổng địa ngục hé mở, quái thú đông gấp bội.", "f_halloween", "e_shaman", win=[[10, 25], [11, 1]], pri=2, buff={"beast": 0.5}),
    H("mentor", "Tri Ân Sư Phụ", "📚", "t_star", "Sao Vinh Quang", "#1a3a5a", "#ffd9a0", "firefly", "Lão sư Maren mở kho sách cổ.", "f_mentor", "h_maren", win=[[11, 18], [11, 22]], pri=1, buff={"research": 0.3}),
]
holiday = {
    # nguồn rơi vật phẩm lễ: chỉ số → số vật phẩm mỗi đơn vị, trần mỗi ngày
    "drop": {"harvests": [1, 40], "campWins": [3, 60], "beasts": [8, 120], "upgrades": [3, 45], "gathers": [6, 36], "researchDone": [5, 25], "trainPts": [0.02, 40]},
    "daily": 20,   # quà ghé thăm mỗi ngày
    "steps": [{"n": 40, "reward": {"res": 0.8, "bag": ["sp5", "speed"], "xp": 10}}, {"n": 120, "reward": {"res": 1.2, "bag": ["chest"], "gems": 20, "xp": 15}}, {"n": 260, "reward": {"res": 1.6, "bag": ["sp60", "atk"], "gems": 30, "xp": 20}},
              {"n": 450, "reward": {"res": 2.2, "bag": ["chest2"], "gems": 50, "xp": 25}}, {"n": 700, "reward": {"res": 3.0, "bag": ["chest2"], "gems": 80, "medal": 20, "gear": True, "xp": 40}}],
    "shop": [{"id": "frame", "cost": 300, "max": 1, "frame": True, "name": "Khung lễ hội"}, {"id": "gems", "cost": 60, "max": 5, "reward": {"res": 0, "gems": 25}, "name": "Kim cương ×25"}, {"id": "chest2", "cost": 90, "max": 3, "reward": {"res": 0, "bag": ["chest2"]}, "name": "Rương Hoàng Gia"},
             {"id": "medal", "cost": 40, "max": 6, "reward": {"res": 0, "medal": 5}, "name": "Huân Chương ×5"}, {"id": "sp60", "cost": 30, "max": 8, "reward": {"res": 0, "bag": ["sp60"]}, "name": "Đồng Hồ 60 phút"}, {"id": "stam", "cost": 35, "max": 4, "reward": {"res": 0, "bag": ["stam"]}, "name": "Bình Thể Lực"}, {"id": "res", "cost": 25, "max": 10, "reward": {"res": 1.0}, "name": "Xe Tài Nguyên"}],
}

# ---------- Sổ Mùa theo tháng ----------
passNames = ["Tháng Băng Giá", "Tháng Lửa Xuân", "Tháng Rừng Thức", "Tháng Trứng Rồng", "Tháng Khải Hoàn", "Tháng Thú Hoang", "Tháng Biển Lửa", "Tháng Bão Tố", "Tháng Cờ Hoa", "Tháng Trăng Rằm", "Tháng Tro Tàn", "Tháng Tuyết Rơi"]
def pass_rewards():
    free, prem, cyc = [], [], ["sp5", "speed", "atk", "chest", "def", "sp60", "hp", "harvest", "stam", "chest"]
    for i in range(1, 31):
        f = {"res": 0.4 + i * 0.03, "bag": [cyc[(i - 1) % 10]]}; p = {"res": 0.8 + i * 0.05, "bag": ["sp60" if i % 2 else "chest"]}
        if i % 5 == 0: f["medal"] = 5; p["medal"] = 12; f["gems"] = 20 + i; p["gems"] = 60 + i * 2; p["bag"] = ["chest2"]
        if i == 15: p["gear"] = True
        if i == 30: f["bag"] = ["chest2"]; f["gear"] = True; p["bag"] = ["chest2", "chest2", "chest2"]; p["gear"] = True; p["frame"] = "f_season"
        for d in (f, p): d["res"] = round(d["res"], 2)
        free.append(f); prem.append(p)
    return free, prem
_f, _p = pass_rewards()
season = {"levels": 30, "xpPer": 100, "names": passNames, "free": _f, "prem": _p, "login": 20, "actXp": 1}
month = [{"n": 7, "reward": {"res": 1, "bag": ["chest"], "gems": 30}}, {"n": 14, "reward": {"res": 2, "bag": ["chest2"], "gems": 50}}, {"n": 21, "reward": {"res": 3, "bag": ["chest2", "sp60"], "gems": 80}}, {"n": 28, "reward": {"res": 5, "bag": ["chest2", "chest2"], "gems": 150, "medal": 40, "gear": True}}]

live = {"themes": themes, "weeklyK": weeklyK, "race": race, "duel": duel, "rank": rank, "weekend": weekend, "holidays": holidays, "holiday": holiday, "lunar": {"tet": tet, "midautumn": midautumn}, "season": season, "month": month, "minQuest": 6}

frames = [
    {"id": "f_season", "name": "Khung Sổ Mùa", "need": {"own": "Sổ Mùa cao cấp cấp 30"}, "css": "conic-gradient(#7affd0,#2a8aff,#ffe08a,#7affd0)"},
    {"id": "f_founder", "name": "Khung Khai Quốc", "need": {"own": "Gói Khai Quốc"}, "css": "conic-gradient(#fff2b0,#c83a10,#fff2b0,#ff8a1a,#fff2b0)"},
    {"id": "f_xmas", "name": "Khung Tuyết", "need": {"own": "Đêm Tuyết Emberhold"}, "css": "conic-gradient(#ffffff,#c8323a,#ffffff,#1a8a4a,#ffffff,#c8323a,#ffffff,#1a8a4a,#ffffff)"},
    {"id": "f_newyear", "name": "Khung Pháo Hoa", "need": {"own": "Lửa Giao Thừa"}, "css": "conic-gradient(#ffb03a,#ff3a8a,#3ac8ff,#ffe45a,#8a3aff,#ffb03a)"},
    {"id": "f_tet", "name": "Khung Đào Xuân", "need": {"own": "Hội Xuân Đại Cát"}, "css": "conic-gradient(#d8141c,#ffcf4a,#d8141c,#ff9ab8,#d8141c,#ffcf4a,#d8141c)"},
    {"id": "f_rose", "name": "Khung Hoa Hồng", "need": {"own": "Vũ Hội Hoa Hồng"}, "css": "conic-gradient(#ff3a6a,#ffb0c8,#a00a3a,#ffb0c8,#ff3a6a)"},
    {"id": "f_queen", "name": "Khung Nữ Vương", "need": {"own": "Ngày Của Nữ Vương"}, "css": "conic-gradient(#ffb0e0,#8a3aff,#ffe0f4,#8a3aff,#ffb0e0)"},
    {"id": "f_spring", "name": "Khung Trứng Rồng", "need": {"own": "Cuộc Săn Trứng Rồng"}, "css": "conic-gradient(#a8e06a,#ffe08a,#5ac8a0,#ffe08a,#a8e06a)"},
    {"id": "f_victory", "name": "Khung Khải Hoàn", "need": {"own": "Đại Lễ Khải Hoàn"}, "css": "conic-gradient(#c81410,#ffd04a,#c81410,#ffd04a,#c81410)"},
    {"id": "f_cubs", "name": "Khung Thú Con", "need": {"own": "Ngày Hội Thú Con"}, "css": "conic-gradient(#ffd04a,#4ad0e0,#ffffff,#4ad0e0,#ffd04a)"},
    {"id": "f_summer", "name": "Khung Nắng Hè", "need": {"own": "Đại Hội Mùa Hè"}, "css": "conic-gradient(#ffe45a,#ff8a3a,#3ac8ff,#ffe45a)"},
    {"id": "f_nation", "name": "Khung Cờ Hoa", "need": {"own": "Lễ Hội Cờ Hoa"}, "css": "conic-gradient(#e0201a,#ffd83a,#e0201a,#e0201a,#ffd83a,#e0201a)"},
    {"id": "f_moon", "name": "Khung Trăng Rằm", "need": {"own": "Đêm Hội Trăng Rằm"}, "css": "conic-gradient(#fff2b0,#ff8a1a,#5a2a9a,#ff8a1a,#fff2b0)"},
    {"id": "f_halloween", "name": "Khung Bí Ngô", "need": {"own": "Đêm Bí Ngô"}, "css": "conic-gradient(#ff8a1a,#2a1440,#ff8a1a,#6aff3a,#2a1440,#ff8a1a)"},
    {"id": "f_mentor", "name": "Khung Tri Thức", "need": {"own": "Tri Ân Sư Phụ"}, "css": "conic-gradient(#ffd9a0,#2a5a8a,#fff,#2a5a8a,#ffd9a0)"},
]

# ---------- Cửa hàng ----------
# vnd: giá mô phỏng (đồng). reward: phần thưởng nhận ngay. Giá trị % hiển thị được tính từ worth(), không gõ tay.
WORTH = {"sp5": 5, "sp60": 50, "atk": 40, "def": 40, "hp": 40, "speed": 30, "harvest": 40, "chest": 40, "chest2": 300, "stam": 50}
MEDAL_GEM = 12; RES_GEM = 25; GEAR_GEM = 400; GEM_VND = 22000 / 60
def worth(r, extra=0):
    return r.get("gems", 0) + sum(WORTH[b] for b in r.get("bag", [])) + r.get("res", 0) * RES_GEM + (GEAR_GEM if r.get("gear") else 0) + r.get("medal", 0) * MEDAL_GEM + extra
def P(id, name, vnd, img, reward, limit, extra=0, **k):
    w = worth(reward, extra); return dict(id=id, name=name, vnd=vnd, img=img, reward=reward, limit=limit, vip=max(1, round(vnd / GEM_VND)), value=int(round(w * GEM_VND / vnd * 100 / 10) * 10), **k)
packs = [
    # một lần, dẫn vào
    P("first", "Gói Khởi Đầu", 22000, "h_aldric", {"res": 3, "gems": 120, "bag": ["chest2", "sp60", "sp60"], "medal": 20, "gear": True}, "once", slot="hero", tag="Một lần duy nhất"),
    P("builder", "Khế Ước Thợ Cả", 109000, "b_castle3", {"res": 2, "gems": 200, "bag": ["sp60"] * 5}, "once", 600, perk="builder", desc="+1 thợ xây vĩnh viễn", slot="hero"),
    P("founder", "Gói Khai Quốc", 349000, "u_cavalry4", {"res": 6, "gems": 980, "bag": ["chest2"] * 4 + ["sp60"] * 8, "medal": 80, "gear": True}, "once", 300, frame="f_founder", desc="Kèm Khung Khai Quốc", slot="hero"),
    # thẻ & quỹ
    P("week", "Thẻ Tuần", 49000, "i_hourglass", {"gems": 80, "bag": []}, "timed", 350, days=7, daily={"gems": 50, "bag": ["sp60"]}, desc="7 ngày, mỗi ngày 💎50 + đồng hồ", slot="card"),
    P("month", "Thẻ Tháng", 109000, "i_chest2", {"gems": 300, "bag": []}, "timed", 3000, days=30, daily={"gems": 100}, desc="30 ngày, mỗi ngày 💎100", slot="card"),
    P("fund", "Quỹ Trưởng Thành", 219000, "b_castle7", {"gems": 200, "bag": []}, "once", 4600, perk="fund", desc="Nhận 💎 mỗi mốc Lâu Đài", slot="card"),
    P("pass", "Sổ Mùa Cao Cấp", 109000, "h_maren", {"gems": 100, "bag": []}, "season", 4200, perk="pass", desc="Mở toàn bộ hàng quà vàng", slot="card"),
    # ưu đãi ngày
    P("d1", "Quà Sáng", 22000, "i_chest", {"res": 1.5, "gems": 60, "bag": ["sp60", "stam"]}, "day", slot="day"),
    P("d2", "Quà Trưa", 49000, "i_atk", {"res": 2.5, "gems": 150, "bag": ["sp60", "sp60", "atk", "def"]}, "day", slot="day"),
    P("d3", "Quà Tối", 109000, "i_chest2", {"res": 4, "gems": 360, "bag": ["chest2", "sp60", "sp60", "stam"], "medal": 15}, "day", slot="day"),
    # lễ
    P("hol1", "Túi Quà Lễ", 49000, "i_chest", {"res": 2, "gems": 150, "bag": ["sp60", "sp60"], "tok": 80}, "holiday", 60, slot="hol"),
    P("hol2", "Rương Đại Lễ", 219000, "i_chest2", {"res": 5, "gems": 780, "bag": ["chest2", "chest2", "sp60", "sp60", "sp60"], "tok": 320, "medal": 30, "gear": True}, "holiday", 240, slot="hol"),
]
fund = [[5, 100], [8, 150], [10, 200], [15, 350], [20, 500], [25, 700], [30, 900], [35, 1100], [40, 1400]]
chain = [  # chuỗi: làm lần lượt, có bước miễn phí xen kẽ, mới mỗi tuần
    {"free": True, "reward": {"res": 0.5, "bag": ["sp5", "sp5"]}}, {"vnd": 22000, "reward": {"res": 1, "gems": 80, "bag": ["sp60"]}}, {"free": True, "reward": {"res": 0.8, "gems": 20, "bag": ["speed"]}},
    {"free": True, "reward": {"res": 1, "bag": ["chest"]}}, {"vnd": 49000, "reward": {"res": 2, "gems": 200, "bag": ["sp60", "sp60"]}}, {"free": True, "reward": {"res": 1, "gems": 40, "bag": ["atk", "def"]}},
    {"free": True, "reward": {"res": 1.5, "bag": ["sp60", "stam"]}}, {"vnd": 109000, "reward": {"res": 3, "gems": 480, "bag": ["chest2"]}}, {"free": True, "reward": {"res": 2, "gems": 100, "bag": ["chest2"], "gear": True}}]
boost = {str(L): P(f"boost{L}", f"Gói Đột Phá {L}", v, img, r, "once", at=L, hours=24, slot="boost") for L, v, img, r in [
    (5, 22000, "b_castle2", {"res": 4, "gems": 100, "bag": ["sp60", "sp60", "sp60"]}), (10, 49000, "b_castle3", {"res": 5, "gems": 220, "bag": ["chest2", "sp60", "sp60", "sp60"]}),
    (15, 109000, "b_castle4", {"res": 6, "gems": 500, "bag": ["chest2", "chest2"] + ["sp60"] * 5}), (20, 109000, "b_castle5", {"res": 6, "gems": 500, "bag": ["chest2", "chest2"] + ["sp60"] * 6, "gear": True}),
    (25, 219000, "b_castle6", {"res": 8, "gems": 1000, "bag": ["chest2"] * 3 + ["sp60"] * 10, "gear": True}), (30, 219000, "b_castle7", {"res": 9, "gems": 1100, "bag": ["chest2"] * 3 + ["sp60"] * 12, "gear": True}), (35, 349000, "b_castle8", {"res": 10, "gems": 1800, "bag": ["chest2"] * 5 + ["sp60"] * 16, "gear": True})]}
shop = {"packs": packs, "boost": boost, "fund": fund, "chain": chain, "freeDaily": {"res": 0.4, "gems": 5, "bag": ["sp5"]}, "limits": [0, 200000, 500000, 1000000], "builderMax": 1}

# ---------- Viễn Chinh: 100 ải treo máy ----------
expedition = {
    "stages": 100, "minQuest": 8, "maxHours": 12, "vipHours": 0.4,   # rương đầy sau 12 giờ, mỗi cấp VIP thêm 24 phút
    "res": 0.05, "resPer": 0.0012, "gems": 0.35, "gemsPer": 0.012, "xpCamp": 0.25, "itemHours": [["sp5", 1.5], ["sp60", 6], ["stam", 8]],
    "quickHours": 2, "quickGems": [0, 30, 60], "boss": 1.18,
    "chapters": ["Đồng Cỏ Tro", "Rừng Thì Thầm", "Hẻm Bọ Cạp", "Đầm Lầy Xanh", "Đỉnh Gió Hú", "Cổng Băng", "Thành Hoang", "Hồ Dung Nham", "Ngai Xương", "Tim Rồng"],
    "boss_img": ["e_wolf", "x_treant", "x_scorpion", "x_hydra", "x_griffin", "x_frost", "e_shaman", "x_golem", "e_gorthak", "e_dragon"],
    "mob_img": ["e_orc", "e_skeleton", "e_wolf", "e_shaman"],
    "bossMedal": 5, "win": {"res": 0.12, "gems": 4}, "winBag": {"3": "sp5", "5": "sp60", "10": "chest2"}, "bossGems": 40,
}

# ---------- Thăng Sao anh hùng + Đấu Trường ----------
star = {"cost": [20, 40, 80, 140, 220], "skill": 0.12, "atk": 0.03, "name": "Huân Chương"}   # mỗi sao: kỹ năng anh hùng +12%, toàn quân +3% công
arena = {
    "minQuest": 10, "start": 1000, "fights": 5, "buy": [30, 30, 60, 60, 90], "spread": [-60, 30, 130], "win": [18, 26, 38], "lose": 12, "floor": 800,
    "mult": [0.72, 0.0005], "decay": 0.5,       # sức đối thủ = 0,62 + 0,00042 × (điểm − 800), quân số theo đội hình của bạn
    "tiers": [{"at": 0, "name": "Đồng", "c": "#c98a5a", "reward": {"res": 1, "gems": 20, "medal": 5, "bag": ["chest"]}}, {"at": 1150, "name": "Bạc", "c": "#c8d4e4", "reward": {"res": 1.5, "gems": 40, "medal": 10, "bag": ["chest", "sp60"]}},
              {"at": 1300, "name": "Vàng", "c": "#ffcf4a", "reward": {"res": 2, "gems": 70, "medal": 16, "bag": ["chest2"]}}, {"at": 1500, "name": "Bạch Kim", "c": "#7affe0", "reward": {"res": 3, "gems": 110, "medal": 24, "bag": ["chest2", "sp60"]}},
              {"at": 1700, "name": "Kim Cương", "c": "#6ac8ff", "reward": {"res": 4, "gems": 160, "medal": 34, "bag": ["chest2", "chest2"]}}, {"at": 1950, "name": "Huyền Thoại", "c": "#ff7a3a", "reward": {"res": 5, "gems": 240, "medal": 50, "bag": ["chest2", "chest2"], "gear": True}}],
    "daily": {"win": {"res": 0.12, "medal": 1}},
}

# ---------- Trùm Thế Giới (T7–CN) ----------
boss = {
    "minQuest": 12, "tries": 3, "limit": 75, "power": 0.8, "barHp": 34,     # một lớp máu = 34 giây sát thương thường của đoàn quân
    "list": [
        {"sp": "dragon", "name": "Vyrmax Tái Sinh", "img": "e_dragon", "hp": 1, "atk": 1.0, "cast": 0.5, "mark": "burn", "moves": ["Vuốt Tro Tàn", "Biển Lửa"], "weak": "archer", "color": "#5a1408", "fx": "firefly", "lore": "Tro tàn tụ lại. Nó nhớ mặt kẻ đã giết mình."},
        {"sp": "gorthak", "name": "Bạo Chúa Gorthak", "img": "e_gorthak", "hp": 1, "atk": 1.05, "cast": 0.35, "mark": "burn", "moves": ["Búa Địa Chấn", "Gầm Cuồng Nộ"], "weak": "mage", "color": "#4a2408", "fx": "firefly", "lore": "Cây búa còn nóng từ lò rèn địa ngục."},
        {"sp": "ancient", "name": "Cổ Thụ Nguyên Thủy", "img": "x_treant", "hp": 1, "atk": 0.95, "cast": 0.5, "mark": "heal", "moves": ["Rễ Xuyên Tâm", "Ôm Trọn Sinh Mệnh"], "weak": "mage", "color": "#1a3a14", "fx": "firefly", "lore": "Khu rừng đầu tiên chưa từng ngủ."},
        {"sp": "queen", "name": "Nữ Hoàng Sa Mạc", "img": "x_scorpion", "hp": 1, "atk": 1.05, "cast": 0.45, "mark": "burn", "moves": ["Ngòi Tử Thần", "Bão Cát Độc"], "weak": "infantry", "color": "#5a1424", "fx": "petal", "lore": "Mỗi giọt nọc là một vương quốc đã mất."}],
    "ref": 1.0, "attempt": {"res": 0.25, "resBar": 0.12, "gems": 4, "gemsMax": 28, "medal": 1, "medalMax": 8},
    "rank": [{"to": 1, "reward": {"res": 6, "bag": ["chest2", "chest2", "chest2"], "gems": 260, "medal": 60, "gear": True, "xp": 60}}, {"to": 3, "reward": {"res": 4.5, "bag": ["chest2", "chest2"], "gems": 180, "medal": 42, "xp": 50}}, {"to": 10, "reward": {"res": 3, "bag": ["chest2", "sp60"], "gems": 100, "medal": 26, "xp": 40}}, {"to": 20, "reward": {"res": 2, "bag": ["chest", "sp60"], "gems": 50, "medal": 14, "xp": 25}}, {"to": 30, "reward": {"res": 1, "bag": ["chest"], "gems": 20, "medal": 8, "xp": 15}}],
}

# ---------- Trò chơi giữa tuần (T3–T5), xoay vòng: Khai Quật ↔ Cờ Phiêu Lưu ----------
def R(res=0, gems=0, *bag, **k): return dict({"res": res, **({"gems": gems} if gems else {}), **({"bag": list(bag)} if bag else {})}, **k)
mid = {
    "minQuest": 8, "from": 1, "days": 3, "free": 8, "buy": {"cost": 20, "max": 10},      # quà ngày + mua thêm bằng 💎, có trần
    "drop": {"harvests": [0.5, 5], "campWins": [1, 6], "beasts": [1, 6], "upgrades": [2, 6], "gathers": [2, 4], "researchDone": [2, 4]},   # hoạt động → dụng cụ [mỗi việc, trần ngày]
    "left": 2,                                                                               # dụng cụ thừa đổi 2💎 khi hết sự kiện
    "games": [
        {"id": "dig", "name": "Khai Quật Cổ Vật", "tool": "Cuốc", "icon": "⛏️", "img": "m_ruin", "color": "#8a5a24", "mul": 1, "size": 6,
         "relics": [{"id": "shield", "name": "Khiên Lam Ngọc", "img": "i_def", "w": 2, "h": 2}, {"id": "blood", "name": "Bình Huyết Tinh", "img": "i_hp", "w": 1, "h": 2}, {"id": "horn", "name": "Tù Và Cổ", "img": "i_speed", "w": 2, "h": 1},
                    {"id": "egg", "name": "Trứng Rồng Ngọc", "img": "t_egg", "w": 2, "h": 2}, {"id": "glass", "name": "Đồng Hồ Thời Gian", "img": "i_hourglass", "w": 1, "h": 2}, {"id": "banner", "name": "Chiến Kỳ Emberhold", "img": "i_atk", "w": 2, "h": 2},
                    {"id": "wheat", "name": "Bó Lúa Vàng", "img": "i_harvest", "w": 1, "h": 2}, {"id": "ark", "name": "Hòm Ấn Hoàng Gia", "img": "i_chest2", "w": 3, "h": 2}, {"id": "medal", "name": "Ấn Vương Miện", "img": "i_medal", "w": 1, "h": 1}],
         "floors": [["shield", "blood", "horn"], ["egg", "glass", "medal"], ["banner", "horn", "wheat"], ["ark", "blood", "medal"], ["egg", "shield", "glass"], ["ark", "banner", "medal"]],
         "bomb": 2, "loot": 7, "lootReward": [R(0.06), R(0, 2), R(0.05, 0, "sp5")], "relicReward": R(0.25, 6),
         "floorReward": [R(0.6, 20, "sp60", xp=10), R(0.8, 30, "sp60", "stam", xp=10), R(1, 40, "chest", "sp60", xp=15), R(1.2, 60, "chest2", xp=15, medal=8), R(1.5, 80, "chest2", "sp60", xp=20, medal=10), R(2, 120, "chest2", "chest2", xp=25, medal=16, gear=True)], "moreReward": R(0.5, 15, "sp60")},
        {"id": "dice", "name": "Cờ Phiêu Lưu", "tool": "Xúc xắc", "icon": "🎲", "img": "h_aldric", "color": "#2a5a8a", "mul": 0.5,
         "cells": ["start", "res", "sp5", "foe", "gems", "x2", "gate", "stam", "res", "foe", "chest", "res", "camp", "sp5", "gems", "foe", "medal", "res", "gate", "sp60", "x2", "foe", "gems", "res"], "jump": 4,
         "reward": {"res": R(0.12), "sp5": R(0.04, 0, "sp5"), "sp60": R(0.05, 0, "sp60"), "gems": R(0, 6), "stam": R(0, 0, "stam"), "chest": R(0.1, 0, "chest"), "medal": R(0, 0, medal=2), "foe": R(0.18, 3), "camp": R(0.3, 8)},
         "foes": ["e_orc", "e_wolf", "e_skeleton", "e_shaman"],
         "lap": R(0.3, 10), "laps": [{"n": 1, "reward": R(0.5, 20, "sp60", xp=10)}, {"n": 2, "reward": R(0.8, 30, "sp60", "stam", xp=10)}, {"n": 4, "reward": R(1.2, 60, "chest2", xp=20, medal=8)}, {"n": 6, "reward": R(1.6, 90, "chest2", "sp60", xp=20, medal=12)}, {"n": 8, "reward": R(2, 140, "chest2", "chest2", xp=30, medal=16, gear=True)}]}],
}

# ---------- Tân Vương 7 Ngày: sự kiện một lần cho người chơi mới, mỗi ngày mở 5 việc (mốc ≈ 40% nhịp của máy chơi thử 25 phút/ngày) ----------
newking = {
    "maxCastle": 20, "days": 8,      # 7 ngày mở việc + 1 ngày để nhận nốt
    "list": [
        {"name": "Dựng Thành", "img": "b_castle2", "tasks": [["castle", 6], ["upgrades", 20], ["harvests", 10], ["trainedAll", 200], ["campWins", 5]]},
        {"name": "Luyện Binh", "img": "u_cavalry2", "tasks": [["castle", 10], ["trainedAll", 1200], ["heroes", 2], ["campWins", 15], ["blevels", 60]]},
        {"name": "Săn Quái", "img": "x_treant", "tasks": [["castle", 13], ["beasts", 10], ["campMax", 8], ["trainedAll", 3000], ["heroMax", 5]]},
        {"name": "Học Viện", "img": "h_maren", "tasks": [["castle", 15], ["researchDone", 12], ["gathers", 6], ["blevels", 85], ["beasts", 20]]},
        {"name": "Viễn Chinh", "img": "m_ruin", "tasks": [["castle", 17], ["exp", 10], ["campWins", 40], ["upgrades", 100], ["campMax", 12]]},
        {"name": "Tướng Quân", "img": "h_sylra", "tasks": [["castle", 19], ["heroes", 3], ["researchDone", 20], ["beasts", 35], ["trainedAll", 12000]]},
        {"name": "Đăng Quang", "img": "h_aldric", "tasks": [["castle", 20], ["campMax", 16], ["blevels", 140], ["wins", 80], ["exp", 20]]}],
    "task": {"res": [0.25, 0.08], "gems": [8, 2], "bag": ["sp5", "sp5", "stam", "sp60", "sp60", "sp60", "sp60"]},
    "steps": [{"n": 6, "reward": R(1, 40, "chest", "sp60", xp=10)}, {"n": 13, "reward": R(1.5, 60, "chest2", xp=15)}, {"n": 20, "reward": R(2, 90, "chest2", "sp60", "sp60", xp=20, medal=15)}, {"n": 27, "reward": R(3, 140, "chest2", "chest2", xp=25, medal=25)}, {"n": 33, "reward": R(5, 300, "chest2", "chest2", "chest2", xp=40, medal=40, gear=True, frame="f_king")}],
}
frames.append({"id": "f_king", "name": "Khung Tân Vương", "need": {"own": "Tân Vương 7 Ngày"}, "css": "conic-gradient(#fff6c8,#e0a020,#fff6c8,#c8401a,#fff6c8,#e0a020,#fff6c8)"})

if __name__ == "__main__":
    print("Tết", tet); print("Trung Thu", midautumn)
    for p in packs + list(boost.values()): print(p["id"], p["vnd"], p["value"], "%", p["vip"])
