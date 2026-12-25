"""GD tool: sinh data/gamedata.json (nguồn sự thật duy nhất cho mọi con số)."""
import json, math, sys, os

OUT = os.path.join(os.path.dirname(__file__), '..', 'data', 'gamedata.json')

resources = {
    "food": {"name": "Lương thực", "icon": "🌾"},
    "wood": {"name": "Gỗ", "icon": "🪵"},
    "gold": {"name": "Vàng", "icon": "🪙"},
}

start = {"res": {"food": 800, "wood": 800, "gold": 300},
         "buildings": {"castle": 2, "farm": 1, "sawmill": 1, "warehouse": 1},
         "troops": {"infantry": 30}}

# cost(L) = base * costGrowth^(L-1)  (giá để lên cấp L)
# time(L) = baseTime * timeGrowth^(L-1) giây
buildings = {
    "castle":   {"name": "Lâu Đài", "desc": "Trái tim Emberhold. Cấp Lâu Đài giới hạn cấp mọi công trình khác và tăng sức chứa hành quân.",
                 "img": "b_castle", "base": {"food": 300, "wood": 300, "gold": 80}, "baseTime": 12, "max": 40,
                 "effect": {"type": "march", "base": 100, "per": 70}, "plot": [0, 0]},
    "farm":     {"name": "Nông Trại", "desc": "Sản xuất Lương thực để luyện quân.", "img": "b_farm",
                 "base": {"food": 60, "wood": 120}, "baseTime": 6, "max": 40,
                 "effect": {"type": "prod", "res": "food", "base": 125}, "plot": [-3, 1]},
    "sawmill":  {"name": "Xưởng Gỗ", "desc": "Đốn và xẻ gỗ cho công trình và cung tên.", "img": "b_sawmill",
                 "base": {"food": 120, "wood": 60}, "baseTime": 6, "max": 40,
                 "effect": {"type": "prod", "res": "wood", "base": 125}, "plot": [3, 1]},
    "mine":     {"name": "Mỏ Vàng", "desc": "Khai thác Vàng để chiêu mộ anh hùng, luyện quân tinh nhuệ và tăng tốc.", "img": "b_mine",
                 "base": {"food": 150, "wood": 200}, "baseTime": 8, "max": 40,
                 "effect": {"type": "prod", "res": "gold", "base": 38}, "plot": [3, -2]},
    "barracks": {"name": "Doanh Trại", "desc": "Luyện quân. Cấp cao hơn mở khóa binh chủng mới, luyện nhanh hơn và nhiều hơn mỗi lượt.", "img": "b_barracks",
                 "base": {"food": 150, "wood": 180, "gold": 20}, "baseTime": 8, "max": 40,
                 "effect": {"type": "train", "batchBase": 20, "batchPer": 15, "speedPer": 0.06}, "plot": [-3, -2]},
    "tavern":   {"name": "Sảnh Anh Hùng", "desc": "Chiêu mộ anh hùng. Cấp Sảnh là giới hạn cấp anh hùng.", "img": "b_tavern",
                 "base": {"food": 200, "wood": 200, "gold": 60}, "baseTime": 10, "max": 40,
                 "effect": {"type": "heroCap", "per": 1}, "plot": [0, 3]},
    "warehouse":{"name": "Nhà Kho", "desc": "Tăng sức chứa tài nguyên tối đa.", "img": "b_warehouse",
                 "base": {"food": 100, "wood": 150}, "baseTime": 6, "max": 40,
                 "effect": {"type": "storage", "base": 4000, "growth": 1.6}, "plot": [0, -3.2]},
}
# ----- Sprint 13: mở rộng thành -----
for bid, unlock, plot in [("farm2", 3, [-6.2, 0.2]), ("farm3", 5, [-6.0, 2.8]), ("farm4", 7, [-5.6, 5.3]),
                          ("sawmill2", 3, [6.2, 0.2]), ("sawmill3", 5, [6.0, 2.8]), ("sawmill4", 7, [5.6, 5.3]),
                          ("mine2", 4, [6.0, -2.7]), ("mine3", 6, [-6.0, -2.7])]:
    src = buildings[bid.rstrip("0123456789")]
    n = int(bid[-1])
    b = json.loads(json.dumps(src))
    b["name"] = src["name"] + " " + ["", "I", "II", "III", "IV"][n]
    b["type"] = bid.rstrip("0123456789"); b["unlock"] = unlock; b["plot"] = plot
    b["base"] = {k: round(v * 1.4) for k, v in src["base"].items()}
    buildings[bid] = b
buildings.update({
    "market":   {"name": "Chợ", "desc": "Đổi tài nguyên dư lấy tài nguyên thiếu. Cấp càng cao tỉ giá càng tốt.", "img": "b_market",
                 "base": {"food": 300, "wood": 300}, "baseTime": 10, "max": 40, "unlock": 3,
                 "effect": {"type": "trade", "base": 0.5, "per": 0.05}, "plot": [-3.2, 4.4]},
    "hospital": {"name": "Bệnh Viện", "desc": "Cứu chữa thương binh: tăng tỉ lệ quân tử trận được cứu về sau mỗi trận.", "img": "b_hospital",
                 "base": {"food": 400, "wood": 250, "gold": 50}, "baseTime": 10, "max": 40, "unlock": 3,
                 "effect": {"type": "heal", "per": 0.03, "per2": 0.006, "cap": 0.45}, "plot": [3.2, 4.4]},
    "watch":    {"name": "Tháp Canh", "desc": "Phát hiện đột kích sớm hơn và trinh sát quân số địch.", "img": "b_watch",
                 "base": {"food": 200, "wood": 400}, "baseTime": 10, "max": 40, "unlock": 4,
                 "effect": {"type": "watch", "per": 4, "per2": 2, "cap": 110}, "plot": [3.3, -4.9]},
    "forge":    {"name": "Lò Rèn", "desc": "Ghép 3 trang bị cùng độ hiếm thành 1 trang bị độ hiếm cao hơn. Cấp cao giảm phí rèn.", "img": "b_forge",
                 "base": {"food": 300, "wood": 500, "gold": 150}, "baseTime": 12, "max": 40, "unlock": 5,
                 "effect": {"type": "forge", "per": 0.05, "per2": 0.012, "cap": 0.75}, "plot": [-3.3, -4.9]},
    "gate":     {"name": "Cổng Thành", "desc": "Tường và cổng thành: quân phòng thủ mạnh hơn khi Binh đoàn Tro đột kích.", "img": "b_gate",
                 "base": {"food": 250, "wood": 450, "gold": 40}, "baseTime": 10, "max": 40, "unlock": 2,
                 "effect": {"type": "wall", "per": 0.04, "per2": 0.02, "cap": 1.0}, "plot": [0, 6.4]},
})
forgeCost = {"common": 300, "rare": 900, "epic": 2500}
growth = {"cost": 1.5, "time": 1.38, "prodLevelBonus": 0.15, "knee": 10, "cost2": 1.21, "vaultPer": 0.025, "vaultCap": 0.6, "time2": 1.07, "prodBonus2": 0.06, "storage2": 1.22}
builders = 2
builderUnlocks = [15, 30]
castleLooks = [
    {"min": 1, "img": "b_castle1", "name": "Đồn Gỗ Biên Cương"}, {"min": 5, "img": "b_castle2", "name": "Pháo Đài Đá"},
    {"min": 10, "img": "b_castle3", "name": "Thành Mái Đỏ"}, {"min": 15, "img": "b_castle4", "name": "Hoàng Thành Hào Nước"},
    {"min": 20, "img": "b_castle5", "name": "Thành Sao Ngọc Bích"}, {"min": 25, "img": "b_castle6", "name": "Bạch Ngọc Cung"},
    {"min": 30, "img": "b_castle7", "name": "Xích Long Điện"}, {"min": 35, "img": "b_castle8", "name": "Phượng Hoàng Kim Thành"},
    {"min": 40, "img": "b_castle9", "name": "Vương Miện Tro Tàn"}]
# điều kiện nâng Lâu Đài (kiểu War and Order): từ cấp 11
castleReq = [{"from": 11, "need": {"barracks": -1, "warehouse": -1, "gate": -2}},
             {"from": 21, "need": {"hospital": -2, "tavern": -3}},
             {"from": 31, "need": {"watch": -4, "forge": -4}}]
castleReward = {"base": {"food": 400, "wood": 400, "gold": 120}, "growth": 1.3, "itemEvery": 5}
harvest = {"capMinutes": 30, "showAt": 0.05}
tiers = [{"min": 1, "name": "I"}, {"min": 4, "name": "II"}, {"min": 7, "name": "III"}, {"min": 10, "name": "IV"}, {"min": 20, "name": "V"}, {"min": 30, "name": "VI"}, {"min": 40, "name": "VII"}]
speedup = {"freeUnderSec": 15, "goldPerSec": 0.5}

troops = {
    "infantry": {"name": "Kiếm Sĩ", "cls": "infantry", "img": "u_infantry", "atk": 10, "def": 12, "hp": 60, "load": 6,
                  "cost": {"food": 30, "wood": 20}, "time": 0.7, "unlock": 1,
                  "desc": "Tuyến đầu vững chắc. Khắc chế Kỵ Binh."},
    "archer":   {"name": "Cung Thủ", "cls": "archer", "img": "u_archer", "atk": 17, "def": 6, "hp": 46, "load": 4,
                  "cost": {"food": 25, "wood": 40}, "time": 0.85, "unlock": 2,
                  "desc": "Bắn tầm xa. Khắc chế Kiếm Sĩ."},
    "cavalry":  {"name": "Kỵ Binh", "cls": "cavalry", "img": "u_cavalry", "atk": 19, "def": 9, "hp": 80, "load": 10,
                  "cost": {"food": 55, "wood": 25, "gold": 8}, "time": 1.1, "unlock": 4,
                  "desc": "Đột kích nhanh. Khắc chế Cung Thủ."},
    "mage":     {"name": "Pháp Sư", "cls": "mage", "img": "u_mage", "atk": 22, "def": 4, "hp": 38, "load": 3,
                  "cost": {"food": 40, "wood": 15, "gold": 25}, "time": 1.4, "unlock": 6,
                  "desc": "Cầu lửa lan ra mọi đội hình địch, xuyên 50% phòng thủ. Rất mỏng manh."},
}
# ----- v2: bậc quân T1–T4 -----
tierNames = {"infantry": ["Kiếm Sĩ", "Vệ Binh Thép", "Thánh Kiếm Hộ Vệ", "Hỏa Long Vệ Binh"],
             "archer": ["Cung Thủ", "Xạ Thủ Tinh Anh", "Thần Tiễn Hoàng Kim", "Phượng Hoàng Tiễn Thủ"],
             "cavalry": ["Kỵ Binh", "Thiết Kỵ", "Thánh Kỵ Sĩ", "Long Kỵ Sĩ"],
             "mage": ["Pháp Sư", "Pháp Sư Băng Thép", "Đại Pháp Sư Thái Dương", "Thánh Hỏa Tôn Giả"]}
