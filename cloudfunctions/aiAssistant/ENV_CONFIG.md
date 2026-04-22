# aiAssistant 云函数环境变量配置

在微信开发者工具 -> 云开发控制台 -> 云函数 -> aiAssistant -> 配置 -> 环境变量 中添加以下变量：

| 变量名 | 必填 | 说明 | 示例值 |
|--------|------|------|--------|
| `VOLCENGINE_API_KEY` | ✅ | 火山引擎 API Key | `05a78d3b-1a13-447f-aba9-70dc4b2a22a8` |
| `VOLCENGINE_MODEL` | 可选 | 模型 ID（默认 doubao-lite-128k） | `doubao-lite-128k` |
| `VOLCENGINE_CHAT_ENDPOINT` | 可选 | API 端点（默认火山引擎北京节点） | `https://ark.cn-beijing.volces.com/api/v3/chat/completions` |

## 配置步骤

1. 打开微信开发者工具，进入云开发控制台
2. 左侧菜单选择「云函数」
3. 找到 `aiAssistant`，点击右侧「配置」
4. 在「环境变量」选项卡中点击「新增环境变量」
5. 添加 `VOLCENGINE_API_KEY`，值为 `05a78d3b-1a13-447f-aba9-70dc4b2a22a8`
6. 保存后重新部署云函数即可生效

## 关于模型选择

- `doubao-lite-128k`：响应快、费用低，适合问答场景（推荐）
- `doubao-pro-32k`：效果更好，适合复杂推理
- 如使用自定义推理接入点（ep-xxx），将完整 endpoint ID 填入 `VOLCENGINE_MODEL`