import math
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

import pathlib, subprocess, json, functools, asyncio, types
from PIL import Image, ImageOps
import os, shutil

def find_ffprobe():
    path=os.environ.get("H3_FFPROBE") or shutil.which("ffprobe")
    if not path: raise RuntimeError("FFprobe not found. Install FFmpeg and add it to PATH, or set H3_FFPROBE.")
    return path
RATIOS=["Auto (reference)","1:1","4:3","3:4","3:2","2:3","16:9","9:16","21:9","9:21","2:1","1:2","Custom ratio","Custom size"]
QUALITY={"Draft 0.2 MP":.2,"Standard 0.3 MP":.3,"High 0.5 MP":.5}
@functools.lru_cache(maxsize=128)
def inspect_media(path,mtime,size,kind):
    if kind=="image":
        with Image.open(path) as im:
            width,height=ImageOps.exif_transpose(im).size
        return {"width":width,"height":height}
    raw=subprocess.check_output([find_ffprobe(),"-v","error","-show_streams","-show_format","-of","json",path],timeout=10,creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
    j=json.loads(raw);v=next((x for x in j["streams"] if x["codec_type"]=="video"),{});a=next((x for x in j["streams"] if x["codec_type"]=="audio"),{})
    dur=float(v.get("duration") or a.get("duration") or j.get("format",{}).get("duration") or 0)
    return {"width":int(v.get("width") or 0),"height":int(v.get("height") or 0),"duration":dur,"audio":bool(a),"channels":int(a.get("channels") or 0)}
def bounded(v,lo,hi):
    v=float(v)
    if not math.isfinite(v) or not lo<=v<=hi:raise ValueError("Invalid numeric setting")
    return v
def calculate(data,root):
    settings=data["settings"];mode=settings["mode"];ratio=settings["ratio"]
    if ratio not in RATIOS or mode not in ["Multi-reference","First / last frame","Text only","Hybrid (experimental)"]:raise ValueError("Unknown mode")
    seconds=bounded(settings["seconds"],.2,15);n=max(5,round(seconds*24));frames=n+(5-n%17)%17
    errs=[];warn=[];media={};ref=[]
    items=data.get("media",[])
    if len(items)>17:raise ValueError("Too many media slots")
    for x in items:
        key=str(x["id"]);kind=x["kind"];name=x.get("name","")
        try:
            if kind not in ("image","video","audio"):raise ValueError("Invalid media type")
            p=(root/name).resolve()
            if not p.is_relative_to(root) or not p.is_file():raise ValueError("Missing input file")
            stat=p.stat();m=dict(inspect_media(str(p),stat.st_mtime_ns,stat.st_size,kind));media[key]=m
            if kind=="video":
                if not m["width"] or not m["height"]:raise ValueError("No video stream")
                cw=int(x.get("custom_width",0));ch=int(x.get("custom_height",0));ww,hh=m["width"],m["height"]
                if cw and ch:ww,hh=cw,ch
                elif cw:ww,hh=cw,round(hh*cw/ww)
                elif ch:ww,hh=round(ww*ch/hh),ch
                m["loaded_width"],m["loaded_height"]=ww,hh
                rate=float(x.get("force_rate",24));skip=int(x.get("skip_first_frames",0));nth=max(1,int(x.get("select_every_nth",1)));cap=int(x.get("frame_load_cap",0))
                if rate!=24 or nth!=1:warn.append({"id":key,"code":"video_rate","detail":"H3 assumes 24 fps; loader rate or stride changes timing."})
                available=max(0,math.floor((m["duration"]*rate-skip)/nth)) if rate>0 else None
                usable=min(frames,cap or frames,available if available is not None else frames)
                m["estimated_reference_frames"]=max(0,usable-(usable-5)%17) if usable>=5 else 0
                if available is not None and usable<5:errs.append({"id":key,"code":"short_video","detail":"Reference requires at least 5 frames."})
                if x.get("use_audio") and not m["audio"]:errs.append({"id":key,"code":"no_audio","detail":"Video has no audio stream. Disable video soundtrack or replace."})
                if x.get("use_audio") and m["channels"]>2:errs.append({"id":key,"code":"channels","detail":"VHS audio extraction supports mono/stereo."})
                if cap==0 and m["duration"]>frames/24+1:warn.append({"id":key,"code":"long_video","detail":"Loader reads the full video; H3 truncates video frames, soundtrack may remain long."})
                ref.append(types.SimpleNamespace(shape=(1,hh,ww,3)))
            elif kind=="image":ref.append(types.SimpleNamespace(shape=(1,m["height"],m["width"],3)))
            elif not m["audio"]:errs.append({"id":key,"code":"no_audio","detail":"No audio stream"})
        except Exception as e:errs.append({"id":key,"code":"media","detail":str(e)[:160]})
    if ratio=="Auto (reference)" and any(x["code"]=="media" for x in errs):
        width=height=None
    else:
        mp=QUALITY.get(settings["quality"],bounded(settings["custom_mp"],.1,4))
        width,height,source=dimensions(ratio,mp,int(bounded(settings["custom_width"],1,16384)),int(bounded(settings["custom_height"],1,16384)),ref)
    final=None
    if width is not None:
        factor=bounded(data.get("scale",2),1,4) if data.get("second") and data.get("upscale") else 1
        align=int(bounded(data.get("align",32),1,512))
        fw=max(16,16*round((align*round(width*factor/align))/16)) if factor!=1 else width
        fh=max(16,16*round((align*round(height*factor/align))/16)) if factor!=1 else height
        final=[fw,fh]
    return {"width":width,"height":height,"final":final,"frames":frames,"seconds":frames/24,"media":media,"errors":errs,"warnings":warn}
NODE_CLASS_MAPPINGS={}
try:
    import folder_paths
    from aiohttp import web
    from server import PromptServer
    @PromptServer.instance.routes.post("/mazko/h3/r4/inspect")
    async def inspect_route(request):
        try:
            data=await request.json()
            root=pathlib.Path(folder_paths.get_input_directory()).resolve()
            result=await asyncio.to_thread(calculate,data,root)
            return web.json_response(result)
        except Exception as e:return web.json_response({"error":str(e)[:200]},status=400)
except ImportError:
    pass
