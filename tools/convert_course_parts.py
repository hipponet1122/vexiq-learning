#!/usr/bin/env python3
"""把官方 VEX IQ STEP 零件轉成「組裝學院」用的 .glb（真實比例、固定方向）。
輸入：local/cad/ 內自己下載的官方 CAD zip（個人／教育用途，不進版控）。
輸出：web/models/course/*.glb，單位＝1 個孔距（0.5 吋），中心在原點。
方向約定：梁／板件 長邊→X、厚度→Y、寬→Z；輪子／齒輪 軸→Z；銷 長軸→Y。
用法：uv run --python 3.12 --with cascadio --with trimesh --with numpy python tools/convert_course_parts.py"""
import tempfile, zipfile
from pathlib import Path
import numpy as np, cascadio, trimesh

ROOT = Path(__file__).resolve().parent.parent
CAD = ROOT / "local" / "cad"
OUT = ROOT / "web" / "models" / "course"; OUT.mkdir(parents=True, exist_ok=True)
PARTS = CAD / "VEX-IQ-All-Parts-2024-11-08.zip"; CTRL = CAD / "VEX-IQ-All-Control-STEP.zip"
C = "VEX-IQ-All-Control-STEP/"
T = []  # (id, zip, member, kind, tol)
for n, code in {3: "002", 4: "003", 5: "004", 6: "005", 7: "006", 8: "007", 9: "008", 10: "009", 13: "012", 16: "014"}.items():
    T.append((f"beam{n}", PARTS, f"1x{n} Beam (228-2500-{code}).step", "flat", 0.3))
T += [
    ("pin", PARTS, "2x2 Connector Pin (228-2500-062).step", "pin", 0.2),
    ("gear12", PARTS, "12 Tooth Gear (228-2500-213).step", "disc", 0.25),
    ("gear36", PARTS, "36 Tooth Gear (228-2500-214).step", "disc", 0.3),
    ("tire", PARTS, "2x Wide, 3.5x Pitch Diameter Balloon Tire (Chevron Offroad Tread) (228-2500-1952).step", "disc", 0.5),
    ("rover", PARTS, "2x Wide, 2x Pitch Diameter Rover Wheel (228-2500-1926).step", "disc", 0.4),
    ("band", PARTS, "Silicone Rubber Band #32 (228-2500-468).step", "disc", 0.25),
    ("motor", CTRL, C + "228 2560 VEX IQ Smart Motor/228-2560.STEP", "flat", 0.4),
    ("brain", CTRL, C + "228-2540 VEX IQ Robot Brain/228-2540.STEP", "flat", 0.5),
    ("battery", CTRL, C + "228-2604 VEX IQ Robot Battery/228-2604.STEP", "flat", 0.4),
    ("bumper", CTRL, C + "228-2677 VEX IQ Bumper Switch/228-2677.STEP", "flat", 0.35),
]

T.sort(key=lambda t: t[0] != 'beam6')  # beam6 先轉，用來校正比例

def perm(extents, kind):
    order = np.argsort(extents)[::-1]          # 長 → 短
    L, M, S = order
    axes = {"flat": (L, S, M), "disc": (L, M, S), "pin": (M, L, S)}[kind]   # 依序成為 X, Y, Z 的來源
    P = np.zeros((4, 4)); P[3, 3] = 1
    for row, src in enumerate(axes): P[row, src] = 1
    if np.linalg.det(P[:3, :3]) < 0: P[2, :3] *= -1
    return P

def main():
    scale = None
    with tempfile.TemporaryDirectory() as tmp:
        zs = {}
        for pid, zp, member, kind, tol in T:
            zf = zs.setdefault(zp, zipfile.ZipFile(zp))
            if member not in zf.namelist(): print("[SKIP]", pid); continue
            step = Path(tmp) / f"{pid}.step"; raw = Path(tmp) / f"{pid}.glb"
            step.write_bytes(zf.read(member))
            cascadio.step_to_glb(str(step), str(raw), tol_linear=tol, tol_angular=0.5)
            sc = trimesh.load(str(raw), force="scene")
            ext = sc.bounds[1] - sc.bounds[0]
            if pid == "beam6" and scale is None: scale = 6.0 / ext.max()   # 6 孔梁長 6 個孔距
            sc.apply_transform(perm(ext, kind))
            b = sc.bounds; ctr = (b[0] + b[1]) / 2
            sc.apply_translation(-ctr)
            if scale is None: raise SystemExit("beam6 must come first")
            sc.apply_scale(scale)
            out = OUT / f"{pid}.glb"; sc.export(str(out))
            e2 = sc.bounds[1] - sc.bounds[0]
            print(f"[OK] {pid:8s} {out.stat().st_size/1024:7.1f} KB  size(pitch) x={e2[0]:.2f} y={e2[1]:.2f} z={e2[2]:.2f}")
if __name__ == "__main__": main()
