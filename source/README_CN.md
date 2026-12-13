# MAZKO H3 STUDIO / R8

[English](README.md) | 简体中文

公开分享候选包，不含个人素材、历史工程、大模型。
已测环境：ComfyUI 0.31.1 / Python 3.12.10 / Torch 2.10.0+cu130 / RTX 5060 Laptop 8GB / 32GB RAM.
将 custom_nodes、input、models 各目录内容合并到自己的 ComfyUI 同名目录，不覆盖已有同名文件。按 DOWNLOADS.md 获取其余模型及节点；FFmpeg/FFprobe 加入 PATH，或设置 H3_FFPROBE 为自己的 ffprobe 程序路径。
重启 ComfyUI，导入 workflows/01_H3_Studio_R8_Public.json，打开 H3 Studio 创作面板，检查并生成。默认 0.2MP / 5s / 4+4 步 / 2倍放大。首次试跑可用 0.1MP，关闭细化。遇到 SageAttention 不兼容，在面板选择兼容模式。
工程保存：勾选保存一采 AV 工程，生成后打开 workflows/02_H3_Resume_Project.json，刷新并选择工程。续采不保证逐像素一致。
examples 中包含文生、首尾帧、多参考示例，素材均为程序原创。这些是可操作的试跑示例，并非已生成成片。
移除了默认禁用的闭源 TE-Speed 节点，不影响原始默认路由。小型预览模型 TAEH3 随包附带，许可见 licenses。大模型请按上游许可下载。
未在全新电脑上完成安装与完整生成验证，请先试跑。

## 语言与英文节点画布

创作面板默认跟随浏览器语言，右上角“中文 / EN”可随时切换。语言切换只影响显示，不改变提示词、模型选择、采样设置或执行图。英文节点画布请打开 English/workflows/01_H3_Studio_R8_Public.json；英文续采文件位于 English/workflows/02_H3_Resume_Project.json；英文示例位于 English/examples。ComfyUI 本体及第三方节点语言由各自的设置控制。

## 署名

MAZKO / mazkosoft：工作流整合、创作界面、测试、示例与说明。个人网站：https://max-os.netlify.app/ 。第三方贡献者及许可见 licenses/NOTICE.txt、DOWNLOADS.md。
