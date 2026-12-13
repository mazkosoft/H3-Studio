import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";
const ID="mazko-h3-studio-panel",NAV="mazko-h3-studio-navigation";
const groups={images:[24,15,123,130,132,133,159,160,182],videos:[135,183,184],audio:[27,41,134],frames:[185,172]};
const types={images:"LoadImage",frames:"LoadImage",videos:"VHS_LoadVideo",audio:"LoadAudio"},keys={images:"image",frames:"image",videos:"video",audio:"audio"};
const tabs=[["create","\u521b\u4f5c"],["images","\u56fe\u7247 9"],["videos","\u89c6\u9891 3"],["audio","\u97f3\u9891 3"],["frames","\u9996\u5c3e\u5e27"],["results","\u8f93\u51fa / \u5bf9\u6bd4"]];
const modeLabels={"Multi-reference":"\u591a\u53c2\u8003","First / last frame":"\u9996\u5c3e\u5e27","Text only":"\u7eaf\u6587\u751f","Hybrid (experimental)":"\u6df7\u5408\uff08\u5b9e\u9a8c\uff09"},qualityLabels={"Draft 0.2 MP":"\u5747\u8861 0.2 MP","Standard 0.3 MP":"\u8f83\u9ad8 0.3 MP","High 0.5 MP":"\u9ad8\u7ec6\u8282 0.5 MP","Custom MP":"\u81ea\u5b9a\u4e49\u50cf\u7d20\u91cf"};
const outs=[[126,"\u4e00\u91c7\u89c6\u9891"],[114,"\u6700\u7ec8\u89c6\u9891"],[120,"\u539f\u751f\u5bf9\u6bd4"],[188,"\u72ec\u7acb\u97f3\u9891"],[177,"\u89c6\u9891 Latent"],[178,"\u97f3\u9891 Latent"]];
let graph=null,config=null,root=null,navButton=null,tab="create",library={},cursor=null,notice="",noticeType="",view="pair",busy=false,probe=null,probeSeq=0,probeTimer=null,refBaseline=null,runRecords={},lastRun=null,queueBusy=false,engineOpen=false,advancedOpen=false,projectNames=[];
const H3_LANG_KEY="mazko-h3-ui-language";
let lang;try{lang=localStorage.getItem(H3_LANG_KEY)}catch{}
if(lang!=="zh"&&lang!=="en")lang=(navigator.language||"").toLowerCase().startsWith("zh")?"zh":"en";
const translations={"\u521b\u4f5c":"Create","\u56fe\u7247 9":"Images 9","\u89c6\u9891 3":"Videos 3","\u97f3\u9891 3":"Audio 3","\u9996\u5c3e\u5e27":"Keyframes","\u8f93\u51fa / \u5bf9\u6bd4":"Results / Compare","\u591a\u53c2\u8003":"Multi-reference","\u7eaf\u6587\u751f":"Text only","\u6df7\u5408\uff08\u5b9e\u9a8c\uff09":"Hybrid (experimental)","\u5747\u8861 0.2 MP":"Balanced 0.2 MP","\u8f83\u9ad8 0.3 MP":"Higher 0.3 MP","\u9ad8\u7ec6\u8282 0.5 MP":"High detail 0.5 MP","\u81ea\u5b9a\u4e49\u50cf\u7d20\u91cf":"Custom MP","\u4e00\u91c7\u89c6\u9891":"Base video","\u6700\u7ec8\u89c6\u9891":"Final video","\u539f\u751f\u5bf9\u6bd4":"Native comparison","\u72ec\u7acb\u97f3\u9891":"Separate audio","\u89c6\u9891 Latent":"Video latent","\u97f3\u9891 Latent":"Audio latent","\u53c2\u6570\u4e0d\u5b58\u5728 ":"Missing parameter ","\u4e00\u91c7\u7684\u603b\u50cf\u7d20\u91cf\uff0c\u4e0d\u662f\u6700\u7ec8\u6e05\u6670\u5ea6\u3002MP = \u767e\u4e07\u50cf\u7d20\uff1b\u8d8a\u9ad8\u8d8a\u7ec6\u81f4\uff0c\u4f46\u8017\u65f6\u548c\u5185\u5b58\u8d1f\u8f7d\u4e5f\u66f4\u5927\u3002":"Total base-image pixels, not final resolution. MP = million pixels. Higher values can add detail but increase runtime and memory usage.","\u7528\u767e\u4e07\u50cf\u7d20\u6307\u5b9a\u57fa\u7840\u753b\u9762\u5927\u5c0f\uff0c\u5177\u4f53\u5bbd\u9ad8\u53d6\u51b3\u4e8e\u753b\u5e45\u3002":"Set the base image size in megapixels. Width and height depend on aspect ratio.","\u81ea\u52a8\u6a21\u5f0f\u8ddf\u968f\u53c2\u8003\u7d20\u6750\uff1b\u81ea\u5b9a\u4e49\u50cf\u7d20\u5c3a\u5bf8\u4e0d\u518d\u53d7MP\u63a7\u5236\u3002":"Auto follows the reference aspect ratio. Custom pixel dimensions override MP.","\u76ee\u6807\u79d2\u6570\uff1bH3\u6309\u652f\u6301\u7684\u5e27\u6570\u5411\u4e0a\u5bf9\u9f50\uff0c\u4ee5\u4e0b\u65b9\u5b9e\u9645\u65f6\u957f\u4e3a\u51c6\u3002":"Requested duration. H3 rounds up to supported frame counts; see the actual duration below.","\u9ed8\u8ba4\u5339\u914d\u57fa\u7840\u753b\u9762\u5c3a\u5bf8\u3002\u66f4\u9ad8\u53c2\u8003\u7ec6\u8282\u53ef\u589e\u52a0\u53c2\u8003\u4fe1\u606f\uff0c\u4e5f\u4f1a\u589e\u52a0\u8ba1\u7b97\u8d1f\u8f7d\u3002":"Matches base dimensions by default. Higher reference detail can retain more information but increases compute load.","\u8ba9\u89c6\u9891\u53c2\u8003\u7684\u58f0\u97f3\u53c2\u4e0e\u751f\u6210\uff1b\u4e0d\u662f\u539f\u97f3\u9891\u76f4\u63a5\u62fc\u63a5\u5230\u6210\u7247\u3002":"Use the reference video's audio as a generation condition; it is not pasted directly into the result.","\u751f\u6210\u52a8\u4f5c\u3001\u6784\u56fe\u548c\u97f3\u9891\u7684\u4e3b\u8981\u6b65\u9aa4\u3002\u5f53\u524d Turbo4 \u5efa\u8bae4\u6b65\uff0c\u4e0d\u662f\u6b65\u6570\u8d8a\u9ad8\u6548\u679c\u5fc5\u7136\u8d8a\u597d\u3002":"Main iterations for motion, composition and audio. Four steps are recommended for Turbo4; more is not necessarily better.","\u5173\u95ed\u65f6\u8f93\u51fa\u57fa\u7840\u89c6\u9891\uff1b\u5f00\u542f\u540e\u7ee7\u7eed\u7ec6\u5316\u753b\u9762\uff0c\u97f3\u9891\u4ecd\u6765\u81ea\u57fa\u7840\u751f\u6210\u3002":"Off outputs the base video. On refines the image; audio still comes from the base generation.","\u7ec6\u5316\u9636\u6bb5\u7684\u8fed\u4ee3\u6b21\u6570\u3002\u5e38\u75282\u6b65\u8bd5\u6548\u679c\uff0c4\u6b65\u6210\u7247\uff1b\u66f4\u591a\u6b65\u8017\u65f6\u66f4\u957f\u3002":"Refinement iterations. Try 2 steps for previews or 4 for final output; more takes longer.","\u4f7f\u7528 H3 \u4e13\u7528\u6f5c\u7a7a\u95f4\u653e\u5927\u5668\uff0c\u5728\u7ec6\u5316\u4e4b\u524d\u63d0\u5347\u753b\u9762\u5c3a\u5bf8\u3002":"Use the H3 latent upscaler to increase image dimensions before refinement.","2\u500d\u662f\u5bbd\u3001\u9ad8\u5404\u00d72\uff0c\u603b\u50cf\u7d20\u91cf\u00d74\u3002\u5b9e\u9645\u6700\u7ec8\u5c3a\u5bf8\u89c1\u5de6\u4fa7\u3002":"2\u00d7 doubles width and height, quadrupling pixels. See final dimensions on the left.","\u7ec6\u5316\u65f6\u5141\u8bb8\u6539\u53d8\u539f\u753b\u9762\u7684\u7a0b\u5ea6\u3002\u4f4e\u503c\u66f4\u4fdd\u7559\u4e00\u91c7\uff0c\u9ad8\u503c\u66f4\u53ef\u80fd\u6539\u53d8\u4eba\u7269\u3001\u7eb9\u7406\u548c\u52a8\u4f5c\u3002\u9ed8\u8ba40.25\uff0c\u5efa\u8bae\u5c0f\u5e45\u8c03\u6574\u3002":"How much refinement may change the base video. Lower values preserve it; higher values may alter characters, textures and motion. Default 0.25; adjust gradually.","\u6bcf\u6b21\u7ec6\u5316\u7684\u6700\u957f\u65f6\u95f4\u6bb5\uff1b\u66f4\u5c0f\u80fd\u51cf\u5c11\u5355\u6bb5\u8d1f\u8f7d\uff0c\u4f46\u589e\u52a0\u91cd\u590d\u8ba1\u7b97\u300285\u5e27\u662f\u76ee\u524d\u5b9e\u6d4b\u63a8\u8350\u3002":"Maximum frames per refinement segment. Smaller chunks reduce per-segment load but repeat computation. 85 frames is the tested recommendation.","\u76f8\u90bb\u4e24\u6bb5\u5171\u540c\u8ba1\u7b97\u7684\u5e27\u6570\uff0c\u7528\u4e8e\u51cf\u5c11\u62fc\u63a5\u8df3\u53d8\u3002\u9ed8\u8ba417\u5e27\u3002":"Frames shared between adjacent segments to reduce visible discontinuities. Default 17.","\u4e0b\u4e00\u6bb5\u7684\u8d77\u70b9\u4f9d\u8d56\u4e0a\u4e00\u6bb5\u753b\u9762\u7684\u7ea6\u675f\u5f3a\u5ea6\u3002\u9ed8\u8ba40.99\uff0c\u901a\u5e38\u4e0d\u7528\u8c03\u6574\u3002":"How strongly a segment is anchored to the previous segment. Default 0.99; usually leave unchanged.","\u81ea\u52a8\u5206\u6bb5\u7684\u8ba1\u7b97\u89c4\u6a21\u4e0a\u9650\u53c2\u8003\u503c\uff0c\u4e0d\u662f\u663e\u5b58MB\u3002\u51cf\u5c0f\u53ef\u80fd\u5206\u66f4\u591a\u6bb5\uff0c\u4e0d\u4fdd\u8bc1\u66f4\u5feb\u3002":"Automatic chunking compute budget, not VRAM in MB. Lower values may produce more segments, not necessarily faster runs.","\u81ea\u52a8\u5206\u6bb5\u4e0d\u8d85\u8fc7\u8fd9\u4e2a\u5e27\u6570\u4e0a\u9650\uff1b\u6bcf\u6bb5\u5b9e\u9645\u957f\u5ea6\u7531\u8ba1\u7b97\u89c4\u6a21\u51b3\u5b9a\u3002":"Maximum automatic chunk length in frames. Actual length depends on compute load.","\u753b\u9762\u5206\u533a\u7684\u8ba1\u7b97\u89c4\u6a21\u53c2\u8003\u503c\uff0c\u548c\u65f6\u95f4\u5206\u6bb5\u7684\u9884\u7b97\u662f\u4e24\u4e2a\u72ec\u7acb\u53c2\u6570\u3002":"Spatial tiling compute budget, independent of temporal chunking.","\u9009\u62e9\u7ec6\u5316\u9636\u6bb5\u7684\u5e95\u5c42\u8ba1\u7b97\u65b9\u5f0f\u3002\u9ed8\u8ba4\u8ddf\u968f\u57fa\u7840\u751f\u6210\uff0c\u5355\u72ec\u7ec4\u5408\u5c1a\u672a\u5b8c\u6210\u957f\u5e8f\u5217\u5bf9\u7167\u3002":"Select the refinement attention engine. Defaults to the base engine; independent combinations have not been fully tested on long sequences."," \u00b7 \u53c2\u6570\u8bf4\u660e":" \u00b7 Parameter help","\u5df2\u63d2\u5165 ":"Inserted ","\uff1b\u7d20\u6750\u542f\u505c\u540e\u8bf7\u6838\u5bf9\u7f16\u53f7\u3002":"; check reference numbering after enabling or disabling media."," \u97f3\u8f68":" soundtrack","\u6682\u65e0\u5f15\u7528":"No references","\u9ad8\u6e05\u6d4b\u8bd5\uff1a0.5MP / 2x\uff1b8GB \u663e\u5b58\u9700\u6ce8\u610f\u8017\u65f6\u548c\u5185\u5b58\u3002":"HD test: 0.5 MP / 2\u00d7; watch runtime and memory on 8GB GPUs.","\u5df2\u5e94\u7528\u9884\u8bbe\uff0c\u53ef\u7ee7\u7eed\u624b\u52a8\u4fee\u6539\u3002":"Preset applied. You can still edit manually.","\u53c2\u8003\u5f15\u7528\u5df2\u53d8\u5316":"Reference numbering changed","\u539f\u7d20\u6750\u5df2\u79fb\u9664 / \u66ff\u6362":"Original media removed or replaced","\u6309\u539f\u7d20\u6750\u8eab\u4efd\u66f4\u65b0\u6807\u7b7e":"Update tags by source identity","\u5df2\u66f4\u65b0\u6807\u7b7e\uff0c\u539f\u63d0\u793a\u8bcd\u5176\u4f59\u5185\u5bb9\u4fdd\u7559\u3002":"Tags updated; the rest of the prompt is unchanged.","\u5df2\u624b\u52a8\u68c0\u67e5\u63d0\u793a\u8bcd":"I checked the prompt","\u5df2\u786e\u8ba4\u5f53\u524d\u5f15\u7528\u7f16\u53f7\u3002":"Reference numbering confirmed.","\u6b63\u5728\u786e\u8ba4\u8f93\u51fa\u5c3a\u5bf8\u2026":"Checking output dimensions\u2026","\u6700\u7ec8\u89c6\u9891\u5c3a\u5bf8":"Final video dimensions","\u57fa\u7840\u753b\u9762 ":"Base image ","\u00d7 \u653e\u5927":"\u00d7 upscale","  \u00b7  \u4e0d\u653e\u5927":"  \u00b7  No upscale","\u7d20\u6750\u7f3a\u5931\uff0c\u65e0\u6cd5\u786e\u5b9a\u81ea\u52a8\u753b\u5e45":"Missing media; automatic aspect ratio unavailable","\u5b9e\u9645 ":"Actual "," \u79d2  \u00b7  24 fps  \u00b7  ":" sec  \u00b7  24 fps  \u00b7  "," \u5e27":" frames","\u8ba1\u7b97\u89c4\u6a21\u53c2\u8003":"Compute load estimate","\u57fa\u7840 ":"Base "," MP / \u6700\u7ec8 ":" MP / final ","\u7ec6\u5316\u50cf\u7d20\u00d7\u5e27\u00d7\u6b65\u6570\uff1a":"Refinement pixels \u00d7 frames \u00d7 steps: ","\u00d7 \u57fa\u51c6\uff08\u975e\u8017\u65f6\u500d\u6570\uff09":"\u00d7 baseline (not a runtime multiplier)","\u5b58\u5728 ":"Found "," \u9879\u7d20\u6750\u95ee\u9898":" media issues","\u4ec5\u57fa\u7840\u751f\u6210":"Base generation only","\u653e\u5927 + ":"Upscale + ","\u7ec6\u5316 ":"Refine ","\u6b65":" steps","\u5207\u6362\u751f\u6210\u9636\u6bb5\u4e0e\u8f93\u51fa\uff1b\u6210\u7247\u65b9\u6848\u5f00\u542f\u653e\u5927\uff0c\u57fa\u7840\u751f\u6210\u4e3a4\u6b65\u3002\u4fdd\u7559\u753b\u5e45\u3001\u50cf\u7d20\u91cf\u3001\u500d\u7387\u3001\u91cd\u7ed8\u5f3a\u5ea6\u548c\u5f15\u64ce\u8bbe\u7f6e\u3002":"Changes stages and output. Final presets enable upscale and set base generation to 4 steps. Aspect ratio, MP, scale, denoise and engine stay unchanged."," / \u7ec6\u5316 ":" / refinement "," / \u667a\u80fd":" / adaptive"," / \u4e0d\u5206\u5757":" / no chunking"," + \u7a7a\u95f4\u5206\u5757":" + spatial tiling","\u4ec5\u5207\u6362\u5f15\u64ce\u548c\u5206\u5757\uff0c\u4e0d\u6539\u753b\u5e45\u3001\u91c7\u6837\u6b65\u6570\u3001\u653e\u5927\u500d\u7387\u548c\u964d\u566a\u3002":"Changes engine and chunking only, not aspect ratio, steps, scale or denoise.","\u5f53\u524d\u4f7f\u7528\u56fa\u5b9a\u50cf\u7d20\u5c3a\u5bf8\uff0c\u5148\u9009\u62e9\u81ea\u52a8\u6216\u6bd4\u4f8b\u6a21\u5f0f\u518d\u8c03\u6574 MP\u3002":"Fixed dimensions are active. Choose Auto or an aspect ratio before adjusting MP.","\u53ea\u8c03\u6574\u50cf\u7d20\u9884\u7b97\uff0c\u91c7\u6837\u6b65\u6570\u548c\u653e\u5927\u500d\u7387\u4e0d\u53d8\u3002":"Changes MP only; sampling steps and upscale factor stay unchanged.","\u9ad8\u7ea7\u5206\u6bb5 / \u663e\u5b58\u8c03\u6574":"Advanced chunks / VRAM","\u6309\u65f6\u95f4\u5206\u6bb5\u5904\u7406":"Temporal chunking","\u6bcf\u6bb5\u957f\u5ea6\uff08\u5e27\uff09":"Chunk length (frames)","\u76f8\u90bb\u6bb5\u91cd\u53e0\uff08\u5e27\uff09":"Overlap (frames)","\u6bb5\u95f4\u8854\u63a5\u5f3a\u5ea6":"Anchor strength","\u753b\u9762\u5206\u533a\u5904\u7406\uff08\u5b9e\u9a8c\uff09":"Spatial tiling (experimental)","\u5206\u533a\u8ba1\u7b97\u9884\u7b97 (Token)":"Spatial token budget","\u8f83\u5c0f token \u9884\u7b97\u53ef\u964d\u4f4e\u5355\u5757\u8d1f\u8f7d\uff0c\u4e0d\u4fdd\u8bc1\u66f4\u5feb\u3002":"Lower token budget reduces per-tile load, but may not be faster.","\u5b9e\u65f6\u9884\u89c8":"Live preview","\u968f\u673a":"Random","\u9012\u589e":"Increment","\u9012\u51cf":"Decrement","\u4e0a\u6b21\u79cd\u5b50":"Last seed","\u5f53\u524d\u4f1a\u8bdd\u6ca1\u6709\u4e0a\u6b21\u79cd\u5b50\u3002":"No previous seed in this session.","\u57fa\u7840\u8bbe\u7f6e":"Base settings","\u63d0\u793a\u8bcd":"Prompts & references","\u91c7\u6837\u4e0e\u8f93\u51fa":"Sampling & output","\u751f\u6210\u6a21\u5f0f":"Generation mode","\u753b\u5e45":"Aspect ratio","\u8ddf\u968f\u53c2\u8003\u7d20\u6750":"Match reference","\u81ea\u5b9a\u4e49\u6bd4\u4f8b":"Custom ratio","\u81ea\u5b9a\u4e49\u5c3a\u5bf8 (px)":"Custom size (px)","\u57fa\u7840\u753b\u9762\u50cf\u7d20\u91cf":"Base pixel budget","\u65f6\u957f / \u79d2":"Duration (sec)","\u81ea\u5b9a\u4e49\u50cf\u7d20\u91cf (MP)":"Custom MP","\u57fa\u7840\u5bbd\u5ea6 (px)":"Base width (px)","\u57fa\u7840\u9ad8\u5ea6 (px)":"Base height (px)","\u6bd4\u4f8b\u5bbd":"Ratio width","\u6bd4\u4f8b\u9ad8":"Ratio height","\u53c2\u8003\u7d20\u6750\u6e05\u6670\u5ea6":"Reference detail","\u5339\u914d\u57fa\u7840\u753b\u9762":"Match base","\u66f4\u591a\u53c2\u8003\u7ec6\u8282":"Higher reference detail","\u53c2\u8003\u89c6\u9891\u7684\u58f0\u97f3":"Reference video audio","\u91c7\u6837\u65b9\u6848\uff1a":"Sampling plan: ","\u5feb\u901f\u9884\u89c8":"Quick preview","\u8f7b\u91cf\u7ec6\u5316 2\u6b65":"Light refine \u00b7 2 steps","\u6210\u7247\u7ec6\u5316 4\u6b65":"Final refine \u00b7 4 steps","\u4e3b\u63d0\u793a\u8bcd":"Main prompt","\u52a8\u4f5c\u3001\u955c\u5934\u3001\u753b\u9762\u3001\u58f0\u97f3":"Motion, camera, visuals, sound","\u98ce\u683c / \u753b\u9762\u7ea6\u675f":"Style / visual constraints","\u4f8b\u5982\uff1aKeep the original stylized 3D rendering and existing typography unchanged.":"Example: Keep the original stylized 3D rendering and existing typography unchanged.","\u4e0d\u662f\u72ec\u7acb\u8d1f\u9762\u63d0\u793a\u8bcd\u3002\u7559\u7a7a\u65f6\u4e3b\u63d0\u793a\u8bcd\u539f\u6837\u4f20\u5165\u6a21\u578b\u3002":"Not a separate negative prompt. Leave blank to pass the main prompt unchanged.","\u57fa\u7840\u751f\u6210\u6b65\u6570":"Base steps","\u542f\u7528\u7ec6\u5316\u5904\u7406":"Enable refinement","\u7ec6\u5316\u6b65\u6570":"Refine steps","\u9ad8\u6e05\u653e\u5927":"HD upscale","\u653e\u5927\u500d\u7387":"Upscale factor","\u7ec6\u5316\u91cd\u7ed8\u5f3a\u5ea6":"Refine denoise","\u751f\u6210\u6027\u80fd\u65b9\u6848":"Performance presets","\u65e5\u5e38\u4f7f\u7528\u5b9e\u6d4b\u63a8\u8350\uff1b\u9047\u5230\u753b\u9762\u5f02\u5e38\u65f6\u5c1d\u8bd5\u517c\u5bb9\u6a21\u5f0f\u3002":"Use the tested preset normally. Try compatibility mode if artifacts occur.","\u5b9e\u6d4b\u63a8\u8350":"Tested preset","\u517c\u5bb9\u6a21\u5f0f":"Compatibility","\u9ad8\u7ea7\u5f15\u64ce / \u81ea\u52a8\u5206\u6bb5":"Advanced engine / auto chunks","\u5b9e\u6d4b\u63a8\u8350 = Sage / 85\uff1b\u517c\u5bb9 = PyTorch / 85\u3002\u5207\u6362\u4e0d\u6539\u53d8\u5c3a\u5bf8\u548c\u6b65\u6570\uff0c\u4f46\u53ef\u80fd\u6539\u53d8\u753b\u9762\u7ec6\u8282\u3002":"Tested = Sage / 85; compatibility = PyTorch / 85. Switching preserves dimensions and steps, but details may change.","\u539f\u7248\u5bf9\u7167 (PyTorch / 153)":"Original baseline (PyTorch / 153)","\u4e00\u91c7 SageAttention":"Base SageAttention","\u7ec6\u5316\u8ba1\u7b97\u5f15\u64ce":"Refinement engine","\u8ddf\u968f\u57fa\u7840\u751f\u6210":"Follow base engine","\u5206\u6bb5\u65b9\u5f0f":"Chunking mode","\u624b\u52a8":"Manual","\u81ea\u52a8\uff08\u5b9e\u9a8c\uff09":"Auto (experimental)","\u5206\u6bb5\u8ba1\u7b97\u9884\u7b97 (Token)":"Temporal token budget","\u6bcf\u6bb5\u6700\u957f\uff08\u5e27\uff09":"Maximum chunk (frames)","\u6839\u636e\u4e8c\u91c7 Latent \u771f\u5b9e\u5c3a\u5bf8\u548c\u53c2\u8003\u884c\u6570\u9009\u5757\uff0c\u5b9e\u9645\u7ed3\u679c\u89c1\u63a7\u5236\u53f0\u3002\u4e0d\u662f\u663e\u5b58\u5b89\u5168\u4fdd\u8bc1\u3002":"Chooses chunks using actual refinement latent size and reference rows. See console for results. Not a VRAM safety guarantee.","85 \u5e27 + 17 \u5e27\u91cd\u53e0\uff1a\u5df2\u9a8c\u8bc1 124 \u5e27 / 768\u00d71024 / 4+4 \u6b65\u7684 Sage \u5206\u5757\u6210\u7247\u3002\u5176\u4ed6\u65f6\u957f\u6216\u753b\u5e45\u6548\u679c\u9700\u9a8c\u8bc1\u3002":"85 frames with 17-frame overlap: tested at 124 frames / 768\u00d71024 / 4+4 steps with Sage. Other durations and aspect ratios need testing.","\u79cd\u5b50 (-1 \u968f\u673a)":"Seed (-1 random)","\u97f3\u9891\u6765\u81ea\u57fa\u7840\u751f\u6210\uff0c\u7ec6\u5316\u4e0d\u4f1a\u91cd\u751f\u97f3\u9891\u3002":"Audio comes from base generation and is not regenerated by refinement.","\u8f93\u51fa\u6587\u4ef6\u9009\u9879":"Output file options","\u4e0a\u4f20\u4e2d\uff1a":"Uploading: ","\u7d20\u6750\u5df2\u66ff\u6362\uff1b\u542f\u7528\u72b6\u6001\u4fdd\u6301\u4e0d\u53d8\u3002":"Media replaced; enabled state unchanged.","\u4e0a\u4f20\u5931\u8d25\uff1a":"Upload failed: ","\u56fe\u7247\u53c2\u8003":"Image references","\u89c6\u9891\u53c2\u8003":"Video references","\u97f3\u9891\u53c2\u8003":"Audio references","\u542f\u7528\u3001\u66ff\u6362\u4e0e\u5f15\u7528\u7f16\u53f7\u4f4d\u4e8e\u540c\u4e00\u5f20\u5361\u7247":"Enable, replace and reference tags on each card","\u5237\u65b0\u7d20\u6750\u5e93":"Refresh library","\u542f\u7528":"Enable","\u53c2\u8003\u7f16\u53f7\u5df2\u66f4\u65b0\uff1b\u539f\u63d0\u793a\u8bcd\u672a\u81ea\u52a8\u91cd\u5199\u3002":"Reference numbering updated; prompt not rewritten automatically.","\u539f\u7d20\u6750\u4e0d\u5b58\u5728\uff0c\u8bf7\u91cd\u65b0\u9009\u62e9":"Source missing; select another file","\u8bfb\u53d6\u9884\u89c8\u2026":"Loading preview\u2026","\u672a\u9009\u62e9":"Not selected","\u9884\u89c8\u4e0d\u53ef\u7528":"Preview unavailable","\u672a\u9009\u62e9\uff08\u65e7\u8def\u5f84\u5931\u6548\uff09":"Not selected (old path missing)","\u9009\u62e9\u5df2\u6709\u7d20\u6750":"Choose existing media","\u4e0a\u4f20 / \u66ff\u6362":"Upload / replace","\u89c6\u9891\u8bfb\u53d6\u8bbe\u7f6e":"Video loading settings","\u8df3\u8fc7\u5f00\u5934\u5e27":"Skip first frames","\u8bfb\u53d6\u5e27\u6570\u4e0a\u9650 (0=\u5168\u90e8)":"Frame limit (0 = all)","\u91c7\u6837\u95f4\u9694":"Frame stride","\u89c6\u9891\u8bfb\u53d6\u9ad8\u7ea7\u53c2\u6570\u5728\u539f\u8282\u70b9\uff1b\u97f3\u8f68\u7f16\u53f7\u6309\u8fde\u63a5\u8ba1\u7b97\uff0c\u5b9e\u9645\u97f3\u8f68\u9700\u786e\u8ba4\u3002":"Advanced video loader settings are on the node canvas. Soundtrack numbering follows connections; confirm actual audio tracks.","\u7f16\u53f7\u6309\u542f\u7528\u987a\u5e8f\u52a8\u6001\u53d8\u5316\uff1b\u6df7\u5408\u6a21\u5f0f\u5173\u952e\u5e27\u5148\u7f16\u53f7\u3002":"Tags follow enabled reference order. In Hybrid mode, keyframes come first.","\u6682\u65e0\u53ef\u7528\u9884\u89c8":"No preview available","\u6253\u5f00\u539f\u6587\u4ef6":"Open original file","\u672c\u6b21\u751f\u6210":"Current run","\u4e0a\u4e00\u4efb\u52a1":"Previous run","\u5386\u53f2\u9884\u89c8 / \u4efb\u52a1\u672a\u786e\u8ba4":"Historical preview / run unconfirmed","\u7ed3\u679c\u67e5\u770b":"Results","\u6700\u8fd1\u7684\u8282\u70b9\u9884\u89c8\uff1b\u4e0d\u4ee3\u8868\u5f53\u524d\u53c2\u6570\u5df2\u91cd\u65b0\u751f\u6210":"Latest node previews, not necessarily generated with current parameters","\u5e76\u6392\u5bf9\u6bd4":"Side by side","\u4ec5\u4e00\u91c7":"Base only","\u4ec5\u6700\u7ec8":"Final only","\u4e00\u91c7":"Base","\u6700\u7ec8":"Final","\u540c\u6b65\u64ad\u653e":"Play in sync","\u6682\u505c":"Pause","\u5bf9\u9f50\u8fdb\u5ea6":"Align playback","\u4e24\u8def\u7ed3\u679c\u4efb\u52a1\u672a\u786e\u8ba4\u4e00\u81f4\uff0c\u4e0d\u542f\u7528\u540c\u6b65\u5bf9\u6bd4\u3002":"Outputs are not confirmed from the same run; synchronized comparison disabled.","\u4fdd\u5b58\u8bbe\u7f6e":"Save options","\u6253\u5f00\u539f\u751f\u5bf9\u6bd4\u8282\u70b9":"Open native compare node","\u6b63\u5728\u68c0\u67e5\u7d20\u6750\u3001\u6a21\u578b\u3001\u5f15\u7528\u548c\u8f93\u51fa\u2026":"Checking media, models, references and outputs\u2026","\u65e0\u6cd5\u68c0\u67e5\u5b9e\u9645\u7d20\u6750\u548c\u5c3a\u5bf8\uff1b\u8bf7\u91cd\u542f ComfyUI \u52a0\u8f7d R4 \u63d2\u4ef6\u3002":"Cannot inspect media and dimensions. Restart ComfyUI to load the R4 extension.","\u5f15\u7528\u7f16\u53f7\u5df2\u53d8\u5316\uff0c\u8bf7\u5728\u521b\u4f5c\u9875\u786e\u8ba4\u6216\u66f4\u65b0\u3002":"Reference numbering changed. Review or update it in Create.","\u90e8\u5206\u7d20\u6750\u5217\u8868\u65e0\u6cd5\u83b7\u53d6\uff0c\u9700\u624b\u52a8\u786e\u8ba4\u3002":"Some media lists could not be retrieved; check manually.","\uff1a\u7d20\u6750\u7f3a\u5931":": missing media","\uff1a\u5b58\u5728\u6027\u672a\u786e\u8ba4":": existence unconfirmed","\u81f3\u5c11\u542f\u7528\u4e00\u5f20\u5173\u952e\u5e27\u3002":"Enable at least one keyframe.","\u6df7\u5408\u6a21\u5f0f\u4ecd\u9700\u771f\u5b9e GPU \u9a8c\u8bc1\u3002":"Hybrid mode still needs GPU testing.","\u5f15\u7528\u4e0d\u5b58\u5728\uff1a":"Reference not found: ","\u672a\u5f00\u542f\u4efb\u4f55\u8f93\u51fa\u3002":"No output enabled.","\u5bf9\u6bd4\u9700\u8981\u4e00\u91c7\u548c\u6700\u7ec8\u89c6\u9891\u5747\u5f00\u542f\u3002":"Comparison requires both base and final video outputs.","\u89c6\u9891\u97f3\u8f68\u5b58\u5728\u6027\u672a\u9010\u4e00\u89e3\u6790\u3002":"Video audio tracks have not all been checked.","\u4e8c\u91c7\u5173\u95ed\uff0c\u4e24\u4e2a\u89c6\u9891\u8f93\u51fa\u4f1a\u91cd\u590d\u4fdd\u5b58\u3002":"Refinement is off; both video outputs will save the same video.","\u4e8c\u91c7\u5173\u95ed\uff0c\u8bf7\u5173\u95ed\u4e00\u4e8c\u91c7\u5bf9\u6bd4\u3002":"Refinement is off; disable base/final comparison.","\u5206\u5757\u4e0e\u91cd\u53e0\u987b\u4e3a17\u7684\u500d\u6570\uff0c\u91cd\u53e0\u5fc5\u987b\u5c0f\u4e8e":"Chunk length and overlap must be multiples of 17; overlap must be smaller than ","\u6700\u5927\u5206\u5757":"maximum chunk length","\u6bcf\u5757\u5e27\u6570":"chunk length","\u3002":".","\u667a\u80fd\u5206\u5757\u9884\u7b97\u6216\u4e0a\u9650\u8d85\u51fa\u8303\u56f4\u3002":"Adaptive chunk budget or limit is out of range.","\u4e8c\u91c7\u964d\u566a\u4e0d\u80fd\u4e3a0\uff1b\u82e5\u4e0d\u9700\u8981\u4e8c\u91c7\u8bf7\u5173\u95ed\u3002":"Refinement denoise cannot be zero. Disable refinement if not needed.","\u5f53\u524d\u9ad8\u6e05\u8bbe\u7f6e\u5bf98GB\u663e\u5b58\u53ef\u80fd\u8f83\u91cd\uff08\u5b9a\u6027\u63d0\u9192\uff09\u3002":"Current HD settings may be demanding on 8GB GPUs (qualitative warning).","\uff1a\u6a21\u578b\u7f3a\u5931":": missing model","\uff1a\u6a21\u578b\u672a\u786e\u8ba4":": model unconfirmed","\uff1a\u6a21\u578b\u68c0\u67e5\u5931\u8d25":": model check failed","\u68c0\u67e5\u53d1\u73b0\u95ee\u9898\uff1a\n":"Preflight issues:\n","\u57fa\u7840\u68c0\u67e5\u901a\u8fc7\uff08\u672a\u8fd0\u884c GPU\uff09":"Preflight passed (GPU not run)","\n\u6ce8\u610f\uff1a\n":"\nWarnings:\n","\u68c0\u67e5\u672a\u5b8c\u6210\uff1a":"Preflight incomplete: ","\u6267\u884c\u8ba1\u65f6\uff1a\u7b49\u5f85\u65b0\u4efb\u52a1":"Timing: awaiting a new run","\u51c6\u5907 / \u8f93\u51fa":"Prepare / output","\u8fd0\u884c\u4e2d":"Running","\u67e5\u770b\u5b9e\u9645\u8282\u70b9\u8017\u65f6":"View actual node timings","\u5c1a\u672a\u89c2\u6d4b\u5230\u672c\u9875\u53d1\u8d77\u7684\u4efb\u52a1\u3002":"No runs observed from this page yet.","\u5b9e\u9645\u6267\u884c\u8017\u65f6":"Measured execution time","\u4ec5\u8bb0\u5f55\u6d4f\u89c8\u5668\u6536\u5230\u7684\u5f00\u59cb\u3001\u6267\u884c\u4e0e\u7ed3\u675f\u4e8b\u4ef6\uff0c\u5305\u542b\u6a21\u578b\u52a0\u8f7d\u4e0e\u7f13\u5b58\u5dee\u5f02\uff0c\u4e0d\u662f\u7eafGPU\u8ba1\u65f6\u3002":"Records browser start, execution and end events, including model loading and cache differences. Not pure GPU timing.","\u8fd4\u56de\u521b\u4f5c":"Back to Create","\u5df2\u5b8c\u6210":"Completed","\u5931\u8d25":"Failed","\u5df2\u4e2d\u65ad":"Interrupted","\u4fdd\u5b58\u4e00\u91c7 AV \u5de5\u7a0b":"Save base AV project","\u4e00\u91c7\u5b8c\u6210\u540e\u53ef\u52a0\u8f7d\u5de5\u7a0b\u7eed\u91c7":"Resume from saved base","\u5de5\u7a0b\u5217\u8868":"Projects","\u67e5\u770b\u8f93\u51fa":"View results","\u68c0\u67e5\u5e76\u751f\u6210":"Check & generate","\u5df2\u4fdd\u5b58\u7684 H3 AV \u5de5\u7a0b":"Saved H3 AV projects","\u6253\u5f00 02_H3_Resume_Project\uff0c\u9009\u62e9\u5bf9\u5e94\u5de5\u7a0b\u540e\u8fdb\u884c\u4e8c\u91c7\u3002\u5f53\u524d\u521b\u4f5c\u5de5\u4f5c\u6d41\u4e0d\u4f1a\u88ab\u8986\u76d6\u3002\u7eed\u91c7\u4fdd\u7559\u4e00\u91c7\u5185\u5bb9\u4e0e\u97f3\u9891\uff0c\u4f46\u4e0d\u4fdd\u8bc1\u4e8c\u91c7\u9010\u50cf\u7d20\u4e00\u81f4\u3002":"Open 02_H3_Resume_Project and select a saved project to refine. The current creation workflow is not overwritten. Resume retains the base content and audio but does not guarantee pixel-identical refinement.","\u5237\u65b0":"Refresh","\u5c1a\u65e0\u5de5\u7a0b":"No saved projects","\u590d\u5236\u6587\u4ef6\u540d":"Copy filename","\u5df2\u590d\u5236":"Copied","\u5de5\u7a0b\u5217\u8868\u8bfb\u53d6\u5931\u8d25\uff1a":"Could not read projects: ","H3 Studio \u521b\u4f5c\u9762\u677f":"H3 Studio workspace","\u68c0\u67e5":"Check","\u8282\u70b9\u753b\u5e03":"Node canvas","\u521b\u4f5c\u9762\u677f":"Studio panel","\u68c0\u67e5\u671f\u95f4\u53c2\u6570\u53d8\u5316\uff0c\u8bf7\u91cd\u8bd5\u3002":"Parameters changed during preflight. Try again.","\u5237\u65b0\u5de5\u7a0b\u5217\u8868":"Refresh project list"};
const tr=s=>lang==="en"&&typeof s==="string"?(translations[s]??s):s;
function setLanguage(){lang=lang==="en"?"zh":"en";try{localStorage.setItem(H3_LANG_KEY,lang)}catch{};show();if(navButton)navButton.textContent=tr("\u521b\u4f5c\u9762\u677f");window.dispatchEvent(new Event("h3-studio-language"))}
const E=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=tr(text);return n};
const cfg=()=>app.graph?.extra?.h3StudioPanel?.version===6?app.graph.extra.h3StudioPanel:null;
const N=id=>app.graph?.getNodeById?.(String(id))||app.graph?.getNodeById?.(id);
const W=(id,k)=>N(id)?.widgets?.find(w=>w.name===k),V=(id,k)=>W(id,k)?.value,on=id=>N(id)?.mode===0;
function dirty(){app.graph?.change?.();app.canvas?.setDirty?.(true,true)}
function set(id,k,v,quiet=false){let before=referenceChange(id,k)?identityMap():null,n=N(id),w=W(id,k);if(!w)throw Error(tr("\u53c2\u6570\u4e0d\u5b58\u5728 ")+id+"/"+k);w.value=v;if(w.inputEl&&w.inputEl.value!==String(v))w.inputEl.value=String(v);if(!quiet){w.callback?.(v,app.canvas,n);dirty();if(before)referenceChanged(before);scheduleProbe();nativeSettings()}}
function enable(id,v,off=4){let before=Object.values(groups).flat().includes(id)?identityMap():null,n=N(id);if(n){n.mode=v?0:off;dirty();if(before)referenceChanged(before);scheduleProbe()}}
const titlePairs={"10":["\u4e8c\u91c7\u91c7\u6837\u5668","Refinement sampler"],"41":["\u53c2\u8003\u97f3\u9891 02","Audio reference 02"],"134":["\u53c2\u8003\u97f3\u9891 03","Audio reference 03"],"151":["\u653e\u5927\u500d\u7387","Upscale factor"],"135":["\u53c2\u8003\u89c6\u9891 01","Video reference 01"],"27":["\u53c2\u8003\u97f3\u9891 01","Audio reference 01"],"119":["\u4e8c\u91c7\u964d\u566a / \u8c03\u5ea6","Refinement denoise / scheduler"],"150":["\u4e00\u91c7\u6b65\u6570","Base steps"],"148":["\u4e8c\u91c7\u6b65\u6570\uff08\u5feb\u901f2 / \u8d28\u91cf4\uff09","Refine steps (preview 2 / final 4)"],"98":["\u4e8c\u91c7\u65f6\u95f4\u5206\u5757","Refinement temporal chunking"],"142":["\u65f6\u95f4\u5206\u5757\u5f00\u5173","Temporal chunk toggle"],"130":["\u53c2\u8003\u56fe 04","Image reference 04"],"132":["\u53c2\u8003\u56fe 05","Image reference 05"],"133":["\u53c2\u8003\u56fe 06","Image reference 06"],"139":["\u53c2\u8003\u56fe 01\u201309 \u5f00\u5173","Image reference 01\u201309 toggle"],"140":["\u97f3\u9891 01\u201303 \u5f00\u5173","Audio 01\u201303 toggle"],"141":["\u89c6\u9891 01\u201303 \u5f00\u5173","Video 01\u201303 toggle"],"120":["\u4e00\u4e8c\u91c7\u5bf9\u6bd4","Base / final compare"],"114":["\u6700\u7ec8\u89c6\u9891\u8f93\u51fa","Final video output"],"126":["\u4e00\u91c7\u9884\u89c8\u8f93\u51fa","Base preview output"],"128":["\u4e00\u91c7\u97f3\u9891\u89e3\u7801\uff08\u4e24\u4efd\u8f93\u51fa\u5171\u7528\uff09","Decode base audio (shared by both outputs)"],"24":["\u53c2\u8003\u56fe 01","Image reference 01"],"15":["\u53c2\u8003\u56fe 02","Image reference 02"],"123":["\u53c2\u8003\u56fe 03","Image reference 03"],"159":["\u53c2\u8003\u56fe 07","Image reference 07"],"160":["\u53c2\u8003\u56fe 08","Image reference 08"],"161":["\u4e00\u91c7\uff5c\u5df2\u4fee\u590d\u97f3\u9891\u7684\u53cc\u65f6\u949f\u91c7\u6837","Base dual-clock sampling / audio fixed"],"162":["\u6a21\u5f0f\u7b80\u4ecb","Mode guide"],"22":["SageAttention \u52a0\u901f\uff08\u53ef\u9009\uff09","SageAttention (optional)"],"129":["\u8f7b\u91cf\u5b9e\u65f6\u91c7\u6837\u9884\u89c8\uff08\u4e00\u3001\u4e8c\u91c7\uff09","Live sampling preview (base/refine)"],"164":["3D Latent \u653e\u5927","3D latent upscale"],"165":["\u4e8c\u91c7\u9ad8\u6e05","HD refinement"],"166":["04\uff5c\u8f93\u51fa\u5f00\u5173","04\uff5cOutput toggles"],"167":["\u52a0\u901f / \u4e00\u4e8c\u91c7\u5b9e\u65f6\u9884\u89c8","Acceleration / live preview"],"168":["\u56fe\u7247\u5f15\u7528","Image references"],"170":["\u97f3\u9891\u7ebf\u8def","Audio routing"],"171":["02 | \u4e3b\u63d0\u793a\u8bcd\uff08\u5168\u6a21\u5f0f\u5171\u7528\uff09","02 | Main prompt (all modes)"],"172":["\u5c3e\u5e27\uff08\u539f\u751f\u7ea6\u675f\uff09","Last frame (native constraint)"],"177":["\u4fdd\u5b58\u4e00\u91c7 video Latent","Save base video latent"],"178":["\u4fdd\u5b58\u4e00\u91c7 audio Latent","Save base audio latent"],"180":["01 | \u751f\u6210\u6a21\u5f0f / \u753b\u5e45 / \u65f6\u957f","01 | Mode / aspect / duration"],"181":["H3 | \u7edf\u4e00\u6761\u4ef6\u5165\u53e3","H3 | Condition hub"],"182":["\u53c2\u8003\u56fe 09","Image reference 09"],"183":["\u53c2\u8003\u89c6\u9891 02","Video reference 02"],"184":["\u53c2\u8003\u89c6\u9891 03","Video reference 03"],"185":["\u9996\u5e27\uff08\u539f\u751f\u7ea6\u675f\uff09","First frame (native constraint)"],"186":["\u5173\u952e\u5e27\u5f00\u5173","Keyframe toggles"],"188":["\u5355\u72ec\u4fdd\u5b58\u4e00\u91c7\u97f3\u9891","Save base audio separately"],"189":["\u70b9\u51fb\u9876\u90e8\u5bfc\u822a / \u6570\u5b57\u952e 1\u20139","Top navigation / keys 1\u20139"],"190":["1 | \u603b\u63a7","1 | Overview"],"191":["\u751f\u6210\u6a21\u5f0f / \u753b\u5e45","Mode / aspect"],"192":["\u4e3b\u63d0\u793a\u8bcd","Main prompt"],"193":["\u91c7\u6837\u6b65\u6570","Sampling steps"],"194":["\u4e8c\u91c7\u4e0e\u653e\u5927","Refinement & upscale"],"195":["05 / \u89c6\u9891\u8f93\u51fa","05 / Video output"],"196":["\u4e00\u91c7\u97f3\u9891 \u2192 \u4e24\u8def\u89c6\u9891\uff08\u56fa\u5b9a\uff09","Base audio \u2192 both videos (fixed)"],"197":["2 | \u56fe\u7247","2 | Images"],"198":["02 / \u56fe\u7247\u53c2\u8003","02 / Image references"],"199":["\u4e0a\u4f20\u56fe\u7247 \u2192 \u5de6\u4fa7\u5f00\u5173\u542f\u7528 \u2192 \u8fd4\u56de\u63d0\u793a\u8bcd","Upload image \u2192 enable \u2192 return to prompt"],"200":["1 \u8fd4\u56de\u603b\u63a7","1 Back to overview"],"201":["3 | \u89c6\u9891","3 | Video"],"202":["03 / \u89c6\u9891\u53c2\u8003","03 / Video references"],"203":["24 fps  /  \u89c6\u9891\u97f3\u8f68\u4e5f\u5360 Audio \u7f16\u53f7","24 fps / video soundtrack also receives an Audio tag"],"204":["07 / \u72ec\u7acb\u97f3\u9891\u53c2\u8003","07 / Separate audio references"],"205":["4 | \u9996\u5c3e\u5e27","4 | Keyframes"],"206":["04 / \u539f\u751f\u9996\u5c3e\u5e27","04 / Native keyframes"],"207":["\u603b\u63a7\uff1aFirst / last frame \u6216 Hybrid","Mode: First / last frame or Hybrid"],"208":["\u53ef\u4ec5\u542f\u7528\u9996\u5e27\u6216\u5c3e\u5e27","First or last frame alone is supported"],"209":["5 | \u8f93\u51fa","5 | Output"],"210":["09 / \u4e00\u4e8c\u91c7\u5bf9\u6bd4","09 / Base / final compare"],"211":["6 | \u6a21\u578b","6 | Models"],"212":["06 / \u6a21\u578b\u4e0e\u4e00\u91c7","06 / Models & base generation"],"213":["\u6a21\u578b\u52a0\u8f7d / \u53ef\u9009\u52a0\u901f","Model loading / optional acceleration"],"214":["\u6761\u4ef6\u7f16\u7801","Condition encoding"],"215":["\u4e00\u91c7 / \u97f3\u9891\u4fee\u590d","Base generation / audio fix"],"216":["08 / \u653e\u5927\u4e0e\u4e8c\u91c7","08 / Upscale & refinement"],"217":["\u4e8c\u91c7\u89c6\u9891","Refined video"],"218":["\u5206\u5757 / \u4e2d\u95f4\u6587\u4ef6","Chunking / intermediate files"],"219":["7 | \u97f3\u9891","7 | Audio"],"220":["8 | \u4e8c\u91c7","8 | Refine"],"221":["\u97f3\u8f68\u5728\u603b\u63a7\u5f00\u5173","Soundtrack toggle in overview"],"222":["Hybrid \u5c1a\u5f85\u751f\u6210\u9a8c\u8bc1","Hybrid generation not yet validated"],"223":["9 \u67e5\u770b\u4e00\u4e8c\u91c7\u5bf9\u6bd4","9 View base/final comparison"],"224":["\u6309\u9700\u542f\u7528\uff0c\u89c6\u9891\u97f3\u8f68\u4f18\u5148\u7f16\u53f7","Enable as needed; video soundtracks are numbered first"],"225":["\u5bf9\u6bd4\u9700\u540c\u65f6\u542f\u7528\u4e24\u8def\u8f93\u51fa\uff1b5 \u8fd4\u56de\u8f93\u51fa\u7ba1\u7406","Compare needs both outputs enabled; 5 Back to outputs"],"226":["9 | \u5bf9\u6bd4","9 | Compare"],"227":["\u98ce\u683c / \u753b\u9762\u7ea6\u675f\uff08\u53ef\u9009\uff09","Style / visual constraints (optional)"],"228":["\u5408\u5e76\u4e3b\u63d0\u793a\u8bcd\u4e0e\u98ce\u683c\u7ea6\u675f","Combine prompt & style constraints"],"229":["\u7a7a\u95f4\u5206\u5757\uff08\u53ef\u9009\uff0c\u5b9e\u9a8c\uff09","Spatial tiling (optional, experimental)"],"230":["\u667a\u80fd\u65f6\u95f4\u5206\u5757","Adaptive temporal chunking"],"231":["\u4e8c\u91c7\u72ec\u7acb\u6ce8\u610f\u529b","Independent refinement attention"],"232":["\u4e00\u91c7 AV \u5de5\u7a0b\u4fdd\u5b58","Save base AV project"]};
const titleOf=id=>{const t=N(id)?.title||String(id),pair=titlePairs[id];return pair?.includes(t)?pair[lang==="en"?1:0]:t};
function btn(t,f,c=""){const b=E("button",c,t);b.type="button";b.onclick=f;return b}
function msg(s,t=""){notice=s;noticeType=t;const n=root?.querySelector(".h3-notice");if(n){n.textContent=tr(s);n.dataset.kind=t}}
function section(p,t,s){let x=E("section","h3-section");x.append(E("h3","",t));if(s)x.append(E("p","h3-muted",s));p.append(x);return x}
function grid(p,c="h3-fields"){const x=E("div",c);p.append(x);return x}
const PARAM_HELP={
 "180:quality":"\u4e00\u91c7\u7684\u603b\u50cf\u7d20\u91cf\uff0c\u4e0d\u662f\u6700\u7ec8\u6e05\u6670\u5ea6\u3002MP = \u767e\u4e07\u50cf\u7d20\uff1b\u8d8a\u9ad8\u8d8a\u7ec6\u81f4\uff0c\u4f46\u8017\u65f6\u548c\u5185\u5b58\u8d1f\u8f7d\u4e5f\u66f4\u5927\u3002",
 "180:custom_mp":"\u7528\u767e\u4e07\u50cf\u7d20\u6307\u5b9a\u57fa\u7840\u753b\u9762\u5927\u5c0f\uff0c\u5177\u4f53\u5bbd\u9ad8\u53d6\u51b3\u4e8e\u753b\u5e45\u3002",
 "180:ratio":"\u81ea\u52a8\u6a21\u5f0f\u8ddf\u968f\u53c2\u8003\u7d20\u6750\uff1b\u81ea\u5b9a\u4e49\u50cf\u7d20\u5c3a\u5bf8\u4e0d\u518d\u53d7MP\u63a7\u5236\u3002",
 "180:seconds":"\u76ee\u6807\u79d2\u6570\uff1bH3\u6309\u652f\u6301\u7684\u5e27\u6570\u5411\u4e0a\u5bf9\u9f50\uff0c\u4ee5\u4e0b\u65b9\u5b9e\u9645\u65f6\u957f\u4e3a\u51c6\u3002",
 "180:reference_detail":"\u9ed8\u8ba4\u5339\u914d\u57fa\u7840\u753b\u9762\u5c3a\u5bf8\u3002\u66f4\u9ad8\u53c2\u8003\u7ec6\u8282\u53ef\u589e\u52a0\u53c2\u8003\u4fe1\u606f\uff0c\u4e5f\u4f1a\u589e\u52a0\u8ba1\u7b97\u8d1f\u8f7d\u3002",
 "180:reference_video_audio":"\u8ba9\u89c6\u9891\u53c2\u8003\u7684\u58f0\u97f3\u53c2\u4e0e\u751f\u6210\uff1b\u4e0d\u662f\u539f\u97f3\u9891\u76f4\u63a5\u62fc\u63a5\u5230\u6210\u7247\u3002",
 "150:value":"\u751f\u6210\u52a8\u4f5c\u3001\u6784\u56fe\u548c\u97f3\u9891\u7684\u4e3b\u8981\u6b65\u9aa4\u3002\u5f53\u524d Turbo4 \u5efa\u8bae4\u6b65\uff0c\u4e0d\u662f\u6b65\u6570\u8d8a\u9ad8\u6548\u679c\u5fc5\u7136\u8d8a\u597d\u3002",
 "165:boolean":"\u5173\u95ed\u65f6\u8f93\u51fa\u57fa\u7840\u89c6\u9891\uff1b\u5f00\u542f\u540e\u7ee7\u7eed\u7ec6\u5316\u753b\u9762\uff0c\u97f3\u9891\u4ecd\u6765\u81ea\u57fa\u7840\u751f\u6210\u3002",
 "148:value":"\u7ec6\u5316\u9636\u6bb5\u7684\u8fed\u4ee3\u6b21\u6570\u3002\u5e38\u75282\u6b65\u8bd5\u6548\u679c\uff0c4\u6b65\u6210\u7247\uff1b\u66f4\u591a\u6b65\u8017\u65f6\u66f4\u957f\u3002",
 "164:boolean":"\u4f7f\u7528 H3 \u4e13\u7528\u6f5c\u7a7a\u95f4\u653e\u5927\u5668\uff0c\u5728\u7ec6\u5316\u4e4b\u524d\u63d0\u5347\u753b\u9762\u5c3a\u5bf8\u3002",
 "151:value":"2\u500d\u662f\u5bbd\u3001\u9ad8\u5404\u00d72\uff0c\u603b\u50cf\u7d20\u91cf\u00d74\u3002\u5b9e\u9645\u6700\u7ec8\u5c3a\u5bf8\u89c1\u5de6\u4fa7\u3002",
 "119:denoise":"\u7ec6\u5316\u65f6\u5141\u8bb8\u6539\u53d8\u539f\u753b\u9762\u7684\u7a0b\u5ea6\u3002\u4f4e\u503c\u66f4\u4fdd\u7559\u4e00\u91c7\uff0c\u9ad8\u503c\u66f4\u53ef\u80fd\u6539\u53d8\u4eba\u7269\u3001\u7eb9\u7406\u548c\u52a8\u4f5c\u3002\u9ed8\u8ba40.25\uff0c\u5efa\u8bae\u5c0f\u5e45\u8c03\u6574\u3002",
 "98:chunk_length":"\u6bcf\u6b21\u7ec6\u5316\u7684\u6700\u957f\u65f6\u95f4\u6bb5\uff1b\u66f4\u5c0f\u80fd\u51cf\u5c11\u5355\u6bb5\u8d1f\u8f7d\uff0c\u4f46\u589e\u52a0\u91cd\u590d\u8ba1\u7b97\u300285\u5e27\u662f\u76ee\u524d\u5b9e\u6d4b\u63a8\u8350\u3002",
 "98:temporal_overlap":"\u76f8\u90bb\u4e24\u6bb5\u5171\u540c\u8ba1\u7b97\u7684\u5e27\u6570\uff0c\u7528\u4e8e\u51cf\u5c11\u62fc\u63a5\u8df3\u53d8\u3002\u9ed8\u8ba417\u5e27\u3002",
 "98:anchor_strength":"\u4e0b\u4e00\u6bb5\u7684\u8d77\u70b9\u4f9d\u8d56\u4e0a\u4e00\u6bb5\u753b\u9762\u7684\u7ea6\u675f\u5f3a\u5ea6\u3002\u9ed8\u8ba40.99\uff0c\u901a\u5e38\u4e0d\u7528\u8c03\u6574\u3002",
 "230:token_budget":"\u81ea\u52a8\u5206\u6bb5\u7684\u8ba1\u7b97\u89c4\u6a21\u4e0a\u9650\u53c2\u8003\u503c\uff0c\u4e0d\u662f\u663e\u5b58MB\u3002\u51cf\u5c0f\u53ef\u80fd\u5206\u66f4\u591a\u6bb5\uff0c\u4e0d\u4fdd\u8bc1\u66f4\u5feb\u3002",
 "230:max_chunk":"\u81ea\u52a8\u5206\u6bb5\u4e0d\u8d85\u8fc7\u8fd9\u4e2a\u5e27\u6570\u4e0a\u9650\uff1b\u6bcf\u6bb5\u5b9e\u9645\u957f\u5ea6\u7531\u8ba1\u7b97\u89c4\u6a21\u51b3\u5b9a\u3002",
 "229:token_budget":"\u753b\u9762\u5206\u533a\u7684\u8ba1\u7b97\u89c4\u6a21\u53c2\u8003\u503c\uff0c\u548c\u65f6\u95f4\u5206\u6bb5\u7684\u9884\u7b97\u662f\u4e24\u4e2a\u72ec\u7acb\u53c2\u6570\u3002",
 "231:attention":"\u9009\u62e9\u7ec6\u5316\u9636\u6bb5\u7684\u5e95\u5c42\u8ba1\u7b97\u65b9\u5f0f\u3002\u9ed8\u8ba4\u8ddf\u968f\u57fa\u7840\u751f\u6210\uff0c\u5355\u72ec\u7ec4\u5408\u5c1a\u672a\u5b8c\u6210\u957f\u5e8f\u5217\u5bf9\u7167\u3002"
};
let helpOpen=new Set();
function field(p,label,id,k,o={}){
 let l=E("label","h3-field"),w=W(id,k),x;l.append(E("span","h3-label",label));
 if(o.choices){x=E("select");for(const [v,t] of o.choices){let a=E("option","",t);a.value=v;x.append(a)}x.value=w?.value??"";x.onchange=()=>{set(id,k,x.value);if(o.refresh)render()}}
 else if(o.check){x=E("input");x.type="checkbox";x.checked=!!w?.value;x.onchange=()=>{set(id,k,x.checked);if(o.refresh)render()}}
 else{x=E("input");x.type="number";x.step=o.step??1;if(o.min!==undefined)x.min=o.min;if(o.max!==undefined)x.max=o.max;x.value=w?.value??"";x.onchange=()=>{let v=Number(x.value);if(!Number.isFinite(v)||x.value===""){x.value=w?.value??"";return}if(o.min!==undefined)v=Math.max(o.min,v);if(o.max!==undefined)v=Math.min(o.max,v);set(id,k,v);x.value=v;if(o.refresh)render()}}
 x.disabled=!w;l.append(x);p.append(l);
 const key=id+":"+k,tip=PARAM_HELP[key];if(tip){
  const h=E("div","h3-param-help"),t=btn("?",()=>{if(helpOpen.has(key))helpOpen.delete(key);else helpOpen.add(key);note.hidden=!helpOpen.has(key);t.setAttribute("aria-expanded",String(!note.hidden))},"h3-help-toggle");
  const note=E("p","h3-help-note",tip);note.hidden=!helpOpen.has(key);t.title=tr(label)+tr(" \u00b7 \u53c2\u6570\u8bf4\u660e");t.setAttribute("aria-label",t.title);t.setAttribute("aria-expanded",String(!note.hidden));
  l.replaceWith(h);h.append(l,t,note)
 }else if(id===180||id===150||id===148||id===151||id===119){const h=E("div","h3-param-help");l.replaceWith(h);h.append(l)}
 return x
}
function toggle(p,t,v,f){const l=E("label","h3-toggle"),x=E("input");x.type="checkbox";x.checked=!!v;x.onchange=()=>f(x.checked);l.append(x,E("span","",t));p.append(l);return x}
function refs(){
 const m=V(180,"mode"),p=[],v=[],a=[],r=m==="Multi-reference"||m==="Hybrid (experimental)",k=m==="First / last frame"||m==="Hybrid (experimental)";
 if(k)for(const id of groups.frames)if(on(id))p.push({id,g:"frames"});
 if(r){for(const id of groups.images)if(on(id))p.push({id,g:"images"});for(const id of groups.videos)if(on(id)){v.push({id,g:"videos"});if(V(180,"reference_video_audio"))a.push({id,g:"videos",track:true})}for(const id of groups.audio)if(on(id))a.push({id,g:"audio"})}
 return [...p.map((o,i)=>({...o,tag:"<Picture "+(i+1)+">"})),...v.map((o,i)=>({...o,tag:"<Video "+(i+1)+">"})),...a.map((o,i)=>({...o,tag:"<Audio "+(i+1)+">"}))]
}
function insert(t){let s=String(V(171,"value")??""),i=cursor===null?s.length:Math.min(cursor,s.length),a=s.slice(0,i),b=s.slice(i),x=(a&&!/\s$/.test(a)?" ":"")+t+(b&&!/^\s/.test(b)?" ":"");set(171,"value",a+x+b);cursor=i+x.length;msg(tr("\u5df2\u63d2\u5165 ")+t+tr("\uff1b\u7d20\u6750\u542f\u505c\u540e\u8bf7\u6838\u5bf9\u7f16\u53f7\u3002"));if(tab==="create")render()}
function tagRow(p,items,full=false){let r=grid(p,"h3-tags");if(!items.length)r.append(E("span","h3-muted",tr("\u6682\u65e0\u5f15\u7528")));for(const x of items)r.append(btn(x.tag+(full?" \u00b7 "+titleOf(x.id):"")+(x.track?tr(" \u97f3\u8f68"):""),()=>insert(x.tag),"h3-chip"))}
function textArea(p,t,id,rows,placeholder){let l=E("label","h3-textlabel",t),a=E("textarea");a.rows=rows;a.style.fontWeight="400";a.value=String(V(id,"value")??"");a.placeholder=tr(placeholder);a.oninput=()=>{set(id,"value",a.value,true);if(id===171)cursor=a.selectionStart};a.onblur=()=>{set(id,"value",a.value);if(id===171)cursor=a.selectionStart};a.onselect=()=>{if(id===171)cursor=a.selectionStart};l.append(a);p.append(l)}
function preset(k){
 const a={draft:["Draft 0.2 MP",false,false,4,2,2,.2],standard:["Standard 0.3 MP",true,true,4,4,2,.25],high:["High 0.5 MP",true,true,4,4,2,.25]}[k];
 for(const [id,key,v] of [[180,"quality",a[0]],[165,"boolean",a[1]],[164,"boolean",a[2]],[150,"value",a[3]],[148,"value",a[4]],[151,"value",a[5]],[119,"denoise",a[6]]])set(id,key,v);
 msg(k==="high"?tr("\u9ad8\u6e05\u6d4b\u8bd5\uff1a0.5MP / 2x\uff1b8GB \u663e\u5b58\u9700\u6ce8\u610f\u8017\u65f6\u548c\u5185\u5b58\u3002"):tr("\u5df2\u5e94\u7528\u9884\u8bbe\uff0c\u53ef\u7ee7\u7eed\u624b\u52a8\u4fee\u6539\u3002"));render()
}

