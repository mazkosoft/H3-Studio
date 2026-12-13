from .sampling import setup_dual_clock_sampling

class MazkoH3SlopeAwareDualClock00044:
    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {
            "model": ("MODEL",),
            "av_latent": ("LATENT",),
            "steps": ("INT", {"default": 4, "min": 1, "max": 1000}),
            "shift_video": ("FLOAT", {"default": 12.0, "min": 0.01, "max": 100.0, "step": 0.01}),
            "shift_audio": ("FLOAT", {"default": 3.0, "min": 0.01, "max": 100.0, "step": 0.01}),
            "sampler_name": (["dual_clock_euler"],),
            "scheduler": (["native_flow"],),
        }}
    RETURN_TYPES = ("MODEL", "SAMPLER", "SIGMAS")
    RETURN_NAMES = ("model", "sampler", "sigmas")
    FUNCTION = "setup"
    CATEGORY = "Mazko/H3 Audio Recovery"
    def setup(self, model, av_latent, steps, shift_video, shift_audio, sampler_name, scheduler):
        return setup_dual_clock_sampling(model, av_latent, steps, shift_video, shift_audio, sampler_name, scheduler)

NODE_CLASS_MAPPINGS = {"MazkoH3SlopeAwareDualClock00044": MazkoH3SlopeAwareDualClock00044}
NODE_DISPLAY_NAME_MAPPINGS = {"MazkoH3SlopeAwareDualClock00044": "H3 Dual Clock | Slope-Aware 00044 Fix"}
