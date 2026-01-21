import { Chart, registerables } from "chart.js";
import ChartDataLabels from "chartjs-plugin-datalabels";
import "./style.css";

Chart.register(...registerables, ChartDataLabels);

interface CSVData {
  headers: string[];
  rows: string[][];
}

interface FieldStats {
  [value: string]: number;
}

// グローバル変数でチャートインスタンスを保持
const chartInstances: Chart[] = [];

// ページネーション状態
let currentPage = 1;
let pageSize = 25;
let currentData: CSVData | null = null;

// CSVファイルをパースする
function parseCSV(text: string): CSVData {
  const lines = text.trim().split("\n");
  const headers = lines[0].split(",").map((h) => h.trim());
  const rows = lines.slice(1).map((line) => {
    return line.split(",").map((cell) => cell.trim());
  });

  return { headers, rows };
}

// フィールドごとの統計情報を計算
function calculateStats(data: CSVData): Map<string, FieldStats> {
  const statsMap = new Map<string, FieldStats>();

  data.headers.forEach((header, index) => {
    const stats: FieldStats = {};

    data.rows.forEach((row) => {
      const value = row[index] || "(空)";
      stats[value] = (stats[value] || 0) + 1;
    });

    statsMap.set(header, stats);
  });

  return statsMap;
}

// データテーブルを表示（ページネーション対応）
function renderTable(data: CSVData, page: number = 1) {
  const tableHead = document.getElementById("tableHead")!;
  const tableBody = document.getElementById("tableBody")!;

  // ヘッダー行を作成
  const headerRow = document.createElement("tr");
  data.headers.forEach((header) => {
    const th = document.createElement("th");
    th.textContent = header;
    headerRow.appendChild(th);
  });
  tableHead.innerHTML = "";
  tableHead.appendChild(headerRow);

  // ページング計算
  const totalRows = data.rows.length;
  const totalPages = Math.ceil(totalRows / pageSize);
  const startIndex = (page - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalRows);
  const pageRows = data.rows.slice(startIndex, endIndex);

  // データ行を作成（現在のページのみ）
  tableBody.innerHTML = "";
  pageRows.forEach((row) => {
    const tr = document.createElement("tr");
    row.forEach((cell) => {
      const td = document.createElement("td");
      td.textContent = cell || "-";
      tr.appendChild(td);
    });
    tableBody.appendChild(tr);
  });

  // ページネーション情報を更新
  updatePaginationInfo(page, totalPages, totalRows, startIndex, endIndex);
  renderPageNumbers(page, totalPages);
}

// ページネーション情報を更新
function updatePaginationInfo(
  page: number,
  totalPages: number,
  totalRows: number,
  startIndex: number,
  endIndex: number,
) {
  const pageInfo = document.getElementById("pageInfo")!;
  pageInfo.textContent = `${startIndex + 1}-${endIndex}件 / 全${totalRows}件 (ページ ${page} / ${totalPages})`;

  const prevBtn = document.getElementById("prevPage") as HTMLButtonElement;
  const nextBtn = document.getElementById("nextPage") as HTMLButtonElement;

  prevBtn.disabled = page === 1;
  nextBtn.disabled = page === totalPages || totalPages === 0;
}

// ページ番号ボタンを描画
function renderPageNumbers(page: number, totalPages: number) {
  const container = document.getElementById("pageNumbers")!;
  container.innerHTML = "";

  if (totalPages === 0) return;

  // 表示するページ番号の範囲を計算
  const maxButtons = 7;
  let startPage = Math.max(1, page - Math.floor(maxButtons / 2));
  let endPage = Math.min(totalPages, startPage + maxButtons - 1);

  if (endPage - startPage < maxButtons - 1) {
    startPage = Math.max(1, endPage - maxButtons + 1);
  }

  // 最初のページ
  if (startPage > 1) {
    const btn = createPageButton(1, page === 1);
    container.appendChild(btn);

    if (startPage > 2) {
      const ellipsis = document.createElement("span");
      ellipsis.textContent = "...";
      ellipsis.className = "page-ellipsis";
      container.appendChild(ellipsis);
    }
  }

  // ページ番号ボタン
  for (let i = startPage; i <= endPage; i++) {
    const btn = createPageButton(i, page === i);
    container.appendChild(btn);
  }

  // 最後のページ
  if (endPage < totalPages) {
    if (endPage < totalPages - 1) {
      const ellipsis = document.createElement("span");
      ellipsis.textContent = "...";
      ellipsis.className = "page-ellipsis";
      container.appendChild(ellipsis);
    }

    const btn = createPageButton(totalPages, page === totalPages);
    container.appendChild(btn);
  }
}

