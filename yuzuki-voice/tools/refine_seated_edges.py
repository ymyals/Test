"""v0.24: original-image-guided localized matte refinement; preserves 91 layer layout.
Usage: python refine_seated_edges.py MASTER.png V23.json V24.json
Dependencies: numpy, scipy, Pillow. No generative redraw.
"""
import sys, json, io, base64
from pathlib import Path
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, label
from PIL import Image

def decode(l):
    return np.array(Image.open(io.BytesIO(base64.b64decode(l['png'].split(',')[1]))).convert('RGBA'))

def rebuild(master, source, output):
    p=json.loads(Path(source).read_text(encoding='utf-8'))
    assert p['schemaVersion']==19 and len(p['layers'])==91 and (p['width'],p['height'])==(1024,1536)
    visible=list(range(48))+list(range(72,80))+list(range(82,84))
    def compose():
        canvas=Image.new('RGBA',(1024,1536))
        for i in visible:
            l=p['layers'][i];canvas.alpha_composite(Image.fromarray(decode(l)),(l['x'],l['y']))
        return np.array(canvas)
    a=compose(); orig=np.array(Image.open(master).convert('RGB'),dtype=np.float32)
    assert orig.shape==a.shape[:2]+(3,)
    owner=np.full(a.shape[:2],-1,np.int16); layers={}
    for i in visible:
        l=p['layers'][i];v=decode(l);layers[i]=v
        sl=np.s_[l['y']:l['y']+l['h'],l['x']:l['x']+l['w']];mask=v[:,:,3]>0
        assert np.all(owner[sl][mask]==-1);owner[sl][mask]=i
    # screen-right hair/tail, ears, hair ornaments, cloth, legs and foot ornaments
    groups=[('right_hair_tail',[3,9],(650,350,1024,925),True),('ears',[0,1,2],(300,0,685,200),True),('ribbons',[17,18,34],(235,165,780,465),False),('clothing',[4,5,8,13,14,24,25,27,28],(20,460,1010,1490),False),('legs',[6,7],(370,950,665,1536),False)]
    solid=a[:,:,3]>0; di=distance_transform_edt(solid);do=distance_transform_edt(~solid)
    # Local background estimate from nearby transparent pixels. Exclude uncertain near-edge pixels.
    bgmask=(~solid)&(do>=4)
    weight=gaussian_filter(bgmask.astype(np.float32),5)
    bg=np.stack([gaussian_filter(orig[:,:,c]*bgmask,5)/np.maximum(weight,1e-6) for c in range(3)],axis=2)
    core=solid&(di>=3)&(a[:,:,3]>=250)
    _,idx=distance_transform_edt(~core,return_indices=True);fg=orig[tuple(idx)]
    vec=fg-bg;den=np.sum(vec*vec,axis=2);proj=np.sum((orig-bg)*vec,axis=2)/np.maximum(den,1)
    residual=np.linalg.norm(orig-bg-proj[:,:,None]*vec,axis=2)
    err=np.linalg.norm(orig-bg,axis=2);alpha=np.clip(proj,0,1)
    conf=(weight>.055)&(den>45**2)&(residual<22)
    final=a.copy();newowner=owner.copy(); stats={}
    for name,ids,(x0,y0,x1,y1),restore in groups:
        roi=np.zeros(solid.shape,bool);roi[y0:y1,x0:x1]=True
        # Restrict to exposed outer boundary and listed owners, never internal cutout seams.
        edge=roi&np.isin(owner,ids)&(di<=2.25)&conf
        old=a[:,:,3].astype(np.float32)/255
        # Preserve strongly colored pixels; reduce alpha by at most 35% on an existing edge.
        target=np.maximum(old*.65,np.minimum(old,alpha))
        target=np.where((err>95)&(alpha>.85),old,target)
        # Only recover connected, confidently foreground-colored pixels close to the old contour.
        rec=np.zeros_like(solid)
        if restore:
            nearest=owner[tuple(distance_transform_edt(~solid,return_distances=False,return_indices=True))]
            rec=roi&(~solid)&np.isin(nearest,ids)&(do<=10)&conf&(alpha>.32)&(err>37)
            for i in ids:
                l=p['layers'][i];bounds=np.zeros_like(solid);bounds[l['y']:l['y']+l['h'],l['x']:l['x']+l['w']]=True
                rec &= ~((nearest==i)&~bounds)
            lab,n=label(rec,np.ones((3,3)));touch=np.unique(lab[rec&(do<=1.5)]);rec &= np.isin(lab,touch[touch>0]);target[rec]=alpha[rec]*.92
            newowner[rec]=nearest[rec]
        # Decontaminate from original composite C = alpha*F + (1-alpha)*B; bounded blend.
        change=(edge&((old-target)>.025))|rec
        # Also correct existing partial-alpha boundary pixels, without additional erosion.
        partial=edge&(old<.98)&(old>.10)&(alpha>.12)&(np.abs(alpha-old)<.30)
        change |= partial
        est=np.clip((orig-(1-target[:,:,None])*bg)/np.maximum(target[:,:,None],.12),0,255)
        mix=np.clip((1-target)*1.1,0,.72)
        rgb=orig*(1-mix[:,:,None])+est*mix[:,:,None]
        final[change,:3]=np.rint(rgb[change]).astype(np.uint8)
        final[change,3]=np.rint(target[change]*255).astype(np.uint8)
        stats[name]=int(np.count_nonzero(change))
    delta=np.any(a!=final,axis=2);changed={}
    for i in visible:
        l=p['layers'][i];sl=np.s_[l['y']:l['y']+l['h'],l['x']:l['x']+l['w']];mask=delta[sl]&(newowner[sl]==i)
        if not mask.any():continue
        v=layers[i];v[mask]=final[sl][mask];buf=io.BytesIO();Image.fromarray(v).save(buf,format='PNG',optimize=True);l['png']='data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode();changed[l['id']]=int(mask.sum())
    p['schemaVersion']=20;n=compose();assert np.array_equal(n,final);assert int(delta.sum())==sum(changed.values())
    Path(output).write_text(json.dumps(p,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print('groups',stats,'layers',changed,'changed',int(delta.sum()),'restored',int(((a[:,:,3]==0)&(n[:,:,3]>0)).sum()),'rgb',int(np.any(a[:,:,:3]!=n[:,:,:3],axis=2).sum()))
    return a,n
if __name__=='__main__':
    if len(sys.argv)!=4:raise SystemExit(__doc__)
    rebuild(*sys.argv[1:])
