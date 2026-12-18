---
kind: tce
id: eternalia.public.timeline-comparison-empty.tce
cat_version: '0.3'
status: confirmed
process: eternalia.public.timeline-comparison-empty
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.timeline-comparison-empty.pi"]
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# TCE: 年表の空表示・取得失敗と再取得

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| none | 年表表示 | `入力.表示条件 == "公開区分なし"` | 1 | `出力.表 = 偽; 出力.状態表示 = "区分なし"; 出力.再試行可 = 偽` | 320 R19/§4.2.2、400 R-04/R-10/R-13、A-DS11/A-RD12 |
| empty | 年表表示 | `入力.表示条件 == "公開出来事なし"` | 1 | `出力.表 = 真; 出力.状態表示 = "出来事なし"; 出力.再試行可 = 偽` | 320 R19/§4.2.2、400 R-04/R-10/R-13、A-DS11/A-RD12 |
| without-year | 年表表示 | `入力.表示条件 == "年未設定のみ"` | 1 | `出力.表 = 真; 出力.状態表示 = "年なし"; 出力.再試行可 = 偽` | 320 R19/§4.2.2、400 R-04/R-10/R-13、A-DS11/A-RD12 |
| select | 年表表示 | `入力.表示条件 == "空の区分を選ぶ"` | 1 | `出力.表 = 真; 出力.状態表示 = "出来事なし"; 出力.再試行可 = 偽` | 320 R19/§4.2.2、400 R-04/R-10/R-13、A-DS11/A-RD12 |
| clear | 年表表示 | `入力.表示条件 == "全指定を解除"` | 1 | `出力.表 = 真; 出力.状態表示 = "年あり"; 出力.再試行可 = 偽` | 320 R19/§4.2.2、400 R-04/R-10/R-13、A-DS11/A-RD12 |
| failed | 年表表示 | `入力.表示条件 == "通信失敗"` | 1 | `出力.表 = 偽; 出力.状態表示 = "取得失敗"; 出力.再試行可 = 真` | 320 R19/§4.2.2、400 R-04/R-10/R-13、A-DS11/A-RD12 |
| retry | 年表表示 | `入力.表示条件 == "再取得成功"` | 1 | `出力.表 = 真; 出力.状態表示 = "年あり"; 出力.再試行可 = 偽` | 320 R19/§4.2.2、400 R-04/R-10/R-13、A-DS11/A-RD12 |
