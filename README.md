# MAZKO H3 STUDIO / R8

[中文](#中文) · [English](#english) · [Website](https://mazkosoft.github.io/H3-Studio/) · [Download ZIP](https://github.com/mazkosoft/H3-Studio/raw/main/downloads/MAZKO_H3_STUDIO_R8_Public.zip)

<img src="assets/h3-mark.svg" width="96" alt="H3 Studio">

## 中文

面向视觉创作者的 ComfyUI / MiniMax H3 音视频创作工作流。统一管理文生视频、图片/视频/音频参考、首尾帧、高清细化、音频及工程续采。中英面板可切换，提供对应节点画布与三个试跑案例。适合本地反复调整作品；简单文生视频可直接使用官方基础模板。混合模式、自动分段与空间分区仍为实验功能。

### 作者实测

RTX 5060 Laptop 8GB、Core Ultra 7 255HX、32GB RAM、Windows 11、ComfyUI 0.31.1、Python 3.12.10、PyTorch 2.10.0+cu130。

5.167 秒 / 124帧 / 384×512 → 768×1024 / 4+4步 / 2×放大：优化前15分07秒；优化后8分27秒；工程续采6分49秒。缓存状态不同，非严格冷启动对照。音频解码哈希完全一致；续采成片 SSIM 0.8925，不是逐像素一致。

### 不同电脑的预计表现

| 显卡（显存） | 可用性 | 预计耗时 |
| --- | --- | --- |
| GTX 1050 / 1060（2–6GB） | 不推荐；现环境不兼容 | 无法直接运行 |
| GTX 1070 / 1080（8GB） 1080 Ti（11GB） | 需重新适配旧环境 | 暂无可靠时间 |
| RTX 2060（6GB / 12GB） | 6GB 不推荐；12GB 待验证 | 12GB：20–50 分钟* |
| RTX 2070 / 2080（8GB） | 需关闭现有加速，待验证 | 15–40 分钟* |
| RTX 2080 Ti（11GB） | 需兼容模式，待验证 | 12–30 分钟* |
| RTX 3060（12GB） / 3060 Ti（8GB） | 建议 32GB 以上内存 | 8–18 分钟 |
| RTX 4060 Laptop（8GB） | 建议 32GB 以上内存 | 9–16 分钟 |
| RTX 5060 Laptop（8GB） | 作者已实测 | 8 分 27 秒 |
| RTX 4060 Ti / 5060 Ti（16GB） | 建议 48–64GB 内存 | 4–10 分钟 |
| RTX 3090 / 4090（24GB） | 建议 64GB 内存 | 2–7 分钟 |
| RTX 5070 / 5080 / 5090（12–32GB） | 建议 48–64GB 以上内存 | 1–8 分钟（随型号） |

其他显卡均为本机数据推算，非实测。GTX 10系不兼容当前 CUDA 13；RTX 20系仍需验证。建议32GB以上系统内存。

### 画幅、像素量与耗时
每格为基础尺寸 → 2×最终尺寸。其他时长和尺寸均为估算。

| 基础像素量 | 3:4 竖向 | 4:3 横向 | 16:9 横屏 | 9:16 竖屏 |
| --- | --- | --- | --- | --- |
| 0.1 MP 快速 | 288×384 576×768 | 384×288 768×576 | 448×256 896×512 | 256×448 512×896 |
| 0.2 MP 均衡 | 384×512 768×1024 | 512×384 1024×768 | 576×320 1152×640 | 320×576 640×1152 |
| 0.3 MP 较高 | 480×640 960×1280 | 640×480 1280×960 | 736×416 1472×832 | 416×736 832×1472 |
| 0.5 MP 高细节 | 576×768 1152×1536 | 768×576 1536×1152 | 960×544 1920×1088 | 544×960 1088×1920 |

| 像素档 / 成片尺寸 | 5 秒 | 10 秒 | 15 秒 |
| --- | --- | --- | --- |
| 0.1 MP 576×768 | 4–8 分钟 | 6–15 分钟 | 9–23 分钟 |
| 0.2 MP 768×1024 | 8:27 实测 | 13–27 分钟 | 19–40 分钟 |
| 0.3 MP 960×1280 | 10–22 分钟 | 20–43 分钟 | 30–65 分钟 |
| 0.5 MP 1152×1536 | 16–38 分钟 | 30–75 分钟 | 45–115 分钟 |

### 模型和节点
大模型约42 GiB，建议70–100GB硬盘空间。TAEH3 小型预览模型已随 ZIP 附带。

- models/diffusion_models/minimax_h3_fl2va_pruned_int8_convrot.safetensors : https://huggingface.co/Comfy-Org/MiniMax-H3/blob/main/diffusion_models/minimax_h3_fl2va_pruned_int8_convrot.safetensors
- models/text_encoders/qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors : https://huggingface.co/Comfy-Org/MiniMax-H3/blob/main/text_encoders/qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors
- models/vae/minimax_h3_video_vae_fp16.safetensors : https://huggingface.co/Comfy-Org/MiniMax-H3/blob/main/vae/minimax_h3_video_vae_fp16.safetensors
- models/vae/minimax_h3_audio_vae_fp32.safetensors : https://huggingface.co/Comfy-Org/MiniMax-H3/blob/main/vae/minimax_h3_audio_vae_fp32.safetensors
- models/loras/minimax_h3_fl2v_turbo_4step_v1.0_768p_comfyui_bf16.safetensors : https://huggingface.co/lightx2v/Minimax-h3-Turbo/blob/main/minimax_h3_fl2v_turbo_4step_v1.0_768p_comfyui_bf16.safetensors
- models/latent_upscale_models/minimax_h3_latent_upscaler_3d_fp16.safetensors : https://huggingface.co/LBH-123-AI/Minimax_h3_latent_Upscaler/blob/main/minimax_h3_latent_upscaler_3d_conv_v1/minimax_h3_latent_upscaler_3d_conv_v1_fp16.safetensors
- KJNodes : https://github.com/kijai/ComfyUI-KJNodes
- PlagueKind Nodes : https://github.com/PlagueKind/ComfyUI-PlagueKind-Nodes
- H3 Latent Upscaler : https://github.com/LBH-123-AI/Comfyui_Minimax_h3_latent_Upscaler
- VideoHelperSuite : https://github.com/Kosinkadink/ComfyUI-VideoHelperSuite
- Crystools : https://github.com/crystian/ComfyUI-Crystools
- rgthree : https://github.com/rgthree/rgthree-comfy
- Rebalance-Pack : https://github.com/nova452/Rebalance-Pack
- VRGameDevGirl : https://github.com/vrgamegirl19/comfyui-vrgamedevgirl

FFmpeg/FFprobe：[下载](https://ffmpeg.org/download.html)。放大模型需重命名为上列目标文件名。模型遵循上游许可；SageAttention不兼容时使用兼容模式。

### 实际操作教程
下载 ZIP，解压并合并 custom_nodes、input、models 到 ComfyUI 对应目录。按上面清单安装模型及节点，FFmpeg/FFprobe 加入 PATH，重启。导入 workflows/01_H3_Studio_R8_Public.json，英文画布在 English/workflows。右上角切换语言。初次建议 0.1 MP、短时长、4步快速预览；通过后再开启细化。以下中文截图为此前真实界面，参数与独立公开示例视频不完全相同。

**01 / 打开工作流** — 导入主工作流。左侧设置画幅和时长，中间填写提示词，右侧设置采样及放大。

![中文创作面板](assets/01-create-zh.png)

中文 R8 实拍；提示词为作者示例。

**02 / 选择参考素材** — 打开图片页，启用素材，点击引用标签插入提示词。公开示例仅启用第一张图片。此处为此前中文素材页实拍，私人素材已遮挡。

![中文素材页](assets/02-reference-zh.png)

中文素材页实拍（较早版本）；私人素材与文件名已遮挡。

**03 / 设置生成规格** — 图中为 0.2 MP、目标5秒、基础4步、细化4步、2倍放大的实拍设置。初次试跑可改为下方公开案例的 0.1 MP、2秒、4+2步。

![中文生成规格](assets/03-preview-settings-zh.png)

中文 R8 实拍：0.2 MP / 5 秒 / 4+4 步。

**04 / 检查并生成** — 先点击检查，修正缺失素材或模型，再点击检查并生成。输出页查看基础与高清成片；可保存一采 AV 工程后续采。

![中文检查并生成入口](assets/04-check-zh.png)

中文 R8 实拍：底部检查并生成入口，非预检成功结果。

### 公开示例
纯文生、首尾帧、多参考三套案例均随包提供。实际生成结果：

真实生成：1分57秒，0.1 MP，目标2秒，实际2.333秒 / 56帧，288×384 → 576×768，4+2步，音频一致。

[![Base](assets/demo-base.jpg)](assets/demo-base.mp4) [![Refined](assets/demo-final.jpg)](assets/demo-final.mp4)

[Base MP4](assets/demo-base.mp4) · [Final MP4](assets/demo-final.mp4) · [Play on website](https://mazkosoft.github.io/H3-Studio/#demo)

### 续采与注意事项
生成前勾选保存一采 AV 工程，随后打开对应 02_H3_Resume_Project.json，刷新并选择工程。续采保留音频，不保证画面逐像素一致。尚未验证全新电脑安装和全流程生成。

### 署名
MAZKO / mazkosoft：工作流整合、界面、示例、测试和说明。 MiniMax AI · ComfyUI / Comfy Org · LightX2V · PlagueKind · LBH-123-AI · kijai · Kosinkadink · crystian · rgthree · nova452 · VRGameDevGirl · T8 audio contributors · Ollin Boer Bohan / TAEH3. [Third-party licenses](source/licenses/NOTICE.txt).

## English

A ComfyUI / MiniMax H3 audiovisual workflow for visual creators. Control text-to-video, image/video/audio references, keyframes, HD refinement, audio and project resume in one workspace. Chinese and English panels, corresponding canvases and three example workflows are included. Best suited to local iterative creation; the original basic templates may be lighter for simple text-to-video. Hybrid, adaptive chunking and spatial tiling are experimental.

### Measured benchmark

RTX 5060 Laptop 8GB, Core Ultra 7 255HX, 32GB RAM, Windows 11, ComfyUI 0.31.1, Python 3.12.10, PyTorch 2.10.0+cu130.

5.167 seconds / 124 frames / 384×512 → 768×1024 / 4+4 steps / 2× upscale: 15m07s before optimization, 8m27s after optimization, 6m49s when resuming the base project. Cache states differ. Decoded audio hashes matched; resumed video SSIM was 0.8925, not pixel-identical.

### Hardware estimates

| GPU (VRAM) | Compatibility | Estimated time |
| --- | --- | --- |
| GTX 1050 / 1060（2–6GB） | Not recommended; current environment incompatible | Cannot run as supplied |
| GTX 1070 / 1080（8GB） 1080 Ti（11GB） | Requires a legacy environment adaptation | No reliable estimate |
| RTX 2060（6GB / 12GB） | 6GB not recommended; 12GB unverified | 12GB: 20–50 min* |
| RTX 2070 / 2080（8GB） | Disable current acceleration; unverified | 15–40 min* |
| RTX 2080 Ti（11GB） | Compatibility mode required; unverified | 12–30 min* |
| RTX 3060（12GB） / 3060 Ti（8GB） | 32GB+ system RAM recommended | 8–18 min |
| RTX 4060 Laptop（8GB） | 32GB+ system RAM recommended | 9–16 min |
| RTX 5060 Laptop（8GB） | Measured by author | 8 min 27 sec |
| RTX 4060 Ti / 5060 Ti（16GB） | 48–64GB RAM recommended | 4–10 min |
| RTX 3090 / 4090（24GB） | 64GB RAM recommended | 2–7 min |
| RTX 5070 / 5080 / 5090（12–32GB） | 48–64GB+ RAM recommended | 1–8 min (varies by GPU) |

Other GPUs are estimated from the author’s run, not measured. GTX 10-series is incompatible with the tested CUDA 13 environment; RTX 20-series requires validation. At least 32GB system RAM is recommended.

### Resolution and duration
Each cell shows base → final dimensions at 2×. Other durations and resolutions are estimates.

| Base pixel budget | 3:4 portrait | 4:3 landscape | 16:9 wide | 9:16 vertical |
| --- | --- | --- | --- | --- |
| 0.1 MP Quick | 288×384 576×768 | 384×288 768×576 | 448×256 896×512 | 256×448 512×896 |
| 0.2 MP Balanced | 384×512 768×1024 | 512×384 1024×768 | 576×320 1152×640 | 320×576 640×1152 |
| 0.3 MP Higher | 480×640 960×1280 | 640×480 1280×960 | 736×416 1472×832 | 416×736 832×1472 |
| 0.5 MP High detail | 576×768 1152×1536 | 768×576 1536×1152 | 960×544 1920×1088 | 544×960 1088×1920 |

| Pixel tier / final size | 5 sec | 10 sec | 15 sec |
| --- | --- | --- | --- |
| 0.1 MP 576×768 | 4–8 min | 6–15 min | 9–23 min |
| 0.2 MP 768×1024 | 8:27 measured | 13–27 min | 19–40 min |
| 0.3 MP 960×1280 | 10–22 min | 20–43 min | 30–65 min |
| 0.5 MP 1152×1536 | 16–38 min | 30–75 min | 45–115 min |

### Models and nodes
Large models total about 42 GiB; allow 70–100GB disk space. TAEH3 preview model is included in the ZIP.

- models/diffusion_models/minimax_h3_fl2va_pruned_int8_convrot.safetensors : https://huggingface.co/Comfy-Org/MiniMax-H3/blob/main/diffusion_models/minimax_h3_fl2va_pruned_int8_convrot.safetensors
- models/text_encoders/qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors : https://huggingface.co/Comfy-Org/MiniMax-H3/blob/main/text_encoders/qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors
- models/vae/minimax_h3_video_vae_fp16.safetensors : https://huggingface.co/Comfy-Org/MiniMax-H3/blob/main/vae/minimax_h3_video_vae_fp16.safetensors
- models/vae/minimax_h3_audio_vae_fp32.safetensors : https://huggingface.co/Comfy-Org/MiniMax-H3/blob/main/vae/minimax_h3_audio_vae_fp32.safetensors
- models/loras/minimax_h3_fl2v_turbo_4step_v1.0_768p_comfyui_bf16.safetensors : https://huggingface.co/lightx2v/Minimax-h3-Turbo/blob/main/minimax_h3_fl2v_turbo_4step_v1.0_768p_comfyui_bf16.safetensors
- models/latent_upscale_models/minimax_h3_latent_upscaler_3d_fp16.safetensors : https://huggingface.co/LBH-123-AI/Minimax_h3_latent_Upscaler/blob/main/minimax_h3_latent_upscaler_3d_conv_v1/minimax_h3_latent_upscaler_3d_conv_v1_fp16.safetensors
- KJNodes : https://github.com/kijai/ComfyUI-KJNodes
- PlagueKind Nodes : https://github.com/PlagueKind/ComfyUI-PlagueKind-Nodes
- H3 Latent Upscaler : https://github.com/LBH-123-AI/Comfyui_Minimax_h3_latent_Upscaler
- VideoHelperSuite : https://github.com/Kosinkadink/ComfyUI-VideoHelperSuite
- Crystools : https://github.com/crystian/ComfyUI-Crystools
- rgthree : https://github.com/rgthree/rgthree-comfy
- Rebalance-Pack : https://github.com/nova452/Rebalance-Pack
- VRGameDevGirl : https://github.com/vrgamegirl19/comfyui-vrgamedevgirl

FFmpeg/FFprobe: [download](https://ffmpeg.org/download.html). Rename the upscaler to the listed destination filename. Upstream model licenses apply. Use Compatibility if SageAttention is unsupported.

### Actual walkthrough
Download and extract the ZIP, merge custom_nodes, input and models into the corresponding ComfyUI directories. Install the listed models and nodes, put FFmpeg/FFprobe on PATH, restart. Import English/workflows/01_H3_Studio_R8_Public.json for English or workflows/01_H3_Studio_R8_Public.json for Chinese. Switch the panel language in its header. Start with 0.1 MP, short duration and a 4-step Quick preview, then refine.

**01 / Open workflow** — Import the main workflow. Set aspect and duration on the left, prompts in the middle, sampling and upscale on the right.

![01 / Open workflow](assets/01-create.png)

**02 / Choose references** — Open Images, enable your source, and click its tag to insert it in the prompt. This demo enables only the first image.

![02 / Choose references](assets/02-reference.png)

**03 / Set generation parameters** — This demo uses 0.1 MP, requested 2 seconds, 4 base + 2 refine steps and 2× upscale. Actual dimensions appear on the left.

![03 / Set generation parameters](assets/03-preview-settings.png)

**04 / Check and generate** — Click Check, resolve missing assets or models, then Check & generate. View base and final outputs in Results, or save a base AV project to resume later.

![04 / Check and generate](assets/04-check.png)

### Public example
Text-only, keyframes and multi-reference workflows are included. Actual generated result:

Actual generated demo: 1m57s, 0.1 MP, requested 2 sec, actual 2.333 sec / 56 frames, 288×384 → 576×768, 4+2 steps, audio matches.

[![Base](assets/demo-base.jpg)](assets/demo-base.mp4) [![Refined](assets/demo-final.jpg)](assets/demo-final.mp4)

[Base MP4](assets/demo-base.mp4) · [Final MP4](assets/demo-final.mp4) · [Play on website](https://mazkosoft.github.io/H3-Studio/#demo)

### Resume and limitations
Enable Save base AV project before generating; open the corresponding 02_H3_Resume_Project.json, refresh and select a saved project. Audio is retained; exact video reconstruction is not guaranteed. Fresh-computer installation and end-to-end generation remain unverified.

### Credits
MAZKO / mazkosoft: workflow integration, UI, examples, tests and documentation. MiniMax AI · ComfyUI / Comfy Org · LightX2V · PlagueKind · LBH-123-AI · kijai · Kosinkadink · crystian · rgthree · nova452 · VRGameDevGirl · T8 audio contributors · Ollin Boer Bohan / TAEH3. [Third-party licenses](source/licenses/NOTICE.txt).



ZIP SHA256: d921e82d76741b1f9314f9b0f7f3bb58025555ab891146da485166203e7cf37c
