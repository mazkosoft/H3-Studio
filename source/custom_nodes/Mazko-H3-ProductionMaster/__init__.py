import math
RATIOS=["Auto (reference)","1:1","4:3","3:4","3:2","2:3","16:9","9:16","21:9","9:21","2:1","1:2","Custom ratio","Custom size"]
PRESETS=RATIOS[1:12]
def dimensions(mode,mp,custom_w,custom_h,refs=()):
    actual=next(((int(x.shape[2]),int(x.shape[1])) for x in refs if x is not None and len(x.shape)==4 and x.shape[1]>0 and x.shape[2]>0),None)
    if mode=="Custom size":
        w=max(32,min(16384,32*round(custom_w/32)))
        h=max(32,min(16384,32*round(custom_h/32)))
        return w,h,"custom size"
    if mode=="Auto (reference)":
        a,c=actual or (4,3); source="reference" if actual else "fallback 4:3"
    elif mode=="Custom ratio":
        a,c=custom_w,custom_h;source="custom ratio"
    else:
        a,c=map(int,mode.split(":"));source=mode
    r=a/c; area=mp*1000000
    tw,th=math.sqrt(area*r),math.sqrt(area/r)
    if not (32<=tw<=16384 and 32<=th<=16384):
        raise ValueError("Ratio and pixel budget produce dimensions outside H3 limits; adjust ratio/MP")
    # Use the closest aspect ratio within a reasonable pixel budget.
    # Tie-break toward requested area; avoid arbitrarily large exact-ratio sizes.
    candidates=[]
    for wi in range(max(1,int(tw/32)-4),min(512,int(tw/32)+5)+1):
        for hi in range(max(1,int(th/32)-4),min(512,int(th/32)+5)+1):
            w,h=32*wi,32*hi
            areaerr=abs(w*h/area-1);ratioerr=abs(math.log((w/h)/r))
            candidates.append((areaerr>0.15, ratioerr+0.035*areaerr if areaerr<=0.15 else areaerr+ratioerr,w,h))
    _,_,w,h=min(candidates)
    return w,h,source

MODES=["Multi-reference","First / last frame","Text only","Hybrid (experimental)"]
QUALITY=["Draft 0.2 MP","Standard 0.3 MP","High 0.5 MP","Custom MP"]
MEDIA_KEYS=[f"image_{n}" for n in range(1,10)]+[f"video_{n}" for n in range(1,4)]+[f"video_audio_{n}" for n in range(1,4)]+[f"audio_{n}" for n in range(1,4)]
KEYS=["first_frame","last_frame"]
class MazkoH3MasterSettings:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required":{
            "mode":(MODES,{"default":MODES[0]}),
            "ratio":(RATIOS,{"default":"Auto (reference)"}),
            "quality":(QUALITY,{"default":QUALITY[1]}),
            "custom_mp":("FLOAT",{"default":0.3,"min":0.1,"max":4.0,"step":0.05}),
            "custom_width":("INT",{"default":16,"min":1,"max":16384}),
            "custom_height":("INT",{"default":9,"min":1,"max":16384}),
            "seconds":("FLOAT",{"default":5,"min":0.2,"max":15,"step":0.1}),
            "reference_detail":(["match","max"],{"default":"match"}),
            "reference_video_audio":("BOOLEAN",{"default":True})}}
    RETURN_TYPES=("H3_MASTER_SETTINGS",)
    RETURN_NAMES=("settings",)
    FUNCTION="settings"
    CATEGORY="Mazko/H3"
    def settings(self,**kw):
        return (kw,)
def selected_keys(cfg):
    mode=cfg["mode"]
    result=[]
    if mode in (MODES[0],MODES[3]):
        result+=MEDIA_KEYS if cfg["reference_video_audio"] else [k for k in MEDIA_KEYS if not k.startswith("video_audio_")]
    if mode in (MODES[1],MODES[3]):result+=KEYS
    return result
