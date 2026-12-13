# MAZKO H3 STUDIO / R8

English | [简体中文](README_CN.md)

Public beta of a local audiovisual creation workflow for ComfyUI and MiniMax H3. The package includes two main workflows, three example projects in both languages, six custom extensions, test media and the TAEH3 preview model. Large model weights are not included.

## Quick start

1. Extract the ZIP. Merge the contents of custom_nodes, input and models into the same directories in your ComfyUI installation. Do not blindly overwrite existing files.
2. Download the six large models and third-party extensions listed in [DOWNLOADS.md](DOWNLOADS.md). Install FFmpeg/FFprobe and add them to PATH, or set H3_FFPROBE to your ffprobe executable.
3. Restart ComfyUI. Import English/workflows/01_H3_Studio_R8_Public.json for the English node canvas, or workflows/01_H3_Studio_R8_Public.json for the Chinese canvas.
4. Open H3 Studio. The Studio panel and navigator follow the browser language by default. Use the Chinese / EN button in the panel header to switch languages at any time. This changes display text only; prompts, model values and sampling settings are not translated or changed.
5. For an initial test, choose 0.1 MP, 5 seconds, and disable refinement. If SageAttention is unsupported, select Compatibility. After a successful test, try the default 0.2 MP, 4+4 steps, 2x upscale.
6. To resume, enable Save base AV project before generating. Import English/workflows/02_H3_Resume_Project.json (or its Chinese counterpart), refresh the saved project list, then select the project. Audio is retained; pixel-identical video reconstruction is not guaranteed.

## Examples

Open English/examples for text-to-video, first/last frame and multi-reference examples. Original media is supplied in input/MAZKO_H3_examples. These are runnable test inputs, not pre-generated H3 outputs.

## Performance and compatibility

Tested on Windows 11, RTX 5060 Laptop 8GB, 32GB RAM, ComfyUI 0.31.1, Python 3.12.10, PyTorch 2.10.0+cu130. A 5.167-second, 768 x 1024, 124-frame, 4+4-step output with audio took 8m27s in the measured run. Cross-machine results are not verified. GTX 10 series cannot run the tested CUDA 13 environment as supplied. RTX 20 series requires separate compatibility validation.

The bilingual interface was tested in the existing browser environment; switching languages preserved the execution graph parameters. Fresh-computer installation and full generation are still unverified. Native ComfyUI/third-party node language is controlled by the corresponding extensions.

## Credits

MAZKO / mazkosoft: workflow integration, creative interface, testing, original example media and documentation. Author website: https://max-os.netlify.app/

MiniMax AI, ComfyUI / Comfy Org, LightX2V, PlagueKind, LBH-123-AI, kijai, Kosinkadink, crystian, rgthree, nova452, VRGameDevGirl, MiniMax H3 Audio T8 contributors and Ollin Boer Bohan / TAEH3: original models, code and extensions. See [licenses/NOTICE.txt](licenses/NOTICE.txt). Model licenses apply; no large model weights are redistributed. Brand assets remain the author's property.
