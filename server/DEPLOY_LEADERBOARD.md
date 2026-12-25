# 雪扉秘境 v4.0 · Cloudflare 免费联网排行榜（2 分钟保姆级部署）

部署完即可关闭电脑，Cloudflare 云端 **24 小时免费托管、永久不休眠**（每天 10 万次免费请求）。

---

## 第一步：创建 KV 数据库（存排行榜 & 失落行囊）
1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)（免费注册即可，不用绑信用卡）。
2. 左侧菜单进入 **Storage & Databases（存储和数据库） → Workers KV**。
3. 点击 **Create a namespace（创建命名空间）**，名字填 `SNOWGATE_KV`，点确认。

## 第二步：创建 Worker 并粘贴后端代码
1. 左侧菜单进入 **Compute (Workers) → Workers & Pages**。
2. 点击 **Create（创建） → Create Worker**，名字可以叫 `snowgate-rank`，先点 **Deploy（部署）**。
3. 部署完点击 **Edit code（编辑代码）**，把本目录下 `snowgate-rank-worker.js` 的全部代码复制覆盖进去，点击右上角 **Deploy**。

## 第三步：把 KV 绑定到 Worker
1. 回到刚才创建的 `snowgate-rank` Worker 页面，点顶部的 **Settings（设置） → Bindings（绑定）**。
2. 点 **Add（添加） → KV namespace**：
   - **Variable name（变量名）**：严格填 `SNOWGATE_KV`（全大写）
   - **KV namespace**：下拉选择第一步建好的 `SNOWGATE_KV`
3. 点 **Save / Deploy** 保存生效！

## 第四步：把网址填进雪扉秘境
1. 复制你的 Worker 网址（例如 `https://snowgate-rank.你的账号名.workers.dev`）。
2. 你可以在下面两个地方任选其一配置：
   - **直接发给所有玩家默认可用（推荐）**：打开 `apps/snowgate.js`，把文件顶部的 `DEFAULT_RANK_API_URL = ''` 改成你的 Worker 网址并推送仓库，所有下载你角色卡的玩家打开即自动连上全服榜！
   - **自己先测**：在游戏里点雪扉秘境顶部的 **🏆 雪渊榜 → 联网设置**，把网址粘贴进去点「保存并测试连通」，立刻生效！

> 💡 **国内手机不挂梯子直连小贴士**：`*.workers.dev` 默认子域名在部分网络下需挂梯子；如果你有一个自己的便宜域名托管在 Cloudflare，点 Worker 的 **Settings → Domains & Routes → Custom Domain** 绑个二级域名（如 `rank.你的域名.com`），国内手机不用开代理也能毫秒直连！
