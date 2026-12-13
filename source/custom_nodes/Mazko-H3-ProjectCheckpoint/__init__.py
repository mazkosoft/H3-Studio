
import json
import math
import pathlib
import re
import uuid
import datetime
import logging
import os
import torch
import safetensors.torch
from safetensors import safe_open
from comfy.nested_tensor import NestedTensor
import folder_paths

FORMAT="mazko.h3.project.v1"
MAX_BYTES=4*1024**3
SELECT="Select saved project..."
IDENTITY_FIELDS={"20":("unet_name","weight_dtype"),"21":("lora_name","strength_model"),"19":("vae_name",),"26":("vae_name",),"161":("shift_video","shift_audio","sampler_name","scheduler")}
def root():
    return (pathlib.Path(folder_paths.get_output_directory())/"latents"/"H3_Projects").resolve()
def project_path(name):
    if not isinstance(name,str) or not re.fullmatch(r"H3_[0-9]{8}_[0-9]{6}_[0-9a-f]{12}\.safetensors",name):
        raise ValueError("Select a saved H3 project file.")
    p=(root()/name).resolve()
    if p.parent!=root() or not p.is_file():raise ValueError("Project file missing.")
    if p.stat().st_size>MAX_BYTES:raise ValueError("Project exceeds 4 GiB safety limit.")
    return p
def list_projects():
    return [SELECT]+sorted((p.name for p in root().glob("H3_*.safetensors") if re.fullmatch(r"H3_[0-9]{8}_[0-9]{6}_[0-9a-f]{12}\.safetensors",p.name)),reverse=True)
def model_identity(prompt):
    result={}
    for k,fields in IDENTITY_FIELDS.items():
        n=(prompt or {}).get(k)
        if not n:raise ValueError("H3 project requires the original model/decoder/sampler nodes (IDs 19,20,21,26,161).")
        vals={f:n["inputs"][f] for f in fields}
        if any(isinstance(x,(list,dict)) for x in vals.values()):raise ValueError("Project requires explicit model names and sampling shifts.")
        result[k]={"type":n["class_type"],"settings":vals}
    return result
def encode(x,tensors,path="root"):
    if isinstance(x,NestedTensor):
        return {"t":"nested","v":[encode(v,tensors,path+".nested") for v in x.tensors]}
    if isinstance(x,torch.Tensor):
        k="t"+str(len(tensors))
        if x.layout!=torch.strided:raise ValueError("Unsupported tensor layout at "+path)
        tensors[k]=x.detach().to("cpu").contiguous().clone()
        return {"t":"tensor","v":k}
    if x is None or type(x) in (str,bool,int,float):
        if isinstance(x,float) and not math.isfinite(x):raise ValueError("Nonfinite metadata at "+path)
        return {"t":"scalar","v":x}
    if isinstance(x,(tuple,list)):
        return {"t":"tuple" if isinstance(x,tuple) else "list","v":[encode(v,tensors,path+"[]") for v in x]}
    if isinstance(x,dict):
        if not all(type(k) is str for k in x):raise ValueError("Non-string metadata key at "+path)
        return {"t":"dict","v":{k:encode(v,tensors,path+"."+k) for k,v in x.items()}}
    raise ValueError("Unsupported project data at "+path+": "+type(x).__name__)
def decode(n,tensors):
    t=n["t"];v=n["v"]
    if t=="tensor":return tensors[v]
    if t=="nested":return NestedTensor([decode(x,tensors) for x in v])
    if t=="scalar":return v
    if t=="tuple":return tuple(decode(x,tensors) for x in v)
    if t=="list":return [decode(x,tensors) for x in v]
    if t=="dict":return {k:decode(x,tensors) for k,x in v.items()}
    raise ValueError("Unknown project data type")
def validate_av(latent):
    x=latent.get("samples")
    if not isinstance(x,NestedTensor) or len(x.tensors)!=2:raise ValueError("Expected a joint H3 AV latent.")
    v,a=x.tensors
    if v.ndim!=5 or a.ndim!=4 or v.shape[0]!=1 or a.shape[0]!=1 or v.shape[1]!=24 or a.shape[1]!=32 or a.shape[2]!=2:raise ValueError("Invalid MiniMax H3 AV shape.")
    if not all(n>0 for n in (*v.shape,*a.shape)):raise ValueError("Empty H3 latent.")
    return tuple(v.shape),tuple(a.shape)