function referenceChange(id,k){return id===180&&["mode","reference_video_audio"].includes(k)||Object.values(groups).flat().includes(id)&&["image","video","audio"].includes(k)}
function identityMap(){return Object.fromEntries(refs().map(r=>[r.tag,{id:r.id,track:!!r.track,file:String(V(r.id,keys[r.g])||"")}]))}
const ident=x=>x?JSON.stringify([x.id,x.track,x.file]):"";
function referenceChanged(before){const after=identityMap();if(JSON.stringify(before)!==JSON.stringify(after)&&!refBaseline)refBaseline=before}
const tagPattern=/<(Picture|Video|Audio)\s+(\d+)>/gi;
function canonical(m){return "<"+m[1][0].toUpperCase()+m[1].slice(1).toLowerCase()+" "+Number(m[2])+">"}
function changedReferences(){if(!refBaseline)return [];const after=identityMap(),all=String(V(171,"value")||"")+"\n"+String(V(config.constraint,"value")||""),list=[];for(const m of all.matchAll(tagPattern)){const t=canonical(m),old=refBaseline[t];if(old&&ident(old)!==ident(after[t])){const next=Object.keys(after).find(k=>ident(after[k])===ident(old));if(!list.some(x=>x.tag===t))list.push({tag:t,next,old})}}return list}
function referenceReview(parent){
 const changes=changedReferences();if(!changes.length)return;
 const a=section(parent,tr("\u53c2\u8003\u5f15\u7528\u5df2\u53d8\u5316"));
 for(const x of changes)a.append(E("p","h3-muted",x.tag+" \u2192 "+(x.next||tr("\u539f\u7d20\u6750\u5df2\u79fb\u9664 / \u66ff\u6362"))));
 if(changes.every(x=>x.next))a.append(btn(tr("\u6309\u539f\u7d20\u6750\u8eab\u4efd\u66f4\u65b0\u6807\u7b7e"),()=>{const map=Object.fromEntries(changes.map(x=>[x.tag,x.next]));for(const id of [171,config.constraint])set(id,"value",String(V(id,"value")||"").replace(tagPattern,(...args)=>map[canonical(args)]||args[0]));refBaseline=null;msg(tr("\u5df2\u66f4\u65b0\u6807\u7b7e\uff0c\u539f\u63d0\u793a\u8bcd\u5176\u4f59\u5185\u5bb9\u4fdd\u7559\u3002"));render()}));
 a.append(btn(tr("\u5df2\u624b\u52a8\u68c0\u67e5\u63d0\u793a\u8bcd"),()=>{refBaseline=null;msg(tr("\u5df2\u786e\u8ba4\u5f53\u524d\u5f15\u7528\u7f16\u53f7\u3002"));render()}))
}
function probePayload(){
 const settings=Object.fromEntries(["mode","ratio","quality","custom_mp","custom_width","custom_height","seconds","reference_detail","reference_video_audio"].map(k=>[k,V(180,k)]));
 const media=[],seen=new Set();
 for(const r of refs()){if(seen.has(r.id))continue;seen.add(r.id);let x={id:r.id,kind:keys[r.g],name:V(r.id,keys[r.g])};if(r.g==="videos"){for(const k of ["force_rate","custom_width","custom_height","skip_first_frames","frame_load_cap","select_every_nth"])x[k]=Number(V(r.id,k)||0);x.use_audio=!!settings.reference_video_audio}media.push(x)}
 return {settings,media,second:!!V(165,"boolean"),upscale:!!V(164,"boolean"),scale:Number(V(151,"value")||2),align:Number(V(118,"align")||32)}
}
async function inspectNow(){
 const g=graph,key=JSON.stringify(probePayload()),seq=++probeSeq;
 try{const r=await api.fetchApi("/mazko/h3/r4/inspect",{method:"POST",headers:{"Content-Type":"application/json"},body:key});if(!r.ok)throw Error("HTTP "+r.status);const x=await r.json();if(g!==graph||seq!==probeSeq||key!==JSON.stringify(probePayload()))return null;probe=x;drawProbe();return x}
 catch(e){if(g===graph&&seq===probeSeq){probe=null;drawProbe()}return null}
}
function scheduleProbe(){if(!config)return;clearTimeout(probeTimer);probeTimer=setTimeout(inspectNow,180)}
function drawProbe(){
 const box=root?.querySelector(".h3-effective");if(!box)return;box.replaceChildren();
 const p=probe;if(!p){box.append(E("span","h3-muted",tr("\u6b63\u5728\u786e\u8ba4\u8f93\u51fa\u5c3a\u5bf8\u2026")));return}
 if(p.width&&p.final){
  box.append(E("span","h3-muted",tr("\u6700\u7ec8\u89c6\u9891\u5c3a\u5bf8")),E("strong","h3-dim",p.final.join(" \u00d7 ")+" px"));
  box.append(E("span","h3-muted",tr("\u57fa\u7840\u753b\u9762 ")+p.width+" \u00d7 "+p.height+" px"+(V(165,"boolean")&&V(164,"boolean")?"  \u2192  "+V(151,"value")+tr("\u00d7 \u653e\u5927"):tr("  \u00b7  \u4e0d\u653e\u5927"))));
 }else box.append(E("span","h3-muted",tr("\u7d20\u6750\u7f3a\u5931\uff0c\u65e0\u6cd5\u786e\u5b9a\u81ea\u52a8\u753b\u5e45")));
 box.append(E("span","h3-muted",tr("\u5b9e\u9645 ")+p.seconds.toFixed(3)+tr(" \u79d2  \u00b7  24 fps  \u00b7  ")+p.frames+tr(" \u5e27")));
 if(p.width&&p.final&&V(165,"boolean")){
  const d=E("details");d.append(E("summary","",tr("\u8ba1\u7b97\u89c4\u6a21\u53c2\u8003")));
  const factor=p.final[0]*p.final[1]*p.frames*Number(V(148,"value"))/(768*576*124*4);
  d.append(E("p","h3-muted",tr("\u57fa\u7840 ")+(p.width*p.height/1e6).toFixed(3)+tr(" MP / \u6700\u7ec8 ")+(p.final[0]*p.final[1]/1e6).toFixed(3)+" MP"),E("p","h3-muted",tr("\u7ec6\u5316\u50cf\u7d20\u00d7\u5e27\u00d7\u6b65\u6570\uff1a")+factor.toFixed(2)+tr("\u00d7 \u57fa\u51c6\uff08\u975e\u8017\u65f6\u500d\u6570\uff09")));box.append(d)
 }
 if(p.errors.length)box.append(E("span","h3-muted",tr("\u5b58\u5728 ")+p.errors.length+tr(" \u9879\u7d20\u6750\u95ee\u9898")))
}

