/**
 * 导航目录数据
 * 来源：https://nav.ifree6.cn/（小艾导航），采集日期 2026-12-20
 * 共 10 个分类、138 个站点。分类顺序、站点名称与链接均按源站整理。
 * name 为导航磁贴的短标签，fullName 为源站完整名称（悬浮提示与搜索使用）。
 * icon 为随扩展打包的本地站点图标（assets/favicons/），离线也能正常显示。
 */
export const NAV_META = {
  sourceName: '小艾导航',
  sourceUrl: 'https://nav.ifree6.cn/',
  collectedAt: '2026-12-20',
  categoryCount: 10,
  linkCount: 138,
  localIconCount: 138,
};

export const NAV_CATEGORIES = [
  {
    "id": "common",
    "name": "常用导航",
    "links": [
      {
        "id": "common-1",
        "name": "Crx 搜搜",
        "fullName": "Crx 搜搜 | 浏览器扩展",
        "url": "https://www.crxsoso.com/",
        "icon": "assets/favicons/www.crxsoso.com.png"
      },
      {
        "id": "common-2",
        "name": "哔哩哔哩",
        "fullName": "哔哩哔哩 | 学习娱乐",
        "url": "https://www.bilibili.com/",
        "icon": "assets/favicons/www.bilibili.com.png"
      },
      {
        "id": "common-3",
        "name": "网易邮箱",
        "fullName": "网易邮箱 | 163邮箱",
        "url": "https://mail.163.com",
        "icon": "assets/favicons/mail.163.com.png"
      },
      {
        "id": "common-4",
        "name": "有道翻译",
        "fullName": "有道翻译",
        "url": "https://fanyi.youdao.com/#/TextTranslate",
        "icon": "assets/favicons/fanyi.youdao.com.png"
      },
      {
        "id": "common-5",
        "name": "问卷星",
        "fullName": "问卷星 | 简单好用",
        "url": "https://www.wjx.cn/",
        "icon": "assets/favicons/www.wjx.cn.png"
      },
      {
        "id": "common-6",
        "name": "高德地图",
        "fullName": "高德地图",
        "url": "https://www.amap.com/",
        "icon": "assets/favicons/www.amap.com.png"
      },
      {
        "id": "common-7",
        "name": "懂车帝",
        "fullName": "懂车帝 | 汽车百科",
        "url": "https://www.dongchedi.com/",
        "icon": "assets/favicons/www.dongchedi.com.png"
      },
      {
        "id": "common-8",
        "name": "地铁通",
        "fullName": "地铁通 | 全国地铁信息",
        "url": "https://www.metroman.cn/",
        "icon": "assets/favicons/www.metroman.cn.png"
      },
      {
        "id": "common-9",
        "name": "西游云",
        "fullName": "西游云",
        "url": "https://e.xiyou666.xyz/?code=GKPPnCNF",
        "icon": "assets/favicons/e.xiyou666.xyz.png"
      },
      {
        "id": "common-10",
        "name": "Z-Library",
        "fullName": "Z-Library | 电子书🚀",
        "url": "https://z-library.sk/",
        "icon": "assets/favicons/z-library.sk.png"
      },
      {
        "id": "common-11",
        "name": "干掉所有广告",
        "fullName": "干掉所有广告",
        "url": "https://awavenue.top/",
        "icon": "assets/favicons/awavenue.top.png"
      },
      {
        "id": "common-12",
        "name": "Github下载加速",
        "fullName": "Github下载加速",
        "url": "https://www.moretools.app/zh-CN/github-proxy",
        "icon": "assets/favicons/www.moretools.app.png"
      },
      {
        "id": "common-13",
        "name": "APKPure",
        "fullName": "APKPure | APK下载🚀",
        "url": "https://apkpure.com/cn/",
        "icon": "assets/favicons/apkpure.com.png"
      }
    ]
  },
  {
    "id": "ai",
    "name": "人工智能",
    "links": [
      {
        "id": "ai-1",
        "name": "ChatGPT",
        "fullName": "ChatGPT | OpenAI🚀",
        "url": "https://chatgpt.com/",
        "icon": "assets/favicons/chatgpt.com.png"
      },
      {
        "id": "ai-2",
        "name": "Grok",
        "fullName": "Grok | 推特AI🚀",
        "url": "https://grok.com/",
        "icon": "assets/favicons/grok.com.png"
      },
      {
        "id": "ai-3",
        "name": "Copilot",
        "fullName": "Copilot | Github AI",
        "url": "https://github.com/copilot",
        "icon": "assets/favicons/github.com.png"
      },
      {
        "id": "ai-4",
        "name": "Gemini",
        "fullName": "Gemini | 谷歌AI🚀",
        "url": "https://gemini.google.com/",
        "icon": "assets/favicons/gemini.google.com.png"
      },
      {
        "id": "ai-5",
        "name": "Claude",
        "fullName": "Claude | 编程AI🚀",
        "url": "https://claude.ai/",
        "icon": "assets/favicons/claude.ai.png"
      },
      {
        "id": "ai-6",
        "name": "DeepSeek",
        "fullName": "DeepSeek | 国产AI",
        "url": "https://chat.deepseek.com/",
        "icon": "assets/favicons/chat.deepseek.com.png"
      },
      {
        "id": "ai-7",
        "name": "WorkBuddy",
        "fullName": "WorkBuddy | AI办公",
        "url": "https://www.workbuddy.cn/",
        "icon": "assets/favicons/www.workbuddy.cn.png"
      },
      {
        "id": "ai-8",
        "name": "豆包",
        "fullName": "豆包 | 字节跳动AI",
        "url": "https://www.doubao.com/",
        "icon": "assets/favicons/www.doubao.com.png"
      },
      {
        "id": "ai-9",
        "name": "Kimi AI",
        "fullName": "Kimi AI",
        "url": "https://www.kimi.com/",
        "icon": "assets/favicons/www.kimi.com.png"
      },
      {
        "id": "ai-10",
        "name": "Qoder CN",
        "fullName": "Qoder CN | 编程AI",
        "url": "https://qoder.com.cn/",
        "icon": "assets/favicons/qoder.com.cn.png"
      },
      {
        "id": "ai-11",
        "name": "Perplexity AI",
        "fullName": "Perplexity AI🚀",
        "url": "https://www.perplexity.ai/",
        "icon": "assets/favicons/www.perplexity.ai.png"
      },
      {
        "id": "ai-12",
        "name": "医学科研AI",
        "fullName": "医学科研AI | 解螺旋",
        "url": "https://www.helixlife.cn/main/ai",
        "icon": "assets/favicons/www.helixlife.cn.png"
      },
      {
        "id": "ai-13",
        "name": "Ollama",
        "fullName": "Ollama",
        "url": "https://ollama.com/",
        "icon": "assets/favicons/ollama.com.png"
      },
      {
        "id": "ai-14",
        "name": "Cherry Studio",
        "fullName": "Cherry Studio",
        "url": "https://cherryai.com.cn/",
        "icon": "assets/favicons/cherryai.com.cn.png"
      }
    ]
  },
  {
    "id": "research",
    "name": "文献科研",
    "links": [
      {
        "id": "research-1",
        "name": "PubMed",
        "fullName": "PubMed | 医学论文库",
        "url": "https://pubmed.ncbi.nlm.nih.gov/?db=PubMed",
        "icon": "assets/favicons/pubmed.ncbi.nlm.nih.gov.png"
      },
      {
        "id": "research-2",
        "name": "Web Of Science",
        "fullName": "Web Of Science",
        "url": "https://www.webofscience.com/wos/alldb/basic-search",
        "icon": "assets/favicons/www.webofscience.com.png"
      },
      {
        "id": "research-3",
        "name": "中国知网",
        "fullName": "中国知网 | 相爱相杀",
        "url": "https://www.cnki.net/",
        "icon": "assets/favicons/www.cnki.net.png"
      },
      {
        "id": "research-4",
        "name": "万方医学网",
        "fullName": "万方医学网",
        "url": "https://med.wanfangdata.com.cn/",
        "icon": "assets/favicons/med.wanfangdata.com.cn.png"
      },
      {
        "id": "research-5",
        "name": "湖南师范大学学报",
        "fullName": "湖南师范大学学报",
        "url": "https://yxb.hunnu.edu.cn/CN/home",
        "icon": "assets/favicons/yxb.hunnu.edu.cn.png"
      },
      {
        "id": "research-6",
        "name": "梦特医数通",
        "fullName": "梦特医数通 | 统计分析",
        "url": "https://mengte.online/",
        "icon": "assets/favicons/mengte.online.png"
      },
      {
        "id": "research-7",
        "name": "RedCap",
        "fullName": "RedCap | 问卷系统",
        "url": "https://www.wcrcnet.cn/redcap/index.php",
        "icon": "assets/favicons/www.wcrcnet.cn.png"
      },
      {
        "id": "research-8",
        "name": "微生信",
        "fullName": "微生信 | 科研画图",
        "url": "https://www.bioinformatics.com.cn/",
        "icon": "assets/favicons/www.bioinformatics.com.cn.png"
      },
      {
        "id": "research-9",
        "name": "UKB数据库",
        "fullName": "UKB数据库",
        "url": "https://biobank.ndph.ox.ac.uk/showcase/index.cgi",
        "icon": "assets/favicons/biobank.ndph.ox.ac.uk.png"
      },
      {
        "id": "research-10",
        "name": "EndNote格式",
        "fullName": "EndNote参考文献格式",
        "url": "https://endnote.com/downloads/styles/",
        "icon": "assets/favicons/endnote.com.png"
      },
      {
        "id": "research-11",
        "name": "发表记",
        "fullName": "发表记 | 期刊评价",
        "url": "https://www.fabiaoji.com/",
        "icon": "assets/favicons/www.fabiaoji.com.png"
      },
      {
        "id": "research-12",
        "name": "百度学术",
        "fullName": "百度学术 | 中文文献互助",
        "url": "https://xueshu.baidu.com/",
        "icon": "assets/favicons/xueshu.baidu.com.png"
      },
      {
        "id": "research-13",
        "name": "科研通",
        "fullName": "科研通 | 文献下载",
        "url": "https://www.ablesci.com/",
        "icon": "assets/favicons/www.ablesci.com.png"
      },
      {
        "id": "research-14",
        "name": "谷粉文献互助",
        "fullName": "谷粉文献互助",
        "url": "https://bbs.91bdqu.com/",
        "icon": "assets/favicons/bbs.91bdqu.com.png"
      },
      {
        "id": "research-15",
        "name": "Book学术",
        "fullName": "Book学术 | 文献下载",
        "url": "https://www.booksci.cn/",
        "icon": "assets/favicons/www.booksci.cn.png"
      },
      {
        "id": "research-16",
        "name": "SCI-HUB",
        "fullName": "SCI-HUB | 文献下载",
        "url": "https://www.sci-hub.st/",
        "icon": "assets/favicons/www.sci-hub.st.png"
      },
      {
        "id": "research-17",
        "name": "纬度文献互助",
        "fullName": "纬度文献互助",
        "url": "https://paper.hnlat.com/",
        "icon": "assets/favicons/paper.hnlat.com.png"
      },
      {
        "id": "research-18",
        "name": "论文熊猫",
        "fullName": "论文熊猫 | 文献下载插件",
        "url": "https://paperpanda.app/",
        "icon": "assets/favicons/paperpanda.app.png"
      },
      {
        "id": "research-19",
        "name": "青藤学术",
        "fullName": "青藤学术 | 文献检索下载",
        "url": "https://www.ivysci.com/",
        "icon": "assets/favicons/www.ivysci.com.png"
      },
      {
        "id": "research-20",
        "name": "LetPub",
        "fullName": "LetPub | 期刊数据查询",
        "url": "https://www.letpub.com.cn/",
        "icon": "assets/favicons/www.letpub.com.cn.png"
      },
      {
        "id": "research-21",
        "name": "相似论文检索",
        "fullName": "相似论文检索",
        "url": "https://www.connectedpapers.com/",
        "icon": "assets/favicons/www.connectedpapers.com.png"
      },
      {
        "id": "research-22",
        "name": "学术资源服务",
        "fullName": "学术资源服务",
        "url": "https://scholar.edu.cn/",
        "icon": "assets/favicons/scholar.edu.cn.png"
      },
      {
        "id": "research-23",
        "name": "颜博士",
        "fullName": "颜博士 | AI 数据分析师",
        "url": "https://data.dryan.vip/",
        "icon": "assets/favicons/data.dryan.vip.png"
      }
    ]
  },
  {
    "id": "learning",
    "name": "学习网站",
    "links": [
      {
        "id": "learning-1",
        "name": "小艾刷题",
        "fullName": "小艾刷题",
        "url": "https://www.beekao.com/",
        "icon": "assets/favicons/www.beekao.com.png"
      },
      {
        "id": "learning-2",
        "name": "星光公考",
        "fullName": "星光公考 | 历年真题",
        "url": "https://www.xingguanggongkao.com/Pc/Index/index.html",
        "icon": "assets/favicons/www.xingguanggongkao.com.png"
      },
      {
        "id": "learning-3",
        "name": "爱真题",
        "fullName": "爱真题 | 公务员真题",
        "url": "https://www.aipta.com/",
        "icon": "assets/favicons/www.aipta.com.png"
      },
      {
        "id": "learning-4",
        "name": "汉语国学",
        "fullName": "汉语国学",
        "url": "https://www.hanyuguoxue.com/",
        "icon": "assets/favicons/www.hanyuguoxue.com.png"
      },
      {
        "id": "learning-5",
        "name": "英语四六级真题",
        "fullName": "英语四六级真题",
        "url": "https://www.wehuster.com/cet6",
        "icon": "assets/favicons/www.wehuster.com.png"
      },
      {
        "id": "learning-6",
        "name": "罗图医学",
        "fullName": "罗图医学 | 你就是医生",
        "url": "http://luotu01.com/",
        "icon": "assets/favicons/luotu01.com.png"
      },
      {
        "id": "learning-7",
        "name": "力扣(LeetCode)",
        "fullName": "力扣(LeetCode)",
        "url": "https://leetcode.cn/",
        "icon": "assets/favicons/leetcode.cn.png"
      },
      {
        "id": "learning-8",
        "name": "蚂蚁课堂",
        "fullName": "蚂蚁课堂 | Java学习",
        "url": "http://www.mayikt.com/",
        "icon": "assets/favicons/www.mayikt.com.png"
      },
      {
        "id": "learning-9",
        "name": "Python网站开发",
        "fullName": "Python网站开发",
        "url": "https://python222.java1234.com/",
        "icon": "assets/favicons/python222.java1234.com.png"
      },
      {
        "id": "learning-10",
        "name": "枫枫知道",
        "fullName": "枫枫知道 | Golang学习",
        "url": "https://www.fengfengzhidao.com/",
        "icon": "assets/favicons/www.fengfengzhidao.com.png"
      },
      {
        "id": "learning-11",
        "name": "白月黑羽",
        "fullName": "白月黑羽 | Python学习",
        "url": "https://www.byhy.net/",
        "icon": "assets/favicons/www.byhy.net.png"
      },
      {
        "id": "learning-12",
        "name": "图灵Python",
        "fullName": "图灵Python",
        "url": "https://vip.tulingpyton.cn/",
        "icon": "assets/favicons/vip.tulingpyton.cn.png"
      },
      {
        "id": "learning-13",
        "name": "Python语法基础(ffqv)",
        "fullName": "Python语法基础(ffqv)",
        "url": "https://www.yuque.com/tuling_python/new_basic",
        "icon": "assets/favicons/www.yuque.com.png"
      },
      {
        "id": "learning-14",
        "name": "Python爬虫基础(qnb0)",
        "fullName": "Python爬虫基础(qnb0)",
        "url": "https://www.yuque.com/tuling_python/spider_base",
        "icon": "assets/favicons/www.yuque.com.png"
      },
      {
        "id": "learning-15",
        "name": "爬虫逆向(ghzd)-柏汌",
        "fullName": "爬虫逆向(ghzd)-柏汌",
        "url": "https://www.yuque.com/buziran/cbopse",
        "icon": "assets/favicons/www.yuque.com.png"
      },
      {
        "id": "learning-16",
        "name": "爬虫js逆向(vx6c)-顾安",
        "fullName": "爬虫js逆向(vx6c)-顾安",
        "url": "https://www.yuque.com/tuling_python/js_reverse",
        "icon": "assets/favicons/www.yuque.com.png"
      },
      {
        "id": "learning-17",
        "name": "安卓逆向(aui1)-夏洛",
        "fullName": "安卓逆向(aui1)-夏洛",
        "url": "https://www.yuque.com/buziran/ixn222",
        "icon": "assets/favicons/www.yuque.com.png"
      },
      {
        "id": "learning-18",
        "name": "码上爬",
        "fullName": "码上爬 | 爬虫练习平台",
        "url": "https://stu.tulingpyton.cn/",
        "icon": "assets/favicons/stu.tulingpyton.cn.png"
      },
      {
        "id": "learning-19",
        "name": "猿人学",
        "fullName": "猿人学 | 爬虫逆向练习平台",
        "url": "https://match.yuanrenxue.cn/",
        "icon": "assets/favicons/match.yuanrenxue.cn.png"
      },
      {
        "id": "learning-20",
        "name": "R语言学习手册",
        "fullName": "R语言学习手册",
        "url": "https://bookdown.org/wangminjie/R4DS/",
        "icon": "assets/favicons/bookdown.org.png"
      },
      {
        "id": "learning-21",
        "name": "我要自学网",
        "fullName": "我要自学网",
        "url": "https://www.51zxw.net/",
        "icon": "assets/favicons/www.51zxw.net.png"
      }
    ]
  },
  {
    "id": "coding",
    "name": "编程开发",
    "links": [
      {
        "id": "coding-1",
        "name": "Github",
        "fullName": "Github | 代码仓库🚀",
        "url": "https://github.com/",
        "icon": "assets/favicons/github.com.png"
      },
      {
        "id": "coding-2",
        "name": "博客园",
        "fullName": "博客园",
        "url": "https://www.cnblogs.com/",
        "icon": "assets/favicons/www.cnblogs.com.png"
      },
      {
        "id": "coding-3",
        "name": "V2EX 论坛",
        "fullName": "V2EX 论坛🚀",
        "url": "https://www.v2ex.com/",
        "icon": "assets/favicons/www.v2ex.com.png"
      },
      {
        "id": "coding-4",
        "name": "阿里云-控制台",
        "fullName": "阿里云-控制台",
        "url": "https://home.console.aliyun.com/",
        "icon": "assets/favicons/home.console.aliyun.com.png"
      },
      {
        "id": "coding-5",
        "name": "腾讯云-控制台",
        "fullName": "腾讯云-控制台",
        "url": "https://console.cloud.tencent.com/",
        "icon": "assets/favicons/console.cloud.tencent.com.png"
      },
      {
        "id": "coding-6",
        "name": "阿里开源镜像",
        "fullName": "阿里开源镜像",
        "url": "https://developer.aliyun.com/mirror/",
        "icon": "assets/favicons/developer.aliyun.com.png"
      },
      {
        "id": "coding-7",
        "name": "Laravel",
        "fullName": "Laravel | PHP框架",
        "url": "https://www.laravel.wiki/",
        "icon": "assets/favicons/www.laravel.wiki.png"
      },
      {
        "id": "coding-8",
        "name": "Django",
        "fullName": "Django | 后端框架",
        "url": "https://www.djangoproject.com/",
        "icon": "assets/favicons/www.djangoproject.com.png"
      },
      {
        "id": "coding-9",
        "name": "FastAPI",
        "fullName": "FastAPI | 后端框架",
        "url": "https://fastapi.tiangolo.com/zh/",
        "icon": "assets/favicons/fastapi.tiangolo.com.png"
      },
      {
        "id": "coding-10",
        "name": "Nuxt",
        "fullName": "Nuxt | 全栈 Vue 框架",
        "url": "https://nuxtjs.org.cn/",
        "icon": "assets/favicons/nuxtjs.org.cn.png"
      },
      {
        "id": "coding-11",
        "name": "Vue3",
        "fullName": "Vue3 | 前端框架",
        "url": "https://cn.vuejs.org/",
        "icon": "assets/favicons/cn.vuejs.org.png"
      },
      {
        "id": "coding-12",
        "name": "Element Plus",
        "fullName": "Element Plus | 前端组件",
        "url": "https://element-plus.org/zh-CN/",
        "icon": "assets/favicons/element-plus.org.png"
      },
      {
        "id": "coding-13",
        "name": "Ant Design",
        "fullName": "Ant Design | 前端组件",
        "url": "https://ant.design/index-cn",
        "icon": "assets/favicons/ant.design.png"
      },
      {
        "id": "coding-14",
        "name": "Layui",
        "fullName": "Layui | 前端组件",
        "url": "https://layui.dev/",
        "icon": "assets/favicons/layui.dev.png"
      },
      {
        "id": "coding-15",
        "name": "Web API",
        "fullName": "Web API | MDN",
        "url": "https://developer.mozilla.org/zh-CN/docs/Web/API",
        "icon": "assets/favicons/developer.mozilla.org.png"
      },
      {
        "id": "coding-16",
        "name": "爬虫工具",
        "fullName": "爬虫工具 | curl转换",
        "url": "https://tool.yuanrenxue.cn/curl",
        "icon": "assets/favicons/tool.yuanrenxue.cn.png"
      },
      {
        "id": "coding-17",
        "name": "支付宝开放平台",
        "fullName": "支付宝开放平台",
        "url": "https://open.alipay.com/develop/manage?from=/develop/manage",
        "icon": "assets/favicons/open.alipay.com.png"
      },
      {
        "id": "coding-18",
        "name": "MJJ",
        "fullName": "MJJ | 免费图床",
        "url": "https://mjj.today/",
        "icon": "assets/favicons/mjj.today.png"
      }
    ]
  },
  {
    "id": "campus",
    "name": "学校工作",
    "links": [
      {
        "id": "campus-1",
        "name": "学信网",
        "fullName": "学信网",
        "url": "https://www.chsi.com.cn/",
        "icon": "assets/favicons/www.chsi.com.cn.png"
      },
      {
        "id": "campus-2",
        "name": "湖南师范大学",
        "fullName": "湖南师范大学",
        "url": "https://www.hunnu.edu.cn/",
        "icon": "assets/favicons/www.hunnu.edu.cn.png"
      },
      {
        "id": "campus-3",
        "name": "湖师大研究生院",
        "fullName": "湖师大研究生院",
        "url": "https://yjsy.hunnu.edu.cn/",
        "icon": "assets/favicons/yjsy.hunnu.edu.cn.png"
      },
      {
        "id": "campus-4",
        "name": "湖师大医学部",
        "fullName": "湖师大医学部",
        "url": "https://med.hunnu.edu.cn/",
        "icon": "assets/favicons/med.hunnu.edu.cn.png"
      },
      {
        "id": "campus-5",
        "name": "湖师大信息化中心",
        "fullName": "湖师大信息化中心",
        "url": "https://io.hunnu.edu.cn/",
        "icon": "assets/favicons/io.hunnu.edu.cn.png"
      },
      {
        "id": "campus-6",
        "name": "湖师大图书馆",
        "fullName": "湖师大图书馆",
        "url": "https://lib.hunnu.edu.cn/",
        "icon": "assets/favicons/lib.hunnu.edu.cn.png"
      },
      {
        "id": "campus-7",
        "name": "湖师大实验室安全",
        "fullName": "湖师大实验室安全",
        "url": "https://labexam.hunnu.edu.cn/",
        "icon": "assets/favicons/labexam.hunnu.edu.cn.png"
      },
      {
        "id": "campus-8",
        "name": "湖师大资产管理处",
        "fullName": "湖师大资产与实验管理处",
        "url": "https://zsc.hunnu.edu.cn/index.htm",
        "icon": "assets/favicons/zsc.hunnu.edu.cn.png"
      },
      {
        "id": "campus-9",
        "name": "湖师大党校培训",
        "fullName": "湖师大党校培训",
        "url": "https://zhdj.hunnu.edu.cn/",
        "icon": "assets/favicons/zhdj.hunnu.edu.cn.png"
      },
      {
        "id": "campus-10",
        "name": "四六级考试(CET)",
        "fullName": "大学英语四、六级考试(CET)",
        "url": "https://cet.neea.edu.cn/",
        "icon": "assets/favicons/cet.neea.edu.cn.png"
      },
      {
        "id": "campus-11",
        "name": "湖南青马在线",
        "fullName": "湖南青马在线",
        "url": "https://hnqmgc.17el.cn/",
        "icon": "assets/favicons/hnqmgc.17el.cn.png"
      }
    ]
  },
  {
    "id": "design",
    "name": "办公设计",
    "links": [
      {
        "id": "design-1",
        "name": "阿里矢量图",
        "fullName": "阿里矢量图",
        "url": "https://www.iconfont.cn/",
        "icon": "assets/favicons/www.iconfont.cn.png"
      },
      {
        "id": "design-2",
        "name": "DiceBear",
        "fullName": "DiceBear | 开源头像",
        "url": "https://www.dicebear.com/",
        "icon": "assets/favicons/www.dicebear.com.png"
      },
      {
        "id": "design-3",
        "name": "喵闪字库",
        "fullName": "喵闪字库 | 免费字体下载",
        "url": "https://www.miao3.cn/",
        "icon": "assets/favicons/www.miao3.cn.png"
      },
      {
        "id": "design-4",
        "name": "Emoji大全",
        "fullName": "Emoji大全",
        "url": "https://www.emojiall.com/zh-hans/all-emojis",
        "icon": "assets/favicons/www.emojiall.com.png"
      },
      {
        "id": "design-5",
        "name": "简历模板资源网",
        "fullName": "简历模板资源网",
        "url": "https://www.jianlimoban-ziyuan.com/",
        "icon": "assets/favicons/www.jianlimoban-ziyuan.com.png"
      },
      {
        "id": "design-6",
        "name": "免费简历模板",
        "fullName": "免费简历模板",
        "url": "https://cv-template.online/",
        "icon": "assets/favicons/cv-template.online.png"
      },
      {
        "id": "design-7",
        "name": "第一PPT模板",
        "fullName": "第一PPT模板",
        "url": "https://www.1ppt.com/",
        "icon": "assets/favicons/www.1ppt.com.png"
      },
      {
        "id": "design-8",
        "name": "Pixabay",
        "fullName": "Pixabay",
        "url": "https://pixabay.com/",
        "icon": "assets/favicons/pixabay.com.png"
      },
      {
        "id": "design-9",
        "name": "极简壁纸",
        "fullName": "极简壁纸",
        "url": "https://bz.zzzmh.cn/index",
        "icon": "assets/favicons/bz.zzzmh.cn.png"
      },
      {
        "id": "design-10",
        "name": "天空之城",
        "fullName": "天空之城 | 航拍摄影",
        "url": "https://www.skypixel.com/",
        "icon": "assets/favicons/www.skypixel.com.png"
      }
    ]
  },
  {
    "id": "cloud",
    "name": "云盘传输",
    "links": [
      {
        "id": "cloud-1",
        "name": "蓝奏云",
        "fullName": "蓝奏云 | 唯快不破",
        "url": "https://up.woozooo.com/",
        "icon": "assets/favicons/up.woozooo.com.png"
      },
      {
        "id": "cloud-2",
        "name": "123盘",
        "fullName": "123盘 | 登录不限速",
        "url": "https://www.123pan.com/",
        "icon": "assets/favicons/www.123pan.com.png"
      },
      {
        "id": "cloud-3",
        "name": "小飞机网盘",
        "fullName": "小飞机网盘 | 不限速",
        "url": "https://www.feijipan.com/",
        "icon": "assets/favicons/www.feijipan.com.png"
      },
      {
        "id": "cloud-4",
        "name": "百度网盘",
        "fullName": "百度网盘 | 花钱不限速",
        "url": "https://pan.baidu.com/",
        "icon": "assets/favicons/pan.baidu.com.png"
      },
      {
        "id": "cloud-5",
        "name": "夸克网盘",
        "fullName": "夸克网盘 | 花钱不限速",
        "url": "https://pan.quark.cn/",
        "icon": "assets/favicons/pan.quark.cn.png"
      },
      {
        "id": "cloud-6",
        "name": "文件传输助手",
        "fullName": "文件传输助手 | 微信",
        "url": "https://filehelper.weixin.qq.com/",
        "icon": "assets/favicons/filehelper.weixin.qq.com.png"
      },
      {
        "id": "cloud-7",
        "name": "即时传",
        "fullName": "即时传 | 在线传输",
        "url": "https://upfile.live/zh-cn/",
        "icon": "assets/favicons/upfile.live.png"
      },
      {
        "id": "cloud-8",
        "name": "发个东西",
        "fullName": "发个东西 | 局域网传输",
        "url": "https://fagedongxi.com/",
        "icon": "assets/favicons/fagedongxi.com.png"
      },
      {
        "id": "cloud-9",
        "name": "LocalSend",
        "fullName": "LocalSend | 离线传输软件",
        "url": "https://localsend.org/zh-CN/download",
        "icon": "assets/favicons/localsend.org.png"
      },
      {
        "id": "cloud-10",
        "name": "一键快传",
        "fullName": "一键快传 | 文件最大50M",
        "url": "https://up.123dh.org/",
        "icon": "assets/favicons/up.123dh.org.png"
      }
    ]
  },
  {
    "id": "jobs",
    "name": "招聘信息",
    "links": [
      {
        "id": "jobs-1",
        "name": "国家公务员局",
        "fullName": "国家公务员局",
        "url": "http://bm.scs.gov.cn/pp/gkweb/core/web/ui/business/home/gkhome.html",
        "icon": "assets/favicons/bm.scs.gov.cn.png"
      },
      {
        "id": "jobs-2",
        "name": "公考雷达",
        "fullName": "公考雷达 | 考试信息大全",
        "url": "https://www.gongkaoleida.com/",
        "icon": "assets/favicons/www.gongkaoleida.com.png"
      },
      {
        "id": "jobs-3",
        "name": "军队人才网",
        "fullName": "解放军专业人才网",
        "url": "http://81rc.81.cn/",
        "icon": "assets/favicons/81rc.81.cn.png"
      },
      {
        "id": "jobs-4",
        "name": "湖南人社厅",
        "fullName": "湖南省人力资源和社会保障厅",
        "url": "https://rst.hunan.gov.cn/",
        "icon": "assets/favicons/rst.hunan.gov.cn.png"
      },
      {
        "id": "jobs-5",
        "name": "湖南人事考试网",
        "fullName": "湖南人事考试网",
        "url": "https://rst.hunan.gov.cn/rst/hnrsksw/rskswsy.html",
        "icon": "assets/favicons/rst.hunan.gov.cn.png"
      },
      {
        "id": "jobs-6",
        "name": "广东人事考试网",
        "fullName": "广东人事考试网",
        "url": "https://rsks.gd.gov.cn/",
        "icon": "assets/favicons/rsks.gd.gov.cn.png"
      },
      {
        "id": "jobs-7",
        "name": "北大就业信息网",
        "fullName": "北京大学就业信息网",
        "url": "https://scc.pku.edu.cn/",
        "icon": "assets/favicons/scc.pku.edu.cn.png"
      },
      {
        "id": "jobs-8",
        "name": "湖师大就业平台",
        "fullName": "湖师大就业平台",
        "url": "https://job.hunnu.edu.cn/",
        "icon": "assets/favicons/job.hunnu.edu.cn.png"
      },
      {
        "id": "jobs-9",
        "name": "湖大就业信息网",
        "fullName": "湖南大学就业信息网",
        "url": "https://scc.hnu.edu.cn/",
        "icon": "assets/favicons/scc.hnu.edu.cn.png"
      }
    ]
  },
  {
    "id": "media",
    "name": "影音娱乐",
    "links": [
      {
        "id": "media-1",
        "name": "哔哩哔哩",
        "fullName": "哔哩哔哩 | 弹幕网站",
        "url": "https://www.bilibili.com",
        "icon": "assets/favicons/www.bilibili.com.png"
      },
      {
        "id": "media-2",
        "name": "抖音",
        "fullName": "抖音 | 记录美好生活",
        "url": "https://www.douyin.com/",
        "icon": "assets/favicons/www.douyin.com.png"
      },
      {
        "id": "media-3",
        "name": "YouTube",
        "fullName": "YouTube | 视频分享🚀",
        "url": "https://www.youtube.com/",
        "icon": "assets/favicons/www.youtube.com.png"
      },
      {
        "id": "media-4",
        "name": "腾讯视频",
        "fullName": "腾讯视频",
        "url": "https://v.qq.com",
        "icon": "assets/favicons/v.qq.com.png"
      },
      {
        "id": "media-5",
        "name": "爱奇艺",
        "fullName": "爱奇艺",
        "url": "https://www.iqiyi.com/",
        "icon": "assets/favicons/www.iqiyi.com.png"
      },
      {
        "id": "media-6",
        "name": "豆瓣电影",
        "fullName": "豆瓣电影",
        "url": "https://movie.douban.com/",
        "icon": "assets/favicons/movie.douban.com.png"
      },
      {
        "id": "media-7",
        "name": "真狼影视",
        "fullName": "真狼影视 | 在线免费看",
        "url": "https://www.zhenlang.cc/",
        "icon": "assets/favicons/www.zhenlang.cc.png"
      },
      {
        "id": "media-8",
        "name": "电影港",
        "fullName": "电影港 | 电影免费下载",
        "url": "https://www.dygangs.net/",
        "icon": "assets/favicons/www.dygangs.net.png"
      },
      {
        "id": "media-9",
        "name": "爱壹帆",
        "fullName": "爱壹帆 | 电影免费看🚀",
        "url": "https://www.iyf.tv/",
        "icon": "assets/favicons/www.iyf.tv.png"
      }
    ]
  }
];