troopTier = {"unlock": [1, 11, 21, 31], "stat": 1.55, "cost": 1.6, "time": 1.25, "load": 1.2,
             "tint": [None, "0xc9dcff", "0xffe08a", None], "css": ["", "grayscale(.55) brightness(1.18) hue-rotate(200deg) saturate(1.4)", "sepia(.55) saturate(2.2) brightness(1.12)", ""]}
# Nội tại theo bậc: chất lượng chứ không chỉ chỉ số
#  guard: giảm sát thương nhận · pierce: xuyên giáp thêm · charge: đánh ngay hiệp mở màn · volley: hệ số loạt tên mở màn
tierTraits = {1: {}, 2: {"guard": 0.08}, 3: {"guard": 0.12, "pierce": 0.2}, 4: {"guard": 0.15, "pierce": 0.25}}
sig4 = {"infantry": {"guard": 0.3, "sig": "Tường Lửa: giảm 30% sát thương nhận, đỡ đòn cho cả đội"},
        "archer": {"volley": 1.8, "sig": "Mưa Tên Phượng Hoàng: loạt tên mở màn mạnh gấp 1,8 lần"},
        "cavalry": {"charge": True, "sig": "Long Xung: lao vào đánh ngay hiệp mở màn"},
        "mage": {"pierce": 0.5, "sig": "Thánh Hỏa: bỏ qua 50% giáp đối phương"}}
traitNames = {"guard": "Giáp", "pierce": "Xuyên giáp", "charge": "Xung phong", "volley": "Loạt tên"}
for cls in ["infantry", "archer", "cavalry", "mage"]:
    t1 = troops[cls]; t1["tier"] = 1
    for t in (2, 3, 4):
        k = troopTier
        u = json.loads(json.dumps(t1))
        u["name"] = tierNames[cls][t - 1]; u["tier"] = t; u["unlock"] = max(t1["unlock"], k["unlock"][t - 1])
        for st in ("atk", "def", "hp"): u[st] = round(t1[st] * k["stat"] ** (t - 1), 1)
        u["cost"] = {r: round(v * k["cost"] ** (t - 1)) for r, v in t1["cost"].items()}
        u["time"] = round(t1["time"] * k["time"] ** (t - 1), 2)
        u["load"] = round(t1["load"] * k["load"] ** (t - 1), 1)
        u["img"] = t1["img"] + str(t)          # mỗi bậc có art riêng
        tr = dict(tierTraits[t]); tr.update(sig4[cls] if t == 4 else {})
        u["traits"] = tr
        u["desc"] = t1["desc"] + f" Bậc T{t}."
        troops[cls + str(t)] = u
counter = {"infantry": "cavalry", "cavalry": "archer", "archer": "infantry"}
combat = {"counterMult": 1.6, "defK": 40, "rounds": 10, "ranged": ["archer", "mage"], "volleyMult": 0.6, "mageDefPierce": 0.5, "woundedReturn": 0.45, "shieldCap": 0.75,
          "frontBias": {"infantry": 1.6, "cavalry": 1.2, "archer": 0.7, "mage": 0.6, "boss": 1.0}}

enemies = {
    "orc":      {"name": "Orc Rìu Chiến", "cls": "infantry", "img": "e_orc", "atk": 11, "def": 12, "hp": 64},
    "skeleton": {"name": "Cung Xương", "cls": "archer", "img": "e_skeleton", "atk": 14, "def": 5, "hp": 40},
    "wolf":     {"name": "Kỵ Sĩ Sói", "cls": "cavalry", "img": "e_wolf", "atk": 17, "def": 8, "hp": 72},
    "shaman":   {"name": "Pháp Sư Tro", "cls": "mage", "img": "e_shaman", "atk": 21, "def": 4, "hp": 36},
    "gorthak":  {"name": "Lãnh Chúa Gorthak", "cls": "boss", "img": "e_gorthak", "atk": 900, "def": 30, "hp": 16000, "aoe": False},
    "dragon":   {"name": "Hắc Long Vyrmax", "cls": "boss", "img": "e_dragon", "atk": 1000, "def": 40, "hp": 9000, "aoe": True,
                 "active": {"name": "Hơi Thở Hỏa Ngục", "type": "breath", "round": 3, "base": 2200, "desc": "Hiệp 4: phun lửa lên toàn bộ quân địch."}},
}

