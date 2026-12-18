---
cat_version: '0.3'
kind: process
id: eternalia.web.admin-ssr-cache
status: confirmed
process: eternalia.web.admin-ssr-cache
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.web.admin-ssr-cache.pi", "eternalia.web.admin-ssr-cache.tce"]
base_revision: 961d291f493df219ac36cf88108d302d680c51ef
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# Process: eternalia.web.admin-ssr-cache

420 A-X16および400 R-09の管理HTMLのキャッシュ禁止。正規の `/admin` および `/admin/` 配下へのGET/HEAD応答は認証の有無にかかわらず既存SSRポリシー `private, no-store` を付与する。従来の読者HTML・旧管理経路・API・アセットの境界およびサーバー認可は変更しない。対象は管理HTMLキャッシュ抑止に限定する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.web.admin-ssr-cache.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain | Available on |
| --- | --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 管理HTML要求 | eternalia.web.admin-ssr-cache.pi/request |

## 適用範囲

経路区分はHTTP URLのpathnameが `/admin` と完全一致するか `/admin/` で始まるかを区別する。queryは経路区分に含めない。クライアント認証・実際のSSR・非対象経路のキャッシュ抑止は別の既存検証を維持する。Driverは実製品middlewareを実HTTP request/responseへ接続し、Nuxt auto-importの3関数のみを等価なNode HTTP境界で提供する。Nuxt統合そのものの証明とはしない。