def pack(path,samples,conditioning,initial,seed,identity):
    v,a=validate_av(samples);iv,ia=validate_av(initial)
    if v!=iv or a!=ia:raise ValueError("Initial and generated AV shapes do not match.")
    if not isinstance(conditioning,(list,tuple)) or not conditioning:raise ValueError("Missing conditioning.")
    if not 0<=int(seed)<=2**64-1:raise ValueError("Invalid seed.")
    tensors={}
    tree=encode(dict(samples=samples,conditioning=conditioning,initial=initial,seed=int(seed)),tensors)
    size=sum(t.numel()*t.element_size() for t in tensors.values())
    if size>MAX_BYTES-16*1024**2:raise ValueError("Project exceeds 4 GiB limit.")
    metadata={"format":FORMAT,"tree":json.dumps(tree,ensure_ascii=True,separators=(",",":"),allow_nan=False),"identity":json.dumps(identity,sort_keys=True,separators=(",",":")),"shape":json.dumps({"video":v,"audio":a}),"seed":str(int(seed))}
    path.parent.mkdir(parents=True,exist_ok=True)
    temp=path.with_name(path.name+".tmp-"+uuid.uuid4().hex)
    try:
        safetensors.torch.save_file(tensors,str(temp),metadata=metadata)
        # No overwrite of a previous project; name includes random suffix.
        if path.exists():raise FileExistsError(path)
        os.replace(temp,path)
    finally:
        if temp.exists():temp.unlink()
    return path
def unpack(path,identity):
    with safe_open(str(path),framework="pt",device="cpu") as f:
        m=f.metadata() or {}
        if m.get("format")!=FORMAT:raise ValueError("Unsupported H3 project format.")
        if json.loads(m["identity"])!=identity:raise ValueError("Model, LoRA, VAE or sampling shift differs from saved project. Restore original settings.")
        tree=json.loads(m["tree"])
        tensors={k:f.get_tensor(k) for k in f.keys()}
    result=decode(tree,tensors)
    v,a=validate_av(result["samples"]);iv,ia=validate_av(result["initial"])
    if v!=iv or a!=ia or json.loads(m["shape"])!={"video":list(v),"audio":list(a)}:raise ValueError("Project shape mismatch.")
    if result["seed"]!=int(m["seed"]):raise ValueError("Project seed mismatch.")
    return result

class MazkoH3SaveProject:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required":{"samples":("LATENT",),"conditioning":("CONDITIONING",),"initial":("LATENT",),"seed":("INT",{"forceInput":True}),"save_project":("BOOLEAN",{"default":False})},"hidden":{"prompt":"PROMPT"}}
    RETURN_TYPES=("LATENT",)
    RETURN_NAMES=("samples",)
    FUNCTION="run"
    CATEGORY="Mazko/H3"
    def run(self,samples,conditioning,initial,seed,save_project,prompt=None):
        if not save_project:return (samples,)
        name="H3_"+datetime.datetime.now().strftime("%Y%m%d_%H%M%S")+"_"+uuid.uuid4().hex[:12]+".safetensors"
        p=pack(root()/name,samples,conditioning,initial,seed,model_identity(prompt))
        logging.info("[H3 Project] Saved %s (%s bytes)",p,p.stat().st_size)
        return {"ui":{"text":[str(p)]},"result":(samples,)}

class MazkoH3LoadProject:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required":{"project":(list_projects(),)},"hidden":{"prompt":"PROMPT"}}
    RETURN_TYPES=("LATENT","CONDITIONING","LATENT","INT")
    RETURN_NAMES=("samples","conditioning","initial","seed")
    FUNCTION="run"
    CATEGORY="Mazko/H3"
    @classmethod
    def VALIDATE_INPUTS(cls,project):
        try:project_path(project);return True
        except Exception as e:return str(e)
    @classmethod
    def IS_CHANGED(cls,project,prompt=None,**kwargs):
        try:
            p=project_path(project)
            s=p.stat()
            identity=json.dumps(model_identity(prompt),sort_keys=True,separators=(",",":"))
            return str(p)+":"+str(s.st_mtime_ns)+":"+str(s.st_size)+":"+identity
        except Exception:return float("nan")
    def run(self,project,prompt=None):
        result=unpack(project_path(project),model_identity(prompt))
        logging.info("[H3 Project] Resuming %s | seed=%s",project,result["seed"])
        return (result["samples"],result["conditioning"],result["initial"],result["seed"])

NODE_CLASS_MAPPINGS={"MazkoH3SaveProject":MazkoH3SaveProject,"MazkoH3LoadProject":MazkoH3LoadProject}
NODE_DISPLAY_NAME_MAPPINGS={"MazkoH3SaveProject":"H3 Save AV Project","MazkoH3LoadProject":"H3 Resume Saved Project"}
WEB_DIRECTORY="./web"