heroes = {
    "aldric": {"name": "Hiệp Sĩ Aldric", "title": "Khiên của Bình Minh", "img": "h_aldric", "unlock": 1,
               "cost": {"gold": 100},
               "skill": {"name": "Khiên Bình Minh", "desc": "Kiếm Sĩ +{a}% phòng thủ & máu. Toàn quân +{b}% tấn công.",
                         "buffs": [{"cls": "infantry", "stat": "def", "base": 0.20, "per": 0.04},
                                   {"cls": "infantry", "stat": "hp", "base": 0.20, "per": 0.04},
                                   {"cls": "all", "stat": "atk", "base": 0.05, "per": 0.01}]},
               "active": {"name": "Tường Khiên", "type": "shield", "round": 2, "base": 0.30, "per": 0.02, "dur": 2,
                          "desc": "Hiệp 3: toàn quân giảm {v}% sát thương nhận vào trong 2 hiệp."},
               "lore": "Đội trưởng cận vệ cuối cùng của Valeria, sống sót khi Lửa Mẹ tắt."},
    "sylra":  {"name": "Sylra Lá Bạc", "title": "Mũi Tên Rừng Sương", "img": "h_sylra", "unlock": 3,
               "cost": {"gold": 600},
               "skill": {"name": "Mưa Tên Sương", "desc": "Cung Thủ +{a}% tấn công. Kỵ Binh +{b}% tấn công.",
                         "buffs": [{"cls": "archer", "stat": "atk", "base": 0.25, "per": 0.05},
                                   {"cls": "cavalry", "stat": "atk", "base": 0.10, "per": 0.02}]},
               "active": {"name": "Bão Tên Sương", "type": "volley", "round": 2, "base": 200, "per": 120, "archerMult": 0.8,
                          "desc": "Hiệp 3: trút mưa tên lên mọi đội hình địch, gây {v} + 80% sức công của Cung Thủ."},
               "lore": "Tiễn thủ tộc Elf, truy đuổi đám Cung Xương đã đốt rừng quê nàng."},
    "morwen": {"name": "Morwen Hỏa Thuật", "title": "Người Giữ Lửa Mẹ", "img": "h_morwen", "unlock": 5,
               "cost": {"gold": 2000},
               "skill": {"name": "Hỏa Ấn", "desc": "Pháp Sư +{a}% tấn công. Kẻ địch -{b}% phòng thủ.",
                         "buffs": [{"cls": "mage", "stat": "atk", "base": 0.30, "per": 0.06},
                                   {"cls": "enemy", "stat": "def", "base": -0.10, "per": -0.02}]},
               "active": {"name": "Mưa Thiên Thạch", "type": "meteor", "round": 2, "base": 600, "per": 260, "pierce": 0.6,
                          "desc": "Hiệp 3: gọi thiên thạch gây {v} sát thương lan, xuyên 60% phòng thủ."},
               "lore": "Pháp sư cuối cùng còn giữ được tàn lửa của Lửa Mẹ trong lòng bàn tay."},
}
research = {
    "blade":   {"name": "Rèn Kiếm Thép Lửa", "icon": "⚔️", "max": 15, "castle": 3, "buffs": [{"cls": "infantry", "stat": "atk", "per": 0.06}, {"cls": "infantry", "stat": "def", "per": 0.06}], "desc": "Kiếm Sĩ +6% công & thủ mỗi cấp"},
    "yew":     {"name": "Cung Thủy Tùng", "icon": "🏹", "max": 15, "castle": 3, "buffs": [{"cls": "archer", "stat": "atk", "per": 0.07}], "desc": "Cung Thủ +7% công mỗi cấp"},
    "saddle":  {"name": "Yên Cương Chiến Mã", "icon": "🐎", "max": 15, "castle": 5, "buffs": [{"cls": "cavalry", "stat": "atk", "per": 0.05}, {"cls": "cavalry", "stat": "hp", "per": 0.05}], "desc": "Kỵ Binh +5% công & máu mỗi cấp"},
    "arcana":  {"name": "Bí Thuật Hỏa Ấn", "icon": "🔥", "max": 15, "castle": 7, "buffs": [{"cls": "mage", "stat": "atk", "per": 0.07}], "desc": "Pháp Sư +7% công mỗi cấp"},
    "agri":    {"name": "Nông Học", "icon": "🌾", "max": 15, "castle": 2, "eco": {"prod": 0.08}, "desc": "Toàn bộ sản lượng +8% mỗi cấp"},
    "build":   {"name": "Kiến Trúc Đế Chế", "icon": "🏗️", "max": 15, "castle": 12, "eco": {"build": 0.03}, "desc": "Thời gian xây dựng −3% mỗi cấp"},
    "guard":   {"name": "Thủ Thành Bất Khuất", "icon": "🏰", "max": 15, "castle": 15, "buffs": [{"cls": "all", "stat": "def", "per": 0.03}, {"cls": "all", "stat": "hp", "per": 0.03}], "desc": "Toàn quân +3% thủ & máu mỗi cấp"},
    "march":   {"name": "Hành Quân Thần Tốc", "icon": "🚩", "max": 15, "castle": 4, "eco": {"speed": 0.10, "cap": 0.05}, "desc": "Tốc độ hành quân +10%, sức chứa +5% mỗi cấp"},
}
achievements = [
    {"id": "a_up5", "name": "Viên Gạch Đầu Tiên", "icon": "🧱", "desc": "Hoàn thành 3 lần xây/nâng cấp", "stat": "upgrades", "need": 3, "gold": 100},
    {"id": "a_win1", "name": "Trận Đầu Tiên", "icon": "🔥", "desc": "Thắng trận đầu tiên", "stat": "wins", "need": 1, "gold": 150},
    {"id": "a_lv40", "name": "Kiến Trúc Sư", "icon": "📐", "desc": "Tổng cấp công trình đạt 40", "stat": "blevels", "need": 40, "gold": 600},
    {"id": "a_castle10", "name": "Vương Thành", "icon": "🏰", "desc": "Lâu Đài đạt cấp 10", "stat": "castle", "need": 10, "gold": 2000},
    {"id": "a_tr200", "name": "Tân Binh", "icon": "🛡️", "desc": "Luyện tổng cộng 200 quân", "stat": "trainedAll", "need": 200, "gold": 200},
    {"id": "a_tr2000", "name": "Đại Quân Valeria", "icon": "⚔️", "desc": "Luyện tổng cộng 2.000 quân", "stat": "trainedAll", "need": 2000, "gold": 1500},
    {"id": "a_win10", "name": "Chiến Binh", "icon": "🗡️", "desc": "Thắng 10 trận", "stat": "wins", "need": 10, "gold": 400},
    {"id": "a_win50", "name": "Bách Chiến Bách Thắng", "icon": "🏆", "desc": "Thắng 50 trận", "stat": "wins", "need": 50, "gold": 2500},
    {"id": "a_camp5", "name": "Thợ Săn", "icon": "🎯", "desc": "Hạ trại quái cấp 5", "stat": "campMax", "need": 5, "gold": 500},
    {"id": "a_camp10", "name": "Kẻ Hủy Diệt Trại", "icon": "💀", "desc": "Hạ trại quái cấp 10", "stat": "campMax", "need": 10, "gold": 2000},
    {"id": "a_harvest", "name": "Mùa Bội Thu", "icon": "🌾", "desc": "Thu hoạch tay 50.000 tài nguyên", "stat": "harvested", "need": 50000, "gold": 800},
    {"id": "a_camp20", "name": "Diệt Hỏa Thiêu", "icon": "🔥", "desc": "Hạ trại quái cấp 20", "stat": "campMax", "need": 20, "gold": 8000},
    {"id": "a_camp30", "name": "Đồ Long Bá Chủ", "icon": "🐉", "desc": "Hạ trại quái cấp 30", "stat": "campMax", "need": 30, "gold": 30000},
    {"id": "a_castle20", "name": "Lãnh Chúa", "icon": "🏯", "desc": "Lâu Đài đạt cấp 20", "stat": "castle", "need": 20, "gold": 5000},
    {"id": "a_castle40", "name": "Hoàng Đế Tro Tàn", "icon": "👑", "desc": "Lâu Đài đạt cấp 40", "stat": "castle", "need": 40, "gold": 50000},
    {"id": "a_research", "name": "Học Giả", "icon": "📜", "desc": "Đạt tổng 10 cấp nghiên cứu", "stat": "rlevels", "need": 10, "gold": 1200},
    {"id": "a_heroes", "name": "Hội Tụ Anh Hùng", "icon": "✨", "desc": "Chiêu mộ đủ 3 anh hùng", "stat": "heroes", "need": 3, "gold": 1000},
    {"id": "a_hero10", "name": "Huyền Thoại Sống", "icon": "⭐", "desc": "Một anh hùng đạt cấp 10", "stat": "heroMax", "need": 10, "gold": 2000},
    {"id": "a_raid3", "name": "Tường Thành Bất Khuất", "icon": "🏯", "desc": "Đẩy lùi 3 cuộc đột kích", "stat": "raidWins", "need": 3, "gold": 1500},
    {"id": "a_bounty3", "name": "Thợ Săn Tiền Thưởng", "icon": "☠️", "desc": "Hạ 3 mục tiêu Truy nã", "stat": "bounties", "need": 3, "gold": 1500},
    {"id": "a_trial10", "name": "Bất Diệt", "icon": "🔥", "desc": "Vượt đợt 10 Thử Thách Tro Tàn", "stat": "bestWave", "need": 10, "gold": 10000},
    {"id": "a_dragon", "name": "Kẻ Diệt Rồng", "icon": "🐉", "desc": "Đánh bại Hắc Long Vyrmax", "stat": "won", "need": 1, "gold": 5000},
]
bounty = {"fromQuest": 5, "lifeSec": 300, "cooldownSec": 60, "armyMult": 1.15, "rewardMult": 3, "xpMult": 2,
          "names": ["Grask Răng Sắt", "Mụ Phù Thủy Tro", "Thủ Lĩnh Sói Đen", "Xương Trắng Vorn", "Đồ Tể Kragg", "Tiễn Ma Ashra"]}
gear = {
    "rarities": [
        {"id": "common", "name": "Thường", "color": "#9fd88a", "mult": 1.0},
        {"id": "rare", "name": "Hiếm", "color": "#6fb4ff", "mult": 1.8},
        {"id": "epic", "name": "Sử thi", "color": "#c78bff", "mult": 3.0},
        {"id": "legend", "name": "Huyền thoại", "color": "#ffa63a", "mult": 4.6},
    ],
    "slots": {
        "weapon": {"name": "Vũ khí", "icon": "🗡️", "bases": [
            {"name": "Kiếm", "stat": "atk", "cls": "all", "v": 0.03}, {"name": "Rìu Chiến", "stat": "atk", "cls": "infantry", "v": 0.06},
            {"name": "Trường Cung", "stat": "atk", "cls": "archer", "v": 0.06}, {"name": "Thương Kỵ", "stat": "atk", "cls": "cavalry", "v": 0.06},
            {"name": "Quyền Trượng", "stat": "atk", "cls": "mage", "v": 0.06}]},
        "armor": {"name": "Giáp", "icon": "🛡️", "bases": [
            {"name": "Giáp Lưới", "stat": "def", "cls": "all", "v": 0.03}, {"name": "Áo Choàng", "stat": "hp", "cls": "all", "v": 0.03},
            {"name": "Khiên Tháp", "stat": "def", "cls": "infantry", "v": 0.07}, {"name": "Giáp Ngựa", "stat": "hp", "cls": "cavalry", "v": 0.07}]},
        "relic": {"name": "Bảo vật", "icon": "💎", "bases": [
            {"name": "Ấn Lửa", "stat": "atk", "cls": "all", "v": 0.025}, {"name": "Bùa Hộ Mệnh", "stat": "hp", "cls": "all", "v": 0.025},
            {"name": "Ngọc Sương", "stat": "atk", "cls": "archer", "v": 0.05}, {"name": "Tro Tàn Rồng", "stat": "atk", "cls": "mage", "v": 0.05}]},
    },
    "prefix": {"common": "", "rare": "Thép Bạc", "epic": "Hỏa Ngục", "legend": "Vương Miện"},
    "drop": {"bounty": 1.0, "hold": 1.0, "raid": 0.35, "campMinLevel": 5, "camp": 0.2},
    "invMax": 24,
}
trial = {"name": "Cổng Tro Vô Tận", "grow": 0.10, "multBase": 1.45, "multPer": 0.035, "bossEvery": 5,
         "bosses": ["gorthak", "dragon"], "reward": {"food": 15000, "wood": 15000, "gold": 6000, "xp": 1500}, "rewardPer": 0.12,
         "story": "Từ tàn tích Thành Tro, một cánh cổng tro vẫn phun ra tàn quân của Binh đoàn. Giữ nó im lặng càng lâu càng tốt."}
chores = {"slots": 3, "itemChance": 0.3, "pool": [
    {"id": "harvest", "text": "Thu hoạch {n} lần", "stat": "harvests", "base": 4, "per": 1},
    {"id": "train", "text": "Luyện {n} binh sĩ", "stat": "trainedAll", "base": 60, "per": 40},
    {"id": "win", "text": "Thắng {n} trận", "stat": "wins", "base": 2, "per": 0.5},
    {"id": "upgrade", "text": "Hoàn thành {n} lần xây/nâng cấp", "stat": "upgrades", "base": 2, "per": 0.4},
    {"id": "gather", "text": "Thu thập tài nguyên {n} lần trên bản đồ", "stat": "gathers", "base": 1, "per": 0.3},
    {"id": "kill", "text": "Hạ {n} quân địch", "stat": "kills", "base": 60, "per": 60},
    {"id": "trade", "text": "Giao thương {n} lần ở Chợ", "stat": "trades", "base": 1, "per": 0.2, "needs": "market"}],
  "reward": {"food": 400, "wood": 400, "gold": 120}, "rewardPer": 0.45}
raid = {"after": "thorn", "intervalSec": 300, "firstSec": 90, "warnSec": 25, "armyScale": 0.8, "lootPct": 0.12, "castleDefPer": 0.03,
        "names": ["Toán Cướp Rìu Đen", "Bầy Sói Đói", "Đoàn Quân Tro Tàn", "Đội Đột Kích Xương Trắng"]}
researchCost = {"base": {"food": 500, "wood": 500, "gold": 150}, "growth": 1.9, "time": 20, "timeGrowth": 1.55, "knee": 5, "growth2": 1.32, "timeGrowth2": 1.16}
heroXp = {"base": 60, "growth": 1.5, "growth2": 1.17, "max": 40, "marchPerLevel": 25}

