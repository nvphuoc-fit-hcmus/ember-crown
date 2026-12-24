"""ART: cắt ảnh gốc Figma (chụp từ trình duyệt, ~800px) thành raw/<tên>.png rồi tách nền.
Chỉ số ảnh = thứ tự trong /tmp/cap/list.txt của phiên 24/12/2026."""
import cv2, numpy as np, os, sys
ROOT = os.path.join(os.path.dirname(__file__), '..'); L = open('/tmp/cap/list.txt').read().split('\n')
sys.path.insert(0, os.path.dirname(__file__)); import process_art as P
S = {'h_aldric': (4, 0, 920), 'h_sylra': (5, 0, 920), 'h_morwen': (6, 0, 920), 'h_maren': (7, 0, 920), 'u_infantry': (8, 0, 920), 'u_archer': (9, 0, 919),
 'u_cavalry': (11, 183, 1234), 'u_mage': (12, 288, 1129), 'e_orc': (13, 289, 1130), 'e_skeleton': (14, 289, 1130), 'e_wolf': (15, 184, 1235), 'e_shaman': (16, 288, 1129),
 'e_gorthak': (17, 288, 1129), 'e_dragon': (18, 183, 1234), 'b_castle': (19, 289, 1130), 'b_farm': (20, 289, 1130), 'b_sawmill': (21, 289, 1130), 'b_mine': (22, 361, 1099),
 'b_barracks': (23, 323, 1137), 'b_tavern': (24, 324, 1138), 'b_warehouse': (25, 324, 1137), 'm_camp': (26, 323, 1137), 'm_stronghold': (27, 324, 1138), 'm_citadel': (28, 324, 1138)}
FR = {'b_market': 37, 'b_watch': 38, 'b_gate': 39, 'b_forge': 40, 'b_hospital': 41, 'm_ruin': 44, 'b_castle1': 45, 'b_castle3': 46, 'b_castle5': 47, 'b_castle4': 48, 'b_castle6': 49,
 'b_castle7': 50, 'b_castle8': 51, 'b_castle9': 52, 'u_infantry4': 53, 'u_archer4': 54, 'u_mage4': 55, 'u_infantry2': 57, 'u_infantry3': 58, 'u_archer2': 59, 'u_archer3': 60, 'u_cavalry2': 61, 'u_cavalry3': 62, 'u_mage2': 63, 'u_mage3': 3,
 'x_treant': 76, 'x_frost': 77, 'x_golem': 78, 'x_griffin': 79, 'x_hydra': 80, 'x_scorpion': 81, 'm_lair': 82, 'icon_src': 83}
def cut(n):
    if n in S: i, a, b = S[n]; im = cv2.imread(L[i]); im = im[:, max(0, a):b]; h = im.shape[0]
    else: im = cv2.imread(L[FR[n]])[5:790, 10:795]
    if n == 'b_mine': im = im[38:775]
    return im[6:-6, 6:-6] if n not in ('h_aldric', 'h_sylra', 'h_morwen', 'h_maren', 'u_infantry', 'u_archer') else im[2:-2, 3:-3]
if __name__ == '__main__':
    for n in sys.argv[1:] or list(S) + list(FR):
        cv2.imwrite(os.path.join(ROOT, 'raw', n + '.png'), cut(n))
        for e in ('.SR', '.PLACEHOLDER'):
            f = os.path.join(ROOT, 'raw', n + e); os.path.exists(f) and os.remove(f)
        if n in P.SPEC: P.process(n)
