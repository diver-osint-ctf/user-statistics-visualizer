package main

import (
	"encoding/csv"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

func main() {
	// 引数のチェック
	if len(os.Args) < 2 {
		fmt.Fprintln(os.Stderr, "Usage: genUserStat <input_csv_file>")
		os.Exit(1)
	}

	inputFile := os.Args[1]

	// 入力ファイルを開く
	file, err := os.Open(inputFile)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error opening file: %v\n", err)
		os.Exit(1)
	}
	defer file.Close()

	// CSVリーダーを作成
	reader := csv.NewReader(file)

	// すべてのレコードを読み込む
	records, err := reader.ReadAll()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error reading CSV: %v\n", err)
		os.Exit(1)
	}

	if len(records) == 0 {
		fmt.Fprintln(os.Stderr, "Error: CSV file is empty")
		os.Exit(1)
	}

	// ヘッダー行を解析
	header := records[0]

	// 必要なカラムのインデックスを見つける
	countryIdx := -1
	languageIdx := -1
	createdIdx := -1

	for i, col := range header {
		switch col {
		case "country":
			countryIdx = i
		case "language":
			languageIdx = i
		case "created":
			createdIdx = i
		}
	}

	if countryIdx == -1 || languageIdx == -1 || createdIdx == -1 {
		fmt.Fprintln(os.Stderr, "Error: Required columns (country, language, created) not found")
		os.Exit(1)
	}

	// カスタムフィールドはcreatedの後ろにあるすべてのフィールド
	customFieldsStart := createdIdx + 1
	customFields := []string{}
	customFieldIndices := []int{}

	for i := customFieldsStart; i < len(header); i++ {
		customFields = append(customFields, header[i])
		customFieldIndices = append(customFieldIndices, i)
	}

	// 出力用のヘッダーを作成
	outputHeader := []string{"country", "language"}
	outputHeader = append(outputHeader, customFields...)

	// 出力用のレコードを作成
	outputRecords := [][]string{outputHeader}

	// データ行を処理
	for i := 1; i < len(records); i++ {
		record := records[i]

		// レコードが短すぎる場合はスキップ
		if len(record) <= createdIdx {
			continue
		}

		outputRecord := []string{
			getField(record, countryIdx),
			getField(record, languageIdx),
		}

		// カスタムフィールドの値を追加
		for _, idx := range customFieldIndices {
			outputRecord = append(outputRecord, getField(record, idx))
		}

		outputRecords = append(outputRecords, outputRecord)
	}

	// 出力ファイル名を生成
	baseName := filepath.Base(inputFile)
	ext := filepath.Ext(baseName)
	nameWithoutExt := strings.TrimSuffix(baseName, ext)
	outputFile := filepath.Join("out", nameWithoutExt+"_extracted"+ext)

	// 出力ファイルを作成
	outFile, err := os.Create(outputFile)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error creating output file: %v\n", err)
		os.Exit(1)
	}
	defer outFile.Close()

	// CSVライターを作成
	writer := csv.NewWriter(outFile)
	defer writer.Flush()

	// すべてのレコードを書き込む
	if err := writer.WriteAll(outputRecords); err != nil {
		fmt.Fprintf(os.Stderr, "Error writing CSV: %v\n", err)
		os.Exit(1)
	}

	fmt.Printf("Successfully extracted data to: %s\n", outputFile)
	fmt.Printf("Extracted columns: %s\n", strings.Join(outputHeader, ", "))
	fmt.Printf("Total records processed: %d\n", len(outputRecords)-1)
}

// getField は指定されたインデックスのフィールドを安全に取得する
func getField(record []string, idx int) string {
	if idx < 0 || idx >= len(record) {
		return ""
	}
	return record[idx]
}