# ----- Vật phẩm tiêu hao (v2.1) -----
# buff: kiểu → giá trị, thời gian (giây). Dùng lại cùng loại = cộng dồn thời gian (tối đa 24 giờ).
consumables = {
    "atk":     {"name": "Lệnh Công Kích", "icon": "i_atk", "kind": "buff", "buff": "atk", "v": 0.20, "sec": 1800, "price": 150,
                "desc": "Toàn quân +20% công trong 30 phút"},
    "def":     {"name": "Khiên Thép Bất Hoại", "icon": "i_def", "kind": "buff", "buff": "def", "v": 0.20, "sec": 1800, "price": 150,
                "desc": "Toàn quân +20% thủ trong 30 phút"},
    "hp":      {"name": "Huyết Tửu Chiến Binh", "icon": "i_hp", "kind": "buff", "buff": "hp", "v": 0.15, "sec": 1800, "price": 150,
                "desc": "Toàn quân +15% máu trong 30 phút"},
    "speed":   {"name": "Kèn Hành Quân", "icon": "i_speed", "kind": "buff", "buff": "speed", "v": 0.50, "sec": 1800, "price": 100,
                "desc": "Tốc độ hành quân +50% trong 30 phút"},
    "harvest": {"name": "Bùa Mùa Màng", "icon": "i_harvest", "kind": "buff", "buff": "prod", "v": 0.25, "sec": 3600, "price": 200,
                "desc": "Sản lượng tài nguyên +25% trong 60 phút"},
    "sp5":     {"name": "Đồng Hồ Cát · 5 phút", "icon": "i_hourglass", "kind": "speedup", "sec": 300, "price": 40,
                "desc": "Rút ngắn 5 phút công việc đang chạy (xây → nghiên cứu → luyện quân)"},
    "sp60":    {"name": "Đồng Hồ Cát · 60 phút", "icon": "i_hourglass", "kind": "speedup", "sec": 3600, "price": 400,
                "desc": "Rút ngắn 60 phút công việc đang chạy", "hue": "hue-rotate(150deg) saturate(1.6)"},
    "chest":   {"name": "Rương Tài Nguyên", "icon": "i_chest", "kind": "chest", "mult": 1, "price": 250,
                "desc": "Lương thực, gỗ, vàng theo cấp Lâu Đài"},
    "chest2":  {"name": "Rương Hoàng Gia", "icon": "i_chest2", "kind": "chest", "mult": 3, "gear": True, "extra": 2, "price": 0,
                "desc": "Tài nguyên ×3, 1 trang bị Sử thi trở lên và 2 vật phẩm buff ngẫu nhiên"},
}
bag = {"maxBuffSec": 86400, "priceGrowth": 1.1, "priceCap": 40,
       "drop": {"camp": 0.25, "raid": 0.3, "bounty": 1.0, "hold": 1.0, "ruin": 1.0},
       "buffPool": ["atk", "def", "hp", "speed", "harvest", "sp5"],
       "start": {"atk": 1, "speed": 1, "sp5": 2}}

# ----- Quy hoạch thành (v2.2): toạ độ tuyệt đối trên nền 3400×2271, chia khu -----
cityLayout = {
    "castle": [1700, 1010], "tavern": [1700, 1440], "gate": [1700, 1720],
    "watch": [790, 900], "barracks": [1120, 900], "hospital": [790, 1240], "forge": [1120, 1240],
    "warehouse": [2280, 900], "market": [2610, 900], "mine": [2280, 1240], "mine2": [2610, 1240], "mine3": [2945, 1070],
    "farm": [560, 450], "farm2": [890, 410], "farm3": [1220, 450], "farm4": [430, 700],
    "sawmill": [2840, 450], "sawmill2": [2510, 410], "sawmill3": [2180, 450], "sawmill4": [2970, 700],
}
for bid, pos in cityLayout.items(): buildings[bid]["pos"] = pos
cityZones = [
    {"id": "royal", "name": "Hoàng Cung", "icon": "👑", "x": 1400, "y": 620, "w": 600, "h": 1220, "color": "0xffc24a"},
    {"id": "military", "name": "Khu Quân Sự", "icon": "⚔️", "x": 610, "y": 700, "w": 690, "h": 700, "color": "0xe0503a"},
    {"id": "trade", "name": "Thương Khố & Mỏ Vàng", "icon": "💰", "x": 2100, "y": 700, "w": 1030, "h": 700, "color": "0xffd34a"},
    {"id": "farms", "name": "Đồng Lúa", "icon": "🌾", "x": 260, "y": 200, "w": 1150, "h": 640, "color": "0x9be07a"},
    {"id": "woods", "name": "Rừng Gỗ", "icon": "🪵", "x": 1990, "y": 200, "w": 1150, "h": 640, "color": "0x7ac0ff"},
]

# ----- VIP, kim cương, hồ sơ (v2.3) -----
# điểm VIP tích luỹ: miễn phí chỉ tới VIP 8 (5.000 điểm), từ VIP 9 cần điểm nạp
vipPts = [0, 100, 300, 600, 1000, 1600, 2400, 3500, 5000]
while len(vipPts) <= 30: vipPts.append(int(round(vipPts[-1] * 1.32, -2)))
vip = {"max": 30, "freeMax": 8, "pts": vipPts,
       "perLevel": {"atk": 0.005, "def": 0.005, "hp": 0.004, "build": 0.01, "train": 0.01},
       "builderAt": [6, 18], "marchAt": [10, 22], "freeSpeedSecBase": 15, "freeSpeedSecPer": 60,
       "dailyGemsFrom": 5, "dailyGemsPer": 4,
       "free": {"login": 40, "streakPer": 5, "streakMax": 30, "activity100": 25, "weekly": 30, "side": 10}}
gems = {"start": 50, "speedPerMin": 1, "vipChest": 300}
topup = [
    {"id": "p1", "gems": 60, "vip": 60, "price": "22.000₫", "bonus": 0},
    {"id": "p2", "gems": 300, "vip": 300, "price": "109.000₫", "bonus": 30},
    {"id": "p3", "gems": 980, "vip": 980, "price": "349.000₫", "bonus": 120},
    {"id": "p4", "gems": 1980, "vip": 1980, "price": "699.000₫", "bonus": 300},
    {"id": "p5", "gems": 3280, "vip": 3280, "price": "1.099.000₫", "bonus": 600},
    {"id": "p6", "gems": 6480, "vip": 6480, "price": "2.199.000₫", "bonus": 1600},
]
gemShop = [
    {"id": "g_chest2", "item": "chest2", "gems": 300},
    {"id": "g_sp60", "item": "sp60", "gems": 50},
    {"id": "g_atk", "item": "atk", "gems": 40},
    {"id": "g_def", "item": "def", "gems": 40},
    {"id": "g_hp", "item": "hp", "gems": 40},
    {"id": "g_speed", "item": "speed", "gems": 30},
]
avatars = ["h_aldric", "h_sylra", "h_morwen", "h_maren", "u_infantry4", "u_archer4", "u_cavalry4", "u_mage4", "u_infantry3", "u_archer3", "u_mage3", "u_cavalry3", "e_gorthak", "e_dragon"]
frames = [
    {"id": "wood", "name": "Khung Gỗ", "need": None, "css": "linear-gradient(135deg,#8a6236,#4a321c)"},
    {"id": "bronze", "name": "Khung Đồng", "need": {"castle": 10}, "css": "linear-gradient(135deg,#e0a060,#7a4a1a)"},
    {"id": "silver", "name": "Khung Bạc", "need": {"vip": 3}, "css": "linear-gradient(135deg,#f4f8ff,#8a98b0,#e6ecf6)"},
    {"id": "gold", "name": "Khung Hoàng Kim", "need": {"vip": 8}, "css": "linear-gradient(135deg,#fff2b0,#d4a020,#ffe48a,#a06a10)"},
    {"id": "jade", "name": "Khung Ngọc Bích", "need": {"gems": 500}, "css": "linear-gradient(135deg,#b8ffe0,#1a9a6a,#8affc8)"},
    {"id": "fire", "name": "Khung Hỏa Long", "need": {"vip": 15}, "css": "conic-gradient(#ff3a10,#ffd040,#ff6a10,#ffd040,#ff3a10)"},
    {"id": "ember", "name": "Khung Vương Miện Tro", "need": {"castle": 40}, "css": "conic-gradient(#ffe08a,#ff6a10,#3a0a04,#ff6a10,#ffe08a)"},
    {"id": "dragon", "name": "Khung Thần Long", "need": {"vip": 25}, "css": "conic-gradient(#8a2cff,#ff3ad0,#ffd040,#3ac8ff,#8a2cff)"},
]
badges = [
    {"id": "newbie", "name": "Tân Lãnh Chúa", "icon": "🔰", "need": None},
    {"id": "hunter", "name": "Thợ Săn", "icon": "🏹", "need": {"campMax": 10}},
    {"id": "dragonslayer", "name": "Kẻ Diệt Rồng", "icon": "🐉", "need": {"won": 1}},
    {"id": "lord", "name": "Lãnh Chúa", "icon": "🏯", "need": {"castle": 20}},
    {"id": "conqueror", "name": "Chinh Phạt Giả", "icon": "💀", "need": {"campMax": 25}},
    {"id": "emperor", "name": "Hoàng Đế Tro Tàn", "icon": "👑", "need": {"castle": 40}},
    {"id": "patron", "name": "Quý Tộc", "icon": "💎", "need": {"vip": 10}},
    {"id": "legend", "name": "Huyền Thoại", "icon": "🌟", "need": {"vip": 20}},
]