function nativeSettings(){
 const n=N(180);if(!cfg()||!n)return;
 const r=V(180,"ratio"),q=V(180,"quality"),m=V(180,"mode"),ref=m==="Multi-reference"||m==="Hybrid (experimental)";
 const show={quality:r!=="Custom size",custom_mp:r!=="Custom size"&&q==="Custom MP",custom_width:["Custom ratio","Custom size"].includes(r),custom_height:["Custom ratio","Custom size"].includes(r),reference_detail:ref,reference_video_audio:ref};
 let changed=false;
 for(const [k,visible] of Object.entries(show)){
  const w=W(180,k);if(!w)continue;
  if(!w._h3Orig)w._h3Orig={hidden:w.hidden};
  if(w.hidden===visible||w.hidden==null&&!visible){w.hidden=!visible;changed=true}
  const labels={quality:"Quality",custom_mp:"Custom MP",custom_width:"Custom W / ratio W",custom_height:"Custom H / ratio H",reference_detail:"Reference detail",reference_video_audio:"Video reference soundtrack"};const row=[...document.querySelectorAll('[node-id="180"]')].find(el=>el.querySelector(':scope > [data-testid="widget-layout-field-label"]')?.textContent.trim()===labels[k]&&el.children.length<=3)||document.querySelector('[node-id="180"][node-type="MazkoH3MasterSettings"]:has([aria-label="'+k+'"])');
  if(row){row.dataset.h3R4Control=k;row.style.display=visible?"":"none"}
 }
 if(changed){let h=n.computeSize?.()[1];if(Number.isFinite(h))n.setSize([n.size[0],h]);app.canvas?.setDirty?.(true,true)}
}
function planName(){
 if(!V(165,"boolean"))return tr("\u4ec5\u57fa\u7840\u751f\u6210");
 return (V(164,"boolean")?tr("\u653e\u5927 + "):"")+tr("\u7ec6\u5316 ")+V(148,"value")+tr("\u6b65")
}
function applyPlan(k){
 if(k==="draft"){set(165,"boolean",false);if(!on(126)&&!on(114))enable(126,true,2);if(on(126)&&on(114))enable(114,false,2);if(on(120))enable(120,false,2)}
 else{set(165,"boolean",true);set(164,"boolean",true);set(150,"value",4);set(148,"value",k==="fast"?2:4);enable(114,true,2)}
 msg(tr("\u5207\u6362\u751f\u6210\u9636\u6bb5\u4e0e\u8f93\u51fa\uff1b\u6210\u7247\u65b9\u6848\u5f00\u542f\u653e\u5927\uff0c\u57fa\u7840\u751f\u6210\u4e3a4\u6b65\u3002\u4fdd\u7559\u753b\u5e45\u3001\u50cf\u7d20\u91cf\u3001\u500d\u7387\u3001\u91cd\u7ed8\u5f3a\u5ea6\u548c\u5f15\u64ce\u8bbe\u7f6e\u3002"));render()
}
function engineName(){
 const chunk=on(98)?Number(V(98,"chunk_length")):0;
 return (on(22)?"SageAttention":"PyTorch")+tr(" / \u7ec6\u5316 ")+(V(config.attention,"attention")==="Follow first"?(on(22)?"SageAttention":"PyTorch"):V(config.attention,"attention"))+(V(config.adaptive,"strategy")==="Adaptive"&&chunk?tr(" / \u667a\u80fd"):(chunk?" / "+chunk+tr(" \u5e27"):tr(" / \u4e0d\u5206\u5757")))+(on(config.spatial)?tr(" + \u7a7a\u95f4\u5206\u5757"):"")
}
function enginePlan(k){
 set(config.attention,"attention","Follow first");set(config.adaptive,"strategy","Manual");
 if(k==="sage85"||k==="stock85"){enable(22,k==="sage85");enable(98,true);set(98,"chunk_length",85);set(98,"temporal_overlap",17);set(98,"anchor_strength",.99);enable(config.spatial,false)}
 else if(k==="stock153"){enable(22,false);enable(98,true);set(98,"chunk_length",153);set(98,"temporal_overlap",17);set(98,"anchor_strength",.99);enable(config.spatial,false)}
 msg(tr("\u4ec5\u5207\u6362\u5f15\u64ce\u548c\u5206\u5757\uff0c\u4e0d\u6539\u753b\u5e45\u3001\u91c7\u6837\u6b65\u6570\u3001\u653e\u5927\u500d\u7387\u548c\u964d\u566a\u3002"));render()
}
function pixelBudget(mp){
 if(V(180,"ratio")==="Custom size"){msg(tr("\u5f53\u524d\u4f7f\u7528\u56fa\u5b9a\u50cf\u7d20\u5c3a\u5bf8\uff0c\u5148\u9009\u62e9\u81ea\u52a8\u6216\u6bd4\u4f8b\u6a21\u5f0f\u518d\u8c03\u6574 MP\u3002"),"error");return}
 const q={.2:"Draft 0.2 MP",.3:"Standard 0.3 MP",.5:"High 0.5 MP"}[mp]||"Custom MP";
 if(q==="Custom MP")set(180,"custom_mp",mp);
 set(180,"quality",q);msg(tr("\u53ea\u8c03\u6574\u50cf\u7d20\u9884\u7b97\uff0c\u91c7\u6837\u6b65\u6570\u548c\u653e\u5927\u500d\u7387\u4e0d\u53d8\u3002"));render()
}
function advanced(p){
 const d=E("details");d.open=advancedOpen;d.ontoggle=()=>{if(d.isConnected)advancedOpen=d.open};d.append(E("summary","",tr("\u9ad8\u7ea7\u5206\u6bb5 / \u663e\u5b58\u8c03\u6574")));
 const f=grid(d);
 if(V(165,"boolean")){
 toggle(f,tr("\u6309\u65f6\u95f4\u5206\u6bb5\u5904\u7406"),on(98),v=>{enable(98,v);render()});
 if(on(98)){if(V(config.adaptive,"strategy")==="Manual")field(f,tr("\u6bcf\u6bb5\u957f\u5ea6\uff08\u5e27\uff09"),98,"chunk_length",{min:17,max:100000,step:17});field(f,tr("\u76f8\u90bb\u6bb5\u91cd\u53e0\uff08\u5e27\uff09"),98,"temporal_overlap",{min:0,max:100000,step:17});field(f,tr("\u6bb5\u95f4\u8854\u63a5\u5f3a\u5ea6"),98,"anchor_strength",{min:0,max:1,step:.01})}
 toggle(f,tr("\u753b\u9762\u5206\u533a\u5904\u7406\uff08\u5b9e\u9a8c\uff09"),on(config.spatial),v=>{enable(config.spatial,v);render()});
 if(on(config.spatial)){field(f,tr("\u5206\u533a\u8ba1\u7b97\u9884\u7b97 (Token)"),config.spatial,"token_budget",{min:4096,max:1000000,step:1024});f.append(E("p","h3-muted",tr("\u8f83\u5c0f token \u9884\u7b97\u53ef\u964d\u4f4e\u5355\u5757\u8d1f\u8f7d\uff0c\u4e0d\u4fdd\u8bc1\u66f4\u5feb\u3002")))}
 }
 for(const [id,label] of [[129,tr("\u5b9e\u65f6\u9884\u89c8")]])toggle(f,label,on(id),v=>{enable(id,v);render()});
 const row=grid(f,"h3-actions");for(const [v,t] of [[-1,tr("\u968f\u673a")],[-2,tr("\u9012\u589e")],[-3,tr("\u9012\u51cf")]])row.append(btn(t,()=>{let w=N(12)?.widgets?.[0];if(w){w.value=v;dirty();render()}}));
 row.append(btn(tr("\u4e0a\u6b21\u79cd\u5b50"),()=>{let n=N(12);if(Number.isFinite(n?.lastSeed)&&n.lastSeed>=0){n.widgets[0].value=n.lastSeed;dirty();render()}else msg(tr("\u5f53\u524d\u4f1a\u8bdd\u6ca1\u6709\u4e0a\u6b21\u79cd\u5b50\u3002"))}));
 p.append(d)
}

