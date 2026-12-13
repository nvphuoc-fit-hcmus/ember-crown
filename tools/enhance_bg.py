"""ART (tạm thời): làm giàu chi tiết ảnh nền phóng to từ thumbnail — thêm texture nét cọ + làm nét mềm."""
import cv2, numpy as np, os, sys
ROOT=os.path.join(os.path.dirname(__file__),'..')
def enhance(name, W):
    src=os.path.join(ROOT,'raw','thumbs',name+'.jpg'); im=cv2.imread(src)
    h=round(im.shape[0]*W/im.shape[1])
    # phóng to theo bậc để mép mượt
    up=im
    while up.shape[1]*2<=W: up=cv2.resize(up,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC); up=cv2.bilateralFilter(up,5,25,3)
    up=cv2.resize(up,(W,h),interpolation=cv2.INTER_CUBIC)
    up=cv2.edgePreservingFilter(up,flags=1,sigma_s=30,sigma_r=0.25)
    # texture nét cọ: nhiễu nhiều tầng, kéo theo hướng chéo
    rng=np.random.default_rng(3); tex=np.zeros((h,W),np.float32)
    for s,a in [(1,0.5),(2,0.35),(4,0.25)]:
        n=rng.standard_normal((h//s+1,W//s+1)).astype(np.float32)
        n=cv2.resize(n,(W,h),interpolation=cv2.INTER_LINEAR)
        k=np.zeros((9,9),np.float32); np.fill_diagonal(k,1); k/=9
        tex+=cv2.filter2D(n,-1,k)*a
    tex=tex/ (np.abs(tex).max()+1e-6)
    lum=cv2.cvtColor(up,cv2.COLOR_BGR2GRAY).astype(np.float32)/255
    amp=14*(0.4+0.6*lum)  # nhiều texture ở vùng sáng
    out=up.astype(np.float32)+tex[...,None]*amp[...,None]
    bl=cv2.GaussianBlur(out,(0,0),1.6); out=cv2.addWeighted(out,1.35,bl,-0.35,0)
    out=np.clip(out,0,255).astype(np.uint8)
    cv2.imwrite(os.path.join(ROOT,'raw',name+'.png'),out)
    print(name,out.shape)
for n,w in [('bg_city',1600),('bg_world',1800),('bg_battle',1600),('bg_title',1600)]:
    if os.path.exists(os.path.join(ROOT,'raw',n+'.PLACEHOLDER')): enhance(n,w)