# ----- Sự kiện ngày / tuần (v2.1) -----
events = {
    "dailyCount": 6,
    "daily": [
        {"id": "d_harvest", "text": "Thu hoạch {n} lần", "stat": "harvests", "base": 6, "per": 0.3, "pts": 15},
        {"id": "d_train", "text": "Luyện {n} binh sĩ", "stat": "trainedAll", "base": 100, "per": 40, "pts": 20},
        {"id": "d_win", "text": "Thắng {n} trận", "stat": "wins", "base": 3, "per": 0.15, "pts": 20},
        {"id": "d_upgrade", "text": "Hoàn thành {n} lần xây/nâng cấp", "stat": "upgrades", "base": 2, "per": 0.1, "pts": 15},
        {"id": "d_gather", "text": "Thu thập tài nguyên {n} lần", "stat": "gathers", "base": 2, "per": 0.1, "pts": 15},
        {"id": "d_kill", "text": "Hạ {n} quân địch", "stat": "kills", "base": 150, "per": 90, "pts": 20},
        {"id": "d_use", "text": "Dùng {n} vật phẩm", "stat": "used", "base": 1, "per": 0, "pts": 10},
        {"id": "d_camp", "text": "Hạ {n} trại quái", "stat": "campWins", "base": 3, "per": 0.1, "pts": 20},
        {"id": "d_research", "text": "Hoàn thành {n} nghiên cứu", "stat": "researchDone", "base": 1, "per": 0, "pts": 15, "castle": 3}],
    "activity": [
        {"pts": 20, "reward": {"res": 0.5, "bag": ["sp5"]}},
        {"pts": 40, "reward": {"res": 0.8, "bag": ["speed"]}},
        {"pts": 60, "reward": {"res": 1.0, "bag": ["atk", "def"]}},
        {"pts": 80, "reward": {"res": 1.5, "bag": ["sp60"]}},
        {"pts": 100, "reward": {"res": 2.0, "bag": ["chest2"]}}],
    "login": [
        {"res": 0.5, "bag": ["sp5"]}, {"res": 0.6, "bag": ["speed", "harvest"]}, {"res": 0.8, "bag": ["chest"]},
        {"res": 1.0, "bag": ["atk", "hp"]}, {"res": 1.2, "bag": ["sp60"]}, {"res": 1.5, "bag": ["def", "chest"]}, {"res": 2.5, "bag": ["chest2"], "gear": True}],
    "weekly": [
        {"id": "w_hunt", "name": "Tuần Săn Quái", "icon": "💀", "stat": "campPts", "unit": "điểm (mỗi trại = cấp trại)",
         "desc": "Hạ trại quái trên bản đồ — trại càng cao càng nhiều điểm.", "goals": [10, 30, 70, 140, 250]},
        {"id": "w_build", "name": "Tuần Kiến Thiết", "icon": "🏗️", "stat": "buildPts", "unit": "điểm (mỗi lần nâng = cấp mới)",
         "desc": "Nâng cấp công trình — cấp càng cao càng nhiều điểm.", "goals": [20, 60, 140, 260, 420]},
        {"id": "w_train", "name": "Tuần Luyện Binh", "icon": "⚔️", "stat": "trainPts", "unit": "điểm (mỗi lính = bậc quân)",
         "desc": "Luyện quân — quân bậc cao cho nhiều điểm hơn.", "goals": [300, 900, 2000, 4000, 7000]}],
    "wheel": {"price": 300, "segments": [
        {"id": "res1", "label": "Tài nguyên", "res": 0.6, "w": 22, "icon": "i_chest"},
        {"id": "atk", "label": "Lệnh Công Kích", "bag": "atk", "w": 14, "icon": "i_atk"},
        {"id": "gold", "label": "Túi Vàng", "gold": 1.2, "w": 16, "icon": "gold"},
        {"id": "def", "label": "Khiên Thép", "bag": "def", "w": 14, "icon": "i_def"},
        {"id": "res3", "label": "Tài nguyên ×3", "res": 1.8, "w": 9, "icon": "i_chest"},
        {"id": "sp60", "label": "Đồng Hồ 60p", "bag": "sp60", "w": 11, "icon": "i_hourglass"},
        {"id": "chest", "label": "Rương Tài Nguyên", "bag": "chest", "w": 11, "icon": "i_chest"},
        {"id": "jack", "label": "Rương Hoàng Gia", "bag": "chest2", "w": 3, "icon": "i_chest2"}]},
    "merchant": {"hours": 4, "slots": 3, "discount": [0.4, 0.6], "pool": ["atk", "def", "hp", "speed", "harvest", "sp5", "sp60", "chest", "chest2"], "chest2Price": 1200},
    "weeklyScale": 0.06,
    "weeklyReward": [{"res": 1.0, "bag": ["sp5", "speed"]}, {"res": 1.5, "bag": ["atk", "def"]}, {"res": 2.0, "bag": ["chest", "sp60"]},
                     {"res": 3.0, "bag": ["chest2"]}, {"res": 5.0, "bag": ["chest2", "chest2"], "gear": True}],
}

# ----- Kẻ địch trên bản đồ -----
def camp_army(L):
    n = round(55 * 1.29 ** (min(L, 10) - 1) * 1.18 ** max(0, L - 10))
    if L <= 2:   mix = {"orc": 0.7, "skeleton": 0.3}
    elif L <= 4: mix = {"orc": 0.45, "skeleton": 0.35, "wolf": 0.2}
    elif L <= 6: mix = {"orc": 0.35, "skeleton": 0.3, "wolf": 0.25, "shaman": 0.1}
    elif L <= 10: mix = {"orc": 0.3, "skeleton": 0.25, "wolf": 0.3, "shaman": 0.15}
    else:        mix = {"orc": 0.28, "skeleton": 0.24, "wolf": 0.28, "shaman": 0.2}
    army = {k: max(1, round(n * v)) for k, v in mix.items()}
    return army

def camp_reward(L):
    m = 1.5 ** (min(L, 10) - 1) * 1.2 ** max(0, L - 10)
    return {"food": round(250 * m), "wood": round(250 * m), "gold": round(80 * m), "xp": round(40 * 1.45 ** (L - 1))}

camps = []
CAMP_MAX = 30
for L in range(1, CAMP_MAX + 1):
    nm = "Trại Binh Đoàn Tro" if L <= 10 else "Doanh Trại Tro Thiêu" if L <= 20 else "Thành Lũy Hắc Hỏa"
    camps.append({"level": L, "name": f"{nm} cấp {L}", "army": camp_army(L),
                  "statMult": round((1 + 0.04 * (min(L, 10) - 1)) * 1.02 ** max(0, L - 10), 3), "reward": camp_reward(L)})

strongholds = [
    {"id": "thorn", "name": "Đồn Gai Đen", "level": 4, "img": "m_stronghold",
     "army": {"orc": 120, "skeleton": 80, "wolf": 40}, "statMult": 1.2,
     "reward": {"food": 3000, "wood": 3000, "gold": 1200, "xp": 400}, "pos": [1880, 530],
     "story": "Đồn Gai chặn con đường phía Bắc. Phá nó để mở lối tới vùng đất sâu hơn."},
    {"id": "ashfort", "name": "Pháo Đài Tro", "level": 7, "img": "m_stronghold",
     "army": {"orc": 200, "skeleton": 150, "wolf": 130, "shaman": 60}, "statMult": 1.3,
     "reward": {"food": 12000, "wood": 12000, "gold": 5000, "xp": 1500}, "pos": [2650, 1600], "requires": "thorn",
     "story": "Nơi Binh đoàn Tro rèn vũ khí bằng lửa đánh cắp."},
    {"id": "keep", "name": "Thành Lũy Gorthak", "level": 9, "img": "m_stronghold",
     "army": {"gorthak": 1, "orc": 230, "skeleton": 170, "wolf": 150, "shaman": 80}, "statMult": 1.35,
     "reward": {"food": 30000, "wood": 30000, "gold": 12000, "xp": 4000}, "pos": [3550, 725], "requires": "ashfort",
     "story": "Lãnh chúa Gorthak tự mình trấn giữ. Hạ hắn, Hắc Long sẽ lộ diện."},
    {"id": "citadel", "name": "Thành Tro — Hang Hắc Long", "level": 10, "img": "m_citadel",
     "army": {"dragon": 1, "shaman": 80, "wolf": 150, "orc": 220, "skeleton": 160}, "statMult": 1.4,
     "reward": {"food": 0, "wood": 0, "gold": 0, "xp": 0}, "pos": [4110, 2020], "requires": "keep", "final": True,
     "story": "Hắc Long Vyrmax cuộn mình trên tàn tích Lửa Mẹ. Đây là trận chiến cuối cùng."},
]

def late_hold(id, name, L, pos, req, mul, story):
    c = camps[L - 1]
    army = {k: round(v * mul) for k, v in c["army"].items()}
    army["gorthak" if L < 25 else "dragon"] = 1
    r = c["reward"]
    return {"id": id, "name": name, "level": L, "img": "m_citadel" if L >= 25 else "m_stronghold", "army": army,
            "statMult": round(c["statMult"] * 1.12, 3), "reward": {k: v * 4 for k, v in r.items()}, "pos": pos, "requires": req, "late": True, "story": story}
strongholds += [
    late_hold("blackfort", "Pháo Đài Hắc Hỏa", 15, [5150, 1500], "citadel", 3.5, "Tàn quân Binh đoàn dựng pháo đài mới giữa vùng đất dung nham phía Đông."),
    late_hold("bonegorge", "Hẻm Xương Rồng", 22, [2650, 3450], "blackfort", 3.0, "Một lãnh chúa Gorthak khác trỗi dậy giữa hẻm núi đầy xương rồng cổ."),
    late_hold("eternal", "Ngai Lửa Vĩnh Hằng", 30, [6100, 3300], "bonegorge", 1.3, "Long mẫu của Vyrmax canh giữ ngai lửa cuối cùng. Hạ nó để Emberhold trở thành đế chế vĩnh cửu."),
]

