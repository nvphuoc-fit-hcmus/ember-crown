"""GD v5.0 — 8 vùng đất mới, mỏ có cấp, đại mỏ, 8 sinh vật. Nhập bởi make_data.py. Toạ độ chỗ trống sinh từ make_lands.py."""
import json, os
from live_data import R
SPOTS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../data/land_spots.json")))
CW, CH = 3300, 1950
# id, tên, ô (cột, hàng), Lâu Đài cần, vùng/thành trì mở trước, cấp ải, cấp trại, cấp mỏ, sinh vật, đặc quyền, đại mỏ, cửa vào (gần điểm này), màu, câu dẫn
L = [
    ("jungle", "Rừng Ngọc Xanh", (0, 2), 8, None, 5, (5, 9), (5, 6), "panther", {"prod": .05}, ["food", "wood"], (1500, 4050), "#2f8a3a", "Tượng đá nứt mắt nhìn theo từng bước chân."),
    ("coast", "Vịnh San Hô", (0, 3), 11, "jungle", 7, (8, 12), (6, 7), "crab", {"prod": .05}, ["food", "gold"], (1700, 6000), "#1c9ab8", "Thuỷ triều rút, lộ ra xác tàu và vàng."),
    ("desert", "Sa Mạc Hoàng Kim", (1, 2), 13, "jungle", 10, (10, 14), (6, 8), "worm", {"speed": .10}, ["gold", "gem"], (3500, 4900), "#d09a2a", "Cát chuyển động dù trời không gió."),
    ("autumn", "Cao Nguyên Lá Đỏ", (1, 3), 16, "desert", 12, (13, 17), (7, 9), "fox", {"gather": .15}, ["wood", "food"], (5000, 6000), "#c8501c", "Lá rơi quanh năm mà cây không bao giờ trụi."),
    ("tundra", "Băng Nguyên Vĩnh Dạ", (2, 0), 19, "hold:citadel", 15, (17, 21), (8, 9), "mammoth", {"def": .04}, ["wood", "gem"], (6800, 900), "#5a9ad0", "Hơi thở đóng băng trước khi thành lời."),
    ("crystal", "Thung Lũng Pha Lê", (2, 1), 23, "tundra", 22, (21, 25), (9, 10), "stag", {"cap": .05}, ["gem", "gold"], (8000, 2150), "#8a5ae0", "Pha lê ngân lên khi có người nói dối."),
    ("swamp", "Đầm Lầy U Hồn", (2, 2), 27, "crystal", 26, (25, 28), (10, 11), "toad", {"atk": .04}, ["wood", "gold"], (8000, 4100), "#5a7a2a", "Nấm sáng lên ở nơi từng có người ngã xuống."),
    ("sky", "Thánh Địa Mây Trắng", (2, 3), 31, "swamp", 29, (28, 30), (11, 12), "phoenix", {"hp": .05, "prod": .05}, ["food", "gem", "gold"], (8200, 6000), "#e0b84a", "Nơi Lửa Mẹ được thắp lần đầu."),
]
# tốc độ khai thác một phút (lúa/gỗ; vàng nặng gấp 4 nên chậm 4 lần) theo cấp mỏ 1..12
RATE = [4000, 4300, 4700, 5000, 5400, 6200, 7900, 10500, 15000, 21000, 30000, 42000]
BIG = {"home": 2400, "jungle": 3600, "coast": 6000, "desert": 8000, "autumn": 11000, "tundra": 15000, "crystal": 26000, "swamp": 33000, "sky": 55000}
GEM = {"desert": .8, "tundra": 1.0, "crystal": 1.3, "sky": 1.6}
gather = {"rate": RATE, "weight": {"food": 1, "wood": 1, "gold": 4}, "minSec": 8, "mins": [2.5, 6], "distLv": 900,
          "wagon": 20, "hours": 4, "refillHours": 12, "gemDay": 60, "gemRefill": 1, "slots": [7, 18, 30], "limits": [15, 30, 60, 120], "upMax": 10, "upRate": .15, "upCap": .25, "upCost": [12, 1.5]}
