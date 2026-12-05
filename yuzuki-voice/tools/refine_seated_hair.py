"""Rebuild the v0.23 screen-left hair matte from original master and v0.22 JSON.
Usage: python refine_seated_hair.py MASTER.png V22.yvmodel.json V23.yvmodel.json
Dependencies: numpy, scipy, opencv-python, Pillow.
The 90 unrelated layers and all original layer coordinates remain unchanged.
"""
import sys, io, json, base64
from pathlib import Path
import numpy as np
import cv2
from scipy.ndimage import distance_transform_edt, gaussian_filter
from PIL import Image

def decode(layer):
    return np.array(Image.open(io.BytesIO(base64.b64decode(layer["png"].split(",")[1]))).convert("RGBA"))

def rebuild(master, source, output):
    p = json.loads(Path(source).read_text(encoding="utf-8"))
    assert p["schemaVersion"] == 18 and len(p["layers"]) == 91
    assert p["width"] == 1024 and p["height"] == 1536
    visible = list(range(48))+list(range(72,80))+list(range(82,84))
    assert p["layers"][8]["id"] == "body_remainder"
    assert p["layers"][10]["id"] == "hair_back_R_visible"
    def compose():
        result=Image.new("RGBA",(1024,1536))
        for i in visible:
            l=p["layers"][i]
            result.alpha_composite(Image.fromarray(decode(l)),(l["x"],l["y"]))
        return np.array(result)
    a=compose()
    orig=np.array(Image.open(master).convert("RGB")).astype(float)
    assert orig.shape == (1536,1024,3)
    x,y,r,b=0,450,355,910
    im=orig[y:b,x:r];al=a[y:b,x:r,3];h,w=al.shape
    X,Y=np.meshgrid(np.linspace(-1,1,w),np.linspace(-1,1,h))
    f=np.stack([X**i*Y**j for i in range(6) for j in range(6-i)],axis=-1)
    far=(al==0)&(distance_transform_edt(al==0)>3);sel=far.copy()
    for i in range(7):
        co=np.linalg.lstsq(f[sel][::3],im[sel][::3],rcond=None)[0]
        bg=f@co;err=np.linalg.norm(im-bg,axis=2)
        sel=far&(err<max(5,30-i*4))
    solid=al>0;inside=distance_transform_edt(solid);outside=distance_transform_edt(~solid)
    roi=np.zeros((h,w),np.uint8)
    poly=np.array([(0,450),(340,450),(340,485),(285,555),(255,610),(210,670),(195,720),(155,780),(150,820),(112,865),(32,900),(0,900)],np.int32)-[x,y]
    cv2.fillPoly(roi,[poly.astype(np.int32)],1)
    core=solid&(inside>=2)&(err>65)
    _,idx=distance_transform_edt(~core,return_indices=True)
    fg=im[tuple(idx)];vec=fg-bg
    proj=np.sum((im-bg)*vec,axis=2)/np.maximum(1,np.sum(vec*vec,axis=2))
    alpha=np.clip(np.maximum(proj,err/82),0,1)*np.clip((err-10)/21,0,1)
    local=np.linalg.norm(im-gaussian_filter(im,(2.,2.,0)),axis=2)
    rec=(roi>0)&(~solid)&(outside<=36)&((err>=42)|((err>=17)&(local>=8)))
    _,lab=cv2.connectedComponents(rec.astype(np.uint8),connectivity=8)
    near=cv2.dilate(solid.astype(np.uint8),np.ones((3,3),np.uint8))>0
    ids=np.unique(lab[rec&near]);rec &= np.isin(lab,ids[ids!=0])
    edge=(roi>0)&solid&(inside<=3.2)
    newalpha=al.astype(float)/255
    newalpha[edge]=np.minimum(newalpha[edge],np.clip((err[edge]-10)/34,0,1))
    newalpha[rec]=alpha[rec]
    filled=(roi>0)&(edge|rec);soft=gaussian_filter(newalpha,.55)
    newalpha[filled]=.70*newalpha[filled]+.30*soft[filled]
    closed=cv2.morphologyEx(newalpha.astype(np.float32),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
    bridge=(roi>0)&(err>21)&(closed-newalpha>.12)&(closed>.45)&(outside<=5)
    newalpha[bridge]=np.maximum(newalpha[bridge],closed[bridge]*.94)
    newalpha[(newalpha<.035)&(edge|rec)]=0
    change=(edge|rec|bridge)&(np.abs(newalpha-al/255)>.015)
    fg_est=np.clip((im-(1-newalpha[:,:,None])*bg)/np.maximum(newalpha[:,:,None],.10),0,255)
    mix=np.clip((1-newalpha)*1.3,0,1)[:,:,None];rgb=im*(1-mix)+fg_est*mix
    q=a[y:b,x:r].copy()
    q[change,:3]=np.rint(rgb[change]).astype(np.uint8)
    q[change,3]=np.rint(newalpha[change]*255).astype(np.uint8)
    q[q[:,:,3]==0]=0
    owner=np.full(a.shape[:2],-1,np.int16);layers={}
    for i in visible:
        l=p["layers"][i];v=decode(l);layers[i]=v
        sl=np.s_[l["y"]:l["y"]+l["h"],l["x"]:l["x"]+l["w"]]
        owned=v[:,:,3]>0
        assert np.all(owner[sl][owned]==-1)
        owner[sl][owned]=i
    allowed=[8,10];ow=owner[y:b,x:r]
    change &= (np.isin(ow,allowed)|(ow<0))
    q[~change]=a[y:b,x:r][~change]
    final=a.copy();final[y:b,x:r]=q;delta=np.any(a!=final,axis=2)
    owner[(owner<0)&delta&(final[:,:,3]>0)]=10
    changed={}
    for i in allowed:
        l=p["layers"][i]
        sl=np.s_[l["y"]:l["y"]+l["h"],l["x"]:l["x"]+l["w"]]
        mask=delta[sl]&(owner[sl]==i)
        if not mask.any():continue
        v=layers[i];v[mask]=final[sl][mask]
        buf=io.BytesIO();Image.fromarray(v).save(buf,format="PNG",optimize=True)
        l["png"]="data:image/png;base64,"+base64.b64encode(buf.getvalue()).decode()
        changed[l["id"]]=int(mask.sum())
    p["schemaVersion"]=19
    n=compose()
    assert np.array_equal(n,final) and int(delta.sum())==sum(changed.values())
    assert set(changed)<= {"hair_back_R_visible"}, "Unexpected non-hair change"
    Path(output).write_text(json.dumps(p,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print(changed,"restored:",int(((a[:,:,3]==0)&(n[:,:,3]>0)).sum()),"removed:",int(((a[:,:,3]>0)&(n[:,:,3]==0)).sum()))

if __name__=="__main__":
    if len(sys.argv)!=4:raise SystemExit(__doc__)
    rebuild(*sys.argv[1:])