regions = [
    {"name": "Thung Lũng Emberhold", "x": 725, "y": 1880},
    {"name": "Rừng Sương", "x": 1250, "y": 420},
    {"name": "Cao Nguyên Gai", "x": 2090, "y": 975},
    {"name": "Đồng Bằng Tro", "x": 2720, "y": 2090},
    {"name": "Vực Gorthak", "x": 3550, "y": 350},
    {"name": "Núi Lửa Vyrmax", "x": 4180, "y": 1600},
    {"name": "Đầm Lầy Hắc Ám", "x": 1600, "y": 2450},
    {"name": "Thảo Nguyên Gió", "x": 300, "y": 400},
    {"name": "Hoang Mạc Hắc Hỏa", "x": 5600, "y": 500},
    {"name": "Biển Dung Nham", "x": 5800, "y": 2900},
    {"name": "Thảo Nguyên Xương", "x": 1200, "y": 3300},
    {"name": "Hẻm Núi Đỏ", "x": 3200, "y": 3050},
]
fog = {"base": 2370, "thorn": 3200, "ashfort": 3970, "keep": 4800}
ruins = [
    {"id": "r1", "name": "Đền Thờ Lửa Cũ", "pos": [400, 650], "level": 2},
    {"id": "r2", "name": "Tháp Pháp Sư Đổ Nát", "pos": [1500, 2350], "level": 3},
    {"id": "r3", "name": "Mộ Vua Valeria", "pos": [2300, 300], "level": 5},
    {"id": "r4", "name": "Thư Viện Chìm", "pos": [2100, 2550], "level": 6},
    {"id": "r5", "name": "Đài Thiên Văn Cổ", "pos": [3200, 1250], "level": 8},
    {"id": "r6", "name": "Ngai Vàng Tro Tàn", "pos": [4350, 600], "level": 10},
    {"id": "r7", "name": "Nghĩa Địa Khổng Lồ", "pos": [3700, 3350], "level": 15},
    {"id": "r8", "name": "Lò Luyện Hắc Thạch", "pos": [5650, 900], "level": 20},
    {"id": "r9", "name": "Cổng Địa Ngục Cổ", "pos": [6150, 2450], "level": 25},
]
nodes = {"food": {"name": "Cánh Đồng Hoang", "img": "m_node_food", "amount": [1500, 9000]},
         "wood": {"name": "Rừng Cổ Thụ", "img": "m_node_wood", "amount": [1500, 9000]},
         "gold": {"name": "Mạch Vàng", "img": "m_node_gold", "amount": [500, 3000]}}
world = {"w": 9900, "h": 7800, "baseW": 6600, "baseH": 3900, "home": [725, 1325], "speed": 260, "minMarch": 4, "gatherSec": 12, "levelDist": 390, "v": 4,
         "campRespawnSec": 45, "campCount": 42, "nodeCount": 28, "exploreSec": 8,
         "outerFrom": 3600, "outerPerLevel": 110, "oldW": 4600}

def q(id, title, text, goal, reward, tut=None):
    d = {"id": id, "title": title, "text": text, "goal": goal, "reward": reward}
    if tut: d["tutorial"] = tut
    return d

quests = [
    q("q1", "Thắp lại ngọn lửa", "Dân Emberhold đang đói. Hãy nâng cấp Nông Trại lên cấp 2.",
      {"type": "building", "id": "farm", "level": 2}, {"food": 300, "wood": 300},
      [{"target": "plot:farm", "say": "Thưa Điện hạ, chạm vào Nông Trại để mở bảng công trình."},
       {"target": "btn:upgrade", "say": "Nhấn Nâng cấp. Khi đồng hồ dưới 15 giây, Điện hạ được tăng tốc miễn phí."}]),
    q("q2", "Gươm cho Emberhold", "Xây Doanh Trại ở ô đất trống phía Tây Bắc.",
      {"type": "building", "id": "barracks", "level": 1}, {"food": 400, "wood": 300},
      [{"target": "plot:barracks", "say": "Ô đất trống kia có thể dựng Doanh Trại. Chạm vào để xây."},
       {"target": "btn:upgrade", "say": "Nhấn Xây dựng."}]),
    q("q3", "Lời thề của binh sĩ", "Luyện 40 Kiếm Sĩ tại Doanh Trại.",
      {"type": "train", "id": "infantry", "count": 40}, {"food": 500, "wood": 400, "gold": 100},
      [{"target": "plot:barracks", "say": "Mở Doanh Trại để luyện quân."},
       {"target": "btn:train", "say": "Chọn số lượng rồi nhấn Luyện quân."}]),
    q("q4", "Anh hùng trở về", "Xây Sảnh Anh Hùng và chiêu mộ Hiệp Sĩ Aldric.",
      {"type": "hero", "id": "aldric"}, {"food": 600, "wood": 600, "gold": 200},
      [{"target": "plot:tavern", "say": "Hiệp Sĩ Aldric đang chờ ở ngoài thành. Dựng Sảnh Anh Hùng để đón ông ấy."}]),
    q("q5", "Đốm lửa đầu tiên", "Ra Bản đồ thế giới và đánh bại một Trại Binh Đoàn Tro cấp 1.",
      {"type": "camp", "level": 1}, {"food": 800, "wood": 800, "gold": 300},
      [{"target": "btn:world", "say": "Đến lúc phản công. Mở Bản đồ thế giới."},
       {"target": "map:camp1", "say": "Chạm vào Trại cấp 1 gần thành, rồi chọn Tấn công."}]),
    q("q6", "Kho lương vững vàng", "Nâng Lâu Đài lên cấp 3.", {"type": "building", "id": "castle", "level": 3},
      {"food": 1000, "wood": 1000, "gold": 300}),
    q("q7", "Bàn tay khai hoang", "Thu thập tài nguyên tại một điểm trên bản đồ.", {"type": "gather", "count": 1},
      {"food": 600, "wood": 600, "gold": 200}),
    q("q8", "Mạch vàng Valeria", "Xây Mỏ Vàng.", {"type": "building", "id": "mine", "level": 1},
      {"food": 800, "wood": 800}),
    q("q9", "Tầm bắn xa", "Nâng Doanh Trại cấp 2 và luyện 50 Cung Thủ.", {"type": "train", "id": "archer", "count": 50},
      {"food": 1200, "wood": 1200, "gold": 300}),
    q("q10", "Mũi tên Rừng Sương", "Nâng Sảnh Anh Hùng cấp 3 và chiêu mộ Sylra Lá Bạc.", {"type": "hero", "id": "sylra"},
      {"food": 1500, "wood": 1500, "gold": 500}),
    q("q11", "Quét sạch tiền đồn", "Đánh bại Trại cấp 3.", {"type": "camp", "level": 3},
      {"food": 2000, "wood": 2000, "gold": 600}),
    q("q12", "Vó ngựa Valeria", "Nâng Doanh Trại cấp 4 và luyện 60 Kỵ Binh.", {"type": "train", "id": "cavalry", "count": 60},
      {"food": 2500, "wood": 2500, "gold": 800}),
    q("q13", "Phá Đồn Gai", "Công phá Đồn Gai Đen.", {"type": "stronghold", "id": "thorn"},
      {"food": 4000, "wood": 4000, "gold": 1500}),
    q("q14", "Lâu đài vươn cao", "Nâng Lâu Đài lên cấp 6.", {"type": "building", "id": "castle", "level": 6},
      {"food": 6000, "wood": 6000, "gold": 2000}),
    q("q15", "Tàn lửa trong tay", "Nâng Sảnh Anh Hùng cấp 5 và chiêu mộ Morwen.", {"type": "hero", "id": "morwen"},
      {"food": 6000, "wood": 6000, "gold": 2500}),
    q("q16", "Lửa đáp lửa", "Nâng Doanh Trại cấp 6 và luyện 80 Pháp Sư.", {"type": "train", "id": "mage", "count": 80},
      {"food": 8000, "wood": 8000, "gold": 3000}),
    q("q17", "Đập tan lò rèn", "Công phá Pháo Đài Tro.", {"type": "stronghold", "id": "ashfort"},
      {"food": 12000, "wood": 12000, "gold": 4000}),
    q("q18", "Vương quyền phục hồi", "Nâng Lâu Đài lên cấp 9.", {"type": "building", "id": "castle", "level": 9},
      {"food": 15000, "wood": 15000, "gold": 6000}),
    q("q19", "Đầu của Gorthak", "Công phá Thành Lũy Gorthak.", {"type": "stronghold", "id": "keep"},
      {"food": 25000, "wood": 25000, "gold": 10000}),
    q("q20", "Vương Miện Tro Tàn", "Tiêu diệt Hắc Long Vyrmax và thắp lại Lửa Mẹ.", {"type": "stronghold", "id": "citadel"},
      {"gold": 0}),
]
CHAPTER2_FROM = len(quests)
# ----- Chương 2: Đế Chế Trỗi Dậy (v2.1) — dẫn người chơi từ Lâu Đài 10 tới 40 -----
def rw(L, m=1.0, bag=None):
    base = 400 * 1.3 ** (L - 1)
    r = {"food": int(round(base * m, -1)), "wood": int(round(base * m, -1)), "gold": int(round(base * m * 0.3, -1))}
    if bag: r["bag"] = bag
    return r