function createPage(p){
 const r=grid(p,"h3-create"),a=section(r,tr("\u57fa\u7840\u8bbe\u7f6e")),b=section(r,tr("\u63d0\u793a\u8bcd")),c=section(r,tr("\u91c7\u6837\u4e0e\u8f93\u51fa"));
 const f=grid(a);
 field(f,tr("\u751f\u6210\u6a21\u5f0f"),180,"mode",{choices:Object.entries(modeLabels),refresh:true});
 field(f,tr("\u753b\u5e45"),180,"ratio",{choices:["Auto (reference)","1:1","4:3","3:4","3:2","2:3","16:9","9:16","21:9","9:21","2:1","1:2","Custom ratio","Custom size"].map(x=>[x,x==="Auto (reference)"?tr("\u8ddf\u968f\u53c2\u8003\u7d20\u6750"):x==="Custom ratio"?tr("\u81ea\u5b9a\u4e49\u6bd4\u4f8b"):x==="Custom size"?tr("\u81ea\u5b9a\u4e49\u5c3a\u5bf8 (px)"):x]),refresh:true});
 if(V(180,"ratio")!=="Custom size")field(f,tr("\u57fa\u7840\u753b\u9762\u50cf\u7d20\u91cf"),180,"quality",{choices:Object.entries(qualityLabels),refresh:true});field(f,tr("\u65f6\u957f / \u79d2"),180,"seconds",{min:.2,max:15,step:.1});
 if(V(180,"ratio")!=="Custom size"&&V(180,"quality")==="Custom MP")field(f,tr("\u81ea\u5b9a\u4e49\u50cf\u7d20\u91cf (MP)"),180,"custom_mp",{min:.1,max:4,step:.05});
 if(["Custom size","Custom ratio"].includes(V(180,"ratio"))){field(f,V(180,"ratio")==="Custom size"?tr("\u57fa\u7840\u5bbd\u5ea6 (px)"):tr("\u6bd4\u4f8b\u5bbd"),180,"custom_width",{min:1,max:16384});field(f,V(180,"ratio")==="Custom size"?tr("\u57fa\u7840\u9ad8\u5ea6 (px)"):tr("\u6bd4\u4f8b\u9ad8"),180,"custom_height",{min:1,max:16384})}
 if(["Multi-reference","Hybrid (experimental)"].includes(V(180,"mode"))){field(f,tr("\u53c2\u8003\u7d20\u6750\u6e05\u6670\u5ea6"),180,"reference_detail",{choices:[["match",tr("\u5339\u914d\u57fa\u7840\u753b\u9762")],["max",tr("\u66f4\u591a\u53c2\u8003\u7ec6\u8282")]]});field(f,tr("\u53c2\u8003\u89c6\u9891\u7684\u58f0\u97f3"),180,"reference_video_audio",{check:true,refresh:true})}
 if(V(180,"ratio")!=="Custom size"){const p=grid(a,"h3-actions");for(const mp of [.1,.2,.3,.5]){const active=({"Draft 0.2 MP":.2,"Standard 0.3 MP":.3,"High 0.5 MP":.5}[V(180,"quality")]??Number(V(180,"custom_mp")))===mp;p.append(btn(mp.toFixed(1)+" MP",()=>pixelBudget(mp),active?"h3-primary":""))}}
 a.append(E("div","h3-effective"));drawProbe();scheduleProbe();
 a.append(E("p","h3-muted",tr("\u91c7\u6837\u65b9\u6848\uff1a")+planName()));let z=grid(a,"h3-actions");z.append(btn(tr("\u5feb\u901f\u9884\u89c8"),()=>applyPlan("draft")),btn(tr("\u8f7b\u91cf\u7ec6\u5316 2\u6b65"),()=>applyPlan("fast")),btn(tr("\u6210\u7247\u7ec6\u5316 4\u6b65"),()=>applyPlan("standard")));
 textArea(b,tr("\u4e3b\u63d0\u793a\u8bcd"),171,13,tr("\u52a8\u4f5c\u3001\u955c\u5934\u3001\u753b\u9762\u3001\u58f0\u97f3"));tagRow(b,refs(),true);referenceReview(b);textArea(b,tr("\u98ce\u683c / \u753b\u9762\u7ea6\u675f"),config.constraint,4,tr("\u4f8b\u5982\uff1aKeep the original stylized 3D rendering and existing typography unchanged."));
 b.append(E("p","h3-muted",tr("\u4e0d\u662f\u72ec\u7acb\u8d1f\u9762\u63d0\u793a\u8bcd\u3002\u7559\u7a7a\u65f6\u4e3b\u63d0\u793a\u8bcd\u539f\u6837\u4f20\u5165\u6a21\u578b\u3002")));
 const q=grid(c);field(q,tr("\u57fa\u7840\u751f\u6210\u6b65\u6570"),150,"value",{min:1,max:100,refresh:true});field(q,tr("\u542f\u7528\u7ec6\u5316\u5904\u7406"),165,"boolean",{check:true,refresh:true});
 if(V(165,"boolean")){field(q,tr("\u7ec6\u5316\u6b65\u6570"),148,"value",{min:1,max:100,refresh:true});field(q,tr("\u9ad8\u6e05\u653e\u5927"),164,"boolean",{check:true,refresh:true});if(V(164,"boolean"))field(q,tr("\u653e\u5927\u500d\u7387"),151,"value",{min:1,max:4,step:.05});field(q,tr("\u7ec6\u5316\u91cd\u7ed8\u5f3a\u5ea6"),119,"denoise",{min:.01,max:1,step:.01})}
 if(V(165,"boolean")){
 const eng=section(c,tr("\u751f\u6210\u6027\u80fd\u65b9\u6848"));
 eng.append(E("p","h3-muted",engineName()));
 eng.append(E("p","h3-muted",tr("\u65e5\u5e38\u4f7f\u7528\u5b9e\u6d4b\u63a8\u8350\uff1b\u9047\u5230\u753b\u9762\u5f02\u5e38\u65f6\u5c1d\u8bd5\u517c\u5bb9\u6a21\u5f0f\u3002")));
 const er=grid(eng,"h3-actions");
 er.append(btn(tr("\u5b9e\u6d4b\u63a8\u8350"),()=>enginePlan("sage85"),on(22)&&on(98)&&Number(V(98,"chunk_length"))===85&&!on(config.spatial)&&V(config.attention,"attention")==="Follow first"&&V(config.adaptive,"strategy")==="Manual"?"h3-primary":""),btn(tr("\u517c\u5bb9\u6a21\u5f0f"),()=>enginePlan("stock85"),!on(22)&&on(98)&&Number(V(98,"chunk_length"))===85&&!on(config.spatial)&&V(config.attention,"attention")==="Follow first"&&V(config.adaptive,"strategy")==="Manual"?"h3-primary":""));
 const ed=E("details");ed.open=engineOpen;ed.ontoggle=()=>{if(ed.isConnected)engineOpen=ed.open};ed.append(E("summary","",tr("\u9ad8\u7ea7\u5f15\u64ce / \u81ea\u52a8\u5206\u6bb5")));eng.append(ed);const independent=grid(ed);
 independent.append(E("p","h3-muted",tr("\u5b9e\u6d4b\u63a8\u8350 = Sage / 85\uff1b\u517c\u5bb9 = PyTorch / 85\u3002\u5207\u6362\u4e0d\u6539\u53d8\u5c3a\u5bf8\u548c\u6b65\u6570\uff0c\u4f46\u53ef\u80fd\u6539\u53d8\u753b\u9762\u7ec6\u8282\u3002")));
 independent.append(btn(tr("\u539f\u7248\u5bf9\u7167 (PyTorch / 153)"),()=>enginePlan("stock153")));
 toggle(independent,tr("\u4e00\u91c7 SageAttention"),on(22),v=>{enable(22,v);render()});
 field(independent,tr("\u7ec6\u5316\u8ba1\u7b97\u5f15\u64ce"),config.attention,"attention",{choices:[["Follow first",tr("\u8ddf\u968f\u57fa\u7840\u751f\u6210")],["PyTorch","PyTorch"],["SageAttention","SageAttention"]],refresh:true});
 if(on(98)){field(independent,tr("\u5206\u6bb5\u65b9\u5f0f"),config.adaptive,"strategy",{choices:[["Manual",tr("\u624b\u52a8")],["Adaptive",tr("\u81ea\u52a8\uff08\u5b9e\u9a8c\uff09")]],refresh:true});
 if(V(config.adaptive,"strategy")==="Adaptive"){field(independent,tr("\u5206\u6bb5\u8ba1\u7b97\u9884\u7b97 (Token)"),config.adaptive,"token_budget",{min:4096,max:100000,step:256});field(independent,tr("\u6bcf\u6bb5\u6700\u957f\uff08\u5e27\uff09"),config.adaptive,"max_chunk",{min:34,max:153,step:17});independent.append(E("p","h3-muted",tr("\u6839\u636e\u4e8c\u91c7 Latent \u771f\u5b9e\u5c3a\u5bf8\u548c\u53c2\u8003\u884c\u6570\u9009\u5757\uff0c\u5b9e\u9645\u7ed3\u679c\u89c1\u63a7\u5236\u53f0\u3002\u4e0d\u662f\u663e\u5b58\u5b89\u5168\u4fdd\u8bc1\u3002")))}}
 ed.append(E("p","h3-muted",tr("85 \u5e27 + 17 \u5e27\u91cd\u53e0\uff1a\u5df2\u9a8c\u8bc1 124 \u5e27 / 768\u00d71024 / 4+4 \u6b65\u7684 Sage \u5206\u5757\u6210\u7247\u3002\u5176\u4ed6\u65f6\u957f\u6216\u753b\u5e45\u6548\u679c\u9700\u9a8c\u8bc1\u3002")));
 }
 advanced(c);
 const seed=N(12)?.widgets?.[0];if(seed){const l=E("label","h3-field"),x=E("input");x.type="number";x.step=1;x.value=seed.value;l.append(E("span","h3-label",tr("\u79cd\u5b50 (-1 \u968f\u673a)")),x);x.onchange=()=>{const v=Number(x.value);if(Number.isSafeInteger(v)&&v>=-3){seed.value=v;seed.callback?.(v);dirty()}else x.value=seed.value};c.append(l)}
 c.append(E("p","h3-muted",tr("\u97f3\u9891\u6765\u81ea\u57fa\u7840\u751f\u6210\uff0c\u7ec6\u5316\u4e0d\u4f1a\u91cd\u751f\u97f3\u9891\u3002")));
 const od=E("details");od.append(E("summary","",tr("\u8f93\u51fa\u6587\u4ef6\u9009\u9879")));for(const [id,label] of outs.slice(0,4))toggle(od,label,on(id),v=>enable(id,v,2));c.append(od);

}
async function loadLib(){
 let g=graph;const a=await Promise.allSettled(["images","videos","audio"].map(async k=>{const r=await api.fetchApi("/object_info/"+types[k]);if(!r.ok)throw Error(k);const j=await r.json(),v=j[types[k]]?.input?.required?.[keys[k]],l=Array.isArray(v?.[0])?v[0]:v?.[1]?.options;if(!Array.isArray(l))throw Error(k);return [k,l.map(String)]}));
 if(g!==graph)return false;for(const x of a)if(x.status==="fulfilled")library[x.value[0]]=x.value[1];return a.every(x=>x.status==="fulfilled")
}
function url(file,type="input",sub=""){let p=String(file).replaceAll("\\","/").split("/"),name=p.pop();return api.apiURL("/view?"+new URLSearchParams({filename:name,subfolder:[sub.replaceAll("\\","/"),p.join("/")].filter(Boolean).join("/"),type}))}
function selectFile(id,k,name){let w=W(id,keys[k]);if(Array.isArray(w?.options?.values)&&!w.options.values.includes(name))w.options.values.push(name);set(id,keys[k],name)}
async function upload(id,k,f){
 if(!f||busy)return;let g=graph;busy=true;msg(tr("\u4e0a\u4f20\u4e2d\uff1a")+f.name);
 try{const form=new FormData();form.append("image",f,f.name);form.append("type","input");form.append("overwrite","false");const r=await api.fetchApi("/upload/image",{method:"POST",body:form});if(!r.ok)throw Error("HTTP "+r.status);const j=await r.json();if(g!==graph||app.graph!==g)return;const name=[j.subfolder,j.name].filter(Boolean).join("/");selectFile(id,k,name);const key=k==="frames"?"images":k;library[key]=[...new Set([...(library[key]||[]),name])];msg(tr("\u7d20\u6750\u5df2\u66ff\u6362\uff1b\u542f\u7528\u72b6\u6001\u4fdd\u6301\u4e0d\u53d8\u3002"));render()}catch(e){msg(tr("\u4e0a\u4f20\u5931\u8d25\uff1a")+e.message,"error")}finally{busy=false}
}
function mediaPage(p,k){
 let h=grid(p,"h3-actions");h.append(E("h3","",{images:tr("\u56fe\u7247\u53c2\u8003"),videos:tr("\u89c6\u9891\u53c2\u8003"),audio:tr("\u97f3\u9891\u53c2\u8003"),frames:tr("\u9996\u5c3e\u5e27")}[k]),E("span","h3-muted",tr("\u542f\u7528\u3001\u66ff\u6362\u4e0e\u5f15\u7528\u7f16\u53f7\u4f4d\u4e8e\u540c\u4e00\u5f20\u5361\u7247")),btn(tr("\u5237\u65b0\u7d20\u6750\u5e93"),async()=>{await loadLib();render()}));
 let cards=grid(p,"h3-media "+(k==="images"?"images":"")),list=library[k==="frames"?"images":k],rr=refs();
 for(const id of groups[k]){
 const file=String(V(id,keys[k])||""),valid=list?list.includes(file):null,card=E("article","h3-card");card.dataset.enabled=on(id)?"1":"0";
 let top=grid(card,"h3-cardtop");top.append(E("strong","",titleOf(id)));toggle(top,tr("\u542f\u7528"),on(id),v=>{enable(id,v);msg(tr("\u53c2\u8003\u7f16\u53f7\u5df2\u66f4\u65b0\uff1b\u539f\u63d0\u793a\u8bcd\u672a\u81ea\u52a8\u91cd\u5199\u3002"));render()});
 let box=E("div","h3-preview"),status=E("span","h3-muted",valid===false?tr("\u539f\u7d20\u6750\u4e0d\u5b58\u5728\uff0c\u8bf7\u91cd\u65b0\u9009\u62e9"):file?tr("\u8bfb\u53d6\u9884\u89c8\u2026"):tr("\u672a\u9009\u62e9"));
 if(file&&valid!==false){let t=keys[k],m=E(t==="image"?"img":t);m.src=url(file);if(t!=="image"){m.controls=true;m.preload="metadata";if(t==="video")m.muted=true}m.onload=()=>status.textContent=m.naturalWidth+" \u00d7 "+m.naturalHeight;m.onloadedmetadata=()=>status.textContent=(t==="video"?m.videoWidth+" \u00d7 "+m.videoHeight+" \u00b7 ":"")+(Number.isFinite(m.duration)?m.duration.toFixed(2)+"s":"");m.onerror=()=>{m.remove();status.textContent=tr("\u9884\u89c8\u4e0d\u53ef\u7528")};box.append(m)}
 card.append(box,status);
 let row=grid(card,"h3-file-row"),s=E("select"),empty=E("option","",valid===false?tr("\u672a\u9009\u62e9\uff08\u65e7\u8def\u5f84\u5931\u6548\uff09"):tr("\u9009\u62e9\u5df2\u6709\u7d20\u6750"));empty.value="";s.append(empty);for(const v of list||[file].filter(Boolean)){let o=E("option","",v);o.value=v;s.append(o)}s.value=valid===false?"":file;s.title=file;s.onchange=()=>{if(s.value){selectFile(id,k,s.value);render()}};
 let f=E("input");f.type="file";f.accept=keys[k]+"/*";f.hidden=true;f.onchange=()=>upload(id,k,f.files?.[0]);row.append(s,btn(tr("\u4e0a\u4f20 / \u66ff\u6362"),()=>f.click()),f);if(k==="videos"){let d=E("details");d.append(E("summary","",tr("\u89c6\u9891\u8bfb\u53d6\u8bbe\u7f6e")));let x=grid(d);field(x,tr("\u8df3\u8fc7\u5f00\u5934\u5e27"),id,"skip_first_frames",{min:0,max:100000});field(x,tr("\u8bfb\u53d6\u5e27\u6570\u4e0a\u9650 (0=\u5168\u90e8)"),id,"frame_load_cap",{min:0,max:100000});field(x,tr("\u91c7\u6837\u95f4\u9694"),id,"select_every_nth",{min:1,max:100});card.append(d)}tagRow(card,rr.filter(x=>x.id===id));cards.append(card)
 }
 p.append(E("p","h3-muted",k==="videos"?tr("\u89c6\u9891\u8bfb\u53d6\u9ad8\u7ea7\u53c2\u6570\u5728\u539f\u8282\u70b9\uff1b\u97f3\u8f68\u7f16\u53f7\u6309\u8fde\u63a5\u8ba1\u7b97\uff0c\u5b9e\u9645\u97f3\u8f68\u9700\u786e\u8ba4\u3002"):tr("\u7f16\u53f7\u6309\u542f\u7528\u987a\u5e8f\u52a8\u6001\u53d8\u5316\uff1b\u6df7\u5408\u6a21\u5f0f\u5173\u952e\u5e27\u5148\u7f16\u53f7\u3002")))
}
function resultParams(id){let o=app.nodeOutputs?.[String(id)]||app.nodeOutputs?.[id],p=o?.gifs?.[0]||o?.videos?.[0];if(p?.filename)return p;try{return N(id)?.serialize?.()?.widgets_values?.videopreview?.params||N(id)?.widgets?.find(w=>w.name==="videopreview")?.value?.params}catch{return null}}
function player(p,id,t){let a=section(p,t),x=resultParams(id);if(!x?.filename){a.append(E("p","h3-muted",tr("\u6682\u65e0\u53ef\u7528\u9884\u89c8")));return null}let v=E("video");v.src=url(x.filename,x.type||"output",x.subfolder||"");v.controls=true;v.preload="metadata";v.muted=true;let link=E("a","",tr("\u6253\u5f00\u539f\u6587\u4ef6"));link.href=v.src;link.target="_blank";link.rel="noopener";a.append(v,E("p","h3-muted",x.filename),E("p","h3-muted",runRecords[id]?.filename===x.filename?(runRecords[id].job===lastRun?tr("\u672c\u6b21\u751f\u6210"):tr("\u4e0a\u4e00\u4efb\u52a1")):tr("\u5386\u53f2\u9884\u89c8 / \u4efb\u52a1\u672a\u786e\u8ba4")),link);return v}
function resultsPage(p){
 let h=grid(p,"h3-actions");h.append(E("h3","",tr("\u7ed3\u679c\u67e5\u770b")),E("span","h3-muted",tr("\u6700\u8fd1\u7684\u8282\u70b9\u9884\u89c8\uff1b\u4e0d\u4ee3\u8868\u5f53\u524d\u53c2\u6570\u5df2\u91cd\u65b0\u751f\u6210")));for(const [v,t] of [["pair",tr("\u5e76\u6392\u5bf9\u6bd4")],["first",tr("\u4ec5\u4e00\u91c7")],["final",tr("\u4ec5\u6700\u7ec8")]])h.append(btn(t,()=>{view=v;render()},view===v?"h3-primary":""));
 let g=grid(p,view==="pair"?"h3-results":"h3-results single"),vs=[];if(view!=="final"){let v=player(g,126,tr("\u4e00\u91c7"));if(v)vs.push(v)}if(view!=="first"){let v=player(g,114,tr("\u6700\u7ec8"));if(v)vs.push(v)}
 if(vs.length===2&&runRecords[126]?.job&&runRecords[126]?.job===runRecords[114]?.job&&runRecords[126]?.filename===resultParams(126)?.filename&&runRecords[114]?.filename===resultParams(114)?.filename){let z=grid(p,"h3-actions");z.append(btn(tr("\u540c\u6b65\u64ad\u653e"),async()=>{vs[1].currentTime=vs[0].currentTime;vs[0].muted=true;vs[1].muted=false;await Promise.allSettled(vs.map(v=>v.play()))}),btn(tr("\u6682\u505c"),()=>vs.forEach(v=>v.pause())),btn(tr("\u5bf9\u9f50\u8fdb\u5ea6"),()=>vs[1].currentTime=vs[0].currentTime))}
 if(vs.length===2&&(!runRecords[126]?.job||runRecords[126]?.job!==runRecords[114]?.job))p.append(E("p","h3-muted",tr("\u4e24\u8def\u7ed3\u679c\u4efb\u52a1\u672a\u786e\u8ba4\u4e00\u81f4\uff0c\u4e0d\u542f\u7528\u540c\u6b65\u5bf9\u6bd4\u3002")));let a=section(p,tr("\u4fdd\u5b58\u8bbe\u7f6e")),c=grid(a,"h3-actions");for(const [id,t] of outs)toggle(c,t,on(id),v=>enable(id,v,2));a.append(btn(tr("\u6253\u5f00\u539f\u751f\u5bf9\u6bd4\u8282\u70b9"),()=>{hide();document.querySelector("#"+NAV+" [data-page='9']")?.click()}))
}
async function preflight(){
 const g=graph;msg(tr("\u6b63\u5728\u68c0\u67e5\u7d20\u6750\u3001\u6a21\u578b\u3001\u5f15\u7528\u548c\u8f93\u51fa\u2026"));let errors=[],warn=[],rr=refs();
 try{
 clearTimeout(probeTimer);const p=await inspectNow();if(!p)errors.push(tr("\u65e0\u6cd5\u68c0\u67e5\u5b9e\u9645\u7d20\u6750\u548c\u5c3a\u5bf8\uff1b\u8bf7\u91cd\u542f ComfyUI \u52a0\u8f7d R4 \u63d2\u4ef6\u3002"));else{for(const x of p.errors)errors.push(titleOf(Number(x.id))+": "+x.detail);for(const x of p.warnings)warn.push(titleOf(Number(x.id))+": "+x.detail)}if(changedReferences().length)errors.push(tr("\u5f15\u7528\u7f16\u53f7\u5df2\u53d8\u5316\uff0c\u8bf7\u5728\u521b\u4f5c\u9875\u786e\u8ba4\u6216\u66f4\u65b0\u3002"));if(!await loadLib())warn.push(tr("\u90e8\u5206\u7d20\u6750\u5217\u8868\u65e0\u6cd5\u83b7\u53d6\uff0c\u9700\u624b\u52a8\u786e\u8ba4\u3002"));if(g!==graph)return;
 let seen=new Set();for(const r of rr){if(seen.has(r.id))continue;seen.add(r.id);let l=library[r.g==="frames"?"images":r.g],f=V(r.id,keys[r.g]);if(!f||(l&&!l.includes(f)))errors.push(titleOf(r.id)+tr("\uff1a\u7d20\u6750\u7f3a\u5931"));else if(!l)warn.push(titleOf(r.id)+tr("\uff1a\u5b58\u5728\u6027\u672a\u786e\u8ba4"))}
 const m=V(180,"mode");if((m==="First / last frame"||m==="Hybrid (experimental)")&&!groups.frames.some(on))errors.push(tr("\u81f3\u5c11\u542f\u7528\u4e00\u5f20\u5173\u952e\u5e27\u3002"));if(m==="Hybrid (experimental)")warn.push(tr("\u6df7\u5408\u6a21\u5f0f\u4ecd\u9700\u771f\u5b9e GPU \u9a8c\u8bc1\u3002"));
 let tags=new Set(rr.map(x=>x.tag));for(const x of (String(V(171,"value")||"")+"\n"+String(V(config.constraint,"value")||"")).matchAll(/<(Picture|Video|Audio)\s+(\d+)>/gi)){const t="<"+x[1][0].toUpperCase()+x[1].slice(1).toLowerCase()+" "+Number(x[2])+">";if(!tags.has(t))errors.push(tr("\u5f15\u7528\u4e0d\u5b58\u5728\uff1a")+t)}
 if(!outs.some(([id])=>on(id)))errors.push(tr("\u672a\u5f00\u542f\u4efb\u4f55\u8f93\u51fa\u3002"));if(on(120)&&(!on(126)||!on(114)))errors.push(tr("\u5bf9\u6bd4\u9700\u8981\u4e00\u91c7\u548c\u6700\u7ec8\u89c6\u9891\u5747\u5f00\u542f\u3002"));if(!p&&rr.some(x=>x.track))warn.push(tr("\u89c6\u9891\u97f3\u8f68\u5b58\u5728\u6027\u672a\u9010\u4e00\u89e3\u6790\u3002"));
 if(!V(165,"boolean")&&on(126)&&on(114))warn.push(tr("\u4e8c\u91c7\u5173\u95ed\uff0c\u4e24\u4e2a\u89c6\u9891\u8f93\u51fa\u4f1a\u91cd\u590d\u4fdd\u5b58\u3002"));
 if(on(120)&&!V(165,"boolean"))errors.push(tr("\u4e8c\u91c7\u5173\u95ed\uff0c\u8bf7\u5173\u95ed\u4e00\u4e8c\u91c7\u5bf9\u6bd4\u3002"));
 if(V(165,"boolean")&&on(98)){
 const adaptive=V(config.adaptive,"strategy")==="Adaptive",o=Number(V(98,"temporal_overlap")),c=Number(V(adaptive?config.adaptive:98,adaptive?"max_chunk":"chunk_length"));
 if(!Number.isInteger(c)||!Number.isInteger(o)||c<=0||o<0||c%17||o%17||o>=c)errors.push(tr("\u5206\u5757\u4e0e\u91cd\u53e0\u987b\u4e3a17\u7684\u500d\u6570\uff0c\u91cd\u53e0\u5fc5\u987b\u5c0f\u4e8e")+(adaptive?tr("\u6700\u5927\u5206\u5757"):tr("\u6bcf\u5757\u5e27\u6570"))+"\u3002");
 if(adaptive){const budget=Number(V(config.adaptive,"token_budget"));if(!Number.isInteger(budget)||budget<4096||budget>100000||c<34||c>153)errors.push(tr("\u667a\u80fd\u5206\u5757\u9884\u7b97\u6216\u4e0a\u9650\u8d85\u51fa\u8303\u56f4\u3002"))}
 }
 if(V(165,"boolean")&&Number(V(119,"denoise"))<=0)errors.push(tr("\u4e8c\u91c7\u964d\u566a\u4e0d\u80fd\u4e3a0\uff1b\u82e5\u4e0d\u9700\u8981\u4e8c\u91c7\u8bf7\u5173\u95ed\u3002"));
 if(V(165,"boolean")&&V(164,"boolean")&&(V(180,"quality")==="High 0.5 MP"||Number(V(151,"value"))>2||V(180,"quality")==="Custom MP"&&Number(V(180,"custom_mp"))>.5))warn.push(tr("\u5f53\u524d\u9ad8\u6e05\u8bbe\u7f6e\u5bf98GB\u663e\u5b58\u53ef\u80fd\u8f83\u91cd\uff08\u5b9a\u6027\u63d0\u9192\uff09\u3002"));
 for(const [id,t,k] of [[20,"UNETLoader","unet_name"],[18,"CLIPLoader","clip_name"],[26,"VAELoader","vae_name"],[19,"VAELoader","vae_name"],[21,"LoraLoaderBypassModelOnly","lora_name"],[118,"MinimaxH3LatentUpscaler3D","model_name"]]){if(!on(id)||(id===118&&(!V(165,"boolean")||!V(164,"boolean"))))continue;try{let r=await api.fetchApi("/object_info/"+t),j=await r.json(),v=j[t]?.input?.required?.[k],l=Array.isArray(v?.[0])?v[0]:v?.[1]?.options;if(Array.isArray(l)&&!l.includes(V(id,k)))errors.push(titleOf(id)+tr("\uff1a\u6a21\u578b\u7f3a\u5931"));else if(!l)warn.push(titleOf(id)+tr("\uff1a\u6a21\u578b\u672a\u786e\u8ba4"))}catch{warn.push(titleOf(id)+tr("\uff1a\u6a21\u578b\u68c0\u67e5\u5931\u8d25"))}}
 if(g!==graph)return;msg((errors.length?tr("\u68c0\u67e5\u53d1\u73b0\u95ee\u9898\uff1a\n")+[...new Set(errors)].join("\n"):tr("\u57fa\u7840\u68c0\u67e5\u901a\u8fc7\uff08\u672a\u8fd0\u884c GPU\uff09"))+(warn.length?tr("\n\u6ce8\u610f\uff1a\n")+[...new Set(warn)].join("\n"):""),errors.length?"error":"ok");return errors.length===0
 }catch(e){msg(tr("\u68c0\u67e5\u672a\u5b8c\u6210\uff1a")+e.message,"error");return false}
}
async function switchTab(k){tab=k;notice="";render();if(groups[k]&&!library[k==="frames"?"images":k]){await loadLib();if(tab===k)render()}}
let timing=null;
function elapsedText(ms){const sec=Math.max(0,Math.floor(ms/1000));return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0")}
function timingLabel(){
 if(!timing)return tr("\u6267\u884c\u8ba1\u65f6\uff1a\u7b49\u5f85\u65b0\u4efb\u52a1");
 const now=timing.end||performance.now();
 const label=timing.node===null?tr("\u51c6\u5907 / \u8f93\u51fa"):timing.labels[timing.node]||("Node "+timing.node);
 return (timing.end?tr(timing.state):tr("\u8fd0\u884c\u4e2d"))+"  "+elapsedText(now-timing.start)+(timing.end?"":"  /  "+label+" "+elapsedText(now-timing.since))
}
function drawTiming(){
 const x=root?.querySelector(".h3-timing");if(x){x.textContent=tr(timingLabel());x.title=tr("\u67e5\u770b\u5b9e\u9645\u8282\u70b9\u8017\u65f6")}
 if(tab==="timing"&&root){const list=root.querySelector(".h3-timing-list");if(list)renderTimingRows(list)}
}
function renderTimingRows(list){
 list.replaceChildren();
 if(!timing){list.append(E("p","h3-muted",tr("\u5c1a\u672a\u89c2\u6d4b\u5230\u672c\u9875\u53d1\u8d77\u7684\u4efb\u52a1\u3002")));return}
 const total=E("p","",timingLabel());list.append(total);
 const totals=new Map();
 for(const z of timing.stages)totals.set(z.label,(totals.get(z.label)||0)+z.ms);
 if(!timing.end&&timing.node!==null){const label=timing.labels[timing.node]||("Node "+timing.node);totals.set(label,(totals.get(label)||0)+performance.now()-timing.since)}
 const max=Math.max(1,...totals.values());
 for(const [label,ms] of [...totals].sort((a,b)=>b[1]-a[1])){
  const row=E("div","h3-timing-row"),top=E("div","h3-project-row");top.append(E("span","",label),E("strong","",elapsedText(ms)));row.append(top);const track=E("div","h3-time-track"),fill=E("div","h3-time-fill");fill.style.width=(100*ms/max)+"%";track.append(fill);row.append(track);list.append(row)
 }
}
function timingPage(body){
 const p=section(body,tr("\u5b9e\u9645\u6267\u884c\u8017\u65f6"),tr("\u4ec5\u8bb0\u5f55\u6d4f\u89c8\u5668\u6536\u5230\u7684\u5f00\u59cb\u3001\u6267\u884c\u4e0e\u7ed3\u675f\u4e8b\u4ef6\uff0c\u5305\u542b\u6a21\u578b\u52a0\u8f7d\u4e0e\u7f13\u5b58\u5dee\u5f02\uff0c\u4e0d\u662f\u7eafGPU\u8ba1\u65f6\u3002"));
 p.append(btn(tr("\u8fd4\u56de\u521b\u4f5c"),()=>switchTab("create")));const list=E("div","h3-timing-list");p.append(list);renderTimingRows(list)
}
function bindTiming(){
 api.addEventListener?.("execution_start",e=>{
  if(!cfg()||!e.detail?.prompt_id)return;
  const job=e.detail.prompt_id,t=performance.now();
  timing={job,start:t,since:t,node:null,labels:{},stages:[],end:null,state:""};
  // Read the actual server prompt, never infer stage names from a possibly different active graph.
  api.fetchApi("/queue").then(r=>r.json()).then(q=>{
   if(timing?.job!==job)return;
   const row=(q.queue_running||[]).find(x=>x[1]===job);
   if(row){for(const [id,n] of Object.entries(row[2]||{}))timing.labels[id]=n._meta?.title||n.class_type||("Node "+id)}
   drawTiming()
  }).catch(()=>{});
  drawTiming()
 });
 api.addEventListener?.("executing",e=>{
  if(!timing||timing.end)return;
  const d=e.detail;if(d&&typeof d==="object"&&d.prompt_id&&d.prompt_id!==timing.job)return;
  const id=d&&typeof d==="object"?d.node:d;
  if(id===undefined)return;
  const t=performance.now();
  if(timing.node!==null)timing.stages.push({label:timing.labels[timing.node]||("Node "+timing.node),ms:t-timing.since});
  timing.node=id===null?null:String(id);timing.since=t;drawTiming()
 });
 for(const [event,state] of [["execution_success",tr("\u5df2\u5b8c\u6210")],["execution_error",tr("\u5931\u8d25")],["execution_interrupted",tr("\u5df2\u4e2d\u65ad")]]){
  api.addEventListener?.(event,e=>{
   if(!timing||timing.end||e.detail?.prompt_id!==timing.job)return;
   const t=performance.now();
   if(timing.node!==null)timing.stages.push({label:timing.labels[timing.node]||("Node "+timing.node),ms:t-timing.since});
   timing.end=t;timing.state=state;drawTiming()
  })
 }
 setInterval(()=>{if(root)drawTiming()},1000)
}
function footer(){
 const bar=root?.querySelector(".h3-footer");if(!bar)return;
 bar.replaceChildren();
 const left=E("div","h3-footer-left");
 field(left,tr("\u4fdd\u5b58\u4e00\u91c7 AV \u5de5\u7a0b"),config.checkpoint,"save_project",{check:true});
 const hint=E("span","h3-muted",tr("\u4e00\u91c7\u5b8c\u6210\u540e\u53ef\u52a0\u8f7d\u5de5\u7a0b\u7eed\u91c7"));left.append(hint,btn(timingLabel(),()=>switchTab("timing"),"h3-timing"));
 const actions=E("div","h3-footer-actions");
 actions.append(btn(tr("\u5de5\u7a0b\u5217\u8868"),()=>projectList()),btn(tr("\u67e5\u770b\u8f93\u51fa"),()=>switchTab("results")),btn(tr("\u68c0\u67e5\u5e76\u751f\u6210"),()=>app.queuePrompt(0,1),"h3-primary"));
 bar.append(left,actions)
}
function renderProjects(body){
 const p=section(body,tr("\u5df2\u4fdd\u5b58\u7684 H3 AV \u5de5\u7a0b"),"output/latents/H3_Projects");
 p.append(E("p","h3-muted",tr("\u6253\u5f00 02_H3_Resume_Project\uff0c\u9009\u62e9\u5bf9\u5e94\u5de5\u7a0b\u540e\u8fdb\u884c\u4e8c\u91c7\u3002\u5f53\u524d\u521b\u4f5c\u5de5\u4f5c\u6d41\u4e0d\u4f1a\u88ab\u8986\u76d6\u3002\u7eed\u91c7\u4fdd\u7559\u4e00\u91c7\u5185\u5bb9\u4e0e\u97f3\u9891\uff0c\u4f46\u4e0d\u4fdd\u8bc1\u4e8c\u91c7\u9010\u50cf\u7d20\u4e00\u81f4\u3002")));
 const row=grid(p,"h3-actions");row.append(btn(tr("\u5237\u65b0"),projectList),btn(tr("\u8fd4\u56de\u521b\u4f5c"),()=>switchTab("create")));
 if(!projectNames.length)p.append(E("p","h3-muted",tr("\u5c1a\u65e0\u5de5\u7a0b")));
 for(const name of projectNames){const line=E("div","h3-project-row");line.append(E("span","",name));line.append(btn(tr("\u590d\u5236\u6587\u4ef6\u540d"),async()=>{try{await navigator.clipboard.writeText(name);msg(tr("\u5df2\u590d\u5236"))}catch{msg(name)}}));p.append(line)}
}
async function projectList(){
 const g=graph;
 try{
 const r=await api.fetchApi("/object_info/MazkoH3LoadProject"),j=await r.json();
 if(g!==graph||!root)return;
 const names=j.MazkoH3LoadProject?.input?.required?.project?.[0];
 if(!Array.isArray(names))throw Error("Project list unavailable");
 projectNames=names.filter(x=>x!=="Select saved project...");
 tab="projects";notice="";render()
 }catch(e){msg(tr("\u5de5\u7a0b\u5217\u8868\u8bfb\u53d6\u5931\u8d25\uff1a")+e.message,"error")}
}
function render(){if(!root||!config)return;let b=root.querySelector(".h3-body"),y=b.scrollTop;b.replaceChildren();for(const t of root.querySelectorAll("[data-tab]"))t.dataset.active=t.dataset.tab===tab?"1":"0";if(tab==="create")createPage(b);else if(tab==="results")resultsPage(b);else if(tab==="projects")renderProjects(b);else if(tab==="timing")timingPage(b);else mediaPage(b,tab);footer();b.scrollTop=y;msg(notice,noticeType)}
const CSS = [
"#"+ID+"{position:fixed;left:76px;right:20px;top:161px;bottom:50px;z-index:999;display:flex;flex-direction:column;color:#d9dddf;background:#222628;border:1px solid #50595d;border-radius:8px;box-shadow:0 8px 26px #0008;font:13px system-ui,sans-serif;overflow:hidden;color-scheme:dark}",
"#"+ID+" *{box-sizing:border-box}",
"#"+ID+" .h3-head{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#2a2e30;border-bottom:1px solid #454b4e;flex-wrap:wrap}",
"#"+ID+" .h3-brand{font-weight:650;letter-spacing:1px;white-space:nowrap}",
"#"+ID+" .h3-tabs{display:flex;flex:1;gap:4px;flex-wrap:wrap}",
"#"+ID+" button,#"+ID+" select,#"+ID+" input:not([type=checkbox]),#"+ID+" textarea{font:inherit;border:1px solid #50575a;background:#303638;color:#e0e4e6;border-radius:4px;padding:6px 9px;min-width:0}",
"#"+ID+" button{cursor:pointer;white-space:nowrap}",
"#"+ID+" button:hover{background:#465052}",
"#"+ID+" button[data-active='1'],#"+ID+" .h3-primary{background:#4c5e5e;border-color:#819693;color:#fff}",
"#"+ID+" .h3-body{flex:1;min-height:0;overflow:auto;padding:14px}",
"#"+ID+" .h3-create{display:grid;grid-template-columns:minmax(245px,1fr) minmax(300px,1.5fr) minmax(270px,1fr);gap:12px;align-items:start}",
"#"+ID+" .h3-section,#"+ID+" .h3-card{border:1px solid #434a4d;border-radius:6px;background:#292e30;padding:12px;min-width:0}",
"#"+ID+" h3{font-size:15px;font-weight:650;margin:0 0 9px;line-height:1.3}",
"#"+ID+" .h3-muted{color:#a5aeb1;font-size:12px;line-height:1.5;overflow-wrap:anywhere}",
"#"+ID+" p{margin:8px 0}",
"#"+ID+" .h3-fields{display:grid;gap:8px}",
"#"+ID+" .h3-field{display:grid;grid-template-columns:minmax(80px,.9fr) minmax(85px,1fr);gap:8px;align-items:center;min-width:0;margin:3px 0}",
"#"+ID+" .h3-label{font-size:12px;color:#c0c8cb}",
"#"+ID+" input[type=checkbox]{accent-color:#8faea5;width:15px;height:15px;flex-shrink:0}",
"#"+ID+" .h3-toggle{display:flex;align-items:center;gap:6px;cursor:pointer;margin:5px 0;font-size:12px;white-space:normal}",
"#"+ID+" .h3-textlabel{display:grid;gap:6px;font-weight:550;margin:7px 0}",
"#"+ID+" textarea{width:100%;line-height:1.5;resize:vertical;font-size:13px;min-height:76px}",
"#"+ID+" .h3-tags,#"+ID+" .h3-actions{display:flex;flex-wrap:wrap;gap:6px;margin:7px 0;align-items:center}",
"#"+ID+" .h3-chip{font-size:11px;padding:4px 6px;color:#c1d9d4;background:#354644;border-color:#566b66}",
"#"+ID+" .h3-media{display:grid;grid-template-columns:repeat(3,minmax(180px,1fr));gap:12px}",
"#"+ID+" .h3-media.images{grid-template-columns:repeat(3,minmax(170px,1fr))}",
"#"+ID+" .h3-card{display:flex;flex-direction:column;gap:6px}",
"#"+ID+" .h3-card[data-enabled='1']{border-color:#748f88;background:#2e3837}",
"#"+ID+" .h3-cardtop,#"+ID+" .h3-file-row{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}",
"#"+ID+" .h3-file-row select{flex:1;min-width:0}",
"#"+ID+" .h3-preview{height:155px;display:flex;align-items:center;justify-content:center;background:#1b1f21;border:1px solid #3b4244;border-radius:4px;overflow:hidden}",
"#"+ID+" .h3-preview:empty::after{content:'\u2014';font-size:24px;color:#657074}",
"#"+ID+" .h3-preview img,#"+ID+" .h3-preview video{width:100%;height:100%;object-fit:contain}",
"#"+ID+" .h3-preview audio{width:100%}",
"#"+ID+" .h3-results{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}",
"#"+ID+" .h3-results.single{grid-template-columns:minmax(0,1fr)}",
"#"+ID+" .h3-results video{background:#15191b;width:100%;max-height:420px;object-fit:contain}",
"#"+ID+" a{color:#a8c9c0;text-decoration:none}",
"#"+ID+" .h3-notice{white-space:pre-wrap;max-height:140px;overflow:auto;padding:9px 14px;background:#2a3031;border-top:1px solid #454b4e;color:#c6d0d1;font-size:12px}",
"#"+ID+" .h3-notice:empty{display:none}",
"#"+ID+" .h3-notice[data-kind=error]{color:#e8b3a7}",
"#"+ID+" .h3-notice[data-kind=ok]{color:#a8d0bb}",
"@media(max-width:1050px){#"+ID+" .h3-create{grid-template-columns:minmax(210px,1fr) minmax(260px,1.3fr)}#"+ID+" .h3-media,#"+ID+" .h3-media.images{grid-template-columns:repeat(2,minmax(160px,1fr))}}"
,
"#"+ID+" .h3-media.images .h3-card{padding:9px;gap:5px}",
"#"+ID+" .h3-media.images .h3-preview{height:136px}",
"#"+ID+" .h3-media.images .h3-file-row button{padding:5px 6px;font-size:11px}",
"#"+ID+" .h3-media.images .h3-tags{margin:3px 0}",
"@media(min-width:1400px){#"+ID+" .h3-media.images{grid-template-columns:repeat(5,minmax(0,1fr))}}",
"@media(min-width:1051px) and (max-width:1399px){#"+ID+" .h3-media.images{grid-template-columns:repeat(4,minmax(0,1fr))}}"
,
"#"+ID+" .h3-effective{display:grid;gap:4px;margin:12px 0;padding:9px;border-top:1px solid #50575a;border-bottom:1px solid #50575a}",
"#"+ID+" .h3-dim{font-size:19px;font-weight:600;font-variant-numeric:tabular-nums}",
"#"+ID+" details{margin:9px 0}#"+ID+" summary{cursor:pointer;color:#c0c8cb;padding:5px 0}"
,
"#"+ID+" .h3-footer{display:flex;flex:0 0 auto;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px 16px;padding:9px 14px;background:#292e30;border-top:1px solid #454b4e}",
"#"+ID+" .h3-footer-left,#"+ID+" .h3-footer-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px}",
"#"+ID+" .h3-footer-left .h3-field{display:flex;flex-direction:row-reverse;margin:0;gap:6px}",
"#"+ID+" .h3-project-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-top:1px solid #434a4d;overflow-wrap:anywhere}",
"@media(max-width:1100px){#"+ID+" .h3-footer-left>.h3-muted{display:none}}",
"#"+ID+" .h3-footer .h3-primary{padding:7px 15px}",
"#"+ID+" .h3-timing{font-variant-numeric:tabular-nums}",
"#"+ID+" .h3-timing-row{padding:4px 0 10px}",
"#"+ID+" .h3-time-track{height:7px;background:#393e40;border-radius:3px;overflow:hidden}",
"#"+ID+" .h3-time-fill{height:100%;background:#849b91;border-radius:3px}",
"#"+ID+" .h3-param-help{display:grid;grid-template-columns:minmax(0,1fr) 18px;column-gap:6px;align-items:center;min-width:0}",
"#"+ID+" .h3-help-toggle{background:none;border:1px solid #5a6366;padding:0;width:18px;height:18px;border-radius:50%;color:#c3ccce;font-size:11px;line-height:16px;text-align:center}",
"#"+ID+" .h3-help-note{grid-column:1/-1;font-size:12px;color:#c7d0d0;line-height:1.55;margin:5px 0 4px;padding:7px 9px;background:#202426;border-left:2px solid #849b91}",
"#"+ID+" .h3-help-note[hidden]{display:none}"
].join("\n");
function show(){if(!cfg())return;hide();root=E("div");root.id=ID;root.setAttribute("role","region");root.setAttribute("aria-label",tr("H3 Studio \u521b\u4f5c\u9762\u677f"));let s=E("style");s.textContent=CSS;root.append(s);let h=E("div","h3-head");h.append(E("span","h3-brand","H3 STUDIO"));let t=E("div","h3-tabs");for(const [k,l] of tabs){let b=btn(l,()=>switchTab(k));b.dataset.tab=k;t.append(b)}h.append(t,btn(lang==="en"?"\u4e2d\u6587":"EN",setLanguage),btn(tr("\u68c0\u67e5"),preflight),btn(tr("\u8282\u70b9\u753b\u5e03"),hide));root.append(h,E("div","h3-body"),E("div","h3-notice"),E("div","h3-footer"));root.addEventListener("pointerdown",e=>e.stopPropagation());root.addEventListener("keydown",e=>e.stopPropagation());root.addEventListener("wheel",e=>e.stopPropagation());document.body.append(root);render()}
function hide(){root?.remove();root=null}
function sync(){let c=cfg();if(!c){for(const el of document.querySelectorAll("[data-h3-r4-control]")){el.style.display="";delete el.dataset.h3R4Control}hide();navButton?.remove();navButton=null;graph=null;config=null;return}if(graph!==app.graph||config!==c){hide();navButton?.remove();navButton=null;graph=app.graph;config=c;library={};cursor=null;tab="create";notice="";probe=null;refBaseline=null;runRecords={};lastRun=null;engineOpen=false;advancedOpen=false;helpOpen.clear();timing=null;projectNames=[];show();loadLib();scheduleProbe();nativeSettings()}let nav=document.getElementById(NAV);if(nav&&(!navButton||!nav.contains(navButton))){navButton=btn(tr("\u521b\u4f5c\u9762\u677f"),()=>root?hide():show());navButton.dataset.studioPanel="1";nav.append(navButton)}}
function setup(){bindTiming();setInterval(()=>{sync();if(cfg())nativeSettings()},400);document.addEventListener("click",e=>{if(root&&e.target?.closest?.("#"+NAV+" [data-page]"))hide()},true);api.addEventListener?.("executed",e=>{if(root&&tab==="results"&&[114,126].includes(Number(e.detail?.node)))setTimeout(()=>{if(root&&tab==="results")render()},500)});sync();
 const signature=()=>JSON.stringify([probePayload(),[171,config.constraint,150,148,119,98,config.spatial,config.adaptive,config.attention,config.checkpoint,22,187,129,20,21,18,26,19,118,12,126,114,120,177,178,188].map(id=>{let n=N(id);return [id,n?.mode,n?.widgets?.filter(x=>!["videopreview","upload"].includes(x.name)).map(x=>[x.name,x.value])]} )]);
 const original=app.queuePrompt;
 if(typeof original==="function"){app.queuePrompt=async function(...args){
  if(!cfg())return original.apply(this,args);
  if(queueBusy)return;
  queueBusy=true;const g=app.graph,before=signature();
  try{if(!root)show();const ok=await preflight();if(!ok||g!==app.graph||before!==signature()){if(ok)msg(tr("\u68c0\u67e5\u671f\u95f4\u53c2\u6570\u53d8\u5316\uff0c\u8bf7\u91cd\u8bd5\u3002"),"error");return}return await original.apply(this,args)}finally{queueBusy=false}
 }}
 api.addEventListener?.("execution_start",e=>{if(cfg()){lastRun=e.detail?.prompt_id||null;if(root&&tab==="results")render()}});
 api.addEventListener?.("executed",e=>{if(!cfg())return;let id=Number(e.detail?.node),p=e.detail?.output?.gifs?.[0]||e.detail?.output?.videos?.[0],job=e.detail?.prompt_id;if([126,114].includes(id)&&p?.filename&&job){runRecords[id]={job,filename:p.filename};if(root&&tab==="results")render()}});
}
app.registerExtension({name:"Mazko.H3StudioR8ProjectList",async nodeCreated(node){
 if(node.comfyClass!=="MazkoH3LoadProject"&&node.type!=="MazkoH3LoadProject")return;
 node.addWidget("button",tr("\u5237\u65b0\u5de5\u7a0b\u5217\u8868"),null,async()=>{
  try{
   const r=await api.fetchApi("/object_info/MazkoH3LoadProject"),j=await r.json(),names=j.MazkoH3LoadProject?.input?.required?.project?.[0],w=node.widgets?.find(x=>x.name==="project");
   if(!w||!Array.isArray(names))throw Error("Project list unavailable");
   w.options.values=names;if(!names.includes(w.value))w.value=names[0];node.setDirtyCanvas?.(true,true);
  }catch(e){console.warn("[H3 Project] Refresh failed",e)}
 },{serialize:false});
}});
app.registerExtension({name:"Mazko.H3StudioR8Checkpoint",setup});