// ページ番号ボタンを作成
function createPageButton(
  pageNum: number,
  isActive: boolean,
): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.textContent = pageNum.toString();
  btn.className = isActive ? "btn-page-number active" : "btn-page-number";
  btn.disabled = isActive;

  if (!isActive) {
    btn.addEventListener("click", () => {
      goToPage(pageNum);
    });
  }

  return btn;
}

// 指定ページに移動
function goToPage(page: number) {
  if (!currentData) return;

  currentPage = page;
  renderTable(currentData, currentPage);
}

// 統計情報を表示
function renderStats(statsMap: Map<string, FieldStats>) {
  const container = document.getElementById("statsContainer")!;
  container.innerHTML = "";

  statsMap.forEach((stats, fieldName) => {
    const statsItem = document.createElement("div");
    statsItem.className = "stats-item";

    const title = document.createElement("h3");
    title.textContent = fieldName;
    statsItem.appendChild(title);

    const statsList = document.createElement("div");
    statsList.className = "stats-list";

    const entries = Object.entries(stats).sort((a, b) => b[1] - a[1]);

    if (entries.length === 0) {
      const empty = document.createElement("div");
      empty.className = "stats-empty";
      empty.textContent = "データなし";
      statsList.appendChild(empty);
    } else {
      entries.forEach(([value, count]) => {
        const item = document.createElement("div");
        item.className = "stats-list-item";

        const label = document.createElement("span");
        label.className = "stats-label";
        label.textContent = value || "(空)";

        const valueSpan = document.createElement("span");
        valueSpan.className = "stats-value";
        valueSpan.textContent = `${count}件`;

        item.appendChild(label);
        item.appendChild(valueSpan);
        statsList.appendChild(item);
      });
    }

    statsItem.appendChild(statsList);
    container.appendChild(statsItem);
  });
}

// チャートを表示
function renderCharts(statsMap: Map<string, FieldStats>) {
  const container = document.getElementById("chartsContainer")!;
  container.innerHTML = "";

  // 既存のチャートを破棄
  chartInstances.forEach((chart) => chart.destroy());
  chartInstances.length = 0;

  statsMap.forEach((stats, fieldName) => {
    let entries = Object.entries(stats).sort((a, b) => b[1] - a[1]);

    // countryフィールドでは空データと2件未満のデータを除外
    if (fieldName.toLowerCase() === "country") {
      entries = entries.filter(([label, count]) => label && label !== "(空)" && count >= 2);
    }
    // languageフィールドでは空データを除外
    else if (fieldName.toLowerCase() === "language") {
      entries = entries.filter(([label]) => label && label !== "(空)");
    }

    if (entries.length === 0) return;

    const chartContainer = document.createElement("div");
    chartContainer.className = "chart-container";

    const title = document.createElement("h3");
    title.textContent = fieldName;
    chartContainer.appendChild(title);

    const wrapper = document.createElement("div");
    wrapper.className = "chart-wrapper";

    const canvas = document.createElement("canvas");
    wrapper.appendChild(canvas);
    chartContainer.appendChild(wrapper);

    container.appendChild(chartContainer);

    // グラフの色を生成
    const colors = generateColors(entries.length);

    // 合計値を計算
    const total = entries.reduce((sum, [, count]) => sum + count, 0);

    // チャートタイプを決定（countryは常に棒グラフ）
    const chartType = fieldName.toLowerCase() === "country" ? "bar" : (entries.length > 10 ? "bar" : "pie");

    const chart = new Chart(canvas, {
      type: chartType,
      data: {
        labels: entries.map(([label]) => label || "(空)"),
        datasets: [
          {
            label: "件数",
            data: entries.map(([, count]) => count),
            backgroundColor: colors.background,
            borderColor: colors.border,
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: entries.length <= 10,
            position: "bottom",
          },
          tooltip: {
            callbacks: {
              label: function (context) {
                const label = context.label || "";
                const rawValue =
                  context.parsed.y !== undefined
                    ? context.parsed.y
                    : context.parsed;
                const value = rawValue ?? 0;
                const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                return `${label}: ${value}件 (${percentage}%)`;
              },
            },
          },
          datalabels: {
            display: function (context) {
              // 円グラフの場合のみラベルを表示
              if ((context.chart as any).config.type !== "pie") {
                return false;
              }
              // 5%以上の項目のみ表示
              const value = context.dataset.data[context.dataIndex];
              if (value === null || value === undefined) {
                return false;
              }
              const numValue = typeof value === "number" ? value : 0;
              const percentage = total > 0 ? (numValue / total) * 100 : 0;
              return percentage >= 5;
            },
            formatter: function (value) {
              const numValue = typeof value === "number" ? value : 0;
              const percentage = total > 0 ? ((numValue / total) * 100).toFixed(1) : 0;
              return `${percentage}%`;
            },
            color: "#fff",
            font: {
              weight: "bold" as const,
              size: 14,
            },
          },
        },
      },
    });

    chartInstances.push(chart);
  });
}