ch2 = [
    ("Hầm chứa của Đế Chế", "Nâng Nhà Kho lên cấp 12 — Kho Ngầm giữ tài nguyên khi bị đột kích.", {"type": "building", "id": "warehouse", "level": 12}, rw(11, 1.0, ["chest"])),
    ("Tường thành dày hơn", "Nâng Cổng Thành lên cấp 10 để đủ điều kiện mở rộng Lâu Đài.", {"type": "building", "id": "gate", "level": 10}, rw(11, 1.0, ["def"])),
    ("Pháo Đài Đá vươn cao", "Nâng Lâu Đài lên cấp 12.", {"type": "building", "id": "castle", "level": 12}, rw(12, 1.2, ["sp60"])),
    ("Vệ Binh Thép", "Nâng Doanh Trại cấp 11 và luyện 200 Vệ Binh Thép (T2).", {"type": "trainId", "id": "infantry2", "count": 200}, rw(12, 1.2, ["atk"])),
    ("Doanh Trại Tro Thiêu", "Hạ một trại quái cấp 12.", {"type": "camp", "level": 12}, rw(13, 1.2, ["hp", "chest"])),
    ("Học Viện rực sáng", "Đạt tổng 20 cấp nghiên cứu ở Học Viện.", {"type": "stat", "stat": "rlevels", "count": 20, "go": "research"}, rw(13, 1.2, ["sp60"])),
    ("Hoàng Thành Hào Nước", "Nâng Lâu Đài lên cấp 15 — mở thợ xây thứ 3.", {"type": "building", "id": "castle", "level": 15}, rw(15, 1.5, ["chest2"])),
    ("Dấu chân người xưa", "Thám hiểm cả 6 Di Tích Cổ trên bản đồ.", {"type": "stat", "stat": "ruins", "count": 6, "go": "ruin"}, rw(15, 1.2, ["speed", "harvest"])),
    ("Giữ cửa tro", "Vượt qua đợt 5 của Thử Thách Tro Tàn.", {"type": "stat", "stat": "bestWave", "count": 5, "go": "trial"}, rw(16, 1.3, ["atk", "def"])),
    ("Lãnh Chúa Ngọc Bích", "Nâng Lâu Đài lên cấp 20 — Thành Sao Ngọc Bích.", {"type": "building", "id": "castle", "level": 20}, rw(20, 1.5, ["chest2"])),
    ("Xạ Thủ Hoàng Kim", "Nâng Doanh Trại cấp 21 và luyện 300 Thần Tiễn Hoàng Kim (T3).", {"type": "trainId", "id": "archer3", "count": 300}, rw(21, 1.3, ["atk", "sp60"])),
    ("Thành Lũy Hắc Hỏa", "Hạ một trại quái cấp 20.", {"type": "camp", "level": 20}, rw(22, 1.3, ["chest2"])),
    ("Bạch Ngọc Cung", "Nâng Lâu Đài lên cấp 25.", {"type": "building", "id": "castle", "level": 25}, rw(25, 1.5, ["chest2", "sp60"])),
    ("Săn quái huyền thoại", "Hạ một trại quái cấp 25.", {"type": "camp", "level": 25}, rw(27, 1.3, ["hp", "def", "atk"])),
    ("Long Kỵ Sĩ", "Nâng Doanh Trại cấp 31 và luyện 500 Long Kỵ Sĩ (T4).", {"type": "trainId", "id": "cavalry4", "count": 500}, rw(31, 1.3, ["chest2"])),
    ("Xích Long Điện", "Nâng Lâu Đài lên cấp 30.", {"type": "building", "id": "castle", "level": 30}, rw(30, 1.5, ["chest2", "chest2"])),
    ("Diệt Thành Lũy cuối cùng", "Hạ một trại quái cấp 30.", {"type": "camp", "level": 30}, rw(33, 1.3, ["chest2"])),
    ("Phượng Hoàng Kim Thành", "Nâng Lâu Đài lên cấp 35.", {"type": "building", "id": "castle", "level": 35}, rw(35, 1.5, ["chest2", "sp60", "sp60"])),
    ("Hoàng Đế Tro Tàn", "Nâng Lâu Đài lên cấp 40 — Vương Miện Tro Tàn.", {"type": "building", "id": "castle", "level": 40}, rw(40, 2.0, ["chest2", "chest2", "chest2"])),
]
for k, (t, txt, g, r) in enumerate(ch2):
    quests.append(q(f"q{21 + k}", t, txt, g, r))
for qq in quests[CHAPTER2_FROM:]: qq["chapter"] = 2

# ----- Nhiệm vụ phụ tuyến (v2.1): chạy song song, mở theo cấp Lâu Đài -----
def sq(id, cat, title, text, goal, castle, L, m=0.6, bag=None):
    return {"id": id, "cat": cat, "title": title, "text": text, "goal": goal, "castle": castle, "reward": rw(L, m, bag)}
sidequests = [
    sq("s_farm5", "eco", "Ruộng đồng trù phú", "Nâng Nông Trại lên cấp 5.", {"type": "building", "id": "farm", "level": 5}, 2, 4, 0.6, ["harvest"]),
    sq("s_mine5", "eco", "Mạch vàng sâu", "Nâng Mỏ Vàng lên cấp 5.", {"type": "building", "id": "mine", "level": 5}, 3, 5, 0.6, ["sp5"]),
    sq("s_market5", "eco", "Phiên chợ đông vui", "Nâng Chợ lên cấp 5.", {"type": "building", "id": "market", "level": 5}, 5, 6, 0.6),
    sq("s_trade10", "eco", "Thương lái lão luyện", "Giao thương ở Chợ 10 lần.", {"type": "stat", "stat": "trades", "count": 10}, 3, 6, 0.6, ["chest"]),
    sq("s_harv50", "eco", "Mùa gặt lớn", "Thu hoạch bằng tay 50 lần.", {"type": "stat", "stat": "harvests", "count": 50}, 2, 6, 0.8, ["harvest", "harvest"]),
    sq("s_farm4", "eco", "Cánh đồng ngoại thành", "Nâng Nông Trại IV lên cấp 10.", {"type": "building", "id": "farm4", "level": 10}, 7, 10, 0.8, ["chest"]),
    sq("s_ware20", "eco", "Kho tàng đế chế", "Nâng Nhà Kho lên cấp 20.", {"type": "building", "id": "warehouse", "level": 20}, 18, 20, 0.8, ["chest2"]),
    sq("s_gather20", "eco", "Đoàn xe tiếp tế", "Thu thập tài nguyên trên bản đồ 20 lần.", {"type": "stat", "stat": "gathers", "count": 20}, 4, 9, 0.8, ["speed", "speed"]),
    sq("s_hosp10", "war", "Y sĩ chiến trường", "Nâng Bệnh Viện lên cấp 10.", {"type": "building", "id": "hospital", "level": 10}, 6, 10, 0.7, ["hp"]),
    sq("s_win50", "war", "Trăm trận trăm thắng", "Thắng 50 trận.", {"type": "stat", "stat": "wins", "count": 50}, 4, 9, 0.8, ["atk", "def"]),
    sq("s_kill5k", "war", "Đồ tể Binh đoàn", "Hạ 5.000 quân địch.", {"type": "stat", "stat": "kills", "count": 5000}, 5, 10, 0.8, ["atk"]),
    sq("s_raid5", "war", "Tường thành bất khuất", "Đẩy lùi 5 đợt đột kích.", {"type": "stat", "stat": "raidWins", "count": 5}, 5, 10, 0.8, ["def", "def"]),
    sq("s_bounty5", "war", "Thợ săn tiền thưởng", "Hạ 5 thủ lĩnh truy nã.", {"type": "stat", "stat": "bounties", "count": 5}, 5, 11, 0.8, ["chest2"]),
    sq("s_mage2", "war", "Pháp đoàn thép", "Luyện 300 Pháp Sư Băng Thép (T2).", {"type": "trainId", "id": "mage2", "count": 300}, 12, 14, 0.8, ["sp60"]),
    sq("s_inf3", "war", "Thánh Kiếm Hộ Vệ", "Luyện 400 Thánh Kiếm Hộ Vệ (T3).", {"type": "trainId", "id": "infantry3", "count": 400}, 22, 24, 0.8, ["chest2"]),
    sq("s_mage4", "war", "Ngọn lửa thánh", "Luyện 300 Thánh Hỏa Tôn Giả (T4).", {"type": "trainId", "id": "mage4", "count": 300}, 32, 34, 0.8, ["chest2", "atk"]),
    sq("s_ruin3", "exp", "Kẻ lần theo dấu cổ", "Thám hiểm 3 Di Tích Cổ.", {"type": "stat", "stat": "ruins", "count": 3}, 3, 7, 0.7, ["speed"]),
    sq("s_camp8", "exp", "Dọn đường phía Đông", "Hạ một trại quái cấp 8.", {"type": "camp", "level": 8}, 6, 9, 0.7, ["sp60"]),
    sq("s_camp15", "exp", "Lửa thiêu Tro Thiêu", "Hạ một trại quái cấp 15.", {"type": "camp", "level": 15}, 14, 17, 0.8, ["chest2"]),
    sq("s_wave10", "exp", "Cổng tro câm lặng", "Vượt qua đợt 10 của Thử Thách Tro Tàn.", {"type": "stat", "stat": "bestWave", "count": 10}, 10, 18, 0.9, ["chest2"]),
    sq("s_spin10", "exp", "Kẻ may mắn", "Quay Vòng Quay Tro Tàn 10 lần.", {"type": "stat", "stat": "spins", "count": 10}, 3, 8, 0.6, ["chest"]),
    sq("s_hold1", "exp", "Pháo Đài Hắc Hỏa", "Công phá Pháo Đài Hắc Hỏa ở vùng dung nham phía Đông.", {"type": "stronghold", "id": "blackfort"}, 12, 18, 1.2, ["chest2"]),
    sq("s_hold2", "exp", "Hẻm Xương Rồng", "Công phá Hẻm Xương Rồng ở phương Nam.", {"type": "stronghold", "id": "bonegorge"}, 18, 25, 1.2, ["chest2", "sp60"]),
    sq("s_hold3", "exp", "Ngai Lửa Vĩnh Hằng", "Hạ Long mẫu và chiếm Ngai Lửa Vĩnh Hằng.", {"type": "stronghold", "id": "eternal"}, 28, 35, 1.5, ["chest2", "chest2", "chest2"]),
    sq("s_use20", "exp", "Nhà chiến lược", "Dùng 20 vật phẩm từ Túi đồ.", {"type": "stat", "stat": "used", "count": 20}, 3, 8, 0.6, ["sp60"]),
]

