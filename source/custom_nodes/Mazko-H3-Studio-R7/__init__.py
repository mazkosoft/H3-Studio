
import logging
import math

def suggest_chunk(shape, conditioning, manual, budget, cap):
    b,c,t,h,w=map(int,shape)
    if b!=1 or c!=24 or h%2 or w%2:
        raise ValueError("Expected single MiniMax H3 video latent with even spatial dimensions")
    rows=h*w//4
    if rows<=0:raise ValueError("Invalid latent dimensions")
    # Calibrated target-video token budget, not a VRAM guarantee.
    # Additional visual reference rows above a one-image baseline reduce the allowance.
    extra=0
    for _,meta in conditioning:
        count=0
        for ref in meta.get("minimax_refs") or []:
            lt=ref.get("latent")
            if ref.get("kind") in ("image","video","video_audio") and lt is not None:
                sh=lt.shape
                if len(sh)>=4:
                    count+=int(sh[-2])*int(sh[-1])//4*(int(sh[-3]) if len(sh)==5 else 1)
        for kf in meta.get("minimax_keyframes") or []:
            lt=kf.get("latent")
            if lt is not None:count+=int(lt.shape[-2])*int(lt.shape[-1])//4
        extra=max(extra,count)
    allowance=max(rows*5,int(budget)-max(0,extra-192))
    overlap=int(manual["temporal_overlap"])
    if overlap<0 or overlap%17:raise ValueError("Overlap must be a nonnegative multiple of 17")
    minimum=overlap+17
    # Every 17 frames corresponds to five video latent time tokens.
    max_groups=min(int(cap)//17,allowance//(5*rows))
    chunk=max(minimum,max_groups*17)
    frames=sum((1,4,4,4,4)[i%5] for i in range(t))
    actual_max=min(t,chunk//17*5)*rows
    return dict(chunk_length=chunk,temporal_overlap=overlap,anchor_strength=manual["anchor_strength"]),dict(frames=frames,video_rows_per_token=rows,ref_rows=extra,allowance=allowance,target_video_tokens=actual_max,budget_exceeded=actual_max>allowance or chunk>int(cap))

class MazkoH3AdaptiveTemporal:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required":{"latent":("LATENT",),"conditioning":("CONDITIONING",),"strategy":(["Manual","Adaptive"],),"token_budget":("INT",{"default":19200,"min":4096,"max":100000,"step":256}),"max_chunk":("INT",{"default":85,"min":34,"max":153,"step":17})},"optional":{"manual":("H3_TEMPORAL_PARAM",)}}
    RETURN_TYPES=("H3_TEMPORAL_PARAM",)
    RETURN_NAMES=("temporal_split_param",)
    FUNCTION="run"
    CATEGORY="Mazko/H3"
    def run(self,latent,conditioning,strategy,token_budget,max_chunk,manual=None):
        if manual is None or strategy=="Manual":return (manual,)
        samples=latent["samples"]
        tensors=getattr(samples,"tensors",None)
        if tensors is None or len(tensors)!=2:raise ValueError("Expected H3 AV latent")
        param,info=suggest_chunk(tensors[0].shape,conditioning,manual,token_budget,max_chunk)
        logging.info("[H3 R7 Adaptive] chunk=%s frames=%s target_video_tokens=%s reference_rows=%s budget=%s",param["chunk_length"],info["frames"],info["target_video_tokens"],info["ref_rows"],info["allowance"])
        if info["budget_exceeded"]:logging.warning("[H3 R7 Adaptive] Minimum chunk exceeds token target; consider reducing overlap or manual spatial tiling. Not a VRAM safety guarantee.")
        return (param,)

def sage_keys(model):
    return [k for k,v in model.object_patches.items() if k.startswith("diffusion_model.blocks.") and k.endswith(".attn.forward") and getattr(v,"__name__","")=="minimax_sageattn_forward"]

class MazkoH3SecondAttention:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required":{"model":("MODEL",),"attention":(["Follow first","PyTorch","SageAttention"],)}}
    RETURN_TYPES=("MODEL",)
    RETURN_NAMES=("model",)
    FUNCTION="run"
    CATEGORY="Mazko/H3"
    def run(self,model,attention):
        keys=sage_keys(model)
        if attention=="Follow first" or (attention=="PyTorch" and not keys) or (attention=="SageAttention" and keys):return (model,)
        if attention=="PyTorch":
            m=model.clone()
            for key in keys:m.object_patches.pop(key)
            logging.info("[H3 R7 Attention] second pass stock; removed %s Sage object patches from clone only",len(keys))
            return (m,)
        if attention=="SageAttention":
            import nodes
            node=nodes.NODE_CLASS_MAPPINGS["MiniMaxH3MemoryEfficientSageAttentionPatch"]
            result=node.execute(model)
            m=result.result[0] if hasattr(result,"result") else result[0]
            if not sage_keys(m):raise RuntimeError("SageAttention patch was not applied")
            logging.info("[H3 R7 Attention] second pass SageAttention")
            return (m,)
        raise ValueError("Unknown attention mode")
NODE_CLASS_MAPPINGS={"MazkoH3AdaptiveTemporal":MazkoH3AdaptiveTemporal,"MazkoH3SecondAttention":MazkoH3SecondAttention}
NODE_DISPLAY_NAME_MAPPINGS={"MazkoH3AdaptiveTemporal":"H3 Adaptive Temporal Split","MazkoH3SecondAttention":"H3 Second Pass Attention"}