lands, mines = [], []
for id_, name, cell, castle, req, plv, camps, nodes, beast, perk, big, door, color, lore in L:
    pts = [p[:] for p in SPOTS[id_]]; d2 = lambda p, q: (p[0] - q[0]) ** 2 + ((p[1] - q[1]) * 1.3) ** 2
    gate = min(pts, key=lambda p: d2(p, door)); pts = [p for p in pts if d2(p, gate) > 330 ** 2]
    cx, cy = cell[0] * CW, cell[1] * CH; anchors = [(cx + CW * .72, cy + CH * .32), (cx + CW * .30, cy + CH * .72), (cx + CW * .74, cy + CH * .78)]
    for i, t in enumerate(big):
        p = min(pts, key=lambda q: d2(q, anchors[i])); pts = [q for q in pts if d2(q, p) > 340 ** 2]
        mines.append({"id": f"{id_}_{t}", "land": id_, "type": t, "pos": p, "rate": GEM[id_] if t == "gem" else BIG[id_]})
    lands.append({"id": id_, "name": name, "cell": cell, "castle": castle, "req": req, "pass": {"pos": gate, "level": plv}, "camps": camps, "nodes": nodes, "beast": beast, "perk": perk, "color": color, "lore": lore, "spots": pts,
                  "center": [cx + CW // 2, cy + CH // 2], "stars": {"hunt": 5, "mine": 60 * BIG[id_]}, "reward": R(3, 60 + 5 * castle, "chest2", "sp60", "sp60", xp=20, medal=6 + castle // 2)})
mines.insert(0, {"id": "home_wood", "land": None, "castle": 7, "type": "wood", "pos": [2210, 3060], "rate": BIG["home"]})
mines.insert(1, {"id": "home_food", "land": None, "castle": 7, "type": "food", "pos": [560, 3380], "rate": BIG["home"]})
mineNames = {"food": "Đại Điền Trang", "wood": "Đại Lâm Trường", "gold": "Đại Mỏ Vàng", "gem": "Mỏ Kim Cương"}
S = lambda cls, stat, v: {"cls": cls, "stat": stat, "v": v}
species = {
    "panther": {"name": "Hắc Báo Ngọc Thạch", "img": "x_panther", "hp": .9, "atk": 1.12, "cast": .35, "mark": "burn", "moves": ["Vồ Mồi", "Ánh Ngọc Nguyền"], "weak": "infantry", "seal": S("cavalry", "hp", .02), "lore": "Mặt nạ ngọc có trước cả con báo."},
    "crab": {"name": "Cua Đế San Hô", "img": "x_crab", "hp": 1.22, "atk": .92, "cast": .3, "mark": "chill", "moves": ["Càng Nghiền", "Sóng Dội"], "weak": "mage", "seal": S("infantry", "def", .02), "lore": "Trên lưng nó là cả một rạn san hô."},
    "worm": {"name": "Trùng Vương Cát", "img": "x_worm", "hp": 1.1, "atk": 1.08, "cast": .45, "mark": "burn", "moves": ["Nuốt Chửng", "Địa Chấn Cát"], "weak": "archer", "seal": S("mage", "hp", .02), "lore": "Nơi nó đi qua, đồi cát đổi chỗ."},
    "fox": {"name": "Hồ Ly Chín Đuôi", "img": "x_fox", "hp": .88, "atk": 1.14, "cast": .55, "mark": "burn", "moves": ["Cắn Bóng", "Hồ Hoả Lam"], "weak": "cavalry", "seal": S("archer", "hp", .02), "lore": "Mỗi chiếc đuôi giữ một lời hứa."},
    "mammoth": {"name": "Ma Mút Cổ Băng", "img": "x_mammoth", "hp": 1.25, "atk": .95, "cast": .3, "mark": "chill", "moves": ["Húc Ngà Băng", "Dậm Tuyết Lở"], "weak": "archer", "seal": S("infantry", "hp", .02), "lore": "Phù văn trên trán vẫn nhớ tên chủ cũ."},
    "stag": {"name": "Lộc Vương Pha Lê", "img": "x_stag", "hp": 1.0, "atk": 1.05, "cast": .55, "mark": "heal", "moves": ["Gạc Xuyên", "Mưa Pha Lê"], "weak": "infantry", "seal": S("all", "def", .01), "lore": "Cỏ mọc thành pha lê dưới móng nó."},
    "toad": {"name": "Cóc Vương Hầu Lửa", "img": "x_toad", "hp": 1.2, "atk": 1.0, "cast": .5, "mark": "heal", "moves": ["Lưỡi Quất", "Ợ Dung Nham"], "weak": "mage", "seal": S("all", "hp", .01), "lore": "Nó nuốt mặt trời lặn và chưa nhả ra."},
    "phoenix": {"name": "Bạch Phượng Hoàng", "img": "x_phoenix", "hp": 1.05, "atk": 1.15, "cast": .6, "mark": "burn", "moves": ["Vũ Kiếm Quang", "Tái Sinh Bạch Hoả"], "weak": "archer", "seal": S("all", "atk", .01), "lore": "Chưa ai thấy nó già đi."},
}
# tài riêng của từng thú đồng hành (ngoài +3% công chung)
PETS = {"treant": {"hp": .03}, "scorpion": {"atk": .03}, "griffin": {"speed": .10}, "frost": {"def": .04}, "hydra": {"hp": .04}, "golem": {"def": .05},
        "panther": {"atk": .04}, "crab": {"gather": .10}, "worm": {"gather": .15}, "fox": {"prod": .04}, "mammoth": {"cap": .04}, "stag": {"prod": .05}, "toad": {"hp": .05}, "phoenix": {"atk": .05}}
CAMP = {"jungle": "Bộ Lạc Mặt Nạ", "coast": "Hải Tặc San Hô", "desert": "Đạo Phỉ Cát", "autumn": "Lục Lâm Lá Đỏ", "tundra": "Man Tộc Băng", "crystal": "Tà Giáo Pha Lê", "swamp": "Phù Thủy Đầm Lầy", "sky": "Hộ Vệ Sa Ngã"}
QT = {"jungle": "Mắt đá trong rừng", "coast": "Kho báu dưới triều", "desert": "Cát biết đi", "autumn": "Chín lời hứa", "tundra": "Phù văn ngủ quên", "crystal": "Tiếng ngân nói thật", "swamp": "Mặt trời trong bụng cóc", "sky": "Ngọn lửa đầu tiên"}
for l in lands: l["camp"] = CAMP[l["id"]]
for l in lands: species[l["beast"]]["land"] = l["id"]
bosses = [
    {"sp": "worm", "name": "Thôn Thiên Trùng", "img": "x_worm", "hp": 1, "atk": 1.0, "cast": .4, "mark": "burn", "moves": ["Nuốt Chửng", "Bão Cát Đen"], "weak": "archer", "color": "#5a3a08", "fx": "firefly", "lore": "Sa mạc chỉ là lớp da nó thay."},
    {"sp": "mammoth", "name": "Tổ Tượng Băng Hà", "img": "x_mammoth", "hp": 1, "atk": .98, "cast": .35, "mark": "chill", "moves": ["Húc Vỡ Núi", "Kỷ Băng Hà"], "weak": "archer", "color": "#143a5a", "fx": "snow", "lore": "Mỗi bước chân là một mùa đông."},
    {"sp": "toad", "name": "Đại Cóc Nuốt Trăng", "img": "x_toad", "hp": 1, "atk": 1.0, "cast": .5, "mark": "heal", "moves": ["Lưỡi Thần Sấm", "Nuốt Trăng"], "weak": "mage", "color": "#2a3a10", "fx": "firefly", "lore": "Đêm không trăng là đêm nó no."},
    {"sp": "phoenix", "name": "Phượng Hoàng Tận Thế", "img": "x_phoenix", "hp": 1, "atk": 1.05, "cast": .55, "mark": "burn", "moves": ["Vạn Vũ Quang Kiếm", "Bình Minh Cuối"], "weak": "archer", "color": "#5a4a14", "fx": "petal", "lore": "Khi nó cháy hết, thế giới bắt đầu lại."}]