# ---------- v3.0 Săn Quái Thú ----------
hunt = {
    "unlock": 3, "lairUnlock": 8, "count": 9, "respawnSec": 40, "engageSec": 90, "campSec": 75,
    "stam": {"max": 120, "perVip": 2, "regenSec": 150, "beast": 10, "chainCut": 2, "min": 4, "lair": 25, "gem": 40, "gemStam": 60},
    "species": {
        "treant":   {"name": "Cổ Thụ Oán Hồn", "img": "x_treant", "hp": 1.12, "atk": 0.92, "cast": 0.45, "mark": "heal", "moves": ["Rễ Đập Đất", "Hút Nhựa Sống"], "weak": "mage", "seal": {"cls": "all", "stat": "hp", "v": 0.01}, "lore": "Rễ cây hút máu của cả một chiến trường."},
        "scorpion": {"name": "Nữ Hoàng Bọ Cạp", "img": "x_scorpion", "hp": 0.92, "atk": 1.08, "cast": 0.35, "mark": "burn", "moves": ["Ngòi Đỏ Bổ Xuống", "Nọc Cháy"], "weak": "infantry", "seal": {"cls": "archer", "stat": "atk", "v": 0.02}, "lore": "Vỏ giáp đỏ rực dưới cát Hẻm Núi Đỏ."},
        "griffin":  {"name": "Sư Ưng Lôi Vũ", "img": "x_griffin", "hp": 0.9, "atk": 1.1, "cast": 0.5, "mark": "burn", "moves": ["Bổ Nhào", "Triệu Lôi"], "weak": "archer", "seal": {"cls": "cavalry", "stat": "atk", "v": 0.02}, "lore": "Mỗi lần vỗ cánh là một tiếng sấm."},
        "frost":    {"name": "Băng Khổng Lồ", "img": "x_frost", "hp": 1.08, "atk": 1.0, "cast": 0.4, "mark": "chill", "moves": ["Búa Băng", "Gió Buốt"], "weak": "mage", "seal": {"cls": "all", "stat": "def", "v": 0.01}, "lore": "Kẻ canh giữ đỉnh tuyết từ trước khi có vương quốc."},
        "hydra":    {"name": "Đầm Lầy Ngũ Đầu", "img": "x_hydra", "hp": 1.05, "atk": 1.05, "cast": 0.5, "mark": "heal", "moves": ["Năm Hàm Táp", "Mọc Đầu"], "weak": "cavalry", "seal": {"cls": "mage", "stat": "atk", "v": 0.02}, "lore": "Chặt một đầu, hai đầu khác nhìn bạn."},
        "golem":    {"name": "Dung Nham Cự Thạch", "img": "x_golem", "hp": 1.2, "atk": 0.95, "cast": 0.3, "mark": "burn", "moves": ["Nắm Đấm Núi", "Phun Trào"], "weak": "archer", "seal": {"cls": "infantry", "stat": "atk", "v": 0.02}, "lore": "Trái tim lò rèn của Vyrmax còn đập."},
    },
    "seals": [1, 4, 10, 22, 45], "sRankSeal": 2,
    "ult": {"aldric": "guard", "sylra": "storm", "morwen": "fire"},
    "combat": {"armyHp": 34, "beastHp": 110, "armyDps": 0.62, "beastDps": 0.32, "poise": 100, "breakSec": 5, "breakMult": 1.7, "limit": 100, "limitLair": 130, "enrageAt": 0.3, "smashDmg": 0.36, "castDmg": 0.306,
               "smashWind": 1.5, "castWind": 2.3, "counter": 1.6, "tapDmg": 1.3, "rage": 2.6, "aiSkill": 0.62,
               "skills": {"infantry": {"cd": 4.2, "dur": 0.95, "name": "Dựng Khiên"}, "archer": {"cd": 9, "dmg": 2.16, "name": "Mưa Tên"}, "cavalry": {"cd": 8, "dmg": 1.44, "name": "Xung Phong"}, "mage": {"cd": 13, "dmg": 3.12, "name": "Ấn Lửa"}}},
    "reward": {"mult": 1.6, "grade": {"S": 1.35, "A": 1.15, "B": 1.0}, "firstGems": 8, "firstGemsPer": 2, "bag": 0.6, "gear": 0.3},
    "loss": {"win": 0.35, "lose": 0.6},
    "lair": {"power": 1.6, "rallySec": 40, "allies": 3, "allyPow": 0.3, "cooldownSec": 14400, "reward": 4, "gems": 40, "spots": [["Hang Sọ Trắng", [1690, 1760], 0], ["Hang Sọ Đỏ", [3560, 1080], 2], ["Hang Vua Thú", [5180, 1720], 4]],
             "lords": [["Lãnh chúa Brannoc", "u_cavalry2"], ["Nữ tước Ysolde", "u_archer3"], ["Hầu tước Dorn", "u_infantry3"], ["Tu viện trưởng Elwin", "u_mage2"], ["Đội trưởng Karsa", "u_infantry2"], ["Kỵ sĩ Tamsin", "u_cavalry3"]]},
    "chain": [1, 3, 5],
    "pet": {"rank": 2, "cd": 15, "dmg": 1.5, "poise": 14, "atk": 0.03},
}
consumables["stam"] = {"name": "Bình Tinh Lực", "icon": "i_stam", "kind": "stam", "v": 50, "price": 500, "desc": "Hồi ngay 50 thể lực săn quái"}
bag["start"]["stam"] = 1; bag["buffPool"].append("stam")
events["daily"] += [{"id": "d_beast", "text": "Hạ {n} quái thú", "stat": "beasts", "base": 2, "per": 0.08, "pts": 25, "castle": 3}]
# săn quái nối vào thành tựu, nhiệm vụ phụ và sự kiện tuần
achievements += [{"id": "a_beast1", "name": "Thợ Săn Khổng Lồ", "icon": "🐾", "desc": "Hạ quái thú đầu tiên", "stat": "beasts", "need": 1, "gold": 800},
    {"id": "a_beast30", "name": "Nỗi Khiếp Sợ Của Bầy Thú", "icon": "🦂", "desc": "Hạ 30 quái thú", "stat": "beasts", "need": 30, "gold": 12000},
    {"id": "a_lair3", "name": "Phá Hang", "icon": "🚩", "desc": "Hội quân phá 3 hang ổ", "stat": "lairs", "need": 3, "gold": 15000}]
def _sq(i, t, x, st, n, c): b = 900 * 1.38 ** (c - 1); return {"id": i, "cat": "exp", "title": t, "text": x, "goal": {"type": "stat", "stat": st, "count": n}, "castle": c, "reward": {"food": round(b / 10) * 10, "wood": round(b / 10) * 10, "gold": round(b * .3 / 10) * 10, "bag": ["stam", "sp60"] if n > 1 else ["stam"]}}
sidequests += [_sq("s_beast1", "Dấu chân khổng lồ", "Hạ 1 quái thú. Bấm 🔍 Săn quái trên bản đồ.", "beasts", 1, 3), _sq("s_beast10", "Mùa săn", "Hạ 10 quái thú.", "beasts", 10, 5),
    _sq("s_lair1", "Phất cờ", "Hội quân phá 1 hang ổ.", "lairs", 1, 8), _sq("s_beast50", "Chúa tể bầy thú", "Hạ 50 quái thú.", "beasts", 50, 12)]
events["weekly"].append({"id": "w_beast", "name": "Tuần Quái Thú", "icon": "🐾", "stat": "beastPts", "unit": "điểm (mỗi quái thú = cấp của nó, hang ổ ×3)", "desc": "Săn quái thú khổng lồ và phá hang ổ.", "goals": [8, 25, 60, 120, 220]})
def hunt_need():
    f = os.path.join(os.path.dirname(OUT), "hunt_need.json")
    return json.load(open(f)) if os.path.exists(f) else [100] * 30
hunt["need"] = hunt_need()

import live_data  # LiveOps + cửa hàng (v4.0)
frames += live_data.frames
import land_data  # Vùng Đất Mới (v5.0)
hunt["species"].update(land_data.species); hunt["pet"]["perk"] = land_data.PETS; live_data.boss["list"] += land_data.bosses
achievements += [{"id": "a_land1", "name": "Người Mở Cõi", "icon": "🗺️", "desc": "Khai phá 1 vùng đất mới", "stat": "lands", "need": 1, "gold": 8000}, {"id": "a_land4", "name": "Bá Chủ Bốn Phương", "icon": "🏔️", "desc": "Khai phá 4 vùng đất", "stat": "lands", "need": 4, "gold": 60000}, {"id": "a_land8", "name": "Chủ Nhân Đại Lục", "icon": "🌏", "desc": "Khai phá cả 8 vùng đất", "stat": "lands", "need": 8, "gold": 500000},
    {"id": "a_mine", "name": "Vua Mỏ", "icon": "⛏️", "desc": "Hoàn thành 20 chuyến khai thác đại mỏ", "stat": "mineTrips", "need": 20, "gold": 40000}]
sidequests += [_sq("s_mine1", "Tiếng cuốc đầu tiên", "Gửi quân khai thác một đại mỏ.", "mineTrips", 1, 7), _sq("s_land1", "Bên kia cửa ải", "Khai phá 1 vùng đất mới.", "lands", 1, 8), _sq("s_land3", "Ba phương trời", "Khai phá 3 vùng đất mới.", "lands", 3, 13), _sq("s_mine10", "Đoàn xe quặng", "Hoàn thành 10 chuyến đại mỏ.", "mineTrips", 10, 12)]
for _l in land_data.lands:   # mỗi vùng một nhiệm vụ mở cõi
    _q = _sq("s_l_" + _l["id"], land_data.QT[_l["id"]], f"Phá cửa ải, khai phá {_l['name']}.", "lands", 2, _l["castle"]); _q["goal"] = {"type": "land", "id": _l["id"]}; sidequests.append(_q)
research["mining"] = {"name": "Khai Khoáng", "icon": "⛏️", "max": 15, "castle": 7, "eco": {"gather": 0.05}, "desc": "Khai thác mỏ nhanh hơn 5% mỗi cấp"}

data = {"version": 1, "resources": resources, "start": start, "buildings": buildings, "growth": growth,
        "builders": builders, "builderUnlocks": builderUnlocks, "castleLooks": castleLooks, "castleReq": castleReq, "castleReward": castleReward, "forgeCost": forgeCost, "harvest": harvest, "tiers": tiers, "troopTier": {"unlock": troopTier["unlock"], "stat": troopTier["stat"]}, "speedup": speedup, "troops": troops, "counter": counter, "combat": combat,
        "enemies": enemies, "heroes": heroes, "heroXp": heroXp, "research": research, "consumables": consumables, "bag": bag, "events": events, "sidequests": sidequests, "cityZones": cityZones, "vip": vip, "gems": gems, "topup": topup, "gemShop": gemShop, "avatars": avatars, "frames": frames, "badges": badges, "achievements": achievements, "bounty": bounty, "raid": raid, "chores": chores, "trial": trial, "gear": gear, "researchCost": researchCost, "camps": camps, "strongholds": strongholds,
        "live": live_data.live, "shop": live_data.shop, "expedition": live_data.expedition, "star": live_data.star, "arena": live_data.arena, "boss": live_data.boss, "lands": land_data.lands, "mines": land_data.mines, "mineNames": land_data.mineNames, "gather": land_data.gather, "mid": live_data.mid, "newking": live_data.newking, "hunt": hunt, "nodes": nodes, "regions": regions, "fog": fog, "ruins": ruins, "world": world, "quests": quests}

if __name__ == "__main__":
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print("wrote", OUT, os.path.getsize(OUT), "bytes")