// グラフの色を生成
function generateColors(count: number): {
  background: string[];
  border: string[];
} {
  const baseColors = [
    { bg: "rgba(102, 126, 234, 0.7)", border: "rgba(102, 126, 234, 1)" },
    { bg: "rgba(118, 75, 162, 0.7)", border: "rgba(118, 75, 162, 1)" },
    { bg: "rgba(237, 100, 166, 0.7)", border: "rgba(237, 100, 166, 1)" },
    { bg: "rgba(255, 154, 158, 0.7)", border: "rgba(255, 154, 158, 1)" },
    { bg: "rgba(250, 208, 196, 0.7)", border: "rgba(250, 208, 196, 1)" },
    { bg: "rgba(255, 196, 140, 0.7)", border: "rgba(255, 196, 140, 1)" },
    { bg: "rgba(180, 167, 214, 0.7)", border: "rgba(180, 167, 214, 1)" },
    { bg: "rgba(144, 224, 239, 0.7)", border: "rgba(144, 224, 239, 1)" },
  ];

  const background: string[] = [];
  const border: string[] = [];

  for (let i = 0; i < count; i++) {
    const color = baseColors[i % baseColors.length];
    background.push(color.bg);
    border.push(color.border);
  }

  return { background, border };
}

// データを表示
function displayData(data: CSVData) {
  // データを保持
  currentData = data;
  currentPage = 1;

  // 概要情報を表示
  document.getElementById("totalRecords")!.textContent =
    data.rows.length.toString();
  document.getElementById("totalFields")!.textContent =
    data.headers.length.toString();

  // テーブルを表示
  renderTable(data, currentPage);

  // 統計情報を計算して表示
  const statsMap = calculateStats(data);
  renderStats(statsMap);
  renderCharts(statsMap);

  // コンテンツを表示
  document.getElementById("content")!.style.display = "block";
}

// ファイル選択時の処理
document
  .getElementById("csvFile")
  ?.addEventListener("change", async (event) => {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const text = await file.text();
    const data = parseCSV(text);
    displayData(data);
  });

// ページサイズ変更時の処理
document.getElementById("pageSize")?.addEventListener("change", (event) => {
  const newPageSize = parseInt((event.target as HTMLSelectElement).value, 10);
  if (!currentData) return;

  pageSize = newPageSize;
  currentPage = 1; // 最初のページにリセット
  renderTable(currentData, currentPage);
});

// 前へボタンの処理
document.getElementById("prevPage")?.addEventListener("click", () => {
  if (!currentData || currentPage === 1) return;
  goToPage(currentPage - 1);
});

// 次へボタンの処理
document.getElementById("nextPage")?.addEventListener("click", () => {
  if (!currentData) return;
  const totalPages = Math.ceil(currentData.rows.length / pageSize);
  if (currentPage >= totalPages) return;
  goToPage(currentPage + 1);
});
