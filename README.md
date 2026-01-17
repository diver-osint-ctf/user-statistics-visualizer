# CTFd User Statistics Tool

CTFdのユーザー属性情報(カスタムフィールド)を抽出し、統計情報を可視化するツールです。

## プロジェクト構成

- `main.go` - CSVファイルからcountry、language、カスタムフィールドを抽出するGolangプログラム
- `web/` - 抽出されたデータを可視化するWebアプリケーション(TypeScript + Vite)
- `out/` - 抽出されたCSVファイルの出力ディレクトリ

## 使い方

### 1. データ抽出 (Golang)

CTFdからエクスポートしたユーザーデータCSVファイルから、必要なフィールドのみを抽出します。
CSVファイルは`https://{CTFサーバのURL}/admin/config`からDownload CSVを選択し、`users+fields`を選択してダウンロードできます。

```bash
# プログラムを実行
go run main.go "sample CTF-users+fields.csv"
```

抽出されるフィールド:
- `country` - 国
- `language` - 言語
- カスタムフィールド

出力ファイルは `out/<元のファイル名>_extracted.csv` に保存されます。

### 2. データ可視化 (Web)

抽出されたデータを統計情報とグラフで可視化します。

```bash
cd web
yarn install
yarn build
yarn preview
```

ブラウザで http://localhost:4173/ を開きます。