class MazkoH3ConditionHub:
    @classmethod
    def INPUT_TYPES(cls):
        opt={k:("AUDIO" if k.startswith(("audio_","video_audio_")) else "IMAGE",{"lazy":True}) for k in MEDIA_KEYS+KEYS}
        return {"required":{"settings":("H3_MASTER_SETTINGS",),"clip":("CLIP",),"vae":("VAE",),"audio_vae":("VAE",),"prompt":("STRING",{"multiline":True,"forceInput":True})},"optional":opt}
    RETURN_TYPES=("CONDITIONING","LATENT")
    RETURN_NAMES=("positive","AV latent")
    FUNCTION="generate"
    CATEGORY="Mazko/H3"
    def check_lazy_status(self,settings,clip,vae,audio_vae,prompt,**kw):
        # Comfy passes connected, unresolved lazy inputs as None. Unconnected inputs are absent.
        return [k for k in selected_keys(settings) if k in kw and kw[k] is None]
    def generate(self,settings,clip,vae,audio_vae,prompt,**kw):
        from comfy_extras import nodes_minimax_h3 as core
        import node_helpers
        mode=settings["mode"]
        enabled={k:v for k,v in kw.items() if k in selected_keys(settings) and v is not None}
        first,last=enabled.get("first_frame"),enabled.get("last_frame")
        if mode in (MODES[1],MODES[3]) and first is None and last is None:
            raise ValueError("First/last or Hybrid mode requires at least one enabled keyframe.")
        imgs={f"ref_image_{n-1}":enabled[f"image_{n}"] for n in range(1,10) if f"image_{n}" in enabled}
        vids={f"ref_video_{n-1}":enabled[f"video_{n}"] for n in range(1,4) if f"video_{n}" in enabled}
        vauds={f"ref_video_audio_{n-1}":enabled[f"video_audio_{n}"] for n in range(1,4) if f"video_{n}" in enabled and f"video_audio_{n}" in enabled}
        auds={f"ref_audio_{n-1}":enabled[f"audio_{n}"] for n in range(1,4) if f"audio_{n}" in enabled}
        anchors=[first,last] if mode in (MODES[1],MODES[3]) else []
        refs=anchors+list(imgs.values())+list(vids.values())
        mp={QUALITY[0]:.2,QUALITY[1]:.3,QUALITY[2]:.5}.get(settings["quality"],settings["custom_mp"])
        width,height,source=dimensions(settings["ratio"],mp,settings["custom_width"],settings["custom_height"],refs)
        n=max(5,round(settings["seconds"]*24));length=n+(5-n%17)%17
        print(f"[H3 Master] {mode} | {width}x{height} | {length} frames | {source}",flush=True)
        picture_map=[k for k in KEYS if k in enabled]+[f"image_{n}" for n in range(1,10) if f"image_{n}" in enabled]
        print("[H3 Master] pictures:",", ".join(f"<Picture {n}>={k}" for n,k in enumerate(picture_map,1)) or "none",flush=True)
        if mode==MODES[1]:
            return core.MiniMaxH3ImageToVideo.execute(clip,vae,prompt,width,height,length,first_frame=first,last_frame=last).result
        if mode==MODES[3]:
            # Match installed PK_MiniMaxH3Combined keyframe tokenizer + metadata approach,
            # but keep native R2V's full ordered 9-image / 3-video / 3-audio encoding.
            keyframes=[];pictures=[]
            for im,idx,crop in ((first,0,"disabled"),(last,length-1,"center")):
                if im is not None:
                    img=core._resize(im[:1],width,height,crop)
                    pictures.append(img)
                    keyframes.append({"resolved_frame_index":idx,"latent":vae.encode(img)})
            class KeyframeClip:
                def tokenize(self,prompt,**args):
                    items=args.pop("minimax_ref_items",None)
                    if items:
                        return clip.tokenize(prompt,minimax_ref_items=[{"type":"image","data":x} for x in pictures]+items,**args)
                    return clip.tokenize(prompt,images=pictures,**args)
                def encode_from_tokens_scheduled(self,*args,**kwargs):
                    return clip.encode_from_tokens_scheduled(*args,**kwargs)
            cond,latent=core.MiniMaxH3ReferenceToVideo.execute(KeyframeClip(),vae,audio_vae,prompt,width,height,length,settings["reference_detail"],imgs,vids,vauds,auds).result
            cond=node_helpers.conditioning_set_values(cond,{"minimax_keyframes":keyframes,"minimax_frame_count":length})
            return cond,latent
        return core.MiniMaxH3ReferenceToVideo.execute(clip,vae,audio_vae,prompt,width,height,length,settings["reference_detail"],imgs,vids,vauds,auds).result
NODE_CLASS_MAPPINGS={"MazkoH3MasterSettings":MazkoH3MasterSettings,"MazkoH3ConditionHub":MazkoH3ConditionHub}
NODE_DISPLAY_NAME_MAPPINGS={"MazkoH3MasterSettings":"H3 Master | Mode & Size","MazkoH3ConditionHub":"H3 Master | Condition Hub"}
