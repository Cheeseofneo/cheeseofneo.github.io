# 新建博客

1. 在项目根目录复制模板，把 `my-post` 换成文章标题对应的目录名。

   ```sh
   cp -R template/blog posts/my-post
   ```

2. 编辑 `posts/my-post/index.html`，全局替换两处「文章标题」，修改日期和正文。英文文章可将 `lang="zh-CN"` 改为 `lang="en-US"`。
3. 把下面的记录插到 `data/site.json` 的 `posts` 数组开头，在它和原来的第一条记录之间加逗号。标题、日期和目录名要与文章一致。

   ```json
   {
     "title": "文章标题",
     "date": "2026-12-22",
     "displayDate": "2026.12",
     "url": "posts/my-post/"
   }
   ```
