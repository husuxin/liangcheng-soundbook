# 两城声帖

在浏览器中从零学习上海话和粤语。每门六课，每课含发音示范、听辨题、本机录音跟读和分角色的日常对话。粤语用粤拼，上海话用吴语拼音，课程内沪语合成示范与真人录音分开标注。自由练习室另有 64 张句卡。

[开始学习](https://husuxin.github.io/liangcheng-soundbook/) · [逐项来源与许可](https://husuxin.github.io/liangcheng-soundbook/credits.html)

## 本地运行

在仓库目录运行 `python3 -m http.server 8000 --directory docs`，然后在浏览器打开 `http://localhost:8000`。在线录音需要 HTTPS 或 localhost 并允许页面使用麦克风。练习进度存在当前浏览器，录音仅供本次回听。

## 更新网站

`docs/` 是可直接部署的网站。课程结构在 `lessons.js`，带注音的台词在 `course-lines.js`，音频在 `audio/`。修改课程时请同步更新 `credits.html`。GitHub Pages 随 main 分支的 docs 目录发布。维护用的 Sites 工作区在提交网站更新后同步这份目录；两端有独立改动时需先合并。

## 素材使用

第三方文本、注音和音频依各自许可使用，详见 [来源页源文件](docs/credits.html)。其中《跟侬讲》的文本和注音限署名、非商业使用；商业用途请独立取得许可或替换对应材料。
