# Collaboration Map

首页在 Blog 下方嵌入 `/collaboration-map/`，地图只显示机构和城市。旧入口 `/talkmap/map.html` 仍会跳转到地图。原来的演讲地图脚本已停用，运行它们会覆盖旧入口。

## 添加合作者

更新脚本从以下来源获取 Google Scholar 作者 ID。

- 个人 Scholar 主页公开的 Co-authors 列表。已发现的作者会保留在地图数据中。
- `data/site.json` 的论文作者中，姓名与个人简介里的 Scholar 链接文字完全匹配的人。
- `data/collaborators.json` 中手动核对过的作者。将其 Scholar 主页地址中的 `user` 值作为键，姓名作为值。例如 `"zZ8lS-UAAAAJ": "Yupeng Su"`。

仅有论文署名时无法可靠区分同名作者。新增这类作者时只需补充 ID 和姓名。脚本读取作者主页的首个机构并查询 ROR 城市坐标。地图展示近似位置，机构可能与论文发表时不同。

## 更新

GitHub Actions 每周一日本时间 12:17 运行，也可以在 Actions 中手动运行 Update Collaboration Map。默认分支需允许工作流提交数据，发布步骤适用于从分支构建的 GitHub Pages。

本地可在虚拟环境中从项目根目录运行

```sh
python3 -m pip install 'beautifulsoup4>=4.12,<5'
python3 scripts/update_collaboration_map.py
```

如果 Scholar 拒绝访问或 ROR 无法唯一匹配机构，脚本会报告错误，并为该作者保留上次成功的数据。核实过的机构简称可以加入脚本的 `ALIASES`。本地预览请通过 HTTP 打开页面。
